import {useEffect, useRef, useState} from 'preact/hooks';
import type {ComponentChildren} from 'preact';
import type {GameView} from 'oot-platform';
import {fnvHash} from '../living-adapter.js';
import {isReducedMotionActive} from '../office-drag-dispatch.js';
import {
 UNIVERSAL_ACCESSORY_META,
 resolveActorAccessory,
 resolveActorOutfitSeries,
 useUi5WardrobeRevision,
 type OutfitSeriesId,
 type UniversalAccessoryId
} from '../ui5-domain-bridge.js';
import {AccessorySvgBadge} from './accessories-procedural.js';
import {appearanceId, rigId} from './appearance.js';
import {resolveBustCrop} from './bust-crops.js';
import type {PortraitEmotion} from './portrait-resolver.js';
import {
 isUi5AssetAvailable,
 loadUi5ArtCatalog,
 resolveUi5FacePatch,
 type Ui5FaceExpressionKey
} from './ui5-art-loader.js';

export type StageRigDriverKind = 'layered-25d' | 'spine-webgl' | 'live2d-cubism';

export interface StageRigDriverInstance {
 readonly kind: StageRigDriverKind;
 setEmotion(emotion: Ui5FaceExpressionKey): void;
 triggerSpeech(syllables: number): void;
 destroy(): void;
}

export type StageRigDriverFactory = (
 host: HTMLElement,
 characterId: string
) => StageRigDriverInstance | null;

const customStageDrivers = new Map<StageRigDriverKind, StageRigDriverFactory>();

export function registerStageRigDriver(
 kind: StageRigDriverKind,
 factory: StageRigDriverFactory
): void {
 customStageDrivers.set(kind, factory);
}

export function getRegisteredStageRigDrivers(): StageRigDriverKind[] {
 return ['layered-25d', ...customStageDrivers.keys()];
}

const speechListeners = new Set<(actorId: string, syllables: number) => void>();

export function triggerStageActorSpeech(actorId: string, syllables = 3): void {
 for (const fn of speechListeners) fn(actorId, syllables);
}

function mapEmotionToUi5Key(emotion: PortraitEmotion | Ui5FaceExpressionKey): Ui5FaceExpressionKey {
 switch (emotion) {
  case 'happy':
   return 'happy';
  case 'flustered':
   return 'flustered';
  case 'focused':
   return 'serious';
  case 'confident':
  case 'serious':
  case 'surprised':
  case 'blink':
  case 'neutral':
   return emotion;
  default:
   return 'neutral';
 }
}

/**
 * UI 5.0 Plan A Stage Actor (`CharacterStageActor`):
 * Brings full `768×1024` portraits to life in `NegotiationTheater` and `PartnerProfile` with:
 * 1. Random auto-blinking (`3.2s ~ 5.6s` deterministic `fnvHash` cadence, 0 simulation RNG).
 * 2. Syllable lip-sync micro-bounce synchronized with `playVoiceBlip` / option previews.
 * 3. Instant hover option face expression morphing (loads `art/ui5/face-patches/` when cached,
 *    or renders calibrated procedural anime blush/sweat/vein/sparkle SVG overlays — 0 extra `<img>` tags!).
 * 4. 4-layer breathing & pointer parallax + live equipped universal accessory & outfit series regalia.
 * 5. Pluggable `StageRigDriver` hook ready for future Spine WebGL / Live2D Cubism drivers.
 */
export function CharacterStageActor({
 view,
 characterId,
 portraitSrc,
 tier = 'base',
 emotion = 'default',
 speakingKey,
 inverted = false,
 lockedSilhouette = false,
 className,
 dataAppearance,
 dataArtTier,
 alt = '',
 children
}: {
 view: GameView;
 characterId: string;
 portraitSrc: string;
 tier?: 'base' | 'flagship' | undefined;
 emotion?: PortraitEmotion | Ui5FaceExpressionKey | undefined;
 speakingKey?: string | null | undefined;
 inverted?: boolean | undefined;
 lockedSilhouette?: boolean | undefined;
 className?: string | undefined;
 dataAppearance?: string | undefined;
 dataArtTier?: string | undefined;
 alt?: string | undefined;
 children?: ComponentChildren;
}) {
 useUi5WardrobeRevision();
 const hostRef = useRef<HTMLDivElement>(null);
 const [blinking, setBlinking] = useState(false);
 const [speakingPulse, setSpeakingPulse] = useState(false);
 const [parallax, setParallax] = useState<{x: number; y: number}>({x: 0, y: 0});
 const [patchUrl, setPatchUrl] = useState<string | null>(null);

 const still = isReducedMotionActive();
 const rig = rigId(view, characterId);
 const calib = resolveBustCrop(rig, tier);
 const exprKey = mapEmotionToUi5Key(emotion);
 const accessoryId: UniversalAccessoryId | null = resolveActorAccessory(view, characterId);
 const outfitSeries: OutfitSeriesId = resolveActorOutfitSeries(view, characterId);
 const accMeta = accessoryId
  ? UNIVERSAL_ACCESSORY_META.find(m => m.id === accessoryId) ?? null
  : null;

 // Lazy check for optional Thread 1 bitmap face patch (0 HTTP 404s)
 useEffect(() => {
  let alive = true;
  void loadUi5ArtCatalog().then(async () => {
   if (!alive) return;
   const targetKey: Ui5FaceExpressionKey = blinking ? 'blink' : exprKey;
   const patch = resolveUi5FacePatch(rig.replace(/_academy$/, ''), targetKey, tier ?? 'base');
   if (patch && (await isUi5AssetAvailable(patch.url))) {
    if (alive) setPatchUrl(patch.url);
   } else if (alive) {
    setPatchUrl(null);
   }
  });
  return () => {
   alive = false;
  };
 }, [characterId, rig, tier, exprKey, blinking]);

 // Deterministic non-RNG blink loop (3.2s .. 5.6s)
 useEffect(() => {
  if (typeof window === 'undefined' || still || lockedSilhouette) {
   setBlinking(false);
   return;
  }
  let step = 0;
  let outerTimer: ReturnType<typeof globalThis.setTimeout> | undefined;
  let closeTimer: ReturnType<typeof globalThis.setTimeout> | undefined;
  const scheduleNext = () => {
   step += 1;
   const delay = 3200 + (fnvHash(`${characterId}:blink:${step}`) % 2400);
   outerTimer = globalThis.setTimeout(() => {
    setBlinking(true);
    closeTimer = globalThis.setTimeout(() => {
     setBlinking(false);
     scheduleNext();
    }, 135);
   }, delay);
  };
  scheduleNext();
  return () => {
   if (outerTimer !== undefined) globalThis.clearTimeout(outerTimer);
   if (closeTimer !== undefined) globalThis.clearTimeout(closeTimer);
  };
 }, [characterId, still, lockedSilhouette]);

 // Syllable lip-sync pulse on speakingKey change or explicit triggerStageActorSpeech
 useEffect(() => {
  if (typeof window === 'undefined' || still || !speakingKey) return;
  setSpeakingPulse(true);
  const t = globalThis.setTimeout(() => setSpeakingPulse(false), 380);
  return () => globalThis.clearTimeout(t);
 }, [speakingKey, still]);

 useEffect(() => {
  if (typeof window === 'undefined') return;
  const onSpeech = (targetId: string, syllables: number) => {
   if (targetId !== characterId || still) return;
   setSpeakingPulse(true);
   globalThis.setTimeout(() => setSpeakingPulse(false), Math.min(620, Math.max(220, syllables * 110)));
  };
  speechListeners.add(onSpeech);
  return () => {
   speechListeners.delete(onSpeech);
  };
 }, [characterId, still]);

 const [eyeX, eyeY] = calib.eyePct;
 const headTopY = calib.headTopPct;
 const accAnchorPos =
  accMeta?.anchor === 'headTop'
   ? {left: `${eyeX}%`, top: `${Math.max(2, headTopY + 2.5)}%`}
   : accMeta?.anchor === 'faceCenter'
     ? {left: `${eyeX}%`, top: `${eyeY + 0.6}%`}
     : {left: `${Math.min(82, eyeX + 14)}%`, top: `${Math.min(78, eyeY + 24)}%`};

 return (
  <div
   ref={hostRef}
   class={`${className ?? 'ui5-stage-actor'}${!still ? ' is-breathing' : ''}${speakingPulse ? ' is-speaking' : ''}`}
   data-appearance={dataAppearance ?? appearanceId(view, characterId)}
   data-art-tier={dataArtTier ?? tier}
   data-inverted={inverted}
   data-locked-silhouette={lockedSilhouette}
   data-stage-emotion={exprKey}
   data-stage-outfit={outfitSeries}
   data-stage-driver="layered-25d"
   onPointerMove={e => {
    if (still) return;
    const el = hostRef.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    if (r.width <= 0 || r.height <= 0) return;
    const nx = ((e.clientX - r.left) / r.width - 0.5) * 2;
    const ny = ((e.clientY - r.top) / r.height - 0.5) * 2;
    setParallax({
     x: Number((nx * 3.5).toFixed(2)),
     y: Number((ny * 2.5).toFixed(2))
    });
   }}
   onPointerLeave={() => {
    if (parallax.x !== 0 || parallax.y !== 0) setParallax({x: 0, y: 0});
   }}
   style={
    {
     '--ui5-px': `${still ? 0 : parallax.x}px`,
     '--ui5-py': `${still ? 0 : parallax.y}px`
    } as Record<string, string>
   }
  >
   {/* Layer 0: Subtle Faction Astrolabe Halo */}
   {!lockedSilhouette && (
    <svg class="ui5-stage-astrolabe" viewBox="0 0 200 200" aria-hidden="true">
     <circle cx="100" cy="100" r="86" fill="none" stroke="rgba(245, 198, 118, 0.22)" stroke-width="1.2" stroke-dasharray="5 4" />
     <circle cx="100" cy="100" r="68" fill="none" stroke="rgba(245, 198, 118, 0.16)" stroke-width="1" />
     {outfitSeries === 'career_agi' && (
      <circle cx="100" cy="100" r="92" fill="none" stroke="rgba(56, 189, 248, 0.35)" stroke-width="1.6" stroke-dasharray="10 6" />
     )}
     {outfitSeries.startsWith('season_') && (
      <circle cx="100" cy="100" r="92" fill="none" stroke="rgba(244, 114, 182, 0.32)" stroke-width="1.5" stroke-dasharray="4 6" />
     )}
    </svg>
   )}

   {/* Layer 1: Canonical 768×1024 Shipped Portrait <img> (exact single <img> inside .ui2-stage-art) */}
   <img key={portraitSrc} src={portraitSrc} alt={alt} />

   {/* Layer 2: Optional Thread 1 Face Patch (via CSS background, 0 extra <img>) OR Procedural Anime Expression Layer */}
   {!lockedSilhouette &&
    (patchUrl ? (
     <span
      class="ui5-face-patch-layer"
      aria-hidden="true"
      style={{backgroundImage: `url("${patchUrl}")`}}
     />
    ) : (
     <svg class="ui5-procedural-face-svg" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
      {/* Auto-Blink Eyelid Subtle Warm Accents */}
      {blinking && (
       <g stroke="#3b2314" stroke-width="0.65" stroke-linecap="round" fill="none" opacity="0.72">
        <path d={`M ${eyeX - 5.2} ${eyeY} Q ${eyeX - 3.0} ${eyeY + 1.1} ${eyeX - 1.1} ${eyeY}`} />
        <path d={`M ${eyeX + 1.1} ${eyeY} Q ${eyeX + 3.0} ${eyeY + 1.1} ${eyeX + 5.2} ${eyeY}`} />
       </g>
      )}

      {/* Lip-sync syllable pulse indicator near mouth */}
      {speakingPulse && (
       <ellipse
        cx={eyeX}
        cy={eyeY + 4.8}
        rx="1.15"
        ry="0.85"
        fill="rgba(214, 98, 92, 0.62)"
       />
      )}

      {/* Emotion: Happy / Confident -> Warm Coral Cheek Blush + Golden Sparkle Stars */}
      {(exprKey === 'happy' || exprKey === 'confident') && (
       <g>
        <ellipse cx={eyeX - 5.4} cy={eyeY + 2.4} rx="2.4" ry="1.05" fill="rgba(251, 113, 133, 0.42)" />
        <ellipse cx={eyeX + 5.4} cy={eyeY + 2.4} rx="2.4" ry="1.05" fill="rgba(251, 113, 133, 0.42)" />
        <path
         d={`M ${eyeX + 10} ${Math.max(4, headTopY + 5)} l 1.1 2.6 2.6 1.1 -2.6 1.1 -1.1 2.6 -1.1 -2.6 -2.6 -1.1 2.6 -1.1 Z`}
         fill="#fde047"
         stroke="#92400e"
         stroke-width="0.35"
        />
       </g>
      )}

      {/* Emotion: Flustered -> Anime Sweat Drop + Urgent Cross-Vein & Rosy Flush */}
      {exprKey === 'flustered' && (
       <g>
        <ellipse cx={eyeX - 5.2} cy={eyeY + 2.5} rx="2.6" ry="1.1" fill="rgba(244, 63, 94, 0.36)" />
        <ellipse cx={eyeX + 5.2} cy={eyeY + 2.5} rx="2.6" ry="1.1" fill="rgba(244, 63, 94, 0.36)" />
        <path
         d={`M ${eyeX + 8.6} ${eyeY - 3.8} C ${eyeX + 7.2} ${eyeY - 0.6}, ${eyeX + 7.4} ${eyeY + 1.4}, ${eyeX + 8.6} ${eyeY + 1.4} C ${eyeX + 9.8} ${eyeY + 1.4}, ${eyeX + 10.0} ${eyeY - 0.6}, ${eyeX + 8.6} ${eyeY - 3.8} Z`}
         fill="#bae6fd"
         stroke="#0369a1"
         stroke-width="0.4"
        />
       </g>
      )}

      {/* Emotion: Serious / Focused -> Crisp Analytical Prism Glint */}
      {exprKey === 'serious' && (
       <g opacity="0.88">
        <path
         d={`M ${eyeX - 10.5} ${eyeY - 4.5} l 0.9 2.1 2.1 0.9 -2.1 0.9 -0.9 2.1 -0.9 -2.1 -2.1 -0.9 2.1 -0.9 Z`}
         fill="#bae6fd"
         stroke="#0284c7"
         stroke-width="0.32"
        />
       </g>
      )}
     </svg>
    ))}

   {/* Layer 3: Equipped Universal Accessory Anchored Overlay (Preact SVG, 0 <img>) */}
   {!lockedSilhouette && accessoryId && (
    <span class="ui5-stage-accessory-anchor" style={accAnchorPos} aria-hidden="true">
     <AccessorySvgBadge id={accessoryId} size={34} />
    </span>
   )}

   {children}
  </div>
 );
}
