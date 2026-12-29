import {h} from 'preact';
import {useEffect, useState} from 'preact/hooks';
import type {GameView} from 'oot-platform';
import {rigId} from './art/appearance.js';
import {resolveAvatarArt} from './art/portrait-resolver.js';
import {chibiCharacterBase, chibiRigPath} from './chibi-art.js';
import {deskTrinketTip} from './art/desk-trinkets.js';
import {buildTipText} from './tooltip-copy.js';
import {names} from './presentation.js';
import {
 previewDeskSpatialSynergy,
 type SpatialSynergyPreview
} from './ui5-domain-bridge.js';

export interface WorkstationScreenAnchor {
 slot: string;
 itemId: string;
 kind: string;
 zone: 'work' | 'meeting' | 'lounge' | 'server';
 x: number;
 y: number;
 occupiedBy: string | null;
}

export interface ActiveActorDragState {
 actorId: string;
 source: 'floor' | 'tray';
 clientX: number;
 clientY: number;
 tiltDeg: number;
 hoveredSlot: string | null;
 hoveredStandeeDrop: boolean;
 synergies: SpatialSynergyPreview[];
}

export type DropActorHandler = (
 actorId: string,
 target: {kind: 'workstation'; slot: string} | {kind: 'standee'}
) => void;

let workstationAnchors: WorkstationScreenAnchor[] = [];
let latestDragView: GameView | null = null;
/** 0.20.0 `GameSession` (exposes `previewSpatialSynergy`); `null` on the 0.19.1 kernel. */
let latestDragKernel: unknown = null;
let dropHandler: DropActorHandler | null = null;
let activeDrag: ActiveActorDragState | null = null;
const dragListeners = new Set<(state: ActiveActorDragState | null) => void>();
const sitBounceListeners = new Set<(slot: string, actorId: string) => void>();
const decorTapListeners = new Set<(decorId: string) => void>();

export function subscribeWorkshopDecorTap(fn: (decorId: string) => void): () => void {
 decorTapListeners.add(fn);
 return () => {
  decorTapListeners.delete(fn);
 };
}

export function publishWorkshopDecorTap(decorId: string): void {
 for (const fn of decorTapListeners) fn(decorId);
}

function notifyDragListeners(): void {
 for (const fn of dragListeners) fn(activeDrag);
}

export function subscribeActorDrag(
 fn: (state: ActiveActorDragState | null) => void
): () => void {
 dragListeners.add(fn);
 return () => {
  dragListeners.delete(fn);
 };
}

export function peekActorDrag(): ActiveActorDragState | null {
 return activeDrag;
}

export function publishWorkstationScreenAnchors(next: WorkstationScreenAnchor[]): void {
 workstationAnchors = next;
 const sig = next.map(a => `${a.slot}:${a.occupiedBy ?? ''}:${Math.round(a.x)}:${Math.round(a.y)}`).join('|');
 if (sig !== anchorSignature) {
  anchorSignature = sig;
  for (const fn of anchorListeners) fn(next);
 }
}

const anchorListeners = new Set<(next: readonly WorkstationScreenAnchor[]) => void>();
let anchorSignature = '';

export function subscribeWorkstationAnchors(fn: (next: readonly WorkstationScreenAnchor[]) => void): () => void {
 anchorListeners.add(fn);
 return () => {
  anchorListeners.delete(fn);
 };
}

/** 0.20.0: lets the drag preview call `session.previewSpatialSynergy` (kernel-authoritative numbers). */
export function registerOfficeDragKernel(kernel: unknown): void {
 latestDragKernel = kernel ?? null;
}

/**
 * UI 5.0 soul pack: hover / focus hotspots over each pinned teammate's desk trinket, exposing the
 * bilingual museum plaque and the owner's first-person quip through the shared `data-tip` system.
 */
export function DeskTrinketHotspots({english, hidden = false}: {english: boolean; hidden?: boolean}) {
 const [anchors, setAnchors] = useState<readonly WorkstationScreenAnchor[]>(() => workstationAnchors);
 useEffect(() => subscribeWorkstationAnchors(setAnchors), []);
 if (hidden) return null;
 const spots = anchors.flatMap(a => {
  if (a.zone !== 'work' || !a.occupiedBy) return [];
  const tip = deskTrinketTip(a.occupiedBy, english);
  return tip ? [{a, tip}] : [];
 });
 if (spots.length === 0) return null;
 return h(
  'div',
  {class: 'ui5-trinket-hotspots', style: {position: 'fixed', inset: '0', pointerEvents: 'none', zIndex: '4'}},
  spots.map(({a, tip}) =>
   h('span', {
    key: a.slot,
    class: 'ui5-trinket-hotspot',
    tabIndex: 0,
    role: 'img',
    'aria-label': `${tip.title}: ${tip.note}`,
    'data-trinket-owner': a.occupiedBy,
    'data-tip': buildTipText({title: tip.title, tag: tip.quote, note: tip.note}),
    style: {
     position: 'absolute',
     left: `${Math.round(a.x + 18)}px`,
     top: `${Math.round(a.y - 40)}px`,
     width: '24px',
     height: '24px',
     borderRadius: '50%',
     pointerEvents: 'auto'
    }
   })
  )
 );
}

export function readWorkstationScreenAnchors(): readonly WorkstationScreenAnchor[] {
 return workstationAnchors;
}

export function registerOfficeDragContext(
 view: GameView,
 onDrop: DropActorHandler | null
): void {
 latestDragView = view;
 dropHandler = onDrop;
}

export function subscribeWorkstationSitBounce(
 fn: (slot: string, actorId: string) => void
): () => void {
 sitBounceListeners.add(fn);
 return () => {
  sitBounceListeners.delete(fn);
 };
}

export function triggerWorkstationSitBounce(slot: string, actorId: string): void {
 for (const fn of sitBounceListeners) fn(slot, actorId);
}

export function isReducedMotionActive(): boolean {
 if (typeof document !== 'undefined' && document.documentElement.dataset.motion === 'still') {
  return true;
 }
 if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
 }
 return false;
}

function findNearestWorkstationSlot(clientX: number, clientY: number): string | null {
 let bestSlot: string | null = null;
 let bestDist = 78;
 for (const a of workstationAnchors) {
  if (a.zone !== 'work' && a.zone !== 'meeting') continue;
  const d = Math.hypot(clientX - a.x, clientY - a.y);
  if (d < bestDist) {
   bestDist = d;
   bestSlot = a.slot;
  }
 }
 return bestSlot;
}

function isInsideStandeeDropZone(clientX: number, clientY: number): boolean {
 if (typeof document === 'undefined') return false;
 const grid = document.querySelector<HTMLElement>('.ui4-standee-grid');
 if (!grid) return false;
 const r = grid.getBoundingClientRect();
 return (
  r.width > 0 &&
  r.height > 0 &&
  clientX >= r.left - 12 &&
  clientX <= r.right + 12 &&
  clientY >= r.top - 12 &&
  clientY <= r.bottom + 12
 );
}

/**
 * Starts a unified pick-up-and-drag dispatch gesture for any teammate token or floor chibi.
 * Normal taps/clicks (`move < thresholdPx`) pass through 100% untouched.
 */
export function startActorDragGesture(params: {
 actorId: string;
 source: 'floor' | 'tray';
 pointerId: number;
 startX: number;
 startY: number;
 thresholdPx?: number;
 onDragActivated?: () => void;
}): void {
 if (typeof window === 'undefined') return;
 const {
  actorId,
  source,
  pointerId,
  startX,
  startY,
  thresholdPx = source === 'floor' ? 12 : 8,
  onDragActivated
 } = params;

 let dragging = false;
 let lastX = startX;
 let lastT = performance.now();
 let smoothTilt = 0;

 const cleanup = () => {
  window.removeEventListener('pointermove', onMove, true);
  window.removeEventListener('pointerup', onUp, true);
  window.removeEventListener('pointercancel', onCancel, true);
  window.removeEventListener('keydown', onKey, true);
 };

 const updateDragPoint = (cx: number, cy: number) => {
  const now = performance.now();
  const dt = Math.max(8, now - lastT);
  const vx = ((cx - lastX) / dt) * 16;
  lastX = cx;
  lastT = now;

  const still = isReducedMotionActive();
  const rawTilt = still ? 0 : Math.max(-18, Math.min(18, -vx * 0.65));
  smoothTilt = still ? 0 : smoothTilt * 0.62 + rawTilt * 0.38;

  const standeeDrop = source === 'floor' ? isInsideStandeeDropZone(cx, cy) : false;
  const hoveredSlot = standeeDrop ? null : findNearestWorkstationSlot(cx, cy);
  const synergies =
   hoveredSlot && latestDragView
    ? previewDeskSpatialSynergy(latestDragView, actorId, hoveredSlot, undefined, latestDragKernel)
    : [];

  activeDrag = {
   actorId,
   source,
   clientX: cx,
   clientY: cy,
   tiltDeg: Number(smoothTilt.toFixed(1)),
   hoveredSlot,
   hoveredStandeeDrop: standeeDrop,
   synergies
  };
  notifyDragListeners();
 };

 const onMove = (e: PointerEvent) => {
  if (e.pointerId !== pointerId) return;
  const dist = Math.hypot(e.clientX - startX, e.clientY - startY);
  if (!dragging) {
   if (dist < thresholdPx) return;
   dragging = true;
   onDragActivated?.();
  }
  if (e.cancelable) e.preventDefault();
  updateDragPoint(e.clientX, e.clientY);
 };

 const swallowNextClick = () => {
  const blocker = (ev: MouseEvent) => {
   ev.preventDefault();
   ev.stopPropagation();
   ev.stopImmediatePropagation();
   window.removeEventListener('click', blocker, true);
  };
  window.addEventListener('click', blocker, true);
  window.setTimeout(() => window.removeEventListener('click', blocker, true), 120);
 };

 const onUp = (e: PointerEvent) => {
  if (e.pointerId !== pointerId) return;
  cleanup();
  if (!dragging || !activeDrag) return;
  const finalState = activeDrag;
  activeDrag = null;
  notifyDragListeners();
  swallowNextClick();

  if (finalState.hoveredSlot && dropHandler) {
   dropHandler(actorId, {kind: 'workstation', slot: finalState.hoveredSlot});
  } else if (finalState.hoveredStandeeDrop && dropHandler) {
   dropHandler(actorId, {kind: 'standee'});
  }
 };

 const onCancel = (e: PointerEvent) => {
  if (e.pointerId !== pointerId) return;
  cleanup();
  if (dragging) {
   activeDrag = null;
   notifyDragListeners();
  }
 };

 const onKey = (e: KeyboardEvent) => {
  if (e.key === 'Escape' && dragging) {
   e.preventDefault();
   cleanup();
   activeDrag = null;
   notifyDragListeners();
  }
 };

 window.addEventListener('pointermove', onMove, {capture: true, passive: false});
 window.addEventListener('pointerup', onUp, true);
 window.addEventListener('pointercancel', onCancel, true);
 window.addEventListener('keydown', onKey, true);
}

function resolveGhostChibiSrc(view: GameView, actorId: string, kickFrame: boolean): string {
 const rig = rigId(view, actorId);
 if (chibiRigPath(rig)) {
  const pose = kickFrame ? 'walk_3q' : 'stand_3q';
  return `${chibiCharacterBase(rig)}${pose}.webp`;
 }
 return resolveAvatarArt(rig);
}

export function OfficeDragGhostOverlay({
 view,
 english,
 still
}: {
 view: GameView;
 english: boolean;
 still: boolean;
}) {
 const [drag, setDrag] = useState<ActiveActorDragState | null>(() => peekActorDrag());
 const [kickFrame, setKickFrame] = useState(false);

 useEffect(() => subscribeActorDrag(setDrag), []);

 useEffect(() => {
  if (!drag || still || isReducedMotionActive()) {
   setKickFrame(false);
   return;
  }
  const timer = globalThis.setInterval(() => setKickFrame(f => !f), 175);
  return () => globalThis.clearInterval(timer);
 }, [!!drag, still]);

 if (!drag) return null;
 const tr = (zh: string, en: string) => (english ? en : zh);
 const anchors = readWorkstationScreenAnchors();
 const targetAnchor = drag.hoveredSlot ? anchors.find(a => a.slot === drag.hoveredSlot) : null;
 const actorLabel = names[drag.actorId] ?? drag.actorId;
 const ghostSrc = resolveGhostChibiSrc(view, drag.actorId, !still && kickFrame);

 return h(
  'div',
  {class: 'ui5-drag-dispatch-layer', 'aria-hidden': 'true'},
  targetAnchor
   ? h(
      'svg',
      {class: 'ui5-synergy-arc-svg'},
      h(
       'defs',
       null,
       h(
        'linearGradient',
        {id: 'ui5-arc-gold', x1: '0%', y1: '0%', x2: '100%', y2: '0%'},
        h('stop', {offset: '0%', 'stop-color': '#fef08a'}),
        h('stop', {offset: '55%', 'stop-color': '#f59e0b'}),
        h('stop', {offset: '100%', 'stop-color': '#fde047'})
       ),
       h(
        'linearGradient',
        {id: 'ui5-arc-ice', x1: '0%', y1: '0%', x2: '100%', y2: '0%'},
        h('stop', {offset: '0%', 'stop-color': '#bae6fd'}),
        h('stop', {offset: '55%', 'stop-color': '#38bdf8'}),
        h('stop', {offset: '100%', 'stop-color': '#e0f2fe'})
       )
      ),
      h('ellipse', {
       cx: targetAnchor.x,
       cy: targetAnchor.y + 18,
       rx: 44,
       ry: 16,
       fill: 'rgba(251, 191, 36, 0.24)',
       stroke: '#fde047',
       'stroke-width': '2.4'
      }),
      drag.synergies.map((syn, idx) => {
       const partnerAnchor = syn.partnerSlot
        ? anchors.find(a => a.slot === syn.partnerSlot)
        : null;
       if (!partnerAnchor) return null;
       const midX = (targetAnchor.x + partnerAnchor.x) / 2;
       const midY = Math.min(targetAnchor.y, partnerAnchor.y) - 54 - idx * 16;
       const isIce = syn.kind === 'white_noise' || syn.kind === 'thermal';
       return h(
        'g',
        {key: `${syn.kind}-${idx}`},
        h('path', {
         class: `ui5-synergy-bezier${isIce ? ' is-ice' : ' is-gold'}`,
         d: `M ${targetAnchor.x} ${targetAnchor.y} Q ${midX} ${midY} ${partnerAnchor.x} ${partnerAnchor.y}`,
         fill: 'none',
         stroke: isIce ? 'url(#ui5-arc-ice)' : 'url(#ui5-arc-gold)',
         'stroke-width': '3.2',
         'stroke-dasharray': '8 6',
         'stroke-linecap': 'round'
        }),
        h('circle', {
         cx: partnerAnchor.x,
         cy: partnerAnchor.y,
         r: '6',
         fill: isIce ? '#38bdf8' : '#fbbf24'
        })
       );
      })
     )
   : null,
  targetAnchor && drag.synergies.length > 0
   ? h(
      'div',
      {
       class: 'ui5-drag-synergy-pills',
       style: {
        left: `${targetAnchor.x}px`,
        top: `${Math.max(58, targetAnchor.y - 54)}px`
       }
      },
      drag.synergies.map((syn, idx) =>
       h(
        'span',
        {key: idx, class: `ui5-drag-synergy-pill is-${syn.kind}`},
        `✦ ${english ? syn.labelEn : syn.labelZh}`
       )
      )
     )
   : null,
  h(
   'div',
   {
    class: `ui5-drag-chibi-ghost${!still ? ' is-dangling' : ''}`,
    style: {
     left: `${drag.clientX}px`,
     top: `${drag.clientY}px`,
     transform: `translate(-50%, -76%) rotate(${still ? 0 : drag.tiltDeg}deg)`
    }
   },
   h('img', {src: ghostSrc, alt: '', class: 'ui5-drag-chibi-img'}),
   h(
    'span',
    {class: 'ui5-drag-chibi-tag'},
    actorLabel +
     (drag.hoveredSlot
      ? ` → #${drag.hoveredSlot.replace('work-', '').replace('meeting-', 'M')}`
      : drag.hoveredStandeeDrop
        ? ` → ${tr('入列', 'Assign')}`
        : '')
   )
  )
 );
}
