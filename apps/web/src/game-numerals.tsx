import { useEffect, useState } from 'preact/hooks';

export type NumeralTone = 'gold' | 'emerald' | 'crimson' | 'sky';

function isReducedMotionActive(stillProp?: boolean): boolean {
 if (stillProp) return true;
 if (typeof document !== 'undefined' && document.documentElement.dataset.motion === 'still') return true;
 if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
 }
 return false;
}

/**
 * UI 4.0 Craft 4: Double-stroke metallic highlight display numeral with 380ms cubic-out rolling counter.
 * Under `?motion=still` or `prefers-reduced-motion: reduce` (or initial Node render), renders final value immediately.
 */
export function GameNumeral({
 value,
 prefix = '',
 suffix = '',
 decimals = 0,
 useGrouping = false,
 tone = 'gold',
 roll = false,
 still = false,
 className
}: {
 value: number;
 prefix?: string | undefined;
 suffix?: string | undefined;
 decimals?: number | undefined;
 useGrouping?: boolean | undefined;
 tone?: NumeralTone | undefined;
 roll?: boolean | undefined;
 still?: boolean | undefined;
 className?: string | undefined;
}) {
 const stillMode = isReducedMotionActive(still);
 const canAnimateInBrowser =
  roll && !stillMode && typeof window !== 'undefined' && typeof window.requestAnimationFrame === 'function' && typeof performance !== 'undefined';
 const [displayVal, setDisplayVal] = useState<number>(() => (canAnimateInBrowser ? 0 : value));
 const [rolling, setRolling] = useState(false);

 useEffect(() => {
  if (!roll || stillMode || typeof window === 'undefined' || typeof window.requestAnimationFrame !== 'function' || typeof performance === 'undefined') {
   setDisplayVal(value);
   setRolling(false);
   return;
  }
  const startTime = performance.now();
  const durationMs = 380;
  let rafId = 0;
  setRolling(true);
  const step = (now: number) => {
   const t = Math.max(0, Math.min(1, (now - startTime) / durationMs));
   const eased = 1 - Math.pow(1 - t, 3);
   setDisplayVal(value * eased);
   if (t < 1) {
    rafId = window.requestAnimationFrame(step);
   } else {
    setDisplayVal(value);
    setRolling(false);
   }
  };
  rafId = window.requestAnimationFrame(step);
  return () => {
   if (rafId) window.cancelAnimationFrame(rafId);
  };
 }, [value, roll, stillMode]);

 const effective = stillMode || !roll ? value : displayVal;
 const formatted = useGrouping
  ? effective.toLocaleString('en-US', {
     minimumFractionDigits: decimals,
     maximumFractionDigits: decimals
    })
  : effective.toFixed(decimals);

 const cls = `ui4-display-numeral is-${tone}${className ? ` ${className}` : ''}`;

 return (
  <span
   class={cls}
   data-still={stillMode ? 'true' : 'false'}
   data-rolling={rolling ? 'true' : 'false'}
  >
   {`${prefix}${formatted}${suffix}`}
  </span>
 );
}

/**
 * 14 radial 4-point golden star particles emitted on wax-seal impact (`45ms` hit-stop).
 */
export function WaxStarBurst({
 active,
 count = 14
}: {
 active: boolean;
 count?: number | undefined;
}) {
 if (!active) return null;
 return (
  <div class="ui4-wax-star-ring" aria-hidden="true">
   {Array.from({ length: count }, (_, idx) => {
    const angleDeg = Math.round((idx * 360) / count);
    const distPx = 56 + (idx % 3) * 14;
    return (
     <svg
      key={idx}
      class="ui4-star-burst"
      viewBox="0 0 16 16"
      width="13"
      height="13"
      style={{
       '--ang': `${angleDeg}deg`,
       '--dist': `${distPx}px`
      } as Record<string, string>}
     >
      <path
       d="M8 0.8 10 6 15.2 8 10 10 8 15.2 6 10 0.8 8 6 6Z"
       fill={idx % 2 === 0 ? '#fde047' : '#f59e0b'}
       stroke="#3b1f0b"
       stroke-width="0.9"
      />
     </svg>
    );
   })}
  </div>
 );
}
