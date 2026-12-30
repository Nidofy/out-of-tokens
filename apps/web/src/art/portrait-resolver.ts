import {
 academyLooks,
 additionalRigs,
 avatarPortraitArt,
 basePortraitArt,
 expressionAvatarArt,
 flagshipPortraitArt
} from '../portraits-art.js';
import {stageBPortrait} from '../character-profiles.js';
import type {OutfitSeriesId} from '../ui5-domain-bridge.js';
import {isUi5AssetAvailableSync, resolveUi5OutfitArt} from './ui5-art-loader.js';

export type PortraitEmotion = 'default' | 'happy' | 'flustered' | 'focused';

export const FLAGSHIP_VERSION_BY_CHARACTER: Readonly<Record<string, string>> = {
 bluewhale: 'bluewhale.r1',
 qwen: 'qwen.qwq',
 llama: 'llama.3.1',
 mistral: 'mistral.large',
 gpt: 'gpt.4o',
 claude: 'claude.sonnet',
 kimi: 'kimi.k2',
 gemini: 'gemini.pro',
 grok: 'grok.3',
 glm: 'glm.plus',
 minimax: 'minimax.01',
 seedance: 'seedance.pro'
};

const OUTFIT_SUFFIXES: readonly OutfitSeriesId[] = [
 'career_pro',
 'career_agi',
 'season_spring',
 'season_summer',
 'season_autumn',
 'season_winter',
 'academy'
];

export function parseCharacterOutfitKey(characterOrLookId: string): {
 baseId: string;
 series: OutfitSeriesId | null;
} {
 if (characterOrLookId === 'gpt_astra_star') return {baseId: 'gpt', series: 'astra_star'};
 if (characterOrLookId === 'gpt_astra_dragon') return {baseId: 'gpt', series: 'astra_dragon'};
 for (const s of OUTFIT_SUFFIXES) {
  const suffix = `_${s}`;
  if (characterOrLookId.endsWith(suffix) && characterOrLookId.length > suffix.length) {
   return {
    baseId: characterOrLookId.slice(0, -suffix.length),
    series: s
   };
  }
 }
 if (characterOrLookId.endsWith('_base') && characterOrLookId.length > 5) {
  return {baseId: characterOrLookId.slice(0, -5), series: 'base'};
 }
 return {baseId: characterOrLookId, series: null};
}

/**
 * Legacy portrait fallback toggle (keeps ai-village/portraits/*.png & stage-b/*.webp short-term).
 * Supports URL (?portraits=legacy / ?portraits=0), document dataset (data-portraits="legacy"),
 * and localStorage ('oot-portraits-legacy' === '1').
 */
export function isLegacyPortraitsFallbackActive(): boolean {
 if (typeof window === 'undefined') return false;
 try {
  const sp = new URLSearchParams(window.location.search);
  const param = sp.get('portraits');
  if (param === '0' || param === 'legacy' || param === 'off') return true;
  if (param === '1' || param === 'on') return false;
 } catch {
  // Ignore URL parsing errors in restricted environments.
 }
 if (typeof document !== 'undefined' && document.documentElement.dataset.portraits === 'legacy') return true;
 try {
  return window.localStorage.getItem('oot-portraits-legacy') === '1';
 } catch {
  return false;
 }
}

const currentForms: Readonly<Record<string, string>> = {
 gpt: 'gpt.astra_63',
 gpt_astra_star: 'gpt.astra_63',
 claude: 'claude.sonnet_55',
 kimi: 'kimi.long',
 mistral: 'mistral.rapid',
 gpt_luna: 'luna.2',
 gpt_terra: 'terra.2',
 claude_fable: 'fable.2',
 claude_haiku: 'haiku.2',
 gemini_helium: 'helium.2',
 gemini_hydrogen: 'hydrogen.2',
 qwen_coder: 'coder.2',
 kimi_k2: 'k2.2',
 glm_air: 'air.2',
 mistral_large: 'large.41',
 gpt_sol: 'sol.2',
 claude_opus: 'opus.56',
 gemini_neon: 'neon.n2',
 bluewhale_flash: 'flash.v2'
};

export function isFlagshipVersion(characterId: string, versionId?: string | undefined): boolean {
 const {baseId} = parseCharacterOutfitKey(characterId);
 return !!versionId && (currentForms[baseId] === versionId || FLAGSHIP_VERSION_BY_CHARACTER[baseId] === versionId);
}

function resolveCachedOutfitAvatarUrl(baseId: string, series: OutfitSeriesId | null): string | null {
 if (!series || series === 'base' || series === 'astra_dragon' || series === 'astra_star') return null;
 const outfitArt = resolveUi5OutfitArt(baseId, series);
 if (outfitArt?.avatar && isUi5AssetAvailableSync(outfitArt.avatar)) {
  return outfitArt.avatar;
 }
 if (series === 'academy' && academyLooks.includes(`${baseId}_academy`)) {
  return `./art/portraits/academy/${baseId}-avatar.webp`;
 }
 return null;
}

function resolveCachedOutfitPortraitUrl(
 baseId: string,
 series: OutfitSeriesId | null,
 useFlagship: boolean
): {src: string; tier: 'base' | 'flagship'} | null {
 if (!series || series === 'base' || series === 'astra_dragon' || series === 'astra_star') return null;
 const outfitArt = resolveUi5OutfitArt(baseId, series);
 if (outfitArt) {
  const flagCand = useFlagship ? outfitArt.flagship : undefined;
  if (flagCand && isUi5AssetAvailableSync(flagCand)) {
   return {src: flagCand, tier: 'flagship'};
  }
  if (outfitArt.base && isUi5AssetAvailableSync(outfitArt.base)) {
   return {src: outfitArt.base, tier: 'base'};
  }
 }
 if (series === 'academy' && academyLooks.includes(`${baseId}_academy`)) {
  return {src: `./art/portraits/academy/${baseId}-base.webp`, tier: 'base'};
 }
 return null;
}

export function resolveAvatarArt(characterId: string, legacyOverride?: boolean): string {
 const {baseId, series} = parseCharacterOutfitKey(characterId);
 const coreRig = baseId === 'gpt' && series === 'astra_star' ? 'gpt_astra_star' : baseId;
 const isLegacy = !additionalRigs.includes(coreRig) && (legacyOverride ?? isLegacyPortraitsFallbackActive());
 if (!isLegacy) {
  const outfitAvatar = resolveCachedOutfitAvatarUrl(baseId, series);
  if (outfitAvatar) return outfitAvatar;
 }
 if (isLegacy) return `./art/ai-village/portraits/${baseId}.png`;
 return avatarPortraitArt(coreRig) ?? avatarPortraitArt(baseId) ?? `./art/ai-village/portraits/${baseId}.png`;
}

export function resolveExpressionAvatarArt(
 characterId: string,
 emotion: PortraitEmotion = 'default',
 legacyOverride?: boolean
): string {
 const {baseId, series} = parseCharacterOutfitKey(characterId);
 const coreRig = baseId === 'gpt' && series === 'astra_star' ? 'gpt_astra_star' : baseId;
 const isLegacy = !additionalRigs.includes(coreRig) && (legacyOverride ?? isLegacyPortraitsFallbackActive());
 if (!isLegacy) {
  const outfitAvatar = resolveCachedOutfitAvatarUrl(baseId, series);
  if (outfitAvatar) return outfitAvatar;
 }
 if (isLegacy || emotion === 'default') return resolveAvatarArt(characterId, isLegacy);
 return expressionAvatarArt(coreRig, emotion) ?? resolveAvatarArt(characterId, false);
}

export function emotionForEmote(emote: string | undefined): PortraitEmotion {
 if (emote === 'sparkle' || emote === 'rice' || emote === 'coffee') return 'happy';
 if (emote === 'sweat' || emote === 'sleepy') return 'flustered';
 if (emote === 'idea') return 'focused';
 return 'default';
}

export function emotionForThreadContext(text: string): PortraitEmotion {
 const lower = text.toLowerCase();
 if (/429|危机|过载|救命|崩溃|停工|来不及|催|bug|error|urgent|panic|late|deadline|alert|rush/.test(lower)) return 'flustered';
 if (/恭喜|太棒|感谢|干杯|奶茶|聚餐|茶会|开心|庆功|成功|好消息|happy|great|thanks|tea|celebrate|yay/.test(lower)) return 'happy';
 if (/清单|方案|架构|排期|复核|微调|研发|算法|分析|plan|review|spec|bench|debug|check|design/.test(lower)) return 'focused';
 return 'default';
}

export function resolveBasePortraitArt(characterId: string, legacyOverride?: boolean): string {
 const {baseId, series} = parseCharacterOutfitKey(characterId);
 const coreRig = baseId === 'gpt' && series === 'astra_star' ? 'gpt_astra_star' : baseId;
 const isLegacy = !additionalRigs.includes(coreRig) && (legacyOverride ?? isLegacyPortraitsFallbackActive());
 if (!isLegacy) {
  const outfitPortrait = resolveCachedOutfitPortraitUrl(baseId, series, false);
  if (outfitPortrait) return outfitPortrait.src;
 }
 if (isLegacy) return `./art/ai-village/portraits/${baseId}.png`;
 return basePortraitArt(coreRig) ?? basePortraitArt(baseId) ?? `./art/ai-village/portraits/${baseId}.png`;
}

export function resolveFlagshipPortraitArt(characterId: string, legacyOverride?: boolean): string | null {
 const {baseId, series} = parseCharacterOutfitKey(characterId);
 const coreRig = baseId === 'gpt' && series === 'astra_star' ? 'gpt_astra_star' : baseId;
 const isLegacy = !additionalRigs.includes(coreRig) && (legacyOverride ?? isLegacyPortraitsFallbackActive());
 if (!isLegacy && series) {
  const outfitArt = resolveUi5OutfitArt(baseId, series);
  if (outfitArt?.flagship && isUi5AssetAvailableSync(outfitArt.flagship)) return outfitArt.flagship;
 }
 if (isLegacy) return stageBPortrait(baseId);
 return flagshipPortraitArt(coreRig) ?? flagshipPortraitArt(baseId) ?? stageBPortrait(baseId);
}

export interface ResolvedStageArt {
 src: string;
 tier: 'base' | 'flagship';
 isLegacy: boolean;
 versionBadge: string;
}

export function resolveCharacterStageArt(
 characterId: string,
 options?: {
  versionId?: string | undefined;
  forceForm?: 'base' | 'flagship' | undefined;
  explicitFormToggle?: boolean | undefined;
  outfitSeries?: OutfitSeriesId | undefined;
  legacy?: boolean | undefined;
 }
): ResolvedStageArt {
 const {baseId, series: keySeries} = parseCharacterOutfitKey(characterId);
 const effSeries = options?.outfitSeries ?? keySeries;
 const coreRig = baseId === 'gpt' && effSeries === 'astra_star' ? 'gpt_astra_star' : baseId;
 const isLegacy = !additionalRigs.includes(coreRig) && (options?.legacy ?? isLegacyPortraitsFallbackActive());
 const versionId = options?.versionId;
 const useFlagship =
  options?.forceForm === 'flagship'
   ? true
   : options?.forceForm === 'base'
     ? false
     : isFlagshipVersion(baseId, versionId);

 // Equipped wardrobe outfits (`career_pro`, `career_agi`, `season_*`, `academy`) take visual priority
 // unless the user explicitly clicked the manual Flagship comparison toggle.
 if (!isLegacy && effSeries && !(options?.explicitFormToggle && options.forceForm === 'flagship')) {
  const outfitHit = resolveCachedOutfitPortraitUrl(baseId, effSeries, useFlagship);
  if (outfitHit) {
   return {
    src: outfitHit.src,
    tier: outfitHit.tier,
    isLegacy: false,
    versionBadge: effSeries.replace(/^career_/, '').replace(/^season_/, '').toUpperCase()
   };
  }
 }

 if (useFlagship) {
  const flagshipSrc = resolveFlagshipPortraitArt(coreRig, isLegacy);
  if (flagshipSrc) {
   const badgeId = isFlagshipVersion(baseId, versionId)
    ? versionId
    : FLAGSHIP_VERSION_BY_CHARACTER[baseId] ?? currentForms[baseId] ?? versionId;
   return {
    src: flagshipSrc,
    tier: 'flagship',
    isLegacy,
    versionBadge: badgeId ? badgeId.split('.').slice(1).join('.').toUpperCase() : 'FLAGSHIP'
   };
  }
 }

 return {
  src: resolveBasePortraitArt(coreRig, isLegacy),
  tier: 'base',
  isLegacy,
  versionBadge: versionId ? versionId.split('.').slice(1).join('.').toUpperCase() : 'BASE'
 };
}
