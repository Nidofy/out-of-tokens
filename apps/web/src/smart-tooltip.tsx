import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { computeTooltipPosition, parseTipText } from './tooltip-copy.js';
import type { ParsedTooltipContent } from './tooltip-copy.js';

interface ActiveTipState {
 raw: string;
 parsed: ParsedTooltipContent;
 x: number;
 y: number;
 anchorTop?: number | undefined;
 mode: 'hover' | 'focus' | 'touch';
}

const HOVER_DEBOUNCE_MS = 90;
const TOUCH_LONG_PRESS_MS = 320;
const TOUCH_CANCEL_MOVE_PX = 10;

function findTipTarget(node: EventTarget | null): HTMLElement | null {
 if (!node || !(node instanceof Element)) return null;
 const el = node.closest<HTMLElement>('[data-tip]');
 if (!el) return null;
 const val = el.getAttribute('data-tip');
 return val && val.trim().length > 0 ? el : null;
}

/**
 * Global singleton Portal-equivalent RPG Floating Tooltip (`SmartTooltipHost`).
 * Uses native HTML `popover="manual"` when supported so it renders in the browser's
 * `#top-layer` above any `.showModal()` `<dialog>`, without stealing keyboard focus.
 * Guarantees:
 * 1. Touch `320ms` long-press and `inspectMode` tap are strictly READ-ONLY (intercepting synthesized `click`).
 * 2. Touch move/scroll cancels pending long-press; clicking or unmounting a target immediately clears stale tooltips.
 * 3. `Escape` closes only the active tooltip without bubbling to parent drawers/modals.
 */
export function SmartTooltipHost({ inspectMode = false }: { inspectMode?: boolean }) {
 const [active, setActive] = useState<ActiveTipState | null>(null);
 const [pos, setPos] = useState<{ x: number; y: number }>({ x: 12, y: 12 });
 const hostRef = useRef<HTMLDivElement>(null);
 const hoverTimerRef = useRef<number | null>(null);
 const touchTimerRef = useRef<number | null>(null);
 const currentTargetRef = useRef<HTMLElement | null>(null);
 const touchPressRef = useRef<{
  pointerId: number;
  startX: number;
  startY: number;
  target: HTMLElement;
  longPressed: boolean;
 } | null>(null);
 const suppressClickRef = useRef<{ target: HTMLElement; until: number } | null>(null);
 const activeRef = useRef<ActiveTipState | null>(null);
 activeRef.current = active;
 const inspectRef = useRef(inspectMode);
 inspectRef.current = inspectMode;

 const clearHoverTimer = () => {
  if (hoverTimerRef.current !== null) {
   window.clearTimeout(hoverTimerRef.current);
   hoverTimerRef.current = null;
  }
 };

 const clearTouchTimer = () => {
  if (touchTimerRef.current !== null) {
   window.clearTimeout(touchTimerRef.current);
   touchTimerRef.current = null;
  }
 };

 const hideTooltip = () => {
  clearHoverTimer();
  clearTouchTimer();
  currentTargetRef.current = null;
  if (activeRef.current !== null) setActive(null);
 };

 const showFromElement = (
  el: HTMLElement,
  clientX: number,
  clientY: number,
  mode: ActiveTipState['mode'],
  anchorTop?: number
 ) => {
  const raw = el.getAttribute('data-tip') ?? '';
  const parsed = parseTipText(raw);
  if (!parsed) {
   currentTargetRef.current = null;
   setActive(null);
   return;
  }
  currentTargetRef.current = el;
  setActive({ raw, parsed, x: clientX, y: clientY, anchorTop, mode });
 };

 useLayoutEffect(() => {
  const el = hostRef.current as (HTMLDivElement & { showPopover?: () => void; hidePopover?: () => void }) | null;
  if (!el) return;
  if (!active) {
   try {
    if (typeof el.hidePopover === 'function' && el.matches(':popover-open')) el.hidePopover();
   } catch {
    // Ignore unsupported `:popover-open` in older runtimes.
   }
   return;
  }
  try {
   if (typeof el.showPopover === 'function') {
    if (el.matches(':popover-open')) el.hidePopover();
    el.showPopover();
   }
  } catch {
   // Fallback to standard fixed z-index overlay if popover API is unavailable.
  }
  const rect = el.getBoundingClientRect();
  const targetRect = currentTargetRef.current?.isConnected
   ? currentTargetRef.current.getBoundingClientRect()
   : null;
  const solved = computeTooltipPosition(
   active.x,
   active.y,
   rect.width || 240,
   rect.height || 88,
   window.innerWidth,
   window.innerHeight,
   active.mode === 'hover' ? 14 : 10,
   10,
   active.anchorTop ?? (targetRect ? Math.round(targetRect.top) : undefined)
  );
  setPos({ x: solved.x, y: solved.y });
 }, [active]);

 // Auto-dismiss if the hovered/focused DOM element gets unmounted or hidden (UX-01)
 useEffect(() => {
  if (!active) return;
  let raf = 0;
  const watch = () => {
   const t = currentTargetRef.current;
   if (!t || !t.isConnected || t.closest('[hidden], [inert], dialog:not([open])')) {
    currentTargetRef.current = null;
    setActive(null);
    return;
   }
   raf = window.requestAnimationFrame(watch);
  };
  raf = window.requestAnimationFrame(watch);
  return () => {
   if (raf) window.cancelAnimationFrame(raf);
  };
 }, [active]);

 useEffect(() => {
  const onPointerOver = (e: PointerEvent) => {
   if (e.pointerType === 'touch') return;
   const target = findTipTarget(e.target);
   if (!target) {
    clearHoverTimer();
    if (activeRef.current?.mode === 'hover') {
     currentTargetRef.current = null;
     setActive(null);
    }
    return;
   }
   if (currentTargetRef.current === target && activeRef.current) {
    return;
   }
   clearHoverTimer();
   const cx = e.clientX;
   const cy = e.clientY;
   const r = target.getBoundingClientRect();
   if (activeRef.current?.mode === 'hover') {
    showFromElement(target, cx, cy, 'hover', Math.round(r.top));
   } else {
    hoverTimerRef.current = window.setTimeout(() => {
     hoverTimerRef.current = null;
     if (!target.isConnected) return;
     const latestRect = target.getBoundingClientRect();
     showFromElement(target, cx, cy, 'hover', Math.round(latestRect.top));
    }, HOVER_DEBOUNCE_MS);
   }
  };

  const onPointerMove = (e: PointerEvent) => {
   if (e.pointerType === 'touch') {
    const press = touchPressRef.current;
    if (press && e.pointerId === press.pointerId && !press.longPressed) {
     if (Math.hypot(e.clientX - press.startX, e.clientY - press.startY) > TOUCH_CANCEL_MOVE_PX) {
      clearTouchTimer();
      touchPressRef.current = null;
     }
    }
    return;
   }
   const cur = activeRef.current;
   if (!cur || cur.mode !== 'hover') return;
   const target = findTipTarget(e.target);
   if (!target) {
    currentTargetRef.current = null;
    setActive(null);
    return;
   }
   const raw = target.getAttribute('data-tip') ?? '';
   const targetRect = target.getBoundingClientRect();
   if (target !== currentTargetRef.current || raw !== cur.raw) {
    showFromElement(target, e.clientX, e.clientY, 'hover', Math.round(targetRect.top));
    return;
   }
   const el = hostRef.current;
   const rect = el?.getBoundingClientRect();
   const solved = computeTooltipPosition(
    e.clientX,
    e.clientY,
    rect?.width || 240,
    rect?.height || 88,
    window.innerWidth,
    window.innerHeight,
    14,
    10,
    Math.round(targetRect.top)
   );
   setPos({ x: solved.x, y: solved.y });
  };

  const onPointerDown = (e: PointerEvent) => {
   clearHoverTimer();
   clearTouchTimer();
   const target = findTipTarget(e.target);
   const isInspectToggle = e.target instanceof Element && !!e.target.closest('[data-inspect-toggle]');

   if (inspectRef.current && target && !isInspectToggle) {
    const r = target.getBoundingClientRect();
    suppressClickRef.current = { target, until: performance.now() + 1200 };
    showFromElement(
     target,
     Math.round(r.left + r.width / 2),
     Math.round(r.bottom),
     'touch',
     Math.round(r.top)
    );
    return;
   }

   if (e.pointerType === 'touch') {
    touchPressRef.current = null;
    if (!target || isInspectToggle) {
     if (activeRef.current) hideTooltip();
     return;
    }
    const startX = e.clientX;
    const startY = e.clientY;
    const pid = e.pointerId;
    touchPressRef.current = {
     pointerId: pid,
     startX,
     startY,
     target,
     longPressed: false
    };
    touchTimerRef.current = window.setTimeout(() => {
     touchTimerRef.current = null;
     const curPress = touchPressRef.current;
     if (!curPress || curPress.pointerId !== pid || !target.isConnected) return;
     curPress.longPressed = true;
     suppressClickRef.current = { target, until: performance.now() + 4000 };
     const r = target.getBoundingClientRect();
     showFromElement(
      target,
      Math.round(r.left + r.width / 2),
      Math.round(r.bottom),
      'touch',
      Math.round(r.top)
     );
    }, TOUCH_LONG_PRESS_MS);
   } else {
    // Desktop / pen click immediately dismisses hover or touch tooltip so action transitions never leave stale tips
    if (activeRef.current) {
     currentTargetRef.current = null;
     setActive(null);
    }
   }
  };

  const onPointerUp = (e: PointerEvent) => {
   clearTouchTimer();
   const press = touchPressRef.current;
   if (press && e.pointerId === press.pointerId) {
    if (press.longPressed) {
     suppressClickRef.current = { target: press.target, until: performance.now() + 900 };
     if (e.cancelable) e.preventDefault();
    }
    touchPressRef.current = null;
   }
  };

  const onPointerCancel = () => {
   clearTouchTimer();
   touchPressRef.current = null;
  };

  const onClickCapture = (e: MouseEvent) => {
   const isInspectToggle = e.target instanceof Element && !!e.target.closest('[data-inspect-toggle]');
   if (isInspectToggle) return;

   const target = findTipTarget(e.target);
   if (inspectRef.current && target) {
    e.preventDefault();
    e.stopPropagation();
    e.stopImmediatePropagation();
    suppressClickRef.current = null;
    const r = target.getBoundingClientRect();
    showFromElement(
     target,
     Math.round(r.left + r.width / 2),
     Math.round(r.bottom),
     'touch',
     Math.round(r.top)
    );
    return;
   }

   const sup = suppressClickRef.current;
   if (sup) {
    suppressClickRef.current = null;
    if (
     performance.now() <= sup.until &&
     e.target instanceof Node &&
     (sup.target === e.target || sup.target.contains(e.target) || e.target.contains(sup.target))
    ) {
     e.preventDefault();
     e.stopPropagation();
     e.stopImmediatePropagation();
     return;
    }
   }

   // Normal executed click clears any open hover/focus tooltip so page/state changes start clean
   if (activeRef.current) {
    currentTargetRef.current = null;
    setActive(null);
   }
  };

  const onContextMenu = (e: MouseEvent) => {
   if (touchPressRef.current?.longPressed || suppressClickRef.current) {
    e.preventDefault();
   }
  };

  const onFocusIn = (e: FocusEvent) => {
   const target = findTipTarget(e.target);
   if (!target) {
    if (activeRef.current?.mode === 'focus') {
     currentTargetRef.current = null;
     setActive(null);
    }
    return;
   }
   let focusVisible = true;
   try {
    focusVisible = target.matches(':focus-visible');
   } catch {
    focusVisible = true;
   }
   if (!focusVisible && !inspectRef.current) return;
   const r = target.getBoundingClientRect();
   showFromElement(
    target,
    Math.round(r.left + Math.min(24, r.width / 2)),
    Math.round(r.bottom),
    'focus',
    Math.round(r.top)
   );
  };

  const onFocusOut = () => {
   if (activeRef.current?.mode === 'focus') {
    currentTargetRef.current = null;
    setActive(null);
   }
  };

  const onKeyDown = (e: KeyboardEvent) => {
   if (e.key === 'Escape' && activeRef.current) {
    e.preventDefault();
    e.stopPropagation();
    e.stopImmediatePropagation();
    hideTooltip();
   }
  };

  const onScrollOrBlur = () => {
   clearHoverTimer();
   clearTouchTimer();
   touchPressRef.current = null;
   if (activeRef.current) {
    currentTargetRef.current = null;
    setActive(null);
   }
  };

  document.addEventListener('pointerover', onPointerOver, true);
  document.addEventListener('pointermove', onPointerMove, { capture: true, passive: true });
  document.addEventListener('pointerdown', onPointerDown, true);
  document.addEventListener('pointerup', onPointerUp, true);
  document.addEventListener('pointercancel', onPointerCancel, true);
  document.addEventListener('click', onClickCapture, true);
  document.addEventListener('contextmenu', onContextMenu, true);
  document.addEventListener('focusin', onFocusIn, true);
  document.addEventListener('focusout', onFocusOut, true);
  window.addEventListener('keydown', onKeyDown, true);
  window.addEventListener('scroll', onScrollOrBlur, true);
  window.addEventListener('blur', onScrollOrBlur);

  return () => {
   clearHoverTimer();
   clearTouchTimer();
   document.removeEventListener('pointerover', onPointerOver, true);
   document.removeEventListener('pointermove', onPointerMove, true);
   document.removeEventListener('pointerdown', onPointerDown, true);
   document.removeEventListener('pointerup', onPointerUp, true);
   document.removeEventListener('pointercancel', onPointerCancel, true);
   document.removeEventListener('click', onClickCapture, true);
   document.removeEventListener('contextmenu', onContextMenu, true);
   document.removeEventListener('focusin', onFocusIn, true);
   document.removeEventListener('focusout', onFocusOut, true);
   window.removeEventListener('keydown', onKeyDown, true);
   window.removeEventListener('scroll', onScrollOrBlur, true);
   window.removeEventListener('blur', onScrollOrBlur);
  };
 }, []);

 return (
  <div
   ref={hostRef}
   id="ui3-smart-tooltip"
   class={`ui3-smart-tooltip${active ? ' is-open' : ''}`}
   role="tooltip"
   aria-hidden={active ? 'false' : 'true'}
   {...({ popover: 'manual' } as Record<string, string>)}
   style={{ left: `${pos.x}px`, top: `${pos.y}px` }}
  >
   {active && (
    <>
     <div class="ui3-tip-head">
      <b class="ui3-tip-title">{active.parsed.title}</b>
      {active.parsed.tag && <span class="ui3-tip-tag">{active.parsed.tag}</span>}
     </div>
     {active.parsed.metrics.length > 0 && (
      <dl class="ui3-tip-metrics">
       {active.parsed.metrics.map((m, idx) => (
        <div key={idx} class="ui3-tip-metric-row">
         <dt>{m.label}</dt>
         <dd>{m.value}</dd>
        </div>
       ))}
      </dl>
     )}
     {active.parsed.bullets.length > 0 && (
      <div class="ui3-tip-bullets">
       {active.parsed.bullets.map((line, idx) => (
        <p key={idx}>{line}</p>
       ))}
      </div>
     )}
     {active.parsed.note && <small class="ui3-tip-note">{active.parsed.note}</small>}
    </>
   )}
  </div>
 );
}
