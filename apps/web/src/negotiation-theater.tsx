import { useState } from 'preact/hooks';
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
 * UI 3.1 Dual-Portrait Negotiation Theater (`NegotiationTheater`).
 * Powers Silicon Metro S6 Hearing, M7 Commission Scope Negotiation, and Studio PendingChoice Events.
 * Upper stage: walnut/sunlit meeting backdrop, left client/event emblem + speech bubble,
 * right lead speaker + partner `768×1024` half-body portraits with live hover mood preview.
 */
export function NegotiationTheater({
 view,
 english,
 backdropSrc,
 leftAvatarSrc,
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
 backdropSrc?: string | null | undefined;
 leftAvatarSrc?: string | null | undefined;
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
 const [hoveredOptionId, setHoveredOptionId] = useState<string | null>(null);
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

 return (
  <div class="ui3-theater-shell" data-mood={activeMood}>
   <div class="ui3-theater-stage">
    <img
     class="ui3-theater-backdrop"
     src={backdropSrc || ritualBackdropArt}
     alt=""
     aria-hidden="true"
    />
    <div class="ui3-theater-vignette" aria-hidden="true" />

    <div class="ui3-theater-left">
     {leftAvatarSrc && (
      <div class="ui3-theater-client-frame" data-tip={leftTip}>
       <img src={leftAvatarSrc} alt="" />
      </div>
     )}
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
        tag: english ? 'Co-speaker' : '助阵搭档'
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
    {options.map(opt => (
     <button
      key={opt.id}
      type="button"
      class={`ui3-theater-opt tone-${opt.badgeTone ?? 'info'}`}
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
     >
      <span class="ui3-theater-opt-line">{opt.dialogue}</span>
      <span class={`ui3-theater-opt-badge tone-${opt.badgeTone ?? 'info'}`}>{opt.badgeText}</span>
     </button>
    ))}
   </div>
  </div>
 );
}
