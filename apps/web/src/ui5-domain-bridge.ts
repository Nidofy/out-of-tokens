import {useEffect, useState} from 'preact/hooks';
import type {Command, Cup} from 'oot-core';
import type {GameView} from 'oot-platform';
import {isFlagshipVersion} from './art/portrait-resolver.js';

export const OUTFIT_SERIES_IDS = [
 'base',
 'academy',
 'dragon',
 'flagship',
 'agi',
 'seasonal'
] as const;
export type OutfitSeriesId = (typeof OUTFIT_SERIES_IDS)[number];

export const UNIVERSAL_ACCESSORY_IDS = [
 'acc-brass_glasses',
 'acc-pixel_shades',
 'acc-cat_headset',
 'acc-beret_artist',
 'acc-academic_cap',
 'acc-sleep_mask',
 'acc-sprout_clip',
 'acc-crown_mini',
 'acc-star_hairpin',
 'acc-bandaid_nose',
 'acc-coffee_mug',
 'acc-boba_tea',
 'acc-fountain_pen',
 'acc-mech_keeb',
 'acc-rubber_duck',
 'acc-cat_paw_fan'
] as const;
export type UniversalAccessoryId = (typeof UNIVERSAL_ACCESSORY_IDS)[number];

export const FURNITURE_ERA_THEMES = ['auto', 'garage', 'studio', 'agi'] as const;
export type FurnitureEraTheme = (typeof FURNITURE_ERA_THEMES)[number];

export const VINYL_TRACK_IDS = [
 'auto',
 'morning_brew',
 'jade_canal',
 'midnight_compile',
 'crisis_429'
] as const;
export type VinylTrackId = (typeof VINYL_TRACK_IDS)[number];

export interface StudioWardrobeState {
 outfits: Record<string, OutfitSeriesId>;
 accessories: Record<string, UniversalAccessoryId | null>;
 furnitureEra: FurnitureEraTheme;
 vinylTrack: VinylTrackId;
}

export interface SpatialSynergyPreview {
 targetSlot: string;
 partnerActorId?: string;
 partnerSlot?: string;
 kind: 'duo_adjacent' | 'white_noise' | 'ergo_focus';
 bonusPct: number;
 labelZh: string;
 labelEn: string;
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

export type Ui5WardrobeCommand =
 | {type: 'staff'; action: 'outfit'; character: string; outfit: OutfitSeriesId}
 | {type: 'staff'; action: 'accessory'; character: string; accessory: UniversalAccessoryId | null}
 | {
    type: 'office';
    action: 'decorTheme';
    era?: FurnitureEraTheme;
    vinylTrack?: VinylTrackId;
   };

export interface Ui5ExtendedCampaignView {
 wardrobe?: StudioWardrobeState;
}

export interface Ui5ExtendedGameView extends GameView {
 unlockedOutfits?: Record<string, readonly OutfitSeriesId[]>;
 unlockedAccessories?: readonly UniversalAccessoryId[];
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
}

export const OUTFIT_SERIES_META: Readonly<
 Record<OutfitSeriesId, {nameZh: string; nameEn: string; hintZh: string; hintEn: string}>
> = {
 base: {
  nameZh: '标准常服',
  nameEn: 'Standard',
  hintZh: '初始默认解锁',
  hintEn: 'Unlocked by default'
 },
 academy: {
  nameZh: '幻想学院',
  nameEn: 'Academy',
  hintZh: '第 2 章开放或生涯图鉴解锁',
  hintEn: 'Unlocks at Ch. 2 or Career Gallery'
 },
 dragon: {
  nameZh: '白玉龙角',
  nameEn: 'Jade Horns',
  hintZh: 'GPT 专属双形态常驻切换',
  hintEn: 'GPT exclusive dual-form look'
 },
 flagship: {
  nameZh: '首席风衣',
  nameEn: 'Flagship Coat',
  hintZh: '研发解锁该角色进阶旗舰版本后开放',
  hintEn: 'Research this teammate’s flagship model version'
 },
 agi: {
  nameZh: 'AGI 研究礼装',
  nameEn: 'AGI Lab Coat',
  hintZh: '推进至第 4 章或该伙伴好感度 ≥ 80 解锁',
  hintEn: 'Reach Ch. 4 or Affinity ≥ 80'
 },
 seasonal: {
  nameZh: '假日茶会装',
  nameEn: 'Tea Party',
  hintZh: '举办过下午茶会或好感度 ≥ 45 解锁',
  hintEn: 'Host an afternoon tea or reach Affinity ≥ 45'
 }
};

export const UNIVERSAL_ACCESSORY_META: readonly AccessoryMeta[] = [
 {
  id: 'acc-brass_glasses',
  anchor: 'faceCenter',
  nameZh: '黄铜圆框镜',
  nameEn: 'Brass Glasses',
  unlockHintZh: '初始解锁',
  unlockHintEn: 'Unlocked at start'
 },
 {
  id: 'acc-pixel_shades',
  anchor: 'faceCenter',
  nameZh: '8-Bit 墨镜',
  nameEn: '8-Bit Shades',
  unlockHintZh: '初始解锁',
  unlockHintEn: 'Unlocked at start'
 },
 {
  id: 'acc-cat_headset',
  anchor: 'headTop',
  nameZh: '猫耳降噪耳机',
  nameEn: 'Cat Headset',
  unlockHintZh: '初始解锁',
  unlockHintEn: 'Unlocked at start'
 },
 {
  id: 'acc-beret_artist',
  anchor: 'headTop',
  nameZh: '焦糖画师贝雷帽',
  nameEn: 'Artist Beret',
  unlockHintZh: '完成任意设计/媒体委托或第 1 章解锁',
  unlockHintEn: 'Reach Ch. 1 or complete a design/media job'
 },
 {
  id: 'acc-academic_cap',
  anchor: 'headTop',
  nameZh: '流苏学士方帽',
  nameEn: 'Scholar Cap',
  unlockHintZh: '累计研发点 ≥ 10 RP 或解锁任意新版本',
  unlockHintEn: 'Reach 10 RP or research any model version'
 },
 {
  id: 'acc-sleep_mask',
  anchor: 'headTop',
  nameZh: '薄荷青蛙眼罩',
  nameEn: 'Frog Sleep Mask',
  unlockHintZh: '经历过夜间加班或安放午睡舱后解锁',
  unlockHintEn: 'Trigger overtime or place a sofa/nap pod'
 },
 {
  id: 'acc-sprout_clip',
  anchor: 'headTop',
  nameZh: '发芽灵感小草夹',
  nameEn: 'Sprout Clip',
  unlockHintZh: '初始解锁',
  unlockHintEn: 'Unlocked at start'
 },
 {
  id: 'acc-crown_mini',
  anchor: 'headTop',
  nameZh: '擂台迷你金冠',
  nameEn: 'Arena Mini Crown',
  unlockHintZh: '捧起任意一座喵喵擂台奖杯后解锁',
  unlockHintEn: 'Win any Meow Arena trophy cup'
 },
 {
  id: 'acc-star_hairpin',
  anchor: 'headTop',
  nameZh: '双星珐琅发卡',
  nameEn: 'Twin-Star Pin',
  unlockHintZh: '任意伙伴好感度 ≥ 30 解锁',
  unlockHintEn: 'Reach Affinity ≥ 30 with any teammate'
 },
 {
  id: 'acc-bandaid_nose',
  anchor: 'faceCenter',
  nameZh: '热血鼻梁创可贴',
  nameEn: 'Nose Band-Aid',
  unlockHintZh: '化解过 1 次线上故障或进入第 1 章',
  unlockHintEn: 'Resolve an incident or reach Ch. 1'
 },
 {
  id: 'acc-coffee_mug',
  anchor: 'propHand',
  nameZh: '手冲浓缩马克杯',
  nameEn: 'Espresso Mug',
  unlockHintZh: '初始解锁',
  unlockHintEn: 'Unlocked at start'
 },
 {
  id: 'acc-boba_tea',
  anchor: 'propHand',
  nameZh: '黑糖珍珠奶茶',
  nameEn: 'Brown-Sugar Boba',
  unlockHintZh: '举办茶会或赠送任意礼物后解锁',
  unlockHintEn: 'Host tea or send any gift'
 },
 {
  id: 'acc-fountain_pen',
  anchor: 'propHand',
  nameZh: '胡桃木金尖钢笔',
  nameEn: 'Walnut Fountain Pen',
  unlockHintZh: '完成 1 份高质量交付或声望 ≥ 15',
  unlockHintEn: 'Deliver a high-quality job or reach Rep ≥ 15'
 },
 {
  id: 'acc-mech_keeb',
  anchor: 'propHand',
  nameZh: '65% 客制化键盘',
  nameEn: '65% Custom Keeb',
  unlockHintZh: '拥有双屏工作站或推进至第 2 章',
  unlockHintEn: 'Place a dual-coder desk or reach Ch. 2'
 },
 {
  id: 'acc-rubber_duck',
  anchor: 'headTop',
  nameZh: 'Debug 小黄鸭',
  nameEn: 'Debug Rubber Duck',
  unlockHintZh: '初始解锁',
  unlockHintEn: 'Unlocked at start'
 },
 {
  id: 'acc-cat_paw_fan',
  anchor: 'propHand',
  nameZh: '猫爪便携小风扇',
  nameEn: 'Cat-Paw Mini Fan',
  unlockHintZh: '摆放猫爬架或招募满 5 位伙伴',
  unlockHintEn: 'Place a cat tree or recruit 5 teammates'
 }
];

export const SHIPPED_ACADEMY_ACTORS: ReadonlySet<string> = new Set([
 'claude',
 'gemini',
 'glm',
 'qwen',
 'seedance'
]);

/**
 * Pure, deterministic session-memory overlay used ONLY when running on a pre-merge 0.19.1 kernel
 * that does not yet persist `view.campaign.wardrobe`. Zero RNG, zero persistence side effects.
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

export function hasNativeUi5WardrobeKernel(view: GameView | null | undefined): boolean {
 if (!view?.campaign) return false;
 const camp = view.campaign as unknown as Ui5ExtendedCampaignView;
 return typeof camp.wardrobe === 'object' && camp.wardrobe !== null;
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

export function isOutfitUnlocked(
 view: GameView,
 characterId: string,
 series: OutfitSeriesId
): boolean {
 const ext = view as Ui5ExtendedGameView;
 const kernelList = ext.unlockedOutfits?.[characterId];
 if (kernelList) return kernelList.includes(series);

 if (series === 'base') return true;
 if (series === 'dragon') return characterId === 'gpt';

 const camp = view.campaign;
 const chapter = camp?.chapter ?? 0;
 const rel = camp?.relations?.[characterId];
 const affinity = rel?.affinity ?? 0;
 const actor = view.actors.find(a => a.id === characterId);

 if (series === 'academy') {
  return (
   Boolean(view.career) ||
   chapter >= 2 ||
   Boolean(camp?.duty?.academy?.includes(characterId))
  );
 }
 if (series === 'flagship') {
  if (actor && isFlagshipVersion(characterId, actor.version)) return true;
  return Boolean(camp?.unlocked?.some(ver => isFlagshipVersion(characterId, ver)));
 }
 if (series === 'agi') {
  return chapter >= 4 || affinity >= 80 || Boolean(camp?.finale?.ending);
 }
 if (series === 'seasonal') {
  const hasDuoUnlocked = Boolean(
   view.living?.duos?.some(d => d.unlocked && d.actors.includes(characterId))
  );
  const hasGifted = Boolean((view.living?.gifted?.[characterId]?.length ?? 0) > 0);
  return affinity >= 45 || hasDuoUnlocked || hasGifted || chapter >= 3;
 }
 return false;
}

export function listUnlockedOutfits(view: GameView, characterId: string): OutfitSeriesId[] {
 const candidates: readonly OutfitSeriesId[] =
  characterId === 'gpt'
   ? ['base', 'dragon', 'flagship', 'agi', 'seasonal']
   : ['base', 'academy', 'flagship', 'agi', 'seasonal'];
 return candidates.filter(series => isOutfitUnlocked(view, characterId, series));
}

export function listAvailableOutfitsForActor(characterId: string): OutfitSeriesId[] {
 return characterId === 'gpt'
  ? ['base', 'dragon', 'flagship', 'agi', 'seasonal']
  : ['base', 'academy', 'flagship', 'agi', 'seasonal'];
}

export function isAccessoryUnlocked(view: GameView, accessoryId: UniversalAccessoryId): boolean {
 const ext = view as Ui5ExtendedGameView;
 if (ext.unlockedAccessories) return ext.unlockedAccessories.includes(accessoryId);

 const starterSet: ReadonlySet<UniversalAccessoryId> = new Set([
  'acc-brass_glasses',
  'acc-pixel_shades',
  'acc-cat_headset',
  'acc-sprout_clip',
  'acc-coffee_mug',
  'acc-rubber_duck'
 ]);
 if (starterSet.has(accessoryId)) return true;

 const camp = view.campaign;
 const chapter = camp?.chapter ?? 0;
 const items = view.office?.items ?? [];
 const relations = Object.values(camp?.relations ?? {});
 const maxAffinity = relations.reduce((m, r) => Math.max(m, r?.affinity ?? 0), 0);
 const giftedMap: Record<string, readonly string[]> = view.living?.gifted ?? {};
 const giftedCount = Object.values(giftedMap).reduce((sum, arr) => sum + (arr?.length ?? 0), 0);
 const unlockedDuoCount = view.living?.duos?.filter(d => d.unlocked).length ?? 0;
 const crisesCount = Array.isArray(view.crises)
  ? view.crises.length
  : typeof view.crises === 'number'
    ? view.crises
    : 0;
 const trophies = extractEarnedTrophies(view);

 switch (accessoryId) {
  case 'acc-beret_artist':
   return chapter >= 1 || view.jobs.some(j => j.status === 'delivered');
  case 'acc-academic_cap':
   return (camp?.research ?? 0) >= 10 || (camp?.unlocked?.length ?? 0) > view.actors.length;
  case 'acc-sleep_mask':
   return (
    (view.overtime?.length ?? 0) > 0 ||
    items.some(i => i.slot && (i.kind === 'sofa' || i.kind === 'nap-pod')) ||
    chapter >= 1
   );
  case 'acc-crown_mini':
   return trophies.earnedCups.length > 0 || trophies.hasAurora;
  case 'acc-star_hairpin':
   return maxAffinity >= 30 || chapter >= 2;
  case 'acc-bandaid_nose':
   return chapter >= 1 || crisesCount > 0;
  case 'acc-boba_tea':
   return giftedCount > 0 || unlockedDuoCount > 0 || chapter >= 1;
  case 'acc-fountain_pen':
   return view.reputation >= 15 || view.jobs.some(j => j.status === 'delivered');
  case 'acc-mech_keeb':
   return (
    chapter >= 2 ||
    items.some(i => i.slot && (i.kind === 'dual-coder' || i.kind === 'focus-pod'))
   );
  case 'acc-cat_paw_fan':
   return view.actors.length >= 5 || items.some(i => i.slot && i.kind === 'cat-tree');
  default:
   return false;
 }
}

export function listUnlockedAccessories(view: GameView): UniversalAccessoryId[] {
 return UNIVERSAL_ACCESSORY_IDS.filter(id => isAccessoryUnlocked(view, id));
}

export function readEffectiveWardrobe(view: GameView): StudioWardrobeState {
 const camp = view.campaign as unknown as Ui5ExtendedCampaignView | undefined;
 if (camp?.wardrobe) {
  return {
   outfits: {...camp.wardrobe.outfits},
   accessories: {...camp.wardrobe.accessories},
   furnitureEra: camp.wardrobe.furnitureEra ?? 'auto',
   vinylTrack: camp.wardrobe.vinylTrack ?? 'auto'
  };
 }

 const overlay = ensureOverlayForView(view);
 const outfits: Record<string, OutfitSeriesId> = {...overlay.outfits};
 const duty = view.campaign?.duty;
 if (duty) {
  if (outfits.gpt === undefined || outfits.gpt === 'base' || outfits.gpt === 'dragon') {
   if (overlay.outfits.gpt === undefined) {
    outfits.gpt = duty.dragon ? 'dragon' : 'base';
   }
  }
  for (const id of duty.academy ?? []) {
   if (overlay.outfits[id] === undefined) {
    outfits[id] = 'academy';
   }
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
 if (characterId === 'gpt' && view.campaign?.duty?.dragon) return 'dragon';
 if (view.campaign?.duty?.academy?.includes(characterId)) return 'academy';
 return 'base';
}

export function resolveActorAccessory(
 view: GameView,
 characterId: string
): UniversalAccessoryId | null {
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
 outfit: OutfitSeriesId,
 options?: {skipLegacySync?: boolean}
): Promise<boolean> {
 if (!isOutfitUnlocked(view, character, outfit)) return false;

 if (hasNativeUi5WardrobeKernel(view)) {
  const cmd: Ui5WardrobeCommand = {type: 'staff', action: 'outfit', character, outfit};
  return send(cmd as unknown as Command);
 }

 const overlay = ensureOverlayForView(view);
 overlay.outfits[character] = outfit;
 notifyOverlayChanged();

 if (!options?.skipLegacySync && view.campaign?.duty) {
  const duty = view.campaign.duty;
  if (character === 'gpt' && (outfit === 'dragon' || outfit === 'base')) {
   const wantDragon = outfit === 'dragon';
   if (Boolean(duty.dragon) !== wantDragon) {
    await send({type: 'staff', action: 'appearance', enabled: wantDragon});
   }
  } else if (SHIPPED_ACADEMY_ACTORS.has(character) && (outfit === 'academy' || outfit === 'base')) {
   const wantAcademy = outfit === 'academy';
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
 accessory: UniversalAccessoryId | null
): Promise<boolean> {
 if (accessory !== null && !isAccessoryUnlocked(view, accessory)) return false;

 if (hasNativeUi5WardrobeKernel(view)) {
  const cmd: Ui5WardrobeCommand = {type: 'staff', action: 'accessory', character, accessory};
  return send(cmd as unknown as Command);
 }

 const overlay = ensureOverlayForView(view);
 overlay.accessories[character] = accessory;
 notifyOverlayChanged();
 return true;
}

export async function dispatchDecorTheme(
 view: GameView,
 send: (cmd: Command) => Promise<boolean>,
 patch: {era?: FurnitureEraTheme; vinylTrack?: VinylTrackId}
): Promise<boolean> {
 if (hasNativeUi5WardrobeKernel(view)) {
  const cmd: Ui5WardrobeCommand = {
   type: 'office',
   action: 'decorTheme',
   ...(patch.era !== undefined ? {era: patch.era} : {}),
   ...(patch.vinylTrack !== undefined ? {vinylTrack: patch.vinylTrack} : {})
  };
  return send(cmd as unknown as Command);
 }

 const overlay = ensureOverlayForView(view);
 if (patch.era !== undefined) overlay.furnitureEra = patch.era;
 if (patch.vinylTrack !== undefined) overlay.vinylTrack = patch.vinylTrack;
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

export function previewDeskSpatialSynergy(
 view: GameView,
 actorId: string,
 targetSlot: string,
 candidatePartnerIds?: readonly string[]
): SpatialSynergyPreview[] {
 const ext = view as Ui5ExtendedGameView;
 if (typeof ext.previewSpatialSynergy === 'function') {
  return ext.previewSpatialSynergy(actorId, targetSlot);
 }

 const office = view.office;
 if (!office || !targetSlot.startsWith('work-')) return [];
 const targetItem = office.items.find(i => i.slot === targetSlot);
 if (!targetItem) return [];

 const out: SpatialSynergyPreview[] = [];
 const unlockedDuos = new Set(
  (view.living?.duos ?? []).filter(d => d.unlocked).map(d => d.id)
 );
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

export function extractDisabledReason(
 item: {disabledReason?: string | null; reason?: string | null} | null | undefined
): string | null {
 if (!item) return null;
 if (typeof item.disabledReason === 'string' && item.disabledReason.trim().length > 0) {
  return item.disabledReason.trim();
 }
 if (typeof item.reason === 'string' && item.reason.trim().length > 0) {
  return item.reason.trim();
 }
 return null;
}
