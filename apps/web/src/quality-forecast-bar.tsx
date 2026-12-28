import type { GameSession, GameView } from 'oot-platform';
import { names } from './presentation.js';
import { buildTipText, formatCalendarSlot } from './tooltip-copy.js';
import { GameGlyph } from './game-glyphs.js';

type Forecast = NonNullable<ReturnType<GameSession['previewAssignment']>['forecast']>;

/**
 * Fire Emblem–style segmented quality & ETA forecast bar (`60 Pass | 75 Good | 90 Excellent`).
 * Zero surface prose — all formula & seat synergy breakdowns are attached via `data-tip`.
 */
export function QualityForecastBar({
 job,
 view,
 forecast,
 draftMembers,
 english
}: {
 job: GameView['jobs'][number];
 view: GameView['jobs'][number] extends never ? never : GameView;
 forecast: Forecast | null | undefined;
 draftMembers?: readonly { role: string }[] | undefined;
 english: boolean;
}) {
 const tr = (zh: string, en: string) => (english ? en : zh);
 const passLine = job.passQuality;
 const goodLine = job.qualityLines[1] ?? 75;
 const excLine = job.qualityLines[2] ?? 90;

 const qLow = forecast?.quality?.[0] ?? 0;
 const qHigh = forecast?.quality?.[1] ?? 0;
 const qMid = forecast?.quality ? Math.round((qLow + qHigh) / 2) : 0;

 const activeTeam = draftMembers ?? job.team;
 const hasReview = activeTeam.some(m => m.role === 'reviewer') || (forecast?.firstSlot.members.length ?? 0) > 1;
 const bonusSpan = forecast?.quality ? Math.max(0, Math.min(24, Math.round((qHigh - qLow) * 0.6) + (hasReview ? 6 : 0))) : 0;
 const baseSpan = Math.max(0, Math.min(100, qMid - bonusSpan));
 const clampedBonus = Math.max(0, Math.min(100 - baseSpan, bonusSpan));

 const tierBadge = !forecast?.quality
  ? { label: tr('待编队', 'Pick squad'), tone: 'muted' }
  : qLow >= excLine
   ? { label: `✦ ${qMid} ${tr('出色', 'Exc')}`, tone: 'exc' }
   : qLow >= goodLine
    ? { label: `✦ ${qMid} ${tr('优良', 'Good')}`, tone: 'good' }
    : qLow >= passLine
     ? { label: `✓ ${qMid} ${tr('及格', 'Pass')}`, tone: 'pass' }
     : qHigh >= passLine
      ? { label: `! ${qLow}–${qHigh}`, tone: 'risk' }
      : { label: `✕ ${qHigh} < ${passLine}`, tone: 'fail' };

 const etaWarn = !!forecast && (forecast.completion === null || forecast.risks.late);
 const etaLabel = !forecast
  ? '—'
  : forecast.completion === null
   ? tr('宽限期难完', 'Beyond window')
   : `${formatCalendarSlot(forecast.completion, english, view.absoluteSlot, { compact: true })}${forecast.risks.late ? '' : ' ✓'}`;

 const riskEntries = forecast
  ? (Object.entries(forecast.risks).filter(([, on]) => on) as [keyof Forecast['risks'], boolean][])
  : [];

 const riskNames: Record<keyof Forecast['risks'], string> = {
  noProgress: tr('当前排期无法按期完工', 'Cannot finish within window'),
  late: tr('预计逾期扣款', 'Projected late penalty'),
  capacity: tr('单槽本地算力超限将排队', 'Local compute bottleneck'),
  cloud: tr('云端配额可能中途耗尽', 'Cloud quota shortfall risk'),
  hidden: tr('存在未澄清隐藏需求扣分', 'Hidden requirement quality penalty'),
  condition: tr('成员精力偏低或上下文过载', 'Teammate fatigue or context overload')
 };

 return (
  <div class="ui3-forecast-card" data-tone={tierBadge.tone}>
   <div class="ui3-forecast-top">
    <span
     class={`ui3-eta-pill${forecast?.risks.late ? ' is-late' : ''}`}
     data-tip={buildTipText({
      title: tr('预计完工与资源消耗', 'Completion & resource budget'),
      lines: forecast
       ? [
          `${tr('预计完工', 'ETA')}: ${forecast.completion !== null ? formatCalendarSlot(forecast.completion, english, view.absoluteSlot, { includeDelta: true }) : tr('无法完成', 'Unreachable')}`,
          `${tr('所需工作时段', 'Work periods')}: ${forecast.workSlots}`,
          `${tr('云端消耗', 'Cloud')}: ${forecast.cloud} T · ${tr('本地算力', 'Local')}: ${forecast.local} U`,
          `${tr('预计周结电费', 'Weekly power')}: ¥${forecast.electricity.toFixed(2)}`
         ]
       : [tr('指派至少 1 名执行者后实时推算工期与算力', 'Assign at least 1 worker to preview ETA & resources')],
      note: tr('含在途休息、算力排队与已排加班推算', 'Includes rest cycles, compute queues & scheduled overtime')
     })}
    >
     {forecast && <GameGlyph name={etaWarn ? 'warning' : 'bolt'} size={14} />} {etaLabel}
    </span>

    <div class="ui3-forecast-badges">
     {riskEntries.length > 0 && (
      <span
       class="ui3-risk-dot"
       data-tip={buildTipText({
        title: tr('当前方案风险提示', 'Forecast warnings'),
        lines: riskEntries.map(([k]) => `! ${riskNames[k]}`)
       })}
      >
       <GameGlyph name="warning" size={13} /> ×{riskEntries.length}
      </span>
     )}
     <span
      class={`ui3-grade-pill is-${tierBadge.tone}`}
      data-tip={buildTipText({
       title: tr('预期验收品质区间', 'Projected quality range'),
       tag: forecast?.quality ? `${qLow}–${qHigh}` : '—',
       lines: [
        `${tr('及格线 (100%)', 'Pass')}: ≥ ${passLine}`,
        `${tr('优良线 (115%)', 'Good')}: ≥ ${goodLine}`,
        `${tr('出色线 (135%)', 'Excellent')}: ≥ ${excLine}`,
        job.hidden > 0 ? `${tr('待澄清盲点', 'Unclear items')}: ${job.hidden}` : null
       ]
      })}
     >
      {tierBadge.label}
     </span>
    </div>
   </div>

   <div class="ui3-fe-ruler" aria-label={tr('分段质量预测尺', 'Segmented quality forecast bar')}>
    <div class="ui3-fe-ticks" aria-hidden="true">
     <span style={{ left: `${passLine}%` }} data-tip={buildTipText({ title: `${tr('及格线', 'Pass')} ${passLine}`, note: tr('低于此线需返工或违约', 'Below requires rework or breaches') })}>
      {passLine}
     </span>
     <span class="is-good" style={{ left: `${goodLine}%` }} data-tip={buildTipText({ title: `${tr('优良线', 'Good')} ${goodLine}`, note: tr('达标享优良报酬加成', 'Earns Good rating bonus') })}>
      {goodLine}
     </span>
     <span style={{ left: `${excLine}%` }} data-tip={buildTipText({ title: `${tr('出色线', 'Excellent')} ${excLine}`, note: tr('达标享最高品质报酬倍率', 'Earns top Excellent multiplier') })}>
      {excLine}
     </span>
    </div>
    <div class="ui3-fe-track">
     <div
      class="ui3-fe-seg is-base"
      style={{ width: `${baseSpan}%` }}
      data-tip={buildTipText({
       title: tr('基础与能力匹配质量', 'Base & skill-match quality'),
       tag: `${baseSpan}`,
       lines: [
        job.handover?.kind === 'legacy' && job.handover.route !== 'rewrite'
         ? `${tr('前任遗留基线', 'Legacy baseline')}: ${job.handover.baseline} (${Math.round(job.handover.ratio * 100)}%)`
         : null,
        ...(forecast?.firstSlot.members.map(
         m => `${names[m.character] ?? m.character}: +${Math.round(m.efficiency * 100)}% · ⚡-${m.energyCost}`
        ) ?? [])
       ]
      })}
     />
     {clampedBonus > 0 && (
      <div
       class="ui3-fe-seg is-bonus"
       style={{ width: `${clampedBonus}%` }}
       data-tip={buildTipText({
        title: tr('审校、空间联排与波动上限', 'Review, spatial synergy & upside'),
        tag: `+${clampedBonus}`,
        lines: [
         ...(forecast?.studio?.desks
          .filter(d => d.active)
          .map(d =>
           [
            names[d.id] ?? d.id,
            d.pair ? tr('双屏联排 +6%', 'Paired +6%') : null,
            d.source ? (d.stress ? tr('热噪压力 +3', 'Heat +3') : d.id === 'glm' ? tr('白噪音 +5%', 'White noise +5%') : null) : null,
            d.contextSaving > 0 ? `${tr('首槽省流', 'Context save')} -${Math.round(d.contextSaving * 100)}%` : null
           ]
            .filter(Boolean)
            .join(' · ')
          ) ?? []),
         forecast?.studio && forecast.studio.gateWP > 0
          ? `${tr('零缺陷门禁', 'Zero-defect gate')}: +${forecast.studio.gateWP} WP`
          : null
        ]
       })}
      />
     )}
     <i class="ui3-fe-marker" style={{ left: `${passLine}%` }} />
     <i class="ui3-fe-marker is-good" style={{ left: `${goodLine}%` }} />
     <i class="ui3-fe-marker" style={{ left: `${excLine}%` }} />
    </div>
   </div>
  </div>
 );
}
