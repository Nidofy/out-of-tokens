import { useEffect, useState } from 'preact/hooks';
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

function prefersReducedMotion(): boolean {
 if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false;
 return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/**
 * Three-Tier Non-Text Cutscene & Manga Theater Director (`CutsceneDirector`):
 * 1. `-12°` Slash `Cut-In` (`1.55s`, `pointer-events: none`, zero blocking)
 * 2. 3-Panel Dynamic Halftone Manga (`0ms -> 380ms -> 760ms` panel slam + SFX stickers + shake;
 *    instant static 3-panel card with zero shake in `?motion=still` / `prefers-reduced-motion`)
 * 3. Two-Shot Stop-Motion Polaroid Snapshots (meals / gifts / tea / duo / Metro contract signing)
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
 const staticMode = still || prefersReducedMotion();
 const [visiblePanels, setVisiblePanels] = useState<number>(3);
 const [shaking, setShaking] = useState(false);
 const [visibleShots, setVisibleShots] = useState<number>(2);

 useEffect(() => {
  if (!activeCutIn) return;
  const t = window.setTimeout(onDismissCutIn, staticMode ? 1200 : 1580);
  return () => window.clearTimeout(t);
 }, [activeCutIn?.id, staticMode, onDismissCutIn]);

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
  const t2 = window.setTimeout(() => setVisiblePanels(2), 380);
  const t3 = window.setTimeout(() => setVisiblePanels(3), 780);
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

 useEffect(() => {
  if (!activePolaroid) return;
  if (staticMode) {
   setVisibleShots(2);
  } else {
   setVisibleShots(1);
   const t2 = window.setTimeout(() => setVisibleShots(2), 320);
   const tAuto = window.setTimeout(onDismissPolaroid, 2100);
   return () => {
    window.clearTimeout(t2);
    window.clearTimeout(tAuto);
   };
  }
  const tStatic = window.setTimeout(onDismissPolaroid, 1800);
  return () => window.clearTimeout(tStatic);
 }, [activePolaroid?.entryId, staticMode, onDismissPolaroid]);

 useEffect(() => {
  if (!miniToast) return;
  const t = window.setTimeout(onDismissToast, 2200);
  return () => window.clearTimeout(t);
 }, [miniToast?.id, onDismissToast]);

 useEffect(() => {
  if (!activeManga && !activePolaroid) return;
  const onKey = (e: KeyboardEvent) => {
   if (e.key === 'Escape') {
    e.preventDefault();
    e.stopPropagation();
    if (activeManga) onDismissManga();
    else if (activePolaroid) onDismissPolaroid();
   }
  };
  window.addEventListener('keydown', onKey, true);
  return () => window.removeEventListener('keydown', onKey, true);
 }, [activeManga, activePolaroid, onDismissManga, onDismissPolaroid]);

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
    <div
     class={`ui3-manga-overlay${shaking && !staticMode ? ' is-shaking' : ''}${staticMode ? ' is-still' : ''}`}
     data-manga={activeManga.id}
     data-still={staticMode ? 'true' : 'false'}
     role="dialog"
     aria-modal="true"
     aria-label={tr(activeManga.titleZh, activeManga.titleEn)}
     onClick={onDismissManga}
    >
     <div class="ui3-manga-stage" onClick={e => e.stopPropagation()}>
      <header class="ui3-manga-head">
       <div class="ui3-manga-title-wrap">
        <span class="ui3-manga-tag">{tr(activeManga.tagZh, activeManga.tagEn)}</span>
        <h3>{tr(activeManga.titleZh, activeManga.titleEn)}</h3>
       </div>
       <button type="button" class="ui3-manga-close" onClick={onDismissManga}>
        ✕ {tr('点击任意处继续', 'Click anywhere to continue')}
       </button>
      </header>

      <div class="ui3-manga-grid">
       {activeManga.panels.map((panel, idx) => {
        const shown = visiblePanels >= idx + 1;
        return (
         <article
          key={idx}
          class={`ui3-manga-panel${shown ? ' is-shown' : ' is-pending'} tone-${panel.tone ?? 'light'}`}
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
    </div>
   )}

   {/* Tier 3: Stop-Motion Two-Shot Polaroid Snapshots */}
   {activePolaroid && (
    <div
     class={`ui3-polaroid-overlay${staticMode ? ' is-still' : ''}`}
     data-polaroid={activePolaroid.entryId}
     onClick={onDismissPolaroid}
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
    </div>
   )}

   {/* Anti-fatigue corner mini-toast for repeat Easter eggs */}
   {miniToast && !activeManga && (
    <button
     type="button"
     class="ui3-manga-minitoast"
     onClick={() => {
      onDismissToast();
      onOpenMangaFromToast(miniToast);
     }}
    >
     <span><GameGlyph name="clapper" size={15} /> {tr(miniToast.titleZh, miniToast.titleEn)}</span>
     <small>{tr('回看 ▶', 'Replay ▶')}</small>
    </button>
   )}
  </>
 );
}
