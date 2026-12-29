import {useEffect, useState} from 'preact/hooks';
import type {ArenaReplay} from 'oot-core';
import type {GameView} from 'oot-platform';
import {callSign} from '../career.js';
import {GameGlyph} from '../game-glyphs.js';
import {adaptKernelClashFrames, type ArenaClashFrame, type Ui5ExtendedGameView} from '../ui5-domain-bridge.js';
import {outcome, rivalName, tacticName, title, type T} from './copy.js';
import {Token, portrait} from './look.js';

export const LIVE_CLASH_DURATION_MS = 4600;

export function deriveArenaClashFrames(r: ArenaReplay): ArenaClashFrame[] {
 const lead = r.match.team.players[0]!;
 const isBoss = r.end.cup === 'boss';
 const frames: ArenaClashFrame[] = [
  {
   tickMs: 0,
   kind: 'charge',
   actorId: lead.id,
   side: 'player',
   badgeZh: '果冻蓄力冲锋',
   badgeEn: 'Jelly Charge!'
  },
  {
   tickMs: 1100,
   kind: 'clash',
   actorId: lead.id,
   side: 'player',
   damageOrScoreDelta: Math.abs(r.end.home - r.match.board.home) || Math.max(1, Math.abs(r.delta)),
   badgeZh: '正面激突！',
   badgeEn: 'Direct Clash!'
  },
  {
   tickMs: 2200,
   kind: 'skill_cutin',
   actorId: lead.id,
   side: 'player',
   badgeZh: '锦囊必杀发动',
   badgeEn: 'Tactic Cut-In!'
  }
 ];
 if (isBoss) {
  frames.push({
   tickMs: 3250,
   kind: 'boss_break',
   side: 'foe',
   damageOrScoreDelta: r.end.cup === 'boss' ? r.end.home : 1500,
   badgeZh: '发条首领 · 二阶破甲！',
   badgeEn: 'Clockwork Boss · Armor Break!'
  });
 }
 frames.push({
  tickMs: 4050,
  kind: 'settle',
  actorId: lead.id,
  side: r.won ? 'player' : 'foe',
  damageOrScoreDelta: r.delta,
  badgeZh: r.won ? '胜局定格' : '终局结算',
  badgeEn: r.won ? 'Victory!' : 'Final Whistle'
 });
 return frames;
}

/**
 * UI 5.0 4.6s Real-Time Jelly Dango Arena Clash (`LiveDangoClash`):
 * Plays before/above the 3-panel comic strip with `1× / 2× / Skip` controls.
 * Under `?motion=still`, callers bypass directly to the static 3-panel report.
 */
export function LiveDangoClash({
 r,
 view,
 t,
 still,
 onComplete,
 onSkip
}: {
 r: ArenaReplay;
 view: GameView;
 t: T;
 still: boolean;
 onComplete?: () => void;
 onSkip?: () => void;
}) {
 const extView = view as Ui5ExtendedGameView;
 const frames =
  adaptKernelClashFrames(view, r.match.id, r.match.team.players[0]?.id) ??
  extView.arenaReport?.clashFrames ??
  deriveArenaClashFrames(r);
 const [speed, setSpeed] = useState<1 | 2>(1);
 const [elapsedMs, setElapsedMs] = useState(still ? LIVE_CLASH_DURATION_MS : 0);

 useEffect(() => {
  if (typeof window === 'undefined' || still) {
   setElapsedMs(LIVE_CLASH_DURATION_MS);
   return;
  }
  let lastAt = performance.now();
  let acc = elapsedMs >= LIVE_CLASH_DURATION_MS ? 0 : elapsedMs;
  let raf = 0;
  const tick = (now: number) => {
   const dt = Math.min(80, Math.max(0, now - lastAt));
   lastAt = now;
   acc = Math.min(LIVE_CLASH_DURATION_MS, acc + dt * speed);
   setElapsedMs(acc);
   if (acc < LIVE_CLASH_DURATION_MS) {
    raf = window.requestAnimationFrame(tick);
   } else {
    onComplete?.();
   }
  };
  raf = window.requestAnimationFrame(tick);
  return () => {
   if (raf && typeof window !== 'undefined') window.cancelAnimationFrame(raf);
  };
 }, [still, speed, r.match.id]);

 if (still) return null;

 const pct = Math.min(1, elapsedMs / LIVE_CLASH_DURATION_MS);
 const activeFrame =
  [...frames].reverse().find(f => elapsedMs >= f.tickMs) ?? frames[0]!;
 const phase = activeFrame.kind;
 const isBoss = r.match.board.cup === 'boss';
 const bossStage2 = isBoss && (phase === 'boss_break' || phase === 'settle');
 const lead = r.match.team.players[0]!;
 const foeTitle = isBoss
  ? t('发条巨像', 'Clockwork Boss')
  : r.match.board.cup === 'tron'
    ? t('劲敌车队', 'Top Rival')
    : rivalName(r.match.rival, t);

 const bossHpPct = isBoss
  ? phase === 'charge'
    ? 88
    : phase === 'clash'
      ? 52
      : phase === 'skill_cutin'
        ? 28
        : r.won
          ? 0
          : 18
  : r.won
    ? Math.max(12, Math.round((1 - pct) * 90))
    : Math.max(35, Math.round((1 - pct * 0.55) * 100));

 return (
  <section
   class={`ui5-live-clash is-phase-${phase}${phase === 'clash' || phase === 'boss_break' ? ' is-shaking' : ''}`}
   data-clash-phase={phase}
   data-clash-done={elapsedMs >= LIVE_CLASH_DURATION_MS ? 'true' : 'false'}
   aria-label={t('喵喵擂台实时团子冲撞演出', 'Meow Arena live dango clash')}
  >
   <header class="ui5-clash-topbar">
    <span class="ui5-clash-cup-pill">
     <GameGlyph name="trophy" size={14} /> {title(r.match.board.cup, t)} ·{' '}
     {t(activeFrame.badgeZh ?? '激战中', activeFrame.badgeEn ?? 'Live Clash')}
    </span>
    <div class="ui5-clash-controls">
     <button
      type="button"
      class="ui5-clash-btn"
      data-clash-speed={speed}
      aria-pressed={speed === 2}
      onClick={() => setSpeed(s => (s === 1 ? 2 : 1))}
     >
      {speed}×
     </button>
     <button
      type="button"
      class="ui5-clash-btn"
      data-skip-clash
      onClick={() => {
       setElapsedMs(LIVE_CLASH_DURATION_MS);
       onSkip?.();
       onComplete?.();
      }}
     >
      {t('跳过直看战报', 'Skip to strip')}
     </button>
    </div>
   </header>

   <div class="ui5-clash-stage">
    <img
     class="ui5-clash-bg"
     src={`./art/arena/stages/arena-stage-${r.match.board.cup}.webp`}
     alt=""
    />

    {/* Boss / Rival Armor & HP Gauge */}
    <div class={`ui5-clash-hp-bar${bossStage2 ? ' is-armor-broken' : ''}`}>
     <span>{foeTitle} {isBoss ? (bossStage2 ? '· II' : '· I') : ''}</span>
     <div class="ui5-clash-hp-track">
      <i style={{width: `${bossHpPct}%`}} />
     </div>
    </div>

    {/* Left: Player Studio Jelly Dango Squad */}
    <div class="ui5-dango-squad is-player">
     {r.match.team.players.map((player, idx) => (
      <div
       key={player.id}
       class="ui5-dango-fighter"
       style={{'--dango-idx': String(idx)} as Record<string, string>}
      >
       <Token
        view={view}
        player={player}
        face={
         phase === 'settle'
          ? r.basin
            ? 'iron_basin'
            : r.won
              ? 'happy'
              : 'flustered'
          : 'focused'
        }
       />
      </div>
     ))}
    </div>

    {/* Center Collision Starburst & Impact Numbers */}
    {(phase === 'clash' || phase === 'boss_break') && (
     <div class="ui5-clash-starburst" aria-hidden="true">
      <svg viewBox="0 0 120 120">
       <polygon
        points="60,4 73,41 114,32 84,61 110,95 71,82 56,116 45,79 8,88 35,58 10,26 48,39"
        fill="#fde047"
        stroke="#9a3412"
        stroke-width="4"
       />
      </svg>
      <strong>
       {phase === 'boss_break' ? t('破甲!!', 'BREAK!!') : '✦ CLASH!'}
      </strong>
     </div>
    )}

    {/* Right: Clockwork Boss Stage 1->2 Sprite or Rival Dango Crest */}
    <div class={`ui5-dango-foe${bossStage2 ? ' is-stage2' : ''}${phase === 'settle' && r.won ? ' is-ko' : ''}`}>
     {isBoss ? (
      <img
       class="ui5-boss-sprite"
       src={`./art/arena/bosses/arena-boss-stage${bossStage2 ? 2 : 1}.webp`}
       alt=""
      />
     ) : (
      <div class="ui5-rival-dango-orb">
       <GameGlyph name="flame" size={28} />
       <b>{foeTitle}</b>
      </div>
     )}
    </div>

    {/* -12° Diagonal Character Slash Cut-In Banner */}
    {phase === 'skill_cutin' && (
     <div class="ui5-clash-cutin" aria-hidden="true">
      <img src={portrait(lead)} alt="" />
      <div class="ui5-clash-cutin-copy">
       <small>✦ {callSign(lead.id)}</small>
       <strong>{tacticName(r.end.move, r.match.board, t)}</strong>
      </div>
     </div>
    )}

    {/* Final Stamp */}
    {phase === 'settle' && (
     <span class="arena-stamp ui5-clash-stamp" data-win={r.won}>
      {outcome(r, t)}
     </span>
    )}
   </div>

   <div class="ui5-clash-progress" aria-hidden="true">
    <i style={{width: `${Math.round(pct * 100)}%`}} />
   </div>
  </section>
 );
}
