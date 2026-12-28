import { h } from 'preact';
import { useEffect, useState } from 'preact/hooks';
import { isLiquid } from 'oot-core';
import type { GameView } from 'oot-platform';
import { GameGlyph } from './game-glyphs.js';
import type { GameGlyphName } from './game-glyphs.js';
import type { ActorHeadAnchor } from './office-scene.js';

export interface StagePopupBeat {
 id: string;
 actorId: string;
 text: string;
 glyph?: GameGlyphName | undefined;
 tone: 'wp' | 'bounty' | 'synergy' | 'stall';
 delayMs: number;
}

/**
 * Pure presentation diff for the 0.85s MapleStory-style workshop turn montage.
 * Never mutates state or consumes RNG. Zero OS system emojis.
 */
export function computeTurnMontage(
 prevView: GameView,
 nextView: GameView,
 english: boolean
): StagePopupBeat[] {
 if (nextView.absoluteSlot <= prevView.absoluteSlot) return [];
 const tr = (zh: string, en: string) => (english ? en : zh);
 const beats: StagePopupBeat[] = [];
 let seq = 0;

 for (const nextJob of nextView.jobs) {
  const prevJob = prevView.jobs.find(j => j.id === nextJob.id);
  if (!prevJob) continue;
  const deltaWP = nextJob.progress - prevJob.progress;
  if (deltaWP > 0.05 && nextJob.team.length > 0) {
   const workers = nextJob.team.filter(m => m.role === 'worker' || m.role === 'tool');
   const targets = workers.length > 0 ? workers : nextJob.team;
   const lead = targets[0]!;
   beats.push({
    id: `wp:${nextView.absoluteSlot}:${nextJob.id}:${lead.character}:${seq}`,
    actorId: lead.character,
    text: targets.length > 1 ? `${tr('团队', 'Team')} +${deltaWP.toFixed(1)} WP ✦` : `+${deltaWP.toFixed(1)} WP ✦`,
    tone: 'wp',
    delayMs: Math.min(260, seq * 95)
   });
   seq++;
  }
  if (
   nextJob.handover?.kind === 'legacy' &&
   prevJob.handover?.kind === 'legacy' &&
   nextJob.handover.bounty > prevJob.handover.bounty
  ) {
   const bountyDelta = Math.round(nextJob.handover.bounty - prevJob.handover.bounty);
   const reviewer =
    nextJob.team.find(m => m.role === 'reviewer')?.character ??
    nextJob.team[0]?.character;
   if (reviewer && bountyDelta > 0) {
    beats.push({
     id: `bounty:${nextView.absoluteSlot}:${nextJob.id}:${reviewer}`,
     actorId: reviewer,
     glyph: 'hazard',
     text: `+¥${bountyDelta}`,
     tone: 'bounty',
     delayMs: 120
    });
   }
  }
 }

 if (nextView.campaign?.studio && nextView.office && !nextView.possibleStops.includes('glm')) {
  const res = nextView.office.reservations['glm'];
  const item = res && nextView.office.items.find(i => i.id === res.item);
  if (item?.slot?.startsWith('work-') && item.kind !== 'focus-pod' && Number(item.slot.slice(5)) % 4 === 0) {
   const order = Number(item.slot.slice(5));
   const serverSlot = order <= 8 ? 'server-1' : 'server-2';
   const whiteNoise = nextView.campaign.studio.whiteNoise;
   const hasRackHum = nextView.office.items.some(
    x => x.slot === serverSlot && (x.kind === 'gpu-rack' || (isLiquid(x.kind) && whiteNoise.includes(x.id)))
   );
   if (hasRackHum) {
    beats.push({
     id: `noise:${nextView.absoluteSlot}:glm`,
     actorId: 'glm',
     text: '♪ +5%',
     tone: 'synergy',
     delayMs: 180
    });
   }
  }
 }

 for (const stalledId of nextView.possibleStops) {
  if (!beats.some(b => b.actorId === stalledId && b.tone === 'wp')) {
   beats.push({
    id: `stall:${nextView.absoluteSlot}:${stalledId}`,
    actorId: stalledId,
    glyph: 'warning',
    text: tr('算力受限', 'Stalled'),
    tone: 'stall',
    delayMs: 60
   });
  }
 }

 return beats.slice(0, 8);
}

export function StageTurnMontageOverlay({
 beats,
 anchors,
 still
}: {
 beats: readonly StagePopupBeat[];
 anchors: { subscribe: (fn: (m: Record<string, ActorHeadAnchor>) => void) => () => void; read: () => Record<string, ActorHeadAnchor> };
 still: boolean;
}) {
 const [headMap, setHeadMap] = useState<Record<string, ActorHeadAnchor>>(() => anchors.read());
 useEffect(() => anchors.subscribe(setHeadMap), [anchors]);

 if (still || beats.length === 0) return null;

 return h(
  'div',
  { class: 'ui3-turn-montage-layer', 'aria-hidden': 'true' },
  beats.map(b => {
   const pt = headMap[b.actorId];
   if (!pt || !pt.visible) return null;
   return h(
    'span',
    {
     key: b.id,
     class: `ui3-stage-popup is-${b.tone}${b.tone === 'wp' || b.tone === 'bounty' ? ' ui4-display-numeral' : ''}`,
     style: {
      left: `${pt.x}px`,
      top: `${Math.max(54, pt.y - 12)}px`,
      animationDelay: `${b.delayMs}ms`
     }
    },
    b.glyph ? h(GameGlyph, { name: b.glyph, size: 13 }) : null,
    b.glyph ? ` ${b.text}` : b.text
   );
  })
 );
}
