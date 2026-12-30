import type {GameView} from 'oot-platform';
import table from '../../public/art/arena/appearance-toppers.json';
import {academyLooks} from '../portraits-art.js';
import {resolveActorOutfitSeries, type OutfitSeriesId} from '../ui5-domain-bridge.js';
import {isFlagshipVersion, parseCharacterOutfitKey} from './portrait-resolver.js';
import {isUi5AssetAvailableSync, resolveUi5OutfitArt} from './ui5-art-loader.js';

export interface AppearanceVisualSpec {
 appearanceId: string;
 characterId: string;
 avatar: string;
 avatarCropPx: number[];
 topperId: string | null;
 topper: string | null;
 suppressTopEarPatch: boolean;
 topperAnchorPx: number[] | null;
}

export const appearances: Record<string, AppearanceVisualSpec> = table.byAppearanceId;

function stripLeadingArtPrefix(urlOrRel: string): string {
 return urlOrRel.replace(/^\.\//, '').replace(/^art\//, '');
}

function hasCachedOutfitVisualArt(characterId: string, series: OutfitSeriesId): boolean {
 if (series === 'base' || series === 'astra_dragon' || series === 'astra_star') return false;
 if (series === 'academy' && academyLooks.includes(`${characterId}_academy`)) return true;
 const entry = resolveUi5OutfitArt(characterId, series);
 if (!entry) return false;
 return Boolean(
  (entry.base && isUi5AssetAvailableSync(entry.base)) ||
   (entry.flagship && isUi5AssetAvailableSync(entry.flagship)) ||
   (entry.avatar && isUi5AssetAvailableSync(entry.avatar))
 );
}

/**
 * Resolves the canonical appearance ID (`<id>_<series>`) for DOM `data-appearance` & Arena looks.
 * Always begins with `${id}_` so `[data-appearance^="${id}_"]` selectors remain 100% invariant.
 */
export function appearanceId(view: GameView, id: string): string {
 const series = resolveActorOutfitSeries(view, id);
 if (id === 'gpt') {
  if (series === 'astra_star') return 'gpt_astra_star';
  if (series === 'astra_dragon' || series === 'base') return 'gpt_astra_dragon';
  return `gpt_${series}`;
 }
 if (series === 'base') return `${id}_base`;
 return `${id}_${series}`;
}

/**
 * ServiceWorker `WARM_MANIFEST` safe rig identifier (strictly emits core/warm pack keys known to `sw.js`).
 */
export function warmRigId(view: GameView, id: string): string {
 if (id === 'gpt') {
  return view.campaign?.duty && !view.campaign.duty.dragon ? 'gpt_astra_star' : id;
 }
 if (view.campaign?.duty?.academy?.includes(id) && academyLooks.includes(`${id}_academy`)) {
  return `${id}_academy`;
 }
 return id;
}

/**
 * Visual rig & outfit lookup key consumed by `resolveCharacterStageArt`, `resolveAvatarArt`,
 * `SquadSlotsGrid`, `PartnerProfile`, `NegotiationTheater`, and `CutIn`.
 */
export function rigId(view: GameView, id: string): string {
 const series = resolveActorOutfitSeries(view, id);
 if (id === 'gpt') {
  if (series === 'astra_star') return 'gpt_astra_star';
  if (series === 'astra_dragon' || series === 'base') return 'gpt';
  return hasCachedOutfitVisualArt('gpt', series) ? `gpt_${series}` : 'gpt';
 }
 if (series !== 'base' && hasCachedOutfitVisualArt(id, series)) {
  return `${id}_${series}`;
 }
 return id;
}

/**
 * Resolves an `AppearanceVisualSpec` for any look string (including M8 9-scholar `_academy`,
 * `_career_pro`, `_career_agi`, and `_season_*` looks not hardcoded in `appearance-toppers.json`).
 */
export function resolveAppearanceSpecByLook(
 look: string,
 fallbackCharacterId?: string,
 view?: GameView
): AppearanceVisualSpec {
 const {baseId: parsedId, series: parsedSeries} = parseCharacterOutfitKey(look);
 const charId = fallbackCharacterId ?? parsedId;
 const activeSeries =
  parsedSeries && parsedSeries !== 'base'
   ? parsedSeries
   : view
     ? resolveActorOutfitSeries(view, charId)
     : parsedSeries;

 const baseFallbackKey =
  charId === 'gpt'
   ? activeSeries === 'astra_star' || look === 'gpt_astra_star'
     ? 'gpt_astra_star'
     : 'gpt_astra_dragon'
   : appearances[look]
     ? look
     : `${charId}_base`;
 const baseSpec =
  appearances[baseFallbackKey] ??
  appearances[`${charId}_base`] ??
  appearances.qwen_base!;

 if (activeSeries && activeSeries !== 'base' && activeSeries !== 'astra_dragon' && activeSeries !== 'astra_star') {
  const entry = resolveUi5OutfitArt(charId, activeSeries);
  const hasAvatar = Boolean(entry?.avatar && isUi5AssetAvailableSync(entry.avatar));
  const hasTopper = Boolean(entry?.topper && isUi5AssetAvailableSync(entry.topper));
  if (hasAvatar || hasTopper) {
   return {
    appearanceId: `${charId}_${activeSeries}`,
    characterId: charId,
    avatar: hasAvatar ? stripLeadingArtPrefix(entry!.avatar!) : baseSpec.avatar,
    avatarCropPx: hasAvatar ? (entry!.avatarCropPx ?? [56, 52, 200, 196]) : baseSpec.avatarCropPx,
    topperId: hasTopper ? `${charId}_${activeSeries}` : baseSpec.topperId,
    topper: hasTopper ? stripLeadingArtPrefix(entry!.topper!) : baseSpec.topper,
    suppressTopEarPatch: entry?.suppressTopEarPatch ?? baseSpec.suppressTopEarPatch,
    topperAnchorPx: hasTopper
     ? (entry!.topperAnchorPx ?? baseSpec.topperAnchorPx ?? [64, 108])
     : baseSpec.topperAnchorPx
   };
  }
  if (appearances[`${charId}_${activeSeries}`]) {
   return appearances[`${charId}_${activeSeries}`]!;
  }
 }

 return appearances[look] ?? baseSpec;
}

export function outfit(view: GameView, id: string) {
 const version = view.actors.find(a => a.id === id)?.version;
 const advanced = isFlagshipVersion(id, version);
 const appKey = appearanceId(view, id);
 return {
  rig: rigId(view, id),
  advanced,
  spec: resolveAppearanceSpecByLook(appKey, id, view)
 };
}

export function visibleOnDuty(view: GameView, id: string) {
 const d = view.campaign?.duty;
 return !d || d.front.includes(id) || !!view.office?.reservations[id];
}
