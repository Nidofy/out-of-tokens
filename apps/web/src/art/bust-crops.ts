/**
 * UI 5.0 / M8 Calibrated Golden Bust Crops & Portrait Face Coordinates (All 27+ Characters, 9 Academy & UI5 Outfits).
 * Authored against measured alpha bounds & eye-line centroids of every `768×1024` shipped portrait:
 * - Core 12 rigs have head top ~10.2% (`y ≈ 104–205`) and eye line ~28%–35% (`y ≈ 284–362`).
 * - M7 expansion 15 rigs + 9 Academy rigs + UI5 `outfits/*` portraits have high-frame composition
 *   with head top ~3.2%–5.1% (`y ≈ 33–52`) and eye line ~17.9%–19.2% (`y ≈ 183–196`).
 */

export interface BustCropSpec {
 /** CSS `object-position` X% Y% inside `.ui4-standee-bust` */
 objectPosition: string;
 /** Bust zoom factor keeping head/shoulders at uniform golden ratio */
 scale: number;
 /** Normalized eye center `[xPct, yPct]` in `[0..100]` of the `768×1024` portrait */
 eyePct: readonly [number, number];
 /** Normalized head top `yPct` in `[0..100]` of the `768×1024` portrait */
 headTopPct: number;
 /** Normalized face box `[leftPct, topPct, widthPct, heightPct]` in `[0..100]` */
 faceBoxPct: readonly [number, number, number, number];
}

function makeCoreSpec(
 eyeXpx: number,
 eyeYpx: number,
 headLeftPx: number,
 headTopPx: number,
 headRightPx: number,
 headBottomPx: number
): BustCropSpec {
 const ex = Number(((eyeXpx / 768) * 100).toFixed(2));
 const ey = Number(((eyeYpx / 1024) * 100).toFixed(2));
 const topPct = Number(((headTopPx / 1024) * 100).toFixed(2));
 const leftPct = Number(((headLeftPx / 768) * 100).toFixed(2));
 const widthPct = Number((((headRightPx - headLeftPx) / 768) * 100).toFixed(2));
 const heightPct = Number((((headBottomPx - headTopPx) / 1024) * 100).toFixed(2));
 const cropY = Math.max(8, Math.min(26, Math.round(ey * 0.56)));
 return {
  objectPosition: `${Math.round(ex)}% ${cropY}%`,
  scale: 1.24,
  eyePct: [ex, ey],
  headTopPct: topPct,
  faceBoxPct: [leftPct, topPct, widthPct, heightPct]
 };
}

function makeHighFrameSpec(
 eyeXpx: number,
 eyeYpx: number,
 headLeftPx = 210,
 headTopPx = 33,
 headRightPx = 558,
 headBottomPx = 301
): BustCropSpec {
 const ex = Number(((eyeXpx / 768) * 100).toFixed(2));
 const ey = Number(((eyeYpx / 1024) * 100).toFixed(2));
 const topPct = Number(((headTopPx / 1024) * 100).toFixed(2));
 const leftPct = Number(((headLeftPx / 768) * 100).toFixed(2));
 const widthPct = Number((((headRightPx - headLeftPx) / 768) * 100).toFixed(2));
 const heightPct = Number((((headBottomPx - headTopPx) / 1024) * 100).toFixed(2));
 return {
  objectPosition: `${Math.round(ex)}% 4%`,
  scale: 1.06,
  eyePct: [ex, ey],
  headTopPct: topPct,
  faceBoxPct: [leftPct, topPct, widthPct, heightPct]
 };
}

export const BUST_CROP_BY_KEY: Readonly<Record<string, BustCropSpec>> = {
 // 12 Original Core Rigs (Base)
 bluewhale: makeCoreSpec(367, 322, 248, 176, 468, 406),
 claude: makeCoreSpec(393, 297, 260, 126, 495, 385),
 gemini: makeCoreSpec(396, 354, 257, 188, 486, 441),
 glm: makeCoreSpec(388, 316, 263, 173, 485, 397),
 gpt: makeCoreSpec(396, 329, 275, 165, 507, 407),
 grok: makeCoreSpec(380, 362, 264, 205, 488, 440),
 kimi: makeCoreSpec(395, 318, 268, 174, 503, 406),
 llama: makeCoreSpec(393, 337, 291, 206, 494, 414),
 minimax: makeCoreSpec(394, 322, 265, 175, 492, 411),
 mistral: makeCoreSpec(423, 360, 300, 232, 523, 442),
 qwen: makeCoreSpec(404, 302, 271, 151, 499, 379),
 seedance: makeCoreSpec(380, 284, 254, 132, 481, 369),

 // 12 Original Core Rigs (Flagship)
 bluewhale_flagship: makeCoreSpec(391, 320, 260, 174, 495, 399),
 claude_flagship: makeCoreSpec(422, 279, 293, 127, 511, 348),
 gemini_flagship: makeCoreSpec(400, 349, 258, 184, 491, 433),
 glm_flagship: makeCoreSpec(377, 293, 245, 178, 465, 366),
 gpt_flagship: makeCoreSpec(393, 310, 270, 168, 501, 385),
 grok_flagship: makeCoreSpec(373, 349, 248, 203, 475, 428),
 kimi_flagship: makeCoreSpec(399, 313, 267, 166, 493, 397),
 llama_flagship: makeCoreSpec(387, 331, 287, 200, 491, 405),
 minimax_flagship: makeCoreSpec(357, 294, 233, 166, 457, 378),
 mistral_flagship: makeCoreSpec(428, 344, 307, 206, 521, 416),
 qwen_flagship: makeCoreSpec(382, 288, 254, 151, 462, 355),
 seedance_flagship: makeCoreSpec(394, 277, 263, 140, 476, 357),

 // 15 M7 Expansion / Variant Rigs (Base & Flagship share high-frame composition)
 gpt_astra_star: makeHighFrameSpec(355, 186, 210, 36, 520, 303),
 gpt_astra_star_flagship: makeHighFrameSpec(364, 183, 210, 33, 525, 301),
 bluewhale_flash: makeHighFrameSpec(348, 183, 205, 33, 505, 301),
 bluewhale_flash_flagship: makeHighFrameSpec(342, 183, 200, 33, 505, 301),
 claude_fable: makeHighFrameSpec(403, 183, 235, 33, 555, 301),
 claude_fable_flagship: makeHighFrameSpec(357, 183, 210, 33, 525, 301),
 claude_haiku: makeHighFrameSpec(410, 183, 253, 33, 560, 301),
 claude_haiku_flagship: makeHighFrameSpec(347, 183, 216, 33, 477, 301),
 claude_opus: makeHighFrameSpec(394, 183, 260, 33, 515, 301),
 claude_opus_flagship: makeHighFrameSpec(348, 183, 205, 33, 510, 301),
 gemini_helium: makeHighFrameSpec(377, 183, 219, 33, 535, 301),
 gemini_helium_flagship: makeHighFrameSpec(417, 183, 272, 33, 562, 301),
 gemini_hydrogen: makeHighFrameSpec(368, 183, 215, 33, 530, 301),
 gemini_hydrogen_flagship: makeHighFrameSpec(390, 183, 230, 33, 550, 301),
 gemini_neon: makeHighFrameSpec(323, 183, 185, 33, 495, 301),
 gemini_neon_flagship: makeHighFrameSpec(331, 183, 190, 33, 505, 301),
 glm_air: makeHighFrameSpec(323, 183, 185, 33, 495, 301),
 glm_air_flagship: makeHighFrameSpec(362, 183, 210, 33, 520, 301),
 gpt_luna: makeHighFrameSpec(395, 183, 270, 33, 510, 301),
 gpt_luna_flagship: makeHighFrameSpec(458, 183, 290, 33, 595, 301),
 gpt_sol: makeHighFrameSpec(384, 183, 232, 33, 536, 301),
 gpt_sol_flagship: makeHighFrameSpec(404, 183, 250, 33, 558, 301),
 gpt_terra: makeHighFrameSpec(388, 183, 261, 33, 515, 300),
 gpt_terra_flagship: makeHighFrameSpec(336, 183, 200, 33, 505, 301),
 kimi_k2: makeHighFrameSpec(369, 183, 215, 33, 530, 301),
 kimi_k2_flagship: makeHighFrameSpec(401, 183, 235, 33, 560, 301),
 mistral_large: makeHighFrameSpec(406, 183, 240, 33, 565, 300),
 mistral_large_flagship: makeHighFrameSpec(405, 183, 240, 33, 565, 301),
 qwen_coder: makeHighFrameSpec(365, 183, 205, 33, 524, 301),
 qwen_coder_flagship: makeHighFrameSpec(378, 183, 220, 33, 538, 301),

 // 9 Academy Portrait Outfits
 claude_academy: makeHighFrameSpec(380, 183, 215, 33, 545, 301),
 gemini_academy: makeHighFrameSpec(394, 183, 225, 33, 558, 301),
 glm_academy: makeHighFrameSpec(371, 183, 233, 33, 509, 301),
 grok_academy: makeHighFrameSpec(383, 183, 215, 33, 548, 301),
 qwen_academy: makeHighFrameSpec(392, 183, 225, 33, 555, 301),
 bluewhale_academy: makeHighFrameSpec(376, 192, 216, 48, 536, 310),
 kimi_academy: makeHighFrameSpec(382, 192, 218, 48, 542, 310),
 minimax_academy: makeHighFrameSpec(382, 192, 218, 48, 542, 310),
 seedance_academy: makeHighFrameSpec(384, 183, 220, 33, 548, 301),

 // Shipped UI5 Wardrobe Outfits (`top = 52px` high-frame composition)
 bluewhale_career_pro: makeHighFrameSpec(382, 196, 222, 52, 542, 316),
 bluewhale_career_agi: makeHighFrameSpec(378, 196, 218, 52, 538, 316),
 bluewhale_season_summer: makeHighFrameSpec(355, 196, 204, 52, 516, 316),
 qwen_career_pro: makeHighFrameSpec(336, 196, 196, 52, 504, 316),
 qwen_career_agi: makeHighFrameSpec(346, 196, 202, 52, 512, 316),
 qwen_season_spring: makeHighFrameSpec(348, 196, 202, 52, 512, 316),
 llama_career_pro: makeHighFrameSpec(356, 196, 208, 52, 516, 316),
 llama_career_agi: makeHighFrameSpec(368, 196, 214, 52, 524, 316),
 llama_season_winter: makeHighFrameSpec(350, 196, 204, 52, 512, 316),
 mistral_career_pro: makeHighFrameSpec(379, 196, 220, 52, 538, 316),
 mistral_career_agi: makeHighFrameSpec(390, 196, 228, 52, 548, 316),
 mistral_season_autumn: makeHighFrameSpec(366, 196, 212, 52, 526, 316)
};

const DEFAULT_BUST_SPEC: BustCropSpec = makeCoreSpec(388, 318, 260, 165, 495, 398);
const DEFAULT_UI5_OUTFIT_SPEC: BustCropSpec = makeHighFrameSpec(376, 194, 216, 50, 536, 314);

export function resolveBustCrop(
 rigOrActorId: string,
 tier: 'base' | 'flagship' | 'academy' = 'base',
 portraitSrc?: string
): BustCropSpec {
 if (tier === 'academy' || rigOrActorId.endsWith('_academy')) {
  const acadKey = rigOrActorId.endsWith('_academy') ? rigOrActorId : `${rigOrActorId}_academy`;
  return BUST_CROP_BY_KEY[acadKey] ?? makeHighFrameSpec(384, 188, 218, 44, 546, 308);
 }
 if (BUST_CROP_BY_KEY[rigOrActorId] && /_(?:career_|season_)/.test(rigOrActorId)) {
  return BUST_CROP_BY_KEY[rigOrActorId]!;
 }
 if (portraitSrc && portraitSrc.includes('/ui5/outfits/')) {
  const m = /\/ui5\/outfits\/([^/]+)\/(?:([^/]+)\/portrait|([^/.]+)-portrait)\.webp/.exec(portraitSrc);
  if (m) {
   const series = m[1]!;
   const actor = m[2] ?? m[3]!;
   const outfitKey = `${actor}_${series}`;
   return BUST_CROP_BY_KEY[outfitKey] ?? DEFAULT_UI5_OUTFIT_SPEC;
  }
  return DEFAULT_UI5_OUTFIT_SPEC;
 }
 if (tier === 'flagship') {
  const flagKey = `${rigOrActorId}_flagship`;
  if (BUST_CROP_BY_KEY[flagKey]) return BUST_CROP_BY_KEY[flagKey]!;
 }
 return BUST_CROP_BY_KEY[rigOrActorId] ?? DEFAULT_BUST_SPEC;
}

export function resolveBustCropStyle(
 rigOrActorId: string,
 tier: 'base' | 'flagship' = 'base',
 portraitSrc?: string
): Record<string, string> {
 const spec = resolveBustCrop(rigOrActorId, tier, portraitSrc);
 return {
  objectPosition: spec.objectPosition,
  transform: `scale(${spec.scale.toFixed(2)})`,
  transformOrigin: spec.objectPosition
 };
}
