import {useEffect, useState} from 'preact/hooks';
import type {Command, Cup} from 'oot-core';
import type {GameView} from 'oot-platform';
import {isFlagshipVersion} from './art/portrait-resolver.js';
import {
 UI5_WARDROBE_FLAVOR,
 WEB_VINYL_ALIAS,
 normalizeSoulAccessoryId,
 normalizeSoulOutfitId
} from './narrative/ui5-soul-pack.js';

/**
 * Authoritative 0.20.0 kernel ids (`oot-core/src/model.ts:107-121`), mirrored locally so the web
 * bundle keeps compiling and testing against the 0.19.1 kernel packages until core-0.20.0 lands.
 * Legacy UI 5.0 web ids are accepted at runtime through the soul-pack alias tables.
 */
export const OUTFIT_SERIES_IDS = [
 'base',
 'academy',
 'astra_dragon',
 'astra_star',
 'career_pro',
 'career_agi',
 'season_spring',
 'season_summer',
 'season_autumn',
 'season_winter'
] as const;
export type OutfitSeriesId = (typeof OUTFIT_SERIES_IDS)[number];
export const SEASON_OUTFIT_IDS = ['season_spring', 'season_summer', 'season_autumn', 'season_winter'] as const;

export const UNIVERSAL_ACCESSORY_IDS = [
 'acc_bluelight_glasses',
 'acc_cat_headphones',
 'acc_cooling_patch',
 'acc_duck_clip',
 'acc_champion_crown',
 'acc_jade_mini_horn',
 'acc_coffee_beret',
 'acc_star_monocle',
 'acc_sakura_pin',
 'acc_clover_sprout',
 'acc_sleep_mask',
 'acc_brass_badge',
 'acc_halo_ring',
 'acc_pixel_shades',
 'acc_winter_earmuffs',
 'acc_cat_paw_pin'
] as const;
export type UniversalAccessoryId = (typeof UNIVERSAL_ACCESSORY_IDS)[number];

export const FURNITURE_ERA_THEMES = ['auto', 'garage', 'studio', 'agi'] as const;
export type FurnitureEraTheme = (typeof FURNITURE_ERA_THEMES)[number];

export const VINYL_TRACK_IDS = ['auto', 'daylight_lofi', 'jade_canal', 'midnight_rhodes', 'agi_pulse'] as const;
export type VinylTrackId = (typeof VINYL_TRACK_IDS)[number];

export function normalizeOutfitSeriesId(id: string): OutfitSeriesId | null {
 return normalizeSoulOutfitId(id);
}
export function normalizeAccessoryId(id: string): UniversalAccessoryId | null {
 return normalizeSoulAccessoryId(id);
}
export function normalizeVinylTrackId(id: string): VinylTrackId | null {
 if ((VINYL_TRACK_IDS as readonly string[]).includes(id)) return id as VinylTrackId;
 return WEB_VINYL_ALIAS[id] ?? null;
}

export interface StudioWardrobeState {
 outfits: Record<string, OutfitSeriesId>;
 accessories: Record<string, UniversalAccessoryId | null>;
 furnitureEra: FurnitureEraTheme;
 vinylTrack: VinylTrackId;
}

/** 0.20.0 `wardrobeView()` projection (`wardrobe.ts:74-80`): state plus embedded unlock tables. */
export interface KernelWardrobeView {
 outfits?: Record<string, string>;
 accessories?: Record<string, string | null>;
 furnitureEra?: FurnitureEraTheme;
 vinylTrack?: string;
 unlockedOutfits?: Record<string, readonly string[]>;
 unlockedAccessories?: readonly string[];
}

export interface SpatialSynergyPreview {
 targetSlot: string;
 partnerActorId?: string;
 partnerSlot?: string;
 kind: 'duo_adjacent' | 'white_noise' | 'ergo_focus' | 'thermal';
 bonusPct: number;
 labelZh: string;
 labelEn: string;
}

/** 0.20.0 `SpatialSynergyPreview` (`spatial.ts:6-24`), returned by `GameSession.previewSpatialSynergy`. */
export interface KernelSpatialEffect {
 kind: 'pair' | 'whitenoise' | 'thermal';
 sourceSlot: string;
 partnerId?: string;
 metric: 'efficiency' | 'electricity';
 multiplier: number;
}
export interface KernelSpatialSynergyPreview {
 actorId: string;
 targetSlot: string;
 legal: boolean;
 error?: string;
 active: boolean;
 effects: readonly KernelSpatialEffect[];
 efficiency: number;
 stress: number;
 electricityMultiplier: number;
}

export interface ArenaClashFrame {
 tickMs: number;
 kind: 'charge' | 'clash' | 'skill_cutin' | 'boss_break' | 'settle';
 actorId?: string;
 side?: 'player' | 'foe';
 damageOrScoreDelta?: number;
 badgeZh?: string;
 badgeEn?: string;
}

/** 0.20.0 `ArenaClashFrame` (`arena/clash.ts:3-22`), exposed as `view.arena.clashFrames`. */
export interface KernelClashFrame {
 atMs: number;
 cup: string;
 kind: 'opening' | 'clash' | 'tactic' | 'armorBreak' | 'finish';
 home: number;
 away: number;
 homeDelta: number;
 awayDelta: number;
 stage?: 1 | 2;
 won?: boolean;
 draw?: boolean;
}

export type Ui5WardrobeCommand =
 | {type: 'staff'; action: 'outfit'; character: string; outfit: OutfitSeriesId}
 | {type: 'staff'; action: 'accessory'; character: string; accessory: UniversalAccessoryId | null}
 | {type: 'office'; action: 'decorTheme'; era: FurnitureEraTheme; vinylTrack: VinylTrackId};

export interface Ui5ExtendedCampaignView {
 wardrobe?: KernelWardrobeView;
}

export interface Ui5ExtendedGameView extends GameView {
 wardrobe?: KernelWardrobeView;
 unlockedOutfits?: Record<string, readonly string[]>;
 unlockedAccessories?: readonly string[];
 previewSpatialSynergy?: (actorId: string, targetSlot: string) => SpatialSynergyPreview[];
 arenaReport?: {
  clashFrames?: readonly ArenaClashFrame[];
 };
}

export interface AccessoryMeta {
 id: UniversalAccessoryId;
 anchor: 'headTop' | 'faceCenter' | 'propHand';
 nameZh: string;
 nameEn: string;
 unlockHintZh: string;
 unlockHintEn: string;
 flavorZh: string;
 flavorEn: string;
}

export interface OutfitSeriesMeta {
 nameZh: string;
 nameEn: string;
 hintZh: string;
 hintEn: string;
 flavorZh: string;
 flavorEn: string;
}

const OUTFIT_HINTS: Readonly<Record<OutfitSeriesId, readonly [string, string]>> = {
 base: ['初始默认解锁', 'Unlocked by default'],
 academy: ['学院五人组专属：Claude · Qwen · GLM · Gemini · Grok', 'Academy five: Claude, Qwen, GLM, Gemini, Grok'],
 astra_dragon: ['GPT 专属 · 龙庭正式礼装', 'GPT exclusive · Dragon Court regalia'],
 astra_star: ['GPT 专属 · 日常星结常服', 'GPT exclusive · everyday star knot'],
 career_pro: ['研发该伙伴任一进阶版本后解锁', 'Research any advanced version of this teammate'],
 career_agi: ['第 4 章起，且已研发该伙伴进阶版本', 'Chapter 4+ with an advanced version researched'],
 season_spring: ['经历第一个春季后解锁', 'Live through the first spring'],
 season_summer: ['经历第一个夏季后解锁', 'Live through the first summer'],
 season_autumn: ['经历第一个秋季后解锁', 'Live through the first autumn'],
 season_winter: ['经历第一个冬季后解锁', 'Live through the first winter']
};

export const OUTFIT_SERIES_META: Readonly<Record<OutfitSeriesId, OutfitSeriesMeta>> = Object.fromEntries(
 OUTFIT_SERIES_IDS.map(id => {
  const f = UI5_WARDROBE_FLAVOR.outfits[id];
  const [hintZh, hintEn] = OUTFIT_HINTS[id];
  return [id, {nameZh: f.nameZh, nameEn: f.nameEn, hintZh, hintEn, flavorZh: f.flavorZh, flavorEn: f.flavorEn}];
 })
) as Record<OutfitSeriesId, OutfitSeriesMeta>;

const ACCESSORY_RULES: Readonly<Record<UniversalAccessoryId, readonly [AccessoryMeta['anchor'], string, string]>> = {
 acc_bluelight_glasses: ['faceCenter', '初始解锁', 'Unlocked at start'],
 acc_cat_headphones: ['headTop', '布置白噪音液冷机架后解锁', 'Set up a white-noise liquid rack'],
 acc_cooling_patch: ['faceCenter', '熬过一次限流，或化解一次事故', 'Survive a rate limit or resolve an incident'],
 acc_duck_clip: ['headTop', '累计排除 400 元隐患', 'Clear ¥400 of hazards in total'],
 acc_champion_crown: ['headTop', '捧起任意一座擂台奖杯', 'Win any arena cup'],
 acc_jade_mini_horn: ['headTop', '与 Astra 聊过龙角，或任一伙伴成为挚友', 'Chat about Astra’s horns or make a best friend'],
 acc_coffee_beret: ['headTop', '累计举办 5 次茶会或聚餐', 'Host 5 teas or meals'],
 acc_star_monocle: ['faceCenter', '在算力城答辩中胜出', 'Win a Compute City hearing'],
 acc_sakura_pin: ['headTop', '第一个春天，初始解锁', 'First spring, unlocked at start'],
 acc_clover_sprout: ['headTop', '任一伙伴好感达到熟络', 'Grow close to any teammate'],
 acc_sleep_mask: ['headTop', '经历一次夜班加班', 'Work one night shift'],
 acc_brass_badge: ['propHand', '以 90 分以上交付一份审计接手项目', 'Deliver an audited legacy job at 90+'],
 acc_halo_ring: ['headTop', '整章零事故', 'Finish a chapter with zero incidents'],
 acc_pixel_shades: ['faceCenter', '本地部署伙伴获得 2 点以上成长', 'A local-deploy teammate gains 2+ growth'],
 acc_winter_earmuffs: ['headTop', '经历第一个冬天', 'Live through the first winter'],
 acc_cat_paw_pin: ['propHand', '任一伙伴好感达到亲密', 'Become dear friends with any teammate']
};

export const UNIVERSAL_ACCESSORY_META: readonly AccessoryMeta[] = UNIVERSAL_ACCESSORY_IDS.map(id => {
 const f = UI5_WARDROBE_FLAVOR.accessories[id];
 const [anchor, unlockHintZh, unlockHintEn] = ACCESSORY_RULES[id];
 return {id, anchor, nameZh: f.nameZh, nameEn: f.nameEn, unlockHintZh, unlockHintEn, flavorZh: f.flavorZh, flavorEn: f.flavorEn};
});

/** Academy wardrobe set verified by both the 0.20.0 kernel (`wardrobe.ts:6`) and the art tree rigs. */
export const SHIPPED_ACADEMY_ACTORS: ReadonlySet<string> = new Set(['claude', 'qwen', 'glm', 'gemini', 'grok']);

/**
 * Pure, deterministic session-memory overlay used ONLY when running on a pre-merge 0.19.1 kernel
 * that does not yet persist the wardrobe. Zero RNG, zero persistence side effects.
 */
interface SessionOverlayStore {
 revision: number;
 bySession: Map<string, StudioWardrobeState>;
}

const overlayStore: SessionOverlayStore = {
 revision: 0,
 bySession: new Map()
};

const listeners = new Set<() => void>();

function notifyOverlayChanged(): void {
 overlayStore.revision += 1;
 for (const fn of listeners) fn();
}

export function subscribeUi5Wardrobe(listener: () => void): () => void {
 listeners.add(listener);
 return () => {
  listeners.delete(listener);
 };
}

export function useUi5WardrobeRevision(): number {
 const [rev, setRev] = useState(overlayStore.revision);
 useEffect(() => subscribeUi5Wardrobe(() => setRev(overlayStore.revision)), []);
 return rev;
}

export function resetUi5WardrobeOverlayForTest(): void {
 overlayStore.bySession.clear();
 notifyOverlayChanged();
}

function sessionKeyForView(view: GameView): string {
 const seed = (view as unknown as {seed?: number}).seed ?? 0;
 const runs = (view as unknown as {runs?: number}).runs ?? 0;
 return `${seed}:${runs}`;
}

function ensureOverlayForView(view: GameView): StudioWardrobeState {
 const key = sessionKeyForView(view);
 let entry = overlayStore.bySession.get(key);
 if (!entry) {
  entry = {
   outfits: {},
   accessories: {},
   furnitureEra: 'auto',
   vinylTrack: 'auto'
  };
  overlayStore.bySession.set(key, entry);
 }
 return entry;
}

/** C-5: 0.20.0 puts the wardrobe projection on the view; older drafts nested it in `campaign`. */
export function readKernelWardrobe(view: GameView | null | undefined): KernelWardrobeView | null {
 if (!view) return null;
 const root = (view as Ui5ExtendedGameView).wardrobe;
 if (root && typeof root === 'object') return root;
 const camp = view.campaign as unknown as Ui5ExtendedCampaignView | undefined;
 return camp?.wardrobe && typeof camp.wardrobe === 'object' ? camp.wardrobe : null;
}

export function hasNativeUi5WardrobeKernel(view: GameView | null | undefined): boolean {
 return readKernelWardrobe(view) !== null;
}

function kernelUnlockedOutfits(view: GameView, characterId: string): OutfitSeriesId[] | null {
 const list = readKernelWardrobe(view)?.unlockedOutfits?.[characterId] ?? (view as Ui5ExtendedGameView).unlockedOutfits?.[characterId];
 if (!list) return null;
 return list.flatMap(id => {
  const n = normalizeOutfitSeriesId(id);
  return n ? [n] : [];
 });
}

function kernelUnlockedAccessories(view: GameView): UniversalAccessoryId[] | null {
 const list = readKernelWardrobe(view)?.unlockedAccessories ?? (view as Ui5ExtendedGameView).unlockedAccessories;
 if (!list) return null;
 return list.flatMap(id => {
  const n = normalizeAccessoryId(id);
  return n ? [n] : [];
 });
}

export function extractEarnedTrophies(view: GameView): {
 earnedCups: Cup[];
 hasAurora: boolean;
 hasIronBasin: boolean;
} {
 const raw = new Set<string>([
  ...(view.campaign?.career?.gallery.trophies ?? []),
  ...(view.arena?.prizes ?? [])
 ]);
 const allCups: readonly Cup[] = ['bridge', 'tron', 'soccer', 'tactics', 'boss'];
 return {
  earnedCups: allCups.filter(c => raw.has(c)),
  hasAurora: raw.has('aurora'),
  hasIronBasin: raw.has('iron_basin')
 };
}

function hasAdvancedVersion(view: GameView, characterId: string): boolean {
 const actor = view.actors.find(a => a.id === characterId);
 if (actor && isFlagshipVersion(characterId, actor.version)) return true;
 return Boolean(view.campaign?.unlocked?.some(ver => isFlagshipVersion(characterId, ver)));
}

/** Season `n` is "experienced" once the run reaches slot `n * 112` (`wardrobe.ts:17-21`). */
function experiencedSeason(view: GameView, season: number): boolean {
 return view.absoluteSlot >= season * 112;
}

export function isOutfitUnlocked(view: GameView, characterId: string, series: OutfitSeriesId): boolean {
 const kernelList = kernelUnlockedOutfits(view, characterId);
 if (kernelList) return kernelList.includes(series);
 switch (series) {
  case 'base':
   return true;
  case 'academy':
   return SHIPPED_ACADEMY_ACTORS.has(characterId);
  case 'astra_dragon':
  case 'astra_star':
   return characterId === 'gpt';
  case 'career_pro':
   return hasAdvancedVersion(view, characterId);
  case 'career_agi':
   return (view.campaign?.chapter ?? 0) >= 4 && hasAdvancedVersion(view, characterId);
  default: {
   const season = (SEASON_OUTFIT_IDS as readonly string[]).indexOf(series);
   return season >= 0 && experiencedSeason(view, season);
  }
 }
}

export function listAvailableOutfitsForActor(characterId: string): OutfitSeriesId[] {
 const rest: OutfitSeriesId[] = ['career_pro', 'career_agi', ...SEASON_OUTFIT_IDS];
 if (characterId === 'gpt') return ['astra_star', 'astra_dragon', ...rest];
 if (SHIPPED_ACADEMY_ACTORS.has(characterId)) return ['base', 'academy', ...rest];
 return ['base', ...rest];
}

export function listUnlockedOutfits(view: GameView, characterId: string): OutfitSeriesId[] {
 return listAvailableOutfitsForActor(characterId).filter(series => isOutfitUnlocked(view, characterId, series));
}

export function isAccessoryUnlocked(view: GameView, accessoryId: UniversalAccessoryId): boolean {
 const kernelList = kernelUnlockedAccessories(view);
 if (kernelList) return kernelList.includes(accessoryId);

 // 0.19.1 fallback, mirrored from `wardrobe.ts:41-72` using the fields the older view exposes.
 const camp = view.campaign;
 const chapter = camp?.chapter ?? 0;
 const items = view.office?.items ?? [];
 const relations = Object.values(camp?.relations ?? {});
 const maxAffinity = relations.reduce((m, r) => Math.max(m, r?.affinity ?? 0), 0);
 const giftedMap: Record<string, readonly string[]> = view.living?.gifted ?? {};
 const giftedCount = Object.values(giftedMap).reduce((sum, arr) => sum + (arr?.length ?? 0), 0);
 const unlockedDuoCount = view.living?.duos?.filter(d => d.unlocked).length ?? 0;
 const crisesCount = Array.isArray(view.crises) ? view.crises.length : typeof view.crises === 'number' ? view.crises : 0;
 const ledger = (view as unknown as {ledger?: readonly {reason: string; amount: number}[]}).ledger ?? [];
 const trophies = extractEarnedTrophies(view);

 switch (accessoryId) {
  case 'acc_bluelight_glasses':
  case 'acc_sakura_pin':
   return true;
  case 'acc_cat_headphones':
   return (camp?.studio?.whiteNoise?.length ?? 0) > 0 || items.some(i => !!i.slot?.startsWith('server-') && i.kind.includes('liquid'));
  case 'acc_cooling_patch':
   return crisesCount > 0 || ledger.some(r => r.reason.startsWith('event:rate-limit:') && r.amount < 0);
  case 'acc_duck_clip':
   return ledger.reduce((v, r) => (r.reason.startsWith('hazard:') ? v + r.amount : v), 0) >= 400;
  case 'acc_champion_crown':
   return trophies.earnedCups.length > 0;
  case 'acc_jade_mini_horn':
   return Boolean(camp?.duty?.dragonChat) || maxAffinity >= 80;
  case 'acc_coffee_beret':
   return ledger.filter(r => /^campaign:(meal|tea):/.test(r.reason)).length >= 5 || giftedCount + unlockedDuoCount >= 5;
  case 'acc_star_monocle':
   return view.reputation >= 30;
  case 'acc_clover_sprout':
   return maxAffinity >= 45;
  case 'acc_sleep_mask':
   return (view.overtime?.length ?? 0) > 0;
  case 'acc_brass_badge':
   return view.jobs.some(
    j => j.status === 'delivered' && ((j as unknown as {quality?: number}).quality ?? 0) >= 90 && j.handover?.kind === 'legacy'
   );
  case 'acc_halo_ring':
   return chapter >= 2 && (camp?.incidents?.length ?? 0) === 0;
  case 'acc_pixel_shades':
   return chapter >= 1;
  case 'acc_winter_earmuffs':
   return experiencedSeason(view, 3);
  case 'acc_cat_paw_pin':
   return maxAffinity >= 60;
  default:
   return false;
 }
}

export function listUnlockedAccessories(view: GameView): UniversalAccessoryId[] {
 return UNIVERSAL_ACCESSORY_IDS.filter(id => isAccessoryUnlocked(view, id));
}

function normalizeOutfitMap(src: Record<string, string>): Record<string, OutfitSeriesId> {
 const out: Record<string, OutfitSeriesId> = {};
 for (const [k, v] of Object.entries(src)) {
  const n = normalizeOutfitSeriesId(v);
  if (n) out[k] = n;
 }
 return out;
}

function normalizeAccessoryMap(src: Record<string, string | null>): Record<string, UniversalAccessoryId | null> {
 const out: Record<string, UniversalAccessoryId | null> = {};
 for (const [k, v] of Object.entries(src)) out[k] = v === null ? null : normalizeAccessoryId(v);
 return out;
}

export function readEffectiveWardrobe(view: GameView): StudioWardrobeState {
 const kernel = readKernelWardrobe(view);
 if (kernel) {
  return {
   outfits: normalizeOutfitMap(kernel.outfits ?? {}),
   accessories: normalizeAccessoryMap(kernel.accessories ?? {}),
   furnitureEra: kernel.furnitureEra ?? 'auto',
   vinylTrack: normalizeVinylTrackId(kernel.vinylTrack ?? 'auto') ?? 'auto'
  };
 }

 const overlay = ensureOverlayForView(view);
 const outfits: Record<string, OutfitSeriesId> = {...overlay.outfits};
 const duty = view.campaign?.duty;
 if (duty) {
  if (overlay.outfits.gpt === undefined) outfits.gpt = duty.dragon ? 'astra_dragon' : 'astra_star';
  for (const id of duty.academy ?? []) {
   if (overlay.outfits[id] === undefined) outfits[id] = 'academy';
  }
 }
 return {
  outfits,
  accessories: {...overlay.accessories},
  furnitureEra: overlay.furnitureEra,
  vinylTrack: overlay.vinylTrack
 };
}

export function resolveActorOutfitSeries(view: GameView, characterId: string): OutfitSeriesId {
 const wardrobe = readEffectiveWardrobe(view);
 const chosen = wardrobe.outfits[characterId];
 if (chosen && isOutfitUnlocked(view, characterId, chosen)) return chosen;
 const duty = view.campaign?.duty;
 if (characterId === 'gpt' && duty) return duty.dragon ? 'astra_dragon' : 'astra_star';
 if (duty?.academy?.includes(characterId)) return 'academy';
 return 'base';
}

export function resolveActorAccessory(view: GameView, characterId: string): UniversalAccessoryId | null {
 const wardrobe = readEffectiveWardrobe(view);
 const acc = wardrobe.accessories[characterId] ?? null;
 if (acc && isAccessoryUnlocked(view, acc)) return acc;
 return null;
}

export function resolveEffectiveFurnitureEra(view: GameView): 'garage' | 'studio' | 'agi' {
 const wardrobe = readEffectiveWardrobe(view);
 if (wardrobe.furnitureEra !== 'auto') return wardrobe.furnitureEra;
 const chapter = view.campaign?.chapter ?? 0;
 if (chapter >= 4) return 'agi';
 if (chapter >= 2) return 'studio';
 return 'garage';
}

export function resolveEffectiveVinylTrack(view: GameView): VinylTrackId {
 return readEffectiveWardrobe(view).vinylTrack;
}

export async function dispatchWardrobeOutfit(
 view: GameView,
 send: (cmd: Command) => Promise<boolean>,
 character: string,
 outfit: string,
 options?: {skipLegacySync?: boolean}
): Promise<boolean> {
 const series = normalizeOutfitSeriesId(outfit);
 if (!series || !isOutfitUnlocked(view, character, series)) return false;

 if (hasNativeUi5WardrobeKernel(view)) {
  const cmd: Ui5WardrobeCommand = {type: 'staff', action: 'outfit', character, outfit: series};
  return send(cmd as unknown as Command);
 }

 const overlay = ensureOverlayForView(view);
 overlay.outfits[character] = series;
 notifyOverlayChanged();

 if (!options?.skipLegacySync && view.campaign?.duty) {
  const duty = view.campaign.duty;
  if (character === 'gpt' && (series === 'astra_dragon' || series === 'astra_star')) {
   const wantDragon = series === 'astra_dragon';
   if (Boolean(duty.dragon) !== wantDragon) {
    await send({type: 'staff', action: 'appearance', enabled: wantDragon});
   }
  } else if (SHIPPED_ACADEMY_ACTORS.has(character) && (series === 'academy' || series === 'base')) {
   const wantAcademy = series === 'academy';
   const hasAcademy = Boolean(duty.academy?.includes(character));
   if (hasAcademy !== wantAcademy) {
    await send({type: 'staff', action: 'academy', character, enabled: wantAcademy});
   }
  }
 }
 return true;
}

export async function dispatchWardrobeAccessory(
 view: GameView,
 send: (cmd: Command) => Promise<boolean>,
 character: string,
 accessory: string | null
): Promise<boolean> {
 const acc = accessory === null ? null : normalizeAccessoryId(accessory);
 if (accessory !== null && (!acc || !isAccessoryUnlocked(view, acc))) return false;

 if (hasNativeUi5WardrobeKernel(view)) {
  const cmd: Ui5WardrobeCommand = {type: 'staff', action: 'accessory', character, accessory: acc};
  return send(cmd as unknown as Command);
 }

 const overlay = ensureOverlayForView(view);
 overlay.accessories[character] = acc;
 notifyOverlayChanged();
 return true;
}

/** C-4: the 0.20.0 parser requires `era` AND `vinylTrack` (`office.ts:112`). Always send both. */
export async function dispatchDecorTheme(
 view: GameView,
 send: (cmd: Command) => Promise<boolean>,
 patch: {era?: FurnitureEraTheme; vinylTrack?: VinylTrackId}
): Promise<boolean> {
 const cur = readEffectiveWardrobe(view);
 const era = patch.era ?? cur.furnitureEra;
 const vinylTrack = (patch.vinylTrack !== undefined ? normalizeVinylTrackId(patch.vinylTrack) : null) ?? cur.vinylTrack;

 if (hasNativeUi5WardrobeKernel(view)) {
  const cmd: Ui5WardrobeCommand = {type: 'office', action: 'decorTheme', era, vinylTrack};
  return send(cmd as unknown as Command);
 }

 const overlay = ensureOverlayForView(view);
 overlay.furnitureEra = era;
 overlay.vinylTrack = vinylTrack;
 notifyOverlayChanged();
 return true;
}

function slotIndexOf(slot: string): number {
 const n = Number(slot.split('-')[1]);
 return Number.isFinite(n) ? n : -1;
}

function areWorkSlotsAdjacent(a: string, b: string): boolean {
 if (!a.startsWith('work-') || !b.startsWith('work-')) return false;
 const ia = slotIndexOf(a);
 const ib = slotIndexOf(b);
 if (ia < 1 || ib < 1) return false;
 return Math.floor((ia - 1) / 4) === Math.floor((ib - 1) / 4) && Math.abs(ia - ib) === 1;
}

/** C-7: kernel multiplier → integer percent, kernel effect kind → web pill kind. */
export function adaptKernelSynergy(p: KernelSpatialSynergyPreview): SpatialSynergyPreview[] {
 if (!p.legal) return [];
 return p.effects.map(e => {
  const kind: SpatialSynergyPreview['kind'] =
   e.kind === 'pair' ? 'duo_adjacent' : e.kind === 'whitenoise' ? 'white_noise' : 'thermal';
  const bonusPct = Math.round(Math.abs(e.multiplier - 1) * 100);
  const sign = kind === 'thermal' ? '-' : '+';
  const [zh, en] =
   kind === 'duo_adjacent'
    ? ['邻座协同', 'Adjacent Pair']
    : kind === 'white_noise'
      ? ['白噪音专注', 'White-Noise Focus']
      : ['液冷节电', 'Liquid Cooling'];
  return {
   targetSlot: p.targetSlot,
   ...(e.partnerId ? {partnerActorId: e.partnerId} : {}),
   partnerSlot: e.sourceSlot,
   kind,
   bonusPct,
   labelZh: `${zh} ${sign}${bonusPct}%`,
   labelEn: `${en} ${sign}${bonusPct}%`
  };
 });
}

function isKernelSynergyPreview(raw: unknown): raw is KernelSpatialSynergyPreview {
 return (
  !!raw &&
  typeof raw === 'object' &&
  typeof (raw as {legal?: unknown}).legal === 'boolean' &&
  Array.isArray((raw as {effects?: unknown}).effects)
 );
}

/** Calls `session.previewSpatialSynergy(actorId, slot)` when the 0.20.0 session provides it. */
export function previewKernelSynergy(kernel: unknown, actorId: string, targetSlot: string): SpatialSynergyPreview[] | null {
 if (!kernel || typeof kernel !== 'object') return null;
 const fn = (kernel as {previewSpatialSynergy?: unknown}).previewSpatialSynergy;
 if (typeof fn !== 'function') return null;
 try {
  const raw: unknown = fn.call(kernel, actorId, targetSlot);
  return isKernelSynergyPreview(raw) ? adaptKernelSynergy(raw) : null;
 } catch {
  return null;
 }
}

export function previewDeskSpatialSynergy(
 view: GameView,
 actorId: string,
 targetSlot: string,
 candidatePartnerIds?: readonly string[],
 kernel?: unknown
): SpatialSynergyPreview[] {
 const fromKernel = previewKernelSynergy(kernel, actorId, targetSlot);
 if (fromKernel) return fromKernel;
 const ext = view as Ui5ExtendedGameView;
 if (typeof ext.previewSpatialSynergy === 'function') {
  return ext.previewSpatialSynergy(actorId, targetSlot);
 }

 const office = view.office;
 if (!office || !targetSlot.startsWith('work-')) return [];
 const targetItem = office.items.find(i => i.slot === targetSlot);
 if (!targetItem) return [];

 const out: SpatialSynergyPreview[] = [];
 const unlockedDuos = new Set((view.living?.duos ?? []).filter(d => d.unlocked).map(d => d.id));
 const reservations = office.reservations ?? {};

 // 1. Adjacent workstation teammate / duo synergy (+5% or +8% for unlocked Duo)
 for (const [otherId, res] of Object.entries(reservations)) {
  if (otherId === actorId) continue;
  const otherItem = office.items.find(i => i.id === res.item);
  if (!otherItem?.slot || !areWorkSlotsAdjacent(targetSlot, otherItem.slot)) continue;
  const pairKey = [actorId, otherId].sort().join('-');
  const isDuo = unlockedDuos.has(pairKey);
  const highDesk = ['dual-coder', 'ergo-creative', 'focus-pod'].includes(targetItem.kind);
  const sameTeam = !candidatePartnerIds || candidatePartnerIds.includes(otherId);
  if (isDuo || highDesk || sameTeam) {
   const bonusPct = isDuo ? 8 : 5;
   out.push({
    targetSlot,
    partnerActorId: otherId,
    partnerSlot: otherItem.slot,
    kind: 'duo_adjacent',
    bonusPct,
    labelZh: isDuo ? `默契邻座协同 +${bonusPct}%` : `双人邻座协同 +${bonusPct}%`,
    labelEn: isDuo ? `Duo Adjacent +${bonusPct}%` : `Adjacent Pair +${bonusPct}%`
   });
  }
 }

 // 2. White-noise liquid server / acoustic edge bonus (+8%)
 const idx = slotIndexOf(targetSlot);
 if (idx > 0 && idx % 4 === 0) {
  const serverSlot = idx <= 8 ? 'server-1' : 'server-2';
  const serverItem = office.items.find(i => i.slot === serverSlot);
  const whiteNoiseIds = view.campaign?.studio?.whiteNoise ?? [];
  const isWhiteNoiseServer =
   serverItem &&
   serverItem.kind !== 'gpu-rack' &&
   (whiteNoiseIds.includes(serverItem.id) || serverItem.kind.includes('liquid'));
  if (isWhiteNoiseServer || (serverItem && actorId === 'glm')) {
   out.push({
    targetSlot,
    partnerSlot: serverSlot,
    kind: 'white_noise',
    bonusPct: 8,
    labelZh: '液冷白噪音专注场 +8%',
    labelEn: 'White-Noise Focus +8%'
   });
  }
 }

 // 3. High-tier workstation ergonomic focus (+6%)
 if (['dual-coder', 'ergo-creative', 'focus-pod'].includes(targetItem.kind)) {
  out.push({
   targetSlot,
   kind: 'ergo_focus',
   bonusPct: 6,
   labelZh: '高阶人体工学加成 +6%',
   labelEn: 'Ergo Workstation +6%'
  });
 }

 return out;
}

const CLASH_KIND: Readonly<Record<KernelClashFrame['kind'], ArenaClashFrame['kind']>> = {
 opening: 'charge',
 clash: 'clash',
 tactic: 'skill_cutin',
 armorBreak: 'boss_break',
 finish: 'settle'
};

/** C-8: lossless kernel replay frame → animation frame (same 0..4600 ms timeline). */
export function adaptClashFrame(f: KernelClashFrame, leadActorId?: string): ArenaClashFrame {
 const delta = f.homeDelta !== 0 ? f.homeDelta : -f.awayDelta;
 const kind = CLASH_KIND[f.kind];
 const side: 'player' | 'foe' = f.kind === 'finish' ? (f.won ? 'player' : 'foe') : delta >= 0 ? 'player' : 'foe';
 const [badgeZh, badgeEn] =
  kind === 'charge'
   ? ['果冻蓄力冲锋', 'Jelly Charge!']
   : kind === 'clash'
     ? ['正面激突！', 'Direct Clash!']
     : kind === 'skill_cutin'
       ? ['锦囊必杀发动', 'Tactic Cut-In!']
       : kind === 'boss_break'
         ? ['发条首领 · 二阶破甲！', 'Clockwork Boss · Armor Break!']
         : f.won
           ? ['胜局定格', 'Victory!']
           : ['终局结算', 'Final Whistle'];
 return {
  tickMs: f.atMs,
  kind,
  side,
  ...(leadActorId && side === 'player' ? {actorId: leadActorId} : {}),
  ...(delta !== 0 ? {damageOrScoreDelta: Math.abs(delta)} : {}),
  badgeZh,
  badgeEn
 };
}

/** Reads `view.arena.clashFrames` (0.20.0) when they belong to the replay being shown. */
export function adaptKernelClashFrames(view: GameView, matchId?: string, leadActorId?: string): ArenaClashFrame[] | null {
 const arena = (view as unknown as {
  arena?: {clashFrames?: readonly KernelClashFrame[]; history?: readonly {match?: {id?: string}}[]} | null;
 }).arena;
 const frames = arena?.clashFrames;
 if (!frames?.length) return null;
 const last = arena?.history?.at(-1);
 if (matchId && last?.match?.id && last.match.id !== matchId) return null;
 return frames.map(f => adaptClashFrame(f, leadActorId));
}

/** C-6: kernel reasons are `{code, zh, en}` objects; legacy reasons are strings. */
export function resolveDisabledReasonText(raw: unknown, english = false): string | null {
 if (typeof raw === 'string') return raw.trim().length > 0 ? raw.trim() : null;
 if (raw && typeof raw === 'object') {
  const r = raw as {zh?: unknown; en?: unknown};
  const text = english ? (r.en ?? r.zh) : (r.zh ?? r.en);
  if (typeof text === 'string' && text.trim().length > 0) return text.trim();
 }
 return null;
}

export function extractDisabledReason(
 item: {disabledReason?: unknown; reason?: unknown} | null | undefined,
 english = false
): string | null {
 if (!item) return null;
 return resolveDisabledReasonText(item.disabledReason, english) ?? resolveDisabledReasonText(item.reason, english);
}
