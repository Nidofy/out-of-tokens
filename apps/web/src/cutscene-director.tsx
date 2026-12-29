import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import type { GameView } from 'oot-platform';
import { rigId } from './art/appearance.js';
import {
 resolveComicExpressionArt,
 resolvePortraitForManga
} from './cutscene-scripts.js';
import type {
 CutInPayload,
 MangaScriptDef,
 PolaroidCutscenePayload
} from './cutscene-scripts.js';
import { GameGlyph, MangaCenterProp, MangaSfxBurst } from './game-glyphs.js';

function isReducedMotionNow(stillProp: boolean): boolean {
 if (stillProp) return true;
 if (typeof document !== 'undefined' && document.documentElement.dataset.motion === 'still') return true;
 if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
 }
 return false;
}

function syncTopLayerModal(
 el: HTMLDialogElement | null,
 open: boolean
): void {
 if (!el) return;
 try {
  if (open && typeof el.showModal === 'function') {
   if (!el.open) el.showModal();
  } else if (!open && typeof el.close === 'function' && el.open) {
   el.close();
  }
 } catch {
  // Fallback cleanly in SSR/probe environments without native dialog modal stack.
 }
}

/**
 * Three-Tier Non-Text Cutscene & Manga Theater Director (`CutsceneDirector`):
 * 1. `-12°` Slash `Cut-In` (`1.55s` normal / `1.1s` still, stable timer unaffected by parent re-renders)
 * 2. 3-Panel Dynamic Halftone Manga (`#top-layer` popover modal, panel click-to-advance/close, focus trap & 1-layer Escape)
 * 3. Two-Shot Stop-Motion Polaroid Snapshots (`#top-layer` popover so it renders above native `<dialog>` modals like Silicon Metro)
 * 4. Mini corner recall toast when an already-seen Easter egg triggers again
 */
export function CutsceneDirector({
 view,
 english,
 still,
 activeCutIn,
 activeManga,
 activePolaroid,
 miniToast,
 onDismissCutIn,
 onDismissManga,
 onDismissPolaroid,
 onOpenMangaFromToast,
 onDismissToast
}: {
 view: GameView;
 english: boolean;
 still: boolean;
 activeCutIn: CutInPayload | null;
 activeManga: MangaScriptDef | null;
 activePolaroid: PolaroidCutscenePayload | null;
 miniToast: MangaScriptDef | null;
 onDismissCutIn: () => void;
 onDismissManga: () => void;
 onDismissPolaroid: () => void;
 onOpenMangaFromToast: (script: MangaScriptDef) => void;
 onDismissToast: () => void;
}) {
 const tr = (zh: string, en: string) => (english ? en : zh);
 const staticMode = isReducedMotionNow(still);
 const [visiblePanels, setVisiblePanels] = useState<number>(3);
 const [shaking, setShaking] = useState(false);
 const [visibleShots, setVisibleShots] = useState<number>(2);

 const mangaOverlayRef = useRef<HTMLDialogElement>(null);
 const mangaCloseRef = useRef<HTMLButtonElement>(null);
 const polaroidOverlayRef = useRef<HTMLDialogElement>(null);
 const returnFocusRef = useRef<HTMLElement | null>(null);
 const wasModalOpenRef = useRef(false);

 // Capture the trigger element synchronously during render BEFORE `useLayoutEffect` invokes `.showModal()` (#13)
 const modalOpenNow = !!(activeManga || activePolaroid);
 if (modalOpenNow && !wasModalOpenRef.current && typeof document !== 'undefined') {
  const cur = document.activeElement as HTMLElement | null;
  if (cur && cur !== document.body && !cur.closest('.ui3-manga-overlay, .ui3-polaroid-overlay')) {
   returnFocusRef.current = cur;
  }
 }
 wasModalOpenRef.current = modalOpenNow;

 const cbRef = useRef({
  onDismissCutIn,
  onDismissManga,
  onDismissPolaroid,
  onOpenMangaFromToast,
  onDismissToast
 });
 cbRef.current = {
  onDismissCutIn,
  onDismissManga,
  onDismissPolaroid,
  onOpenMangaFromToast,
  onDismissToast
 };

 // Stable Cut-In dismissal timer: keyed strictly on `[activeCutIn?.id, staticMode]` (#08)
 useEffect(() => {
  if (!activeCutIn) return;
  const durationMs = staticMode ? 1100 : 1550;
  const t = window.setTimeout(() => cbRef.current.onDismissCutIn(), durationMs);
  return () => window.clearTimeout(t);
 }, [activeCutIn?.id, staticMode]);

 // 3-Panel Manga progression + top-layer modal promotion
 useLayoutEffect(() => {
  const el = mangaOverlayRef.current;
  syncTopLayerModal(el, !!activeManga);
  return () => syncTopLayerModal(el, false);
 }, [activeManga?.id]);

 useEffect(() => {
  if (!activeManga) {
   setShaking(false);
   return;
  }
  if (staticMode) {
   setVisiblePanels(3);
   setShaking(false);
   return;
  }
  setVisiblePanels(1);
  const t2 = window.setTimeout(() => setVisiblePanels(2), 360);
  const t3 = window.setTimeout(() => setVisiblePanels(3), 740);
  let tShake: number | null = null;
  let tShakeEnd: number | null = null;
  if (activeManga.shakeAtMs > 0) {
   tShake = window.setTimeout(() => {
    setShaking(true);
    tShakeEnd = window.setTimeout(() => setShaking(false), 360);
   }, activeManga.shakeAtMs);
  }
  return () => {
   window.clearTimeout(t2);
   window.clearTimeout(t3);
   if (tShake !== null) window.clearTimeout(tShake);
   if (tShakeEnd !== null) window.clearTimeout(tShakeEnd);
  };
 }, [activeManga?.id, staticMode]);

 // Two-Shot Polaroid progression + `#top-layer` modal promotion above CityDesk `<dialog>` (#12)
 useLayoutEffect(() => {
  const el = polaroidOverlayRef.current;
  syncTopLayerModal(el, !!activePolaroid);
  return () => syncTopLayerModal(el, false);
 }, [activePolaroid?.entryId]);

 useEffect(() => {
  if (!activePolaroid) return;
  if (staticMode) {
   setVisibleShots(2);
   const tStatic = window.setTimeout(() => cbRef.current.onDismissPolaroid(), 1750);
   return () => window.clearTimeout(tStatic);
  }
  setVisibleShots(1);
  const t2 = window.setTimeout(() => setVisibleShots(2), 320);
  const tAuto = window.setTimeout(() => cbRef.current.onDismissPolaroid(), 2200);
  return () => {
   window.clearTimeout(t2);
   window.clearTimeout(tAuto);
  };
 }, [activePolaroid?.entryId, staticMode]);

 useEffect(() => {
  if (!miniToast) return;
  const t = window.setTimeout(() => cbRef.current.onDismissToast(), 2200);
  return () => window.clearTimeout(t);
 }, [miniToast?.id]);

 // Modal focus trap + single-layer Escape dismissal + accurate return focus for Manga & Polaroids (#13, #14)
 useEffect(() => {
  if (!activeManga && !activePolaroid) return;
  if (activeManga) {
   requestAnimationFrame(() => mangaCloseRef.current?.focus({ preventScroll: true }));
  }

  const onKey = (e: KeyboardEvent) => {
   if (e.key === 'Escape') {
    e.preventDefault();
    e.stopPropagation();
    e.stopImmediatePropagation();
    if (activeManga) cbRef.current.onDismissManga();
    else if (activePolaroid) cbRef.current.onDismissPolaroid();
    return;
   }
   if (e.key === 'Tab' && activeManga && mangaOverlayRef.current) {
    const focusables = Array.from(
     mangaOverlayRef.current.querySelectorAll<HTMLElement>('button:not(:disabled), [tabindex]:not([tabindex="-1"])')
    );
    if (focusables.length === 0) {
     e.preventDefault();
     return;
    }
    const first = focusables[0]!;
    const last = focusables[focusables.length - 1]!;
    if (e.shiftKey && (document.activeElement === first || !mangaOverlayRef.current.contains(document.activeElement))) {
     e.preventDefault();
     e.stopPropagation();
     last.focus({ preventScroll: true });
    } else if (!e.shiftKey && (document.activeElement === last || !mangaOverlayRef.current.contains(document.activeElement))) {
     e.preventDefault();
     e.stopPropagation();
     first.focus({ preventScroll: true });
    }
   }
  };
  window.addEventListener('keydown', onKey, true);
  return () => {
   window.removeEventListener('keydown', onKey, true);
   const target = returnFocusRef.current;
   returnFocusRef.current = null;
   if (target) {
    requestAnimationFrame(() => {
     if (target.isConnected && !target.closest('[inert],[hidden],dialog:not([open])')) {
      target.focus({ preventScroll: true });
     }
    });
   }
  };
 }, [activeManga?.id, activePolaroid?.entryId]);

 const handleMangaStageClick = () => {
  if (!staticMode && visiblePanels < 3) {
   setVisiblePanels(3);
   return;
  }
  cbRef.current.onDismissManga();
 };

 return (
  <>
   {/* Tier 1: Non-blocking -12° Slash Cut-In */}
   {activeCutIn && (
    <div
     key={activeCutIn.id}
     class={`ui3-cutin-overlay${staticMode ? ' is-still' : ''}`}
     data-cutin={activeCutIn.id}
     aria-live="polite"
    >
     <div
      class="ui3-cutin-band"
      style={{
       background: activeCutIn.bgGradient,
       borderColor: activeCutIn.accent
      }}
     >
      <div class="ui3-cutin-lead">
       <img
        class="ui3-cutin-face"
        src={resolveComicExpressionArt(rigId(view, activeCutIn.actorId), activeCutIn.emotion)}
        alt=""
        style={{ borderColor: activeCutIn.accent }}
       />
       <div class="ui3-cutin-copy">
        <span class="ui3-cutin-eyebrow" style={{ color: activeCutIn.accent }}>
         {tr(activeCutIn.eyebrowZh, activeCutIn.eyebrowEn)}
        </span>
        <strong class="ui3-cutin-headline">
         <GameGlyph name={activeCutIn.glyph} size={24} />{' '}
         {tr(activeCutIn.headlineZh, activeCutIn.headlineEn)}
        </strong>
       </div>
      </div>
      <span class="ui3-cutin-badge" style={{ borderColor: activeCutIn.accent }}>
       {tr(activeCutIn.badgeZh, activeCutIn.badgeEn)}
      </span>
     </div>
    </div>
   )}

   {/* Tier 2: 3-Panel Dynamic Stop-Motion Halftone Manga */}
   {activeManga && (
    <dialog
     ref={mangaOverlayRef}
     class={`ui3-manga-overlay${shaking && !staticMode ? ' is-shaking' : ''}${staticMode ? ' is-still' : ''}`}
     data-manga={activeManga.id}
     data-still={staticMode ? 'true' : 'false'}
     aria-label={tr(activeManga.titleZh, activeManga.titleEn)}
     onCancel={e => {
      e.preventDefault();
      e.stopPropagation();
      cbRef.current.onDismissManga();
     }}
     onClick={() => cbRef.current.onDismissManga()}
    >
     <div
      class="ui3-manga-stage"
      onClick={e => {
       e.stopPropagation();
       handleMangaStageClick();
      }}
     >
      <header class="ui3-manga-head">
       <div class="ui3-manga-title-wrap">
        <span class="ui3-manga-tag">{tr(activeManga.tagZh, activeManga.tagEn)}</span>
        <h3>{tr(activeManga.titleZh, activeManga.titleEn)}</h3>
       </div>
       <button
        ref={mangaCloseRef}
        type="button"
        class="ui3-manga-close"
        onClick={e => {
         e.stopPropagation();
         cbRef.current.onDismissManga();
        }}
       >
        ✕ {tr('点击任意处继续', 'Click anywhere to continue')}
       </button>
      </header>

      <div class="ui3-manga-grid">
       {activeManga.panels.map((panel, idx) => {
        const shown = visiblePanels >= idx + 1;
        return (
         <article
          key={idx}
          class={`ui3-manga-panel is-p${idx}${shown ? ' is-shown' : ' is-pending'} tone-${panel.tone ?? 'light'}`}
          data-panel-index={idx + 1}
         >
          <div class="ui3-manga-panel-top">
           <span class="ui3-manga-step-num">{idx + 1}</span>
           <MangaSfxBurst text={tr(panel.sfxZh, panel.sfxEn)} color={panel.sfxColor} />
          </div>

          <div class="ui3-manga-frame">
           <svg class="ui4-manga-speedlines" viewBox="0 0 240 160" preserveAspectRatio="none" aria-hidden="true">
            {panel.tone === 'gold' ? (
             <g stroke="rgba(217,119,6,0.22)" stroke-width="2">
              <line x1="120" y1="80" x2="0" y2="0" /><line x1="120" y1="80" x2="60" y2="0" /><line x1="120" y1="80" x2="120" y2="0" /><line x1="120" y1="80" x2="180" y2="0" /><line x1="120" y1="80" x2="240" y2="0" />
              <line x1="120" y1="80" x2="0" y2="80" /><line x1="120" y1="80" x2="240" y2="80" />
              <line x1="120" y1="80" x2="0" y2="160" /><line x1="120" y1="80" x2="60" y2="160" /><line x1="120" y1="80" x2="120" y2="160" /><line x1="120" y1="80" x2="180" y2="160" /><line x1="120" y1="80" x2="240" y2="160" />
             </g>
            ) : panel.tone === 'alert' ? (
             <g stroke="rgba(251,113,133,0.24)" stroke-width="2.2">
              <line x1="120" y1="80" x2="0" y2="12" /><line x1="120" y1="80" x2="36" y2="0" /><line x1="120" y1="80" x2="204" y2="0" /><line x1="120" y1="80" x2="240" y2="12" />
              <line x1="120" y1="80" x2="0" y2="54" /><line x1="120" y1="80" x2="240" y2="54" />
              <line x1="120" y1="80" x2="0" y2="108" /><line x1="120" y1="80" x2="240" y2="108" />
              <line x1="120" y1="80" x2="0" y2="148" /><line x1="120" y1="80" x2="40" y2="160" /><line x1="120" y1="80" x2="200" y2="160" /><line x1="120" y1="80" x2="240" y2="148" />
             </g>
            ) : panel.tone === 'dark' ? (
             <g fill="rgba(254,243,199,0.22)">
              <circle cx="26" cy="24" r="1.8" /><circle cx="212" cy="28" r="2.2" /><circle cx="44" cy="132" r="1.5" /><circle cx="196" cy="126" r="2" /><circle cx="120" cy="18" r="1.6" />
             </g>
            ) : (
             <g stroke="rgba(120,86,48,0.11)" stroke-width="1.5">
              <line x1="0" y1="18" x2="42" y2="48" /><line x1="240" y1="18" x2="198" y2="48" />
              <line x1="0" y1="142" x2="42" y2="112" /><line x1="240" y1="142" x2="198" y2="112" />
             </g>
            )}
           </svg>
           <div class="ui3-manga-actors">
            {panel.actors.map((act, ai) => {
             const src = act.fullPortrait
              ? resolvePortraitForManga(view, act.id)
              : resolveComicExpressionArt(rigId(view, act.id), act.emotion);
             return (
              <img
               key={`${act.id}-${ai}`}
               class={`ui3-manga-actor-img${act.fullPortrait ? ' is-portrait' : ''}${act.inverted ? ' is-inverted' : ''}${act.emotion === 'iron_basin' && !staticMode ? ' is-basin' : ''}`}
               src={src}
               alt=""
              />
             );
            })}
           </div>
           {panel.centerProp && <MangaCenterProp id={panel.centerProp} english={english} />}
           {(panel.badgeZh || panel.badgeEn) && (
            <span class="ui3-manga-effect-pill">
             {tr(panel.badgeZh ?? '', panel.badgeEn ?? '')}
            </span>
           )}
          </div>

          <p class="ui3-manga-caption">{tr(panel.captionZh, panel.captionEn)}</p>
         </article>
        );
       })}
      </div>
     </div>
    </dialog>
   )}

   {/* Tier 3: Stop-Motion Two-Shot Polaroid Snapshots */}
   {activePolaroid && (
    <dialog
     ref={polaroidOverlayRef}
     class={`ui3-polaroid-overlay${staticMode ? ' is-still' : ''}`}
     data-polaroid={activePolaroid.entryId}
     aria-label={tr('工坊拍立得纪念照', 'Studio Polaroid Snapshot')}
     onCancel={e => {
      e.preventDefault();
      e.stopPropagation();
      cbRef.current.onDismissPolaroid();
     }}
     onClick={() => cbRef.current.onDismissPolaroid()}
    >
     <div class="ui3-polaroid-stage">
      {activePolaroid.shots.map((shot, idx) => {
       if (visibleShots < idx + 1) return null;
       return (
        <figure
         key={idx}
         class="ui3-polaroid-card"
         style={{ '--polaroid-rot': shot.rot } as Record<string, string>}
        >
         <i class="ui4-washi-tape" aria-hidden="true" />
         <div class="ui3-polaroid-photo">
          <img src={shot.imgSrc} alt="" />
          <span class="ui3-polaroid-sticker">{tr(shot.stickerZh, shot.stickerEn)}</span>
         </div>
         <figcaption>
          <b>{tr(shot.tagZh, shot.tagEn)}</b>
          {(shot.quoteZh || shot.quoteEn) && (
           <span class="ui3-polaroid-quote">“{tr(shot.quoteZh ?? '', shot.quoteEn ?? '')}”</span>
          )}
          <small><GameGlyph name="camera" size={13} /> {tr('已收入手账纪念册', 'Saved to Journal Album')}</small>
         </figcaption>
        </figure>
       );
      })}
     </div>
    </dialog>
   )}

   {/* Anti-fatigue corner mini-toast for repeat Easter eggs */}
   {miniToast && !activeManga && (
    <button
     type="button"
     class="ui3-manga-minitoast"
     onClick={() => {
      cbRef.current.onDismissToast();
      cbRef.current.onOpenMangaFromToast(miniToast);
     }}
    >
     <GameGlyph name="clapper" size={15} />
     <span>{tr(miniToast.titleZh, miniToast.titleEn)} · {tr('重温漫画', 'Replay')}</span>
    </button>
   )}
  </>
 );
}
