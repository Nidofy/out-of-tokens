import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import type { ComponentChildren } from 'preact';
import type { GameView } from 'oot-platform';
import { rigId } from './art/appearance.js';
import {
 isFlagshipVersion,
 resolveCharacterStageArt,
 resolveExpressionAvatarArt
} from './art/portrait-resolver.js';
import type { PortraitEmotion } from './art/portrait-resolver.js';
import { ritualBackdropArt } from './generated-art.js';
import { names } from './presentation.js';
import { buildTipText } from './tooltip-copy.js';
import { GameGlyph } from './game-glyphs.js';
import type { GameGlyphName } from './game-glyphs.js';

export interface TheaterOptionItem {
 id: string;
 dialogue: string;
 mood: Exclude<PortraitEmotion, 'default'>;
 moodLabel: string;
 badgeText: string;
 badgeTone?: 'good' | 'info' | 'warn' | 'muted' | undefined;
 disabled?: boolean | undefined;
 tipTitle: string;
 tipTag?: string | undefined;
 tipLines?: readonly (string | null | undefined | false)[] | undefined;
 tipNote?: string | undefined;
 dataAnswer?: string | undefined;
 onSelect: () => void;
}

/**
 * UI 4.0 Craft 4: Frameless Widescreen 60% Dual-Portrait Negotiation Theater (`NegotiationTheater`).
 * Supports:
 * - `variant="cinematic"`: Honkai: Star Rail / Fire Emblem style frameless full-screen letterbox stage
 *   with 58vh–64vh break-frame `768×1024` portraits rising directly from the bottom edge, walnut & brass
 *   dialogue coffer, floating skewed option blades, keyboard focus trap & `1–4` hotkeys.
 * - `variant="embedded"`: compact inline stage inside workbench cards (with optional 1-tap expand).
 */
export function NegotiationTheater({
 view,
 english,
 variant = 'embedded',
 eyebrow,
 title,
 onClose,
 closeLabel,
 onExpandCinematic,
 backdropSrc,
 leftAvatarSrc,
 leftEmblem,
 leftSpeakerName,
 leftRoleBadge,
 leftPromptText,
 leftPromptAttr,
 leftTip,
 primaryActorId,
 partnerActorId,
 baseMood,
 baseMoodLabel,
 headerControls,
 options
}: {
 view: GameView;
 english: boolean;
 variant?: 'embedded' | 'cinematic' | undefined;
 eyebrow?: string | undefined;
 title?: string | undefined;
 onClose?: (() => void) | undefined;
 closeLabel?: string | undefined;
 onExpandCinematic?: (() => void) | undefined;
 backdropSrc?: string | null | undefined;
 leftAvatarSrc?: string | null | undefined;
 leftEmblem?: GameGlyphName | undefined;
 leftSpeakerName: string;
 leftRoleBadge?: string | undefined;
 leftPromptText: string;
 leftPromptAttr?: string | undefined;
 leftTip?: string | undefined;
 primaryActorId: string;
 partnerActorId?: string | null | undefined;
 baseMood: Exclude<PortraitEmotion, 'default'>;
 baseMoodLabel: string;
 headerControls?: ComponentChildren;
 options: readonly TheaterOptionItem[];
}) {
 const tr = (zh: string, en: string) => (english ? en : zh);
 const [hoveredOptionId, setHoveredOptionId] = useState<string | null>(null);
 const hostRef = useRef<HTMLDivElement>(null);
 const cbRef = useRef({ options, onClose });
 cbRef.current = { options, onClose };

 const hovered = options.find(o => o.id === hoveredOptionId);
 const activeMood = hovered?.mood ?? baseMood;
 const activeMoodLabel = hovered?.moodLabel ?? baseMoodLabel;

 const primaryMember = view.actors.find(a => a.id === primaryActorId);
 const primaryRig = rigId(view, primaryActorId);
 const primaryStage = resolveCharacterStageArt(primaryRig, {
  versionId: primaryMember?.version,
  forceForm: isFlagshipVersion(primaryActorId, primaryMember?.version) ? 'flagship' : 'base'
 });

 const validPartnerId =
  partnerActorId && partnerActorId !== primaryActorId ? partnerActorId : null;
 const partnerMember = validPartnerId ? view.actors.find(a => a.id === validPartnerId) : undefined;
 const partnerRig = validPartnerId ? rigId(view, validPartnerId) : null;
 const partnerStage =
  validPartnerId && partnerRig
   ? resolveCharacterStageArt(partnerRig, {
      versionId: partnerMember?.version,
      forceForm: isFlagshipVersion(validPartnerId, partnerMember?.version) ? 'flagship' : 'base'
     })
   : null;

 useLayoutEffect(() => {
  if (variant !== 'cinematic') return;
  const el = hostRef.current as (HTMLDivElement & { showPopover?: () => void; hidePopover?: () => void }) | null;
  if (!el) return;
  try {
   if (typeof el.showPopover === 'function') {
    if (!el.matches(':popover-open')) el.showPopover();
   }
  } catch {
   // Fallback to fixed viewport layer when Popover API is unavailable.
  }
  return () => {
   try {
    if (typeof el.hidePopover === 'function' && el.matches(':popover-open')) el.hidePopover();
   } catch {
    // Ignore cleanup errors on detached nodes.
   }
  };
 }, [variant]);

 useEffect(() => {
  if (variant !== 'cinematic') return;
  const root = hostRef.current;
  const previousFocus = document.activeElement as HTMLElement | null;
  const firstBtn = root?.querySelector<HTMLElement>('.ui3-theater-opt:not(:disabled), button:not(:disabled)');
  (firstBtn ?? root)?.focus({ preventScroll: true });

  const onKey = (e: KeyboardEvent) => {
   if (document.querySelector('#ui3-smart-tooltip.is-open') && e.key === 'Escape') return;
   if (e.key === 'Escape' && cbRef.current.onClose) {
    e.preventDefault();
    e.stopPropagation();
    e.stopImmediatePropagation();
    cbRef.current.onClose();
    return;
   }
   if (/^[1-4]$/.test(e.key) && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey) {
    const targetTag = (e.target as HTMLElement | null)?.tagName;
    if (targetTag === 'INPUT' || targetTag === 'TEXTAREA') return;
    const idx = Number(e.key) - 1;
    const opt = cbRef.current.options[idx];
    if (opt) {
     e.preventDefault();
     e.stopPropagation();
     e.stopImmediatePropagation();
     setHoveredOptionId(opt.id);
     const btns = root?.querySelectorAll<HTMLButtonElement>('.ui3-theater-opt');
     const btn = btns?.[idx];
     if (btn) {
      btn.scrollIntoView?.({ block: 'nearest' });
      if (!btn.disabled) btn.focus({ preventScroll: true });
     }
     return;
    }
   }
   if ((e.key === 'Enter' || e.key === ' ') && e.repeat) {
    e.preventDefault();
    e.stopPropagation();
    return;
   }
   if (e.key === 'Tab' && root) {
    const focusables = Array.from(root.querySelectorAll<HTMLElement>('button:not(:disabled), summary, [tabindex]:not([tabindex="-1"])')).filter(
     el => el.getClientRects().length > 0
    );
    if (focusables.length === 0) return;
    const first = focusables[0]!;
    const last = focusables[focusables.length - 1]!;
    if (e.shiftKey && (document.activeElement === first || !root.contains(document.activeElement))) {
     e.preventDefault();
     last.focus({ preventScroll: true });
    } else if (!e.shiftKey && (document.activeElement === last || !root.contains(document.activeElement))) {
     e.preventDefault();
     first.focus({ preventScroll: true });
    }
   }
  };
  window.addEventListener('keydown', onKey, true);
  return () => {
   window.removeEventListener('keydown', onKey, true);
   requestAnimationFrame(() => {
    if (previousFocus?.isConnected && !previousFocus.closest('[inert],[hidden],dialog:not([open])')) {
     previousFocus.focus({ preventScroll: true });
    }
   });
  };
 }, [variant]);

 const renderClientEmblem = () =>
  leftAvatarSrc ? (
   <div class="ui3-theater-client-frame" data-tip={leftTip}>
    <img src={leftAvatarSrc} alt="" />
   </div>
  ) : leftEmblem ? (
   <div class="ui3-theater-client-frame is-emblem" data-tip={leftTip}>
    <GameGlyph name={leftEmblem} size={44} />
   </div>
  ) : null;

 const renderOptionButtons = (bladeStyle: boolean) =>
  options.map((opt, idx) => (
   <button
    key={opt.id}
    type="button"
    class={`ui3-theater-opt${bladeStyle ? ' ui4-option-blade' : ''} tone-${opt.badgeTone ?? 'info'}`}
    data-answer={opt.dataAnswer}
    disabled={opt.disabled}
    onPointerEnter={() => setHoveredOptionId(opt.id)}
    onPointerLeave={() => setHoveredOptionId(cur => (cur === opt.id ? null : cur))}
    onFocus={() => setHoveredOptionId(opt.id)}
    onBlur={() => setHoveredOptionId(cur => (cur === opt.id ? null : cur))}
    data-tip={buildTipText({
     title: opt.tipTitle,
     tag: opt.tipTag,
     lines: opt.tipLines,
     note: opt.tipNote
    })}
    onClick={opt.onSelect}
    onKeyDown={e => {
     if ((e.key === 'Enter' || e.key === ' ') && e.repeat) {
      e.preventDefault();
      e.stopPropagation();
     }
    }}
   >
    <span class="ui3-theater-opt-line">
     {bladeStyle && <kbd class="ui4-blade-hotkey">{idx + 1}</kbd>}
     <span>{opt.dialogue}</span>
    </span>
    <span class={`ui3-theater-opt-badge tone-${opt.badgeTone ?? 'info'}`}>{opt.badgeText}</span>
   </button>
  ));

 if (variant === 'cinematic') {
  return (
   <div
    ref={hostRef}
    tabIndex={-1}
    class="ui4-cinematic-theater"
    data-theater-variant="cinematic"
    data-mood={activeMood}
    role="dialog"
    aria-modal="true"
    aria-label={title ?? leftSpeakerName}
    {...({ popover: 'manual' } as Record<string, string>)}
   >
    {backdropSrc && (
     <img
      class="ui4-cinematic-backdrop"
      src={backdropSrc}
      alt=""
      aria-hidden="true"
     />
    )}
    <div class="ui4-cinematic-vignette" aria-hidden="true" />

    {/* Top Black & Gold Letterbox Bar */}
    <header class="ui4-letterbox-bar is-top">
     <span class="ui4-letterbox-eyebrow">
      ◆ {eyebrow ?? (title ?? leftSpeakerName)}
     </span>
     <div class="ui4-letterbox-right">
      <span class="ui4-letterbox-hint">
       {tr('按 1–4 预演神态与条款 · Enter 或点击确认', 'Press 1–4 to preview · Enter or click to confirm')}
      </span>
      {onClose && (
       <button type="button" class="ui4-letterbox-close" onClick={onClose}>
        {closeLabel ?? tr('返回标书 (Esc)', 'Back to brief (Esc)')}
       </button>
      )}
     </div>
    </header>

    {/* Center Stage: Left Client/Crest + 60vh Break-Frame Dual Portraits + Right Floating Option Blades */}
    <div class="ui4-cinematic-main">
     {/* Left speaker & walnut dialogue coffer */}
     <div class="ui4-cinematic-dialogue-col">
      <div class="ui4-cinematic-speaker-row">
       {renderClientEmblem()}
       <div class="ui4-cinematic-speaker-tag">
        <span>{leftSpeakerName}</span>
        {leftRoleBadge && <small>{leftRoleBadge}</small>}
        {title && <strong>{title}</strong>}
       </div>
      </div>

      <div class="ui4-dialogue-coffer">
       <p data-prompt={leftPromptAttr}>{leftPromptText}</p>
      </div>

      {headerControls && <div class="ui4-cinematic-controls">{headerControls}</div>}
     </div>

     {/* Center-Right: 58vh–64vh Full High-Res 768×1024 Dual Portraits rising framelessly from bottom */}
     <div class="ui4-cinematic-portraits">
      {partnerStage && validPartnerId && (
       <div
        class="ui4-cinematic-portrait is-partner"
        data-tip={buildTipText({
         title: `${names[validPartnerId] ?? validPartnerId}`,
         tag: tr('助阵搭档', 'Co-speaker')
        })}
       >
        <img src={partnerStage.src} alt={names[validPartnerId] ?? validPartnerId} />
       </div>
      )}
      <div
       class="ui4-cinematic-portrait is-lead"
       data-tip={buildTipText({
        title: `${names[primaryActorId] ?? primaryActorId}`,
        tag: activeMoodLabel
       })}
      >
       <img src={primaryStage.src} alt={names[primaryActorId] ?? primaryActorId} />
       <div class="ui3-theater-mood-pill ui4-cinematic-mood-pill">
        <img src={resolveExpressionAvatarArt(primaryRig, activeMood)} alt="" />
        <span>{activeMoodLabel}</span>
       </div>
      </div>
     </div>

     {/* Right: Floating Skewed Brass Option Blades */}
     <div class="ui4-option-blades" role="group" aria-label={tr('对话应答选项', 'Dialogue choices')}>
      {renderOptionButtons(true)}
     </div>
    </div>

    {/* Bottom Letterbox Bar */}
    <footer class="ui4-letterbox-bar is-bottom" aria-hidden="true">
     <span>STUDIO OUT OF TOKENS · {names[primaryActorId] ?? primaryActorId}{validPartnerId ? ` × ${names[validPartnerId] ?? validPartnerId}` : ''}</span>
    </footer>
   </div>
  );
 }

 return (
  <div class="ui3-theater-shell" data-theater-variant="embedded" data-mood={activeMood}>
   <div class="ui3-theater-stage">
    <img
     class="ui3-theater-backdrop"
     src={backdropSrc || ritualBackdropArt}
     alt=""
     aria-hidden="true"
    />
    <div class="ui3-theater-vignette" aria-hidden="true" />

    {onExpandCinematic && (
     <button
      type="button"
      class="ui4-theater-expand-btn"
      data-tip={buildTipText({
       title: tr('展开无框宽银幕 60% 大立绘剧场', 'Expand to frameless widescreen theater')
      })}
      onClick={onExpandCinematic}
     >
      <GameGlyph name="stage-prism" size={14} /> {tr('宽银幕剧场', 'Widescreen')}
     </button>
    )}

    <div class="ui3-theater-left">
     {renderClientEmblem()}
     <div class="ui3-theater-speech">
      <div class="ui3-theater-speech-head">
       <span class="ui3-theater-speaker-chip">{leftSpeakerName}</span>
       {leftRoleBadge && <small>{leftRoleBadge}</small>}
      </div>
      <p data-prompt={leftPromptAttr}>{leftPromptText}</p>
     </div>
    </div>

    <div class="ui3-theater-right">
     {partnerStage && validPartnerId && (
      <div
       class="ui3-theater-portrait is-partner"
       data-tip={buildTipText({
        title: `${names[validPartnerId] ?? validPartnerId}`,
        tag: tr('助阵搭档', 'Co-speaker')
       })}
      >
       <img src={partnerStage.src} alt={names[validPartnerId] ?? validPartnerId} />
      </div>
     )}
     <div
      class="ui3-theater-portrait is-lead"
      data-tip={buildTipText({
       title: `${names[primaryActorId] ?? primaryActorId}`,
       tag: activeMoodLabel
      })}
     >
      <img src={primaryStage.src} alt={names[primaryActorId] ?? primaryActorId} />
      <div class="ui3-theater-mood-pill">
       <img src={resolveExpressionAvatarArt(primaryRig, activeMood)} alt="" />
       <span>{activeMoodLabel}</span>
      </div>
     </div>
    </div>
   </div>

   {headerControls && <div class="ui3-theater-controls">{headerControls}</div>}

   <div class="ui3-theater-options">
    {renderOptionButtons(false)}
   </div>
  </div>
 );
}
