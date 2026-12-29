import {useEffect, useState} from 'preact/hooks';
import type {GameView} from 'oot-platform';
import {playFoley, readAudioPrefs} from './audio-foley.js';
import {fnvHash} from './living-adapter.js';
import type {ActorHeadAnchor} from './office-scene.js';
import {isReducedMotionActive} from './office-drag-dispatch.js';

export interface FlyawayParticleSpec {
 id: string;
 kind: 'code' | 'coin';
 startX: number;
 startY: number;
 ctrlX: number;
 ctrlY: number;
 endX: number;
 endY: number;
 delayMs: number;
 durationMs: number;
 color: string;
 glyphText: string;
 targetSelector: string;
}

let activeBatch: FlyawayParticleSpec[] = [];
let batchSeq = 0;
const listeners = new Set<(particles: readonly FlyawayParticleSpec[]) => void>();

function publishParticles(next: FlyawayParticleSpec[]): void {
 activeBatch = next;
 for (const fn of listeners) fn(activeBatch);
}

export function subscribeFlyawayParticles(
 fn: (particles: readonly FlyawayParticleSpec[]) => void
): () => void {
 listeners.add(fn);
 return () => {
  listeners.delete(fn);
 };
}

export function peekFlyawayParticles(): readonly FlyawayParticleSpec[] {
 return activeBatch;
}

export function evaluateQuadraticBezier(
 p0: {x: number; y: number},
 p1: {x: number; y: number},
 p2: {x: number; y: number},
 t: number
): {x: number; y: number} {
 const u = Math.max(0, Math.min(1, t));
 const inv = 1 - u;
 return {
  x: inv * inv * p0.x + 2 * inv * u * p1.x + u * u * p2.x,
  y: inv * inv * p0.y + 2 * inv * u * p1.y + u * u * p2.y
 };
}

function pulseTargetElement(selector: string, className: string): void {
 if (typeof document === 'undefined') return;
 const el = document.querySelector<HTMLElement>(selector);
 if (!el) return;
 el.classList.remove(className);
 // Trigger reflow so consecutive hits replay cleanly
 void el.offsetWidth;
 el.classList.add(className);
 window.setTimeout(() => el.classList.remove(className), 420);
}

function resolveProgressTargetPoint(): {x: number; y: number; selector: string} {
 if (typeof document !== 'undefined') {
  for (const sel of [
   '.ui3-tactical-drawer .ui3-drawer-badge',
   '.commission-tracker .tracker-main',
   '.studio-dock button:nth-child(2)'
  ]) {
   const el = document.querySelector<HTMLElement>(sel);
   if (el) {
    const r = el.getBoundingClientRect();
    if (r.width > 0 && r.height > 0) {
     return {x: Math.round(r.left + r.width / 2), y: Math.round(r.top + r.height / 2), selector: sel};
    }
   }
  }
 }
 return {x: 160, y: 92, selector: '.commission-tracker'};
}

function resolveWalletTargetPoint(): {x: number; y: number; selector: string} {
 if (typeof document !== 'undefined') {
  const sel = '.ui2-resources button:first-child';
  const el = document.querySelector<HTMLElement>(sel);
  if (el) {
   const r = el.getBoundingClientRect();
   if (r.width > 0 && r.height > 0) {
    return {x: Math.round(r.left + r.width / 2), y: Math.round(r.top + r.height / 2), selector: sel};
   }
  }
 }
 return {x: 260, y: 28, selector: '.ui2-resources button:first-child'};
}

/**
 * Emits deterministic Bezier code-light particles from working desks to the commission progress bar
 * when advancing a period (`0` simulation RNG consumed; suppressed under `?motion=still`).
 */
export function emitTurnCodeParticles(
 prevView: GameView,
 nextView: GameView,
 headAnchors: Readonly<Record<string, ActorHeadAnchor>>,
 forceStill = false
): FlyawayParticleSpec[] {
 if (forceStill || isReducedMotionActive() || nextView.absoluteSlot <= prevView.absoluteSlot) {
  return [];
 }

 const target = resolveProgressTargetPoint();
 const spawned: FlyawayParticleSpec[] = [];

 for (const nextJob of nextView.jobs) {
  const prevJob = prevView.jobs.find(j => j.id === nextJob.id);
  if (!prevJob) continue;
  const deltaWP = nextJob.progress - prevJob.progress;
  if (deltaWP <= 0.05) continue;

  for (const member of nextJob.team) {
   const anchor = headAnchors[member.character];
   const sx = anchor?.visible ? anchor.x : Math.round((typeof window !== 'undefined' ? window.innerWidth : 960) * 0.44);
   const sy = anchor?.visible ? anchor.y + 18 : Math.round((typeof window !== 'undefined' ? window.innerHeight : 640) * 0.56);
   const count = Math.min(4, Math.max(2, Math.round(deltaWP / 4)));
   for (let k = 0; k < count; k++) {
    const h = fnvHash(`${nextView.absoluteSlot}:${nextJob.id}:${member.character}:${k}`);
    const arcSide = h % 2 === 0 ? -1 : 1;
    const spread = 42 + (h % 56);
    const midX = Math.round((sx + target.x) / 2 + arcSide * spread);
    const midY = Math.round(Math.min(sy, target.y) - 48 - (h % 44));
    const delayMs = (spawned.length % 6) * 55;
    const durationMs = 520 + (h % 140);
    spawned.push({
     id: `code-${++batchSeq}-${k}`,
     kind: 'code',
     startX: sx,
     startY: sy,
     ctrlX: midX,
     ctrlY: midY,
     endX: target.x,
     endY: target.y,
     delayMs,
     durationMs,
     color: member.mode === 'local' ? '#6ee7b7' : '#38bdf8',
     glyphText: k % 2 === 0 ? '✦' : '‹/›',
     targetSelector: target.selector
    });
   }
  }
 }

 if (spawned.length > 0) {
  const capped = spawned.slice(0, 14);
  publishParticles([...activeBatch, ...capped]);
  const hitAt = Math.min(...capped.map(p => p.delayMs + p.durationMs));
  if (typeof window !== 'undefined') {
   window.setTimeout(() => pulseTargetElement(target.selector, 'ui5-particle-hit'), hitAt);
  }
  return capped;
 }
 return [];
}

/**
 * Emits deterministic Bezier brass coins from the delivery wax-seal stamp into the top HUD wallet
 * (`0` simulation RNG consumed; suppressed under `?motion=still`).
 */
export function emitDeliveryCoinFlyaway(
 cashDelta: number,
 originPoint?: {x: number; y: number} | null,
 forceStill = false
): FlyawayParticleSpec[] {
 if (forceStill || isReducedMotionActive() || cashDelta <= 0) {
  return [];
 }

 const vw = typeof window !== 'undefined' ? window.innerWidth : 1024;
 const vh = typeof window !== 'undefined' ? window.innerHeight : 720;
 let sx = originPoint?.x ?? Math.round(vw * 0.5);
 let sy = originPoint?.y ?? Math.round(vh * 0.46);
 if (!originPoint && typeof document !== 'undefined') {
  const sealEl = document.querySelector<HTMLElement>(
   '.ui2-delivery-dialog .ui3-wax-seal-stamp, .ui2-delivery-dialog .ui2-seal'
  );
  if (sealEl) {
   const r = sealEl.getBoundingClientRect();
   if (r.width > 0 && r.height > 0) {
    sx = Math.round(r.left + r.width / 2);
    sy = Math.round(r.top + r.height / 2);
   }
  }
 }

 const wallet = resolveWalletTargetPoint();
 const count = Math.min(9, Math.max(4, Math.round(cashDelta / 220)));
 const coins: FlyawayParticleSpec[] = [];

 for (let i = 0; i < count; i++) {
  const h = fnvHash(`coin:${Math.round(cashDelta)}:${i}:${batchSeq}`);
  const side = i % 2 === 0 ? -1 : 1;
  const spread = 46 + (h % 68);
  const ctrlX = Math.round((sx + wallet.x) / 2 + side * spread);
  const ctrlY = Math.round(Math.min(sy, wallet.y) - 36 - (h % 54));
  coins.push({
   id: `coin-${++batchSeq}-${i}`,
   kind: 'coin',
   startX: sx,
   startY: sy,
   ctrlX,
   ctrlY,
   endX: wallet.x,
   endY: wallet.y,
   delayMs: i * 48,
   durationMs: 560 + (h % 110),
   color: '#fbbf24',
   glyphText: '¥',
   targetSelector: wallet.selector
  });
 }

 publishParticles([...activeBatch, ...coins]);
 if (typeof window !== 'undefined') {
  const firstArrival = coins[0]!.delayMs + coins[0]!.durationMs;
  window.setTimeout(() => {
   pulseTargetElement(wallet.selector, 'ui5-wallet-hit');
   playFoley('coin', readAudioPrefs().sfx);
  }, firstArrival);
 }
 return coins;
}

export function ParticleFlyawayOverlay({still}: {still: boolean}) {
 const [particles, setParticles] = useState<readonly FlyawayParticleSpec[]>(() =>
  peekFlyawayParticles()
 );
 const [, setFrameTick] = useState(0);
 const [bornAt] = useState(() => new Map<string, number>());

 useEffect(() => subscribeFlyawayParticles(setParticles), []);

 useEffect(() => {
  if (still || isReducedMotionActive() || particles.length === 0) {
   if (particles.length > 0 && (still || isReducedMotionActive())) {
    publishParticles([]);
   }
   return;
  }
  const now = performance.now();
  for (const p of particles) {
   if (!bornAt.has(p.id)) bornAt.set(p.id, now);
  }
  let raf = 0;
  const step = () => {
   const tNow = performance.now();
   const alive = activeBatch.filter(p => {
    const t0 = bornAt.get(p.id) ?? tNow;
    return tNow - t0 < p.delayMs + p.durationMs;
   });
   if (alive.length !== activeBatch.length) {
    for (const key of [...bornAt.keys()]) {
     if (!alive.some(a => a.id === key)) bornAt.delete(key);
    }
    publishParticles(alive);
   } else {
    setFrameTick(n => (n + 1) % 100000);
   }
   if (alive.length > 0) {
    raf = window.requestAnimationFrame(step);
   }
  };
  raf = window.requestAnimationFrame(step);
  return () => {
   if (raf) window.cancelAnimationFrame(raf);
  };
 }, [particles, still]);

 if (still || isReducedMotionActive() || particles.length === 0) return null;
 const now = performance.now();

 return (
  <div class="ui5-particle-flyaway-layer" aria-hidden="true">
   {particles.map(p => {
    const t0 = bornAt.get(p.id) ?? now;
    const elapsed = now - t0 - p.delayMs;
    if (elapsed < 0 || elapsed >= p.durationMs) return null;
    const progress = elapsed / p.durationMs;
    const eased = 1 - Math.pow(1 - progress, 2.15);
    const pt = evaluateQuadraticBezier(
     {x: p.startX, y: p.startY},
     {x: p.ctrlX, y: p.ctrlY},
     {x: p.endX, y: p.endY},
     eased
    );
    const scale = p.kind === 'coin' ? 0.85 + Math.sin(progress * Math.PI) * 0.32 : 0.78 + Math.sin(progress * Math.PI) * 0.28;
    const opacity = progress > 0.86 ? (1 - progress) / 0.14 : Math.min(1, progress * 5);
    return (
     <span
      key={p.id}
      class={`ui5-flyaway-particle is-${p.kind}`}
      style={{
       left: `${pt.x.toFixed(1)}px`,
       top: `${pt.y.toFixed(1)}px`,
       opacity: opacity.toFixed(2),
       transform: `translate(-50%, -50%) scale(${scale.toFixed(2)})`,
       '--particle-color': p.color
      } as Record<string, string>}
     >
      {p.glyphText}
     </span>
    );
   })}
  </div>
 );
}
