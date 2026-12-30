import {useEffect, useLayoutEffect, useRef, useState} from 'preact/hooks';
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
 mountStageMeshController,
 resolveCandidateMeshRigKey,
 type ActiveStageMeshController,
 type StageAccessoryAnchorName,
 type StageMeshRigKey
} from './stage-mesh-driver.js';
import {
 isUi5AssetAvailable,
 isUi5AssetAvailableSync,
 loadUi5ArtCatalog,
 peekUi5CatalogRevision,
 resolveUi5FacePatch,
 resolveUi5OutfitArt,
 subscribeUi5Catalog,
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

/**
 * Registers the built-in M8 Plan B 4-character 2.5D Micro-Skeletal Mesh Driver under `'spine-webgl'`.
 */
export function registerDefaultStageMeshDriver(): void {
 registerStageRigDriver('spine-webgl', (host, rigKeyOrCharId) => {
  const candidate = resolveCandidateMeshRigKey(
   rigKeyOrCharId === 'gpt_astra_star' ? 'gpt' : rigKeyOrCharId,
   rigKeyOrCharId,
   rigKeyOrCharId === 'gpt_astra_star' ? 'astra_star' : 'base',
   'base'
  );
  if (!candidate) return null;
  return mountStageMeshController(host, candidate, 'neutral');
 });
}

// Auto-register Plan B `'spine-webgl'` driver on load.
registerDefaultStageMeshDriver();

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

export interface RenderedImageContentBox {
 leftPx: number;
 topPx: number;
 widthPx: number;
 heightPx: number;
}

function parseObjectPositionToken(token: string | undefined, fallback: number): number {
 if (!token) return fallback;
 const t = token.trim().toLowerCase();
 if (t === 'left' || t === 'top') return 0;
 if (t === 'center') return 0.5;
 if (t === 'right' || t === 'bottom') return 1;
 if (t.endsWith('%')) {
  const n = Number.parseFloat(t);
  return Number.isFinite(n) ? n / 100 : fallback;
 }
 return fallback;
}

/**
 * Computes the exact painted bitmap rectangle of an `object-fit: contain | cover` `768×1024` `<img>`
 * inside `CharacterStageActor`, eliminating coordinate drift in `320px~414px` portrait fitting rooms
 * and bottom-anchored widescreen theaters (`0.20.1` `fitting-320.jpg` fix).
 */
export function computeRenderedImageContentBoxForLayout(params: {
 imgLeft?: number;
 imgTop?: number;
 imgWidth: number;
 imgHeight: number;
 naturalWidth?: number;
 naturalHeight?: number;
 objectFit?: string;
 objectPosition?: string;
}): RenderedImageContentBox {
 const imgLeft = params.imgLeft ?? 0;
 const imgTop = params.imgTop ?? 0;
 const elemW = Math.max(0, params.imgWidth);
 const elemH = Math.max(0, params.imgHeight);
 const natW = params.naturalWidth && params.naturalWidth > 0 ? params.naturalWidth : 768;
 const natH = params.naturalHeight && params.naturalHeight > 0 ? params.naturalHeight : 1024;
 if (elemW <= 0 || elemH <= 0) {
  return {leftPx: imgLeft, topPx: imgTop, widthPx: 0, heightPx: 0};
 }

 const fit = (params.objectFit ?? 'contain').trim().toLowerCase();
 const parts = (params.objectPosition ?? '50% 50%').trim().split(/\s+/);
 const posX = parseObjectPositionToken(parts[0], 0.5);
 const posY = parseObjectPositionToken(parts[1] ?? parts[0], 0.5);

 let paintedW = elemW;
 let paintedH = elemH;
 if (fit === 'contain' || fit === 'scale-down') {
  const scale =
   fit === 'scale-down'
    ? Math.min(1, elemW / natW, elemH / natH)
    : Math.min(elemW / natW, elemH / natH);
  paintedW = natW * scale;
  paintedH = natH * scale;
 } else if (fit === 'cover') {
  const scale = Math.max(elemW / natW, elemH / natH);
  paintedW = natW * scale;
  paintedH = natH * scale;
 }

 const leftPx = imgLeft + (elemW - paintedW) * posX;
 const topPx = imgTop + (elemH - paintedH) * posY;
 return {
  leftPx: Number(leftPx.toFixed(2)),
  topPx: Number(topPx.toFixed(2)),
  widthPx: Number(paintedW.toFixed(2)),
  heightPx: Number(paintedH.toFixed(2))
 };
}

function measureLiveImgContentBox(
 hostEl: HTMLElement | null,
 imgEl: HTMLImageElement | null
): RenderedImageContentBox | null {
 if (
  !hostEl ||
  !imgEl ||
  typeof window === 'undefined' ||
  typeof window.getComputedStyle !== 'function'
 ) {
  return null;
 }
 const hostRect = hostEl.getBoundingClientRect();
 const imgRect = imgEl.getBoundingClientRect();
 if (hostRect.width <= 0 || hostRect.height <= 0 || imgRect.width <= 0 || imgRect.height <= 0) {
  return null;
 }
 const cs = window.getComputedStyle(imgEl);
 return computeRenderedImageContentBoxForLayout({
  imgLeft: imgRect.left - hostRect.left,
  imgTop: imgRect.top - hostRect.top,
  imgWidth: imgRect.width,
  imgHeight: imgRect.height,
  naturalWidth: imgEl.naturalWidth || 768,
  naturalHeight: imgEl.naturalHeight || 1024,
  objectFit: cs.objectFit || 'contain',
  objectPosition: cs.objectPosition || '50% 50%'
 });
}

/**
 * UI 5.0 / M8 Stage Actor (`CharacterStageActor`):
 * Supports both Plan A (`layered-25d`) for all 26+ characters/outfits and Plan B (`spine-webgl`)
 * 2.5D micro-skeletal mesh deformation for the 4 core poster rigs (`bluewhale`, `gpt_astra_star`,
 * `gemini_neon`, `claude_opus`), while strictly preserving the single-`<img>` layout geometry contract.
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
 const [, setCatalogTick] = useState(peekUi5CatalogRevision);
 useEffect(() => {
  const unsub = subscribeUi5Catalog(() => setCatalogTick(peekUi5CatalogRevision()));
  void loadUi5ArtCatalog();
  return unsub;
 }, []);

 const hostRef = useRef<HTMLDivElement>(null);
 const imgRef = useRef<HTMLImageElement>(null);
 const meshHostRef = useRef<HTMLSpanElement>(null);
 const accessoryElRef = useRef<HTMLSpanElement>(null);
 const meshCtrlRef = useRef<ActiveStageMeshController | null>(null);

 const [blinking, setBlinking] = useState(false);
 const [speakingPulse, setSpeakingPulse] = useState(false);
 const [parallax, setParallax] = useState<{x: number; y: number}>({x: 0, y: 0});
 const [patchState, setPatchState] = useState<{
  url: string;
  rectPct: [number, number, number, number];
 } | null>(null);
 const [meshReadyKey, setMeshReadyKey] = useState<StageMeshRigKey | null>(null);
 const [contentBox, setContentBox] = useState<RenderedImageContentBox | null>(null);

 const still = isReducedMotionActive();
 const rig = rigId(view, characterId);
 const outfitSeries: OutfitSeriesId = resolveActorOutfitSeries(view, characterId);

 // Upgrade portraitSrc automatically when an equipped wardrobe outfit has a cached portrait in `catalog.outfitPortraits`
 const outfitEntry = outfitSeries !== 'base' ? resolveUi5OutfitArt(characterId, outfitSeries) : null;
 const outfitPortraitUrl =
  !lockedSilhouette && outfitEntry
   ? (tier === 'flagship' ? outfitEntry.flagship : undefined) ?? outfitEntry.base ?? null
   : null;
 const hasCachedOutfitPortrait = Boolean(
  outfitPortraitUrl &&
   !portraitSrc.includes('/ui5/outfits/') &&
   !(tier === 'flagship' && portraitSrc.includes('/flagship/') && !outfitEntry?.flagship && false) &&
   isUi5AssetAvailableSync(outfitPortraitUrl)
 );
 const effectivePortraitSrc =
  hasCachedOutfitPortrait && outfitPortraitUrl ? outfitPortraitUrl : portraitSrc;
 const usingCustomOutfitPortrait =
  effectivePortraitSrc.includes('/ui5/outfits/') || effectivePortraitSrc.includes('/portraits/academy/');

 const calib = resolveBustCrop(rig, tier, effectivePortraitSrc);
 const exprKey = mapEmotionToUi5Key(emotion);
 const accessoryId: UniversalAccessoryId | null = resolveActorAccessory(view, characterId);
 const accMeta = accessoryId
  ? UNIVERSAL_ACCESSORY_META.find(m => m.id === accessoryId) ?? null
  : null;

 const candidateMeshKey =
  !still && !lockedSilhouette && !inverted && !usingCustomOutfitPortrait
   ? resolveCandidateMeshRigKey(characterId, rig, outfitSeries, tier ?? 'base')
   : null;
 const meshActive = candidateMeshKey !== null && meshReadyKey === candidateMeshKey;

 // Sync content box of the painted 768×1024 bitmap inside `<img>` across resize & load
 const syncContentBox = () => {
  const next = measureLiveImgContentBox(hostRef.current, imgRef.current);
  if (!next) return;
  setContentBox(prev =>
   prev &&
   Math.abs(prev.leftPx - next.leftPx) < 0.4 &&
   Math.abs(prev.topPx - next.topPx) < 0.4 &&
   Math.abs(prev.widthPx - next.widthPx) < 0.4 &&
   Math.abs(prev.heightPx - next.heightPx) < 0.4
    ? prev
    : next
  );
 };

 useLayoutEffect(() => {
  syncContentBox();
  if (typeof ResizeObserver === 'undefined') return;
  const ro = new ResizeObserver(() => syncContentBox());
  if (hostRef.current) ro.observe(hostRef.current);
  if (imgRef.current) ro.observe(imgRef.current);
  return () => ro.disconnect();
 }, [effectivePortraitSrc, inverted]);

 // Plan B (`spine-webgl`) 2.5D Micro-Skeletal Mesh Rig lifecycle
 useEffect(() => {
  setMeshReadyKey(null);
  meshCtrlRef.current?.destroy();
  meshCtrlRef.current = null;

  if (!candidateMeshKey || typeof window === 'undefined') return;
  const mountNode = meshHostRef.current;
  if (!mountNode) return;

  let alive = true;
  void loadUi5ArtCatalog().then(() => {
   if (!alive || !meshHostRef.current) return;
   const ctrl = mountStageMeshController(meshHostRef.current, candidateMeshKey, exprKey, {
    onReady: () => {
     if (alive) setMeshReadyKey(candidateMeshKey);
    },
    onFallback: () => {
     if (alive) setMeshReadyKey(null);
    },
    onFrameAccessory: resolveAnchor => {
     const el = accessoryElRef.current;
     if (!el || !alive) return;
     const anchorName = (el.dataset.accessoryAnchor as StageAccessoryAnchorName | undefined) ?? 'headTop';
     const xf = resolveAnchor(anchorName);
     const scaleStr = el.style.getPropertyValue('--ui5-acc-scale') || '1';
     const baseAccScale = Number.parseFloat(scaleStr) || 1;
     el.style.left = `${xf.leftPct.toFixed(2)}%`;
     el.style.top = `${xf.topPct.toFixed(2)}%`;
     el.style.transform = `translate(-50%, -50%) rotate(${xf.rotDeg.toFixed(2)}deg) scale(${(
      baseAccScale * xf.scale
     ).toFixed(3)})`;
    }
   });
   meshCtrlRef.current = ctrl;
  });

  return () => {
   alive = false;
   meshCtrlRef.current?.destroy();
   meshCtrlRef.current = null;
  };
 }, [candidateMeshKey]);

 useEffect(() => {
  meshCtrlRef.current?.setEmotion(exprKey);
 }, [exprKey, meshActive]);

 // Lazy check for optional Thread 1 bitmap face patch (only on matching canonical base/flagship portrait; 0 HTTP 404s)
 useEffect(() => {
  if (meshActive || usingCustomOutfitPortrait || lockedSilhouette) {
   setPatchState(null);
   return;
  }
  let alive = true;
  void loadUi5ArtCatalog().then(async () => {
   if (!alive) return;
   const targetKey: Ui5FaceExpressionKey = blinking ? 'blink' : exprKey;
   const patch = resolveUi5FacePatch(rig.replace(/_academy$/, ''), targetKey, tier ?? 'base');
   if (patch?.rectPct && (await isUi5AssetAvailable(patch.url))) {
    if (alive) setPatchState({url: patch.url, rectPct: patch.rectPct});
   } else if (alive) {
    setPatchState(null);
   }
  });
  return () => {
   alive = false;
  };
 }, [characterId, rig, tier, exprKey, blinking, meshActive, usingCustomOutfitPortrait, lockedSilhouette]);

 // Deterministic non-RNG blink loop (3.2s .. 5.6s) for Plan A
 useEffect(() => {
  if (typeof window === 'undefined' || still || lockedSilhouette || meshActive) {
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
 }, [characterId, still, lockedSilhouette, meshActive]);

 // Syllable lip-sync pulse on speakingKey change or explicit triggerStageActorSpeech
 useEffect(() => {
  if (typeof window === 'undefined' || still || !speakingKey) return;
  meshCtrlRef.current?.triggerSpeech(3);
  setSpeakingPulse(true);
  const t = globalThis.setTimeout(() => setSpeakingPulse(false), 380);
  return () => globalThis.clearTimeout(t);
 }, [speakingKey, still]);

 useEffect(() => {
  if (typeof window === 'undefined') return;
  const onSpeech = (targetId: string, syllables: number) => {
   if (targetId !== characterId || still) return;
   meshCtrlRef.current?.triggerSpeech(syllables);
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
 const accScale =
  contentBox && contentBox.widthPx > 0
   ? Number(Math.max(0.38, Math.min(1.32, contentBox.widthPx / 236)).toFixed(3))
   : 1;
 const accAnchorPos =
  accMeta?.anchor === 'headTop'
   ? {left: `${eyeX}%`, top: `${Math.max(2, headTopY + 2.5)}%`}
   : accMeta?.anchor === 'faceCenter'
     ? {left: `${eyeX}%`, top: `${eyeY + 0.5}%`}
     : {left: `${Math.min(82, eyeX + 14)}%`, top: `${Math.min(78, eyeY + 24)}%`};

 const fitFrameStyle: Record<string, string> | undefined =
  contentBox && contentBox.widthPx > 0 && contentBox.heightPx > 0
   ? {
      left: `${contentBox.leftPx}px`,
      top: `${contentBox.topPx}px`,
      width: `${contentBox.widthPx}px`,
      height: `${contentBox.heightPx}px`,
      right: 'auto',
      bottom: 'auto'
     }
   : undefined;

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
   data-stage-driver={meshActive ? 'spine-webgl' : 'layered-25d'}
   onPointerMove={e => {
    if (still) return;
    const el = hostRef.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    if (r.width <= 0 || r.height <= 0) return;
    const nx = ((e.clientX - r.left) / r.width - 0.5) * 2;
    const ny = ((e.clientY - r.top) / r.height - 0.5) * 2;
    meshCtrlRef.current?.setPointerNormalized(nx, ny);
    setParallax({
     x: Number((nx * 3.5).toFixed(2)),
     y: Number((ny * 2.5).toFixed(2))
    });
   }}
   onPointerLeave={() => {
    meshCtrlRef.current?.setPointerNormalized(0, 0);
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

   {/* Layer 1: Canonical Single <img> Geometry Contract (opacity: 0 when Plan B mesh canvas is active) */}
   <img
    ref={imgRef}
    key={effectivePortraitSrc}
    src={effectivePortraitSrc}
    alt={alt}
    onLoad={syncContentBox}
    style={meshActive ? {opacity: 0} : undefined}
   />

   {/* Layer 2 & 3: Pixel-Aligned 768×1024 Content Box for Plan B Mesh Canvas, Face Patch & Accessories */}
   <span class="ui5-stage-fit-frame" style={fitFrameStyle} aria-hidden="true">
    <span ref={meshHostRef} class="ui5-stage-mesh-host" />

    {!lockedSilhouette &&
     !meshActive &&
     (patchState ? (
      <span
       class="ui5-face-patch-layer"
       style={{
        backgroundImage: `url("${patchState.url}")`,
        left: `${patchState.rectPct[0]}%`,
        top: `${patchState.rectPct[1]}%`,
        width: `${patchState.rectPct[2]}%`,
        height: `${patchState.rectPct[3]}%`
       }}
      />
     ) : (
      <svg class="ui5-procedural-face-svg" viewBox="0 0 100 100" preserveAspectRatio="none">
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

    {/* Layer 3: Equipped Universal Accessory Anchored Overlay (Preact SVG, 0 <img>, follows bone in Plan B) */}
    {!lockedSilhouette && accessoryId && (
     <span
      ref={accessoryElRef}
      class="ui5-stage-accessory-anchor"
      data-accessory-anchor={accMeta?.anchor ?? 'headTop'}
      style={
       {
        left: accAnchorPos.left,
        top: accAnchorPos.top,
        '--ui5-acc-scale': String(accScale),
        transform: `translate(-50%, -50%) scale(${accScale})`
       } as Record<string, string>
      }
     >
      <AccessorySvgBadge id={accessoryId} size={34} />
     </span>
    )}
   </span>

   {children}
  </div>
 );
}
