import {describe, expect, it} from 'vitest';
import m7 from '../../content/campaign/m7-families.json';
import packSource from './src/narrative/ui5-soul-pack.ts?raw';
import {MANGA_SCRIPTS, SHIPPED_MANGA_SCRIPTS, signatureCutsceneForActor} from './src/cutscene-scripts.js';
import {
 SOUL_ACCESSORY_IDS,
 SOUL_OUTFIT_SERIES_IDS,
 SOUL_VINYL_TRACK_IDS,
 UI5_CROSS_FAMILY_DUETS,
 UI5_DESK_TRINKET_LORE,
 UI5_EQUIP_LINES,
 UI5_EXPANSION_MANGA_SCRIPTS,
 UI5_INITIAL_CAST,
 UI5_M7_CAST,
 UI5_PERSONA_BY_CHARACTER,
 UI5_SOUL_FAMILY,
 UI5_SOUL_ROSTER,
 UI5_VINYL_LINER_NOTES,
 UI5_WARDROBE_FLAVOR,
 WEB_ACCESSORY_ALIAS,
 WEB_OUTFIT_ALIAS,
 WEB_VINYL_ALIAS,
 resolveOutfitEquipLine,
 resolveSoulMangaScript
} from './src/narrative/ui5-soul-pack.js';

const INITIAL_12 = ['bluewhale', 'qwen', 'llama', 'mistral', 'gpt', 'claude', 'kimi', 'gemini', 'grok', 'glm', 'minimax', 'seedance'];
const LEGAL_EMOTIONS = new Set(['happy', 'focused', 'flustered', 'smug', 'speechless', 'iron_basin', 'drool']);
const LEGAL_PROPS = new Set([
 'question-curious', 'horn-crown', 'http-429', 'onigiri-glow', 'bento-feast', 'heat-exhaust',
 'white-noise-note', 'iron-basin', 'tactic-scroll', 'one-line-bolt', 'prism-spark', 'flame-speed'
]);
const m7Members: readonly {id: string; family: string}[] = m7.members;
const M7_IDS = m7Members.map(m => m.id);
const ALL_26 = [...INITIAL_12, ...M7_IDS];

const han = (s: string) => (s.match(/\p{Script=Han}/gu) ?? []).length;
function collectStrings(v: unknown, out: string[] = []): string[] {
 if (typeof v === 'string') out.push(v);
 else if (Array.isArray(v)) for (const x of v) collectStrings(x, out);
 else if (v && typeof v === 'object') for (const x of Object.values(v)) collectStrings(x, out);
 return out;
}
const allEquipIds = [...SOUL_OUTFIT_SERIES_IDS, ...SOUL_ACCESSORY_IDS];
const resolvedEquipLines = ALL_26.flatMap(id =>
 allEquipIds.flatMap(item => [resolveOutfitEquipLine(id, item, false), resolveOutfitEquipLine(id, item, true)])
);

describe('UI 5.0 soul pack: roster', () => {
 it('matches m7-families.json plus the initial 12, with families', () => {
  expect(M7_IDS).toHaveLength(14);
  expect(new Set(ALL_26).size).toBe(26);
  expect([...UI5_SOUL_ROSTER].sort()).toEqual([...ALL_26].sort());
  expect([...UI5_INITIAL_CAST].sort()).toEqual([...INITIAL_12].sort());
  expect([...UI5_M7_CAST].sort()).toEqual([...M7_IDS].sort());
  for (const m of m7Members) expect(UI5_SOUL_FAMILY[m.id as keyof typeof UI5_SOUL_FAMILY]).toBe(m.family);
 });
});

describe('UI 5.0 soul pack: desk trinket lore', () => {
 it('covers all 26 characters with non-empty bilingual plaques inside card budgets', () => {
  expect(Object.keys(UI5_DESK_TRINKET_LORE).sort()).toEqual([...ALL_26].sort());
  for (const id of ALL_26) {
   const t = UI5_DESK_TRINKET_LORE[id as keyof typeof UI5_DESK_TRINKET_LORE];
   for (const v of Object.values(t)) expect(v.trim().length, id).toBeGreaterThan(0);
   expect(han(t.titleZh), `${id} titleZh`).toBeLessThanOrEqual(8);
   expect(han(t.titleZh), `${id} titleZh`).toBeGreaterThanOrEqual(2);
   expect(han(t.loreZh), `${id} loreZh`).toBeGreaterThanOrEqual(18);
   expect(han(t.loreZh), `${id} loreZh`).toBeLessThanOrEqual(36);
   expect(han(t.quoteZh), `${id} quoteZh`).toBeGreaterThanOrEqual(4);
   expect(han(t.quoteZh), `${id} quoteZh`).toBeLessThanOrEqual(20);
   expect(t.titleEn.length, `${id} titleEn`).toBeLessThanOrEqual(28);
   expect(t.loreEn.length, `${id} loreEn`).toBeLessThanOrEqual(140);
   expect(t.quoteEn.length, `${id} quoteEn`).toBeLessThanOrEqual(64);
  }
 });
});

describe('UI 5.0 soul pack: signature manga', () => {
 it('gives every one of the 26 characters a personal three-panel strip', () => {
  const shippedIds = new Set(SHIPPED_MANGA_SCRIPTS.map(s => s.id));
  expect(MANGA_SCRIPTS).toHaveLength(SHIPPED_MANGA_SCRIPTS.length + UI5_EXPANSION_MANGA_SCRIPTS.length);
  for (const id of ALL_26) {
   const sig = signatureCutsceneForActor(id, {actors: [], absoluteSlot: 0} as never);
   expect(sig.manga?.featuredActors, `signature ${id}`).toContain(id);
  }
  const owners = UI5_EXPANSION_MANGA_SCRIPTS.map(s => s.featuredActors[0]);
  expect(new Set(owners).size).toBe(owners.length);
  for (const s of UI5_EXPANSION_MANGA_SCRIPTS) expect(shippedIds.has(s.id), s.id).toBe(false);
  for (const id of ALL_26) {
   const script = resolveSoulMangaScript(id, MANGA_SCRIPTS);
   expect(script, id).not.toBeNull();
   expect(script!.featuredActors, id).toContain(id);
   expect(script!.panels).toHaveLength(3);
   for (const p of script!.panels) for (const a of p.actors) expect(LEGAL_EMOTIONS.has(a.emotion), `${id}:${a.emotion}`).toBe(true);
  }
  expect(resolveSoulMangaScript('claude_haiku_academy', MANGA_SCRIPTS)?.id).toBe('soul_haiku_seventeen');
 });

 it('uses only legal emotions, legal props, roster actors and card-safe captions', () => {
  for (const s of UI5_EXPANSION_MANGA_SCRIPTS) {
   expect(han(s.titleZh), s.id).toBeLessThanOrEqual(14);
   expect(s.titleEn.length, s.id).toBeLessThanOrEqual(36);
   for (const id of s.featuredActors) expect(ALL_26, s.id).toContain(id);
   for (const p of s.panels) {
    expect(p.actors.length).toBeGreaterThan(0);
    for (const a of p.actors) {
     expect(LEGAL_EMOTIONS.has(a.emotion), `${s.id}:${a.emotion}`).toBe(true);
     expect(s.featuredActors, s.id).toContain(a.id);
    }
    if (p.centerProp) expect(LEGAL_PROPS.has(p.centerProp), `${s.id}:${p.centerProp}`).toBe(true);
    expect(han(p.captionZh), `${s.id} ${p.captionZh}`).toBeGreaterThanOrEqual(4);
    expect(han(p.captionZh), `${s.id} ${p.captionZh}`).toBeLessThanOrEqual(22);
    expect(p.captionEn.length, `${s.id} ${p.captionEn}`).toBeLessThanOrEqual(72);
    expect(p.sfxZh.length).toBeGreaterThan(0);
    expect(p.sfxEn.length).toBeLessThanOrEqual(16);
    if (p.badgeZh) expect(han(p.badgeZh)).toBeLessThanOrEqual(12);
    if (p.badgeEn) expect(p.badgeEn.length).toBeLessThanOrEqual(32);
   }
  }
 });
});

describe('UI 5.0 soul pack: wardrobe flavor', () => {
 it('covers 10 outfit series and 16 accessories, and maps every web alias', () => {
  expect(SOUL_OUTFIT_SERIES_IDS).toHaveLength(10);
  expect(SOUL_ACCESSORY_IDS).toHaveLength(16);
  expect(Object.keys(UI5_WARDROBE_FLAVOR.outfits).sort()).toEqual([...SOUL_OUTFIT_SERIES_IDS].sort());
  expect(Object.keys(UI5_WARDROBE_FLAVOR.accessories).sort()).toEqual([...SOUL_ACCESSORY_IDS].sort());
  for (const f of [...Object.values(UI5_WARDROBE_FLAVOR.outfits), ...Object.values(UI5_WARDROBE_FLAVOR.accessories)]) {
   expect(han(f.nameZh), f.nameZh).toBeLessThanOrEqual(8);
   expect(han(f.flavorZh), f.flavorZh).toBeGreaterThanOrEqual(12);
   expect(han(f.flavorZh), f.flavorZh).toBeLessThanOrEqual(40);
   expect(f.flavorEn.length, f.flavorEn).toBeLessThanOrEqual(120);
  }
  expect(Object.keys(WEB_ACCESSORY_ALIAS)).toHaveLength(16);
  expect(Object.keys(WEB_OUTFIT_ALIAS)).toHaveLength(6);
  for (const v of Object.values(WEB_ACCESSORY_ALIAS)) if (v) expect(SOUL_ACCESSORY_IDS).toContain(v);
 });

 it('resolves a deterministic, filled equip line for every character and item', () => {
  for (const id of ALL_26) expect(UI5_PERSONA_BY_CHARACTER[id as keyof typeof UI5_PERSONA_BY_CHARACTER], id).toBeTruthy();
  for (const line of resolvedEquipLines) {
   expect(line).not.toContain('{');
   expect(line.length).toBeGreaterThan(0);
  }
  for (const id of ALL_26) {
   for (const item of allEquipIds) {
    const zh = resolveOutfitEquipLine(id, item, false);
    expect(han(zh), zh).toBeLessThanOrEqual(34);
    expect(resolveOutfitEquipLine(id, item, true).length).toBeLessThanOrEqual(96);
    expect(resolveOutfitEquipLine(id, item, false)).toBe(zh);
   }
  }
  expect(resolveOutfitEquipLine('gpt', 'dragon', false)).toContain('白玉龙庭礼装');
  expect(resolveOutfitEquipLine('glm', 'acc-cat_headset', true)).toContain('Cat-Ear Headphones');
  expect(resolveOutfitEquipLine('glm', 'acc-mech_keeb', false)).toBe('新造型，收到。');
 });
});

describe('UI 5.0 soul pack: duets and vinyl notes', () => {
 it('has 24 cross-family veteran x M7 duets covering all 26 characters', () => {
  expect(UI5_CROSS_FAMILY_DUETS).toHaveLength(24);
  expect(new Set(UI5_CROSS_FAMILY_DUETS.map(d => d.id)).size).toBe(24);
  const seen = new Set<string>();
  for (const d of UI5_CROSS_FAMILY_DUETS) {
   const [a, b] = d.actors;
   expect(UI5_SOUL_FAMILY[a], d.id).not.toBe(UI5_SOUL_FAMILY[b]);
   expect(INITIAL_12, d.id).toContain(a);
   expect(M7_IDS, d.id).toContain(b);
   expect(d.lines.map(l => l.speaker)).toEqual([a, b]);
   for (const l of d.lines) {
    expect(han(l.zh), `${d.id} ${l.zh}`).toBeGreaterThanOrEqual(10);
    expect(han(l.zh), `${d.id} ${l.zh}`).toBeLessThanOrEqual(22);
    expect(l.en.length, `${d.id} ${l.en}`).toBeLessThanOrEqual(72);
    expect(l.en.length).toBeGreaterThan(0);
   }
   seen.add(a);
   seen.add(b);
  }
  expect([...seen].sort()).toEqual([...ALL_26].sort());
 });

 it('writes liner notes for the 4 kernel tracks with web aliases', () => {
  expect(UI5_VINYL_LINER_NOTES.map(n => n.trackId)).toEqual([...SOUL_VINYL_TRACK_IDS]);
  for (const n of UI5_VINYL_LINER_NOTES) {
   expect(WEB_VINYL_ALIAS[n.webAliasId]).toBe(n.trackId);
   expect(han(n.noteZh), n.trackId).toBeGreaterThanOrEqual(20);
   expect(han(n.noteZh), n.trackId).toBeLessThanOrEqual(48);
   expect(n.noteEn.length).toBeLessThanOrEqual(150);
   expect(han(n.listenWhenZh)).toBeLessThanOrEqual(12);
   expect(n.listenWhenEn.length).toBeGreaterThan(0);
  }
 });
});

describe('UI 5.0 soul pack: hygiene', () => {
 it('contains no color emoji, engine jargon or broken placeholders', () => {
  const texts = collectStrings([
   UI5_EXPANSION_MANGA_SCRIPTS, UI5_DESK_TRINKET_LORE, UI5_WARDROBE_FLAVOR, UI5_EQUIP_LINES,
   UI5_CROSS_FAMILY_DUETS, UI5_VINYL_LINER_NOTES, resolvedEquipLines
  ]);
  expect(texts.length).toBeGreaterThan(500);
  for (const s of texts) {
   expect(s, s).not.toMatch(/\p{Extended_Pictographic}/u);
   expect(s, s).not.toMatch(/槽位\s*\d+|‰|undefined|NaN/);
  }
 });

 it('stays deterministic: no random source or wall clock in the module', () => {
  expect(packSource).not.toMatch(/Math\.random|Date\.now|new Date\(|performance\.now/);
 });
});
