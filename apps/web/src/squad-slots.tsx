import type { Member, Skill } from 'oot-core';
import type { GameView } from 'oot-platform';
import { rigId } from './art/appearance.js';
import { resolveBustCropStyle } from './art/bust-crops.js';
import {
 isFlagshipVersion,
 resolveAvatarArt,
 resolveCharacterStageArt,
 resolveExpressionAvatarArt
} from './art/portrait-resolver.js';
import { castPosters as characterPosters } from './character-profiles.js';
import { startActorDragGesture } from './office-drag-dispatch.js';
import { names } from './presentation.js';
import { skillText } from './ui-labels.js';
import { buildTipText } from './tooltip-copy.js';
import { GameGlyph } from './game-glyphs.js';
import type { GameGlyphName } from './game-glyphs.js';

export type SquadDraftMap = Record<string, { role: 'none' | Member['role']; mode: Member['mode'] }>;

const ROLE_ORDER: readonly Member['role'][] = ['worker', 'reviewer', 'planner', 'tool'];

const ROLE_GLYPH: Record<Member['role'], GameGlyphName> = {
 worker: 'role-worker',
 reviewer: 'role-reviewer',
 planner: 'role-planner',
 tool: 'role-tool'
};

const ROLE_SHORT_ZH: Record<Member['role'], string> = {
 worker: '执行',
 reviewer: '审校',
 planner: '统筹',
 tool: '工具'
};

const ROLE_SHORT_EN: Record<Member['role'], string> = {
 worker: 'Work',
 reviewer: 'Review',
 planner: 'Lead',
 tool: 'Tool'
};

function hexGlow(hex: string, alphaHex = '4d'): string {
 return /^#[0-9a-fA-F]{6}$/.test(hex) ? `${hex}${alphaHex}` : 'rgba(212, 163, 89, 0.30)';
}

/**
 * UI 4.0 Craft 1: `-5°` Skewed Break-Frame Bust Standee Squad Grid (`SquadSlotsGrid`).
 * Replaces small 42px circular avatar boxes with high-res portrait bust standees whose
 * hair/horns/ears break 14px above the top edge over a character-themed brass & walnut plate.
 */
export function SquadSlotsGrid({
 view,
 job,
 team,
 maxSlots,
 multiAgentLocked = false,
 localOnly,
 english,
 locked,
 topSkills,
 defaultModeFor,
 onUpdateMember,
 onHoverActor
}: {
 view: GameView;
 job: GameView['jobs'][number];
 team: SquadDraftMap;
 maxSlots: number;
 multiAgentLocked?: boolean | undefined;
 localOnly?: boolean | undefined;
 english: boolean;
 locked: boolean;
 topSkills: readonly { skill: Skill; weight?: number | undefined; pct: number }[];
 defaultModeFor: (modes: readonly Member['mode'][], localOnly?: boolean) => Member['mode'];
 onUpdateMember: (actorId: string, next: { role: 'none' | Member['role']; mode: Member['mode'] }, triggeredRole?: Member['role']) => void;
 onHoverActor?: ((actorId: string | null) => void) | undefined;
}) {
 const tr = (zh: string, en: string) => (english ? en : zh);
 const p = view.campaign!;
 const multiAgentSw = view.catalog?.software.find(s => s.id === 'multiagent');
 const multiAgentName = multiAgentSw
  ? english
    ? multiAgentSw.nameEn
    : multiAgentSw.name
  : tr('多智能体协同', 'Multi-agent teams');
 const hasToolUpgrade = p.software.includes('mcp');
 const legalRoles: Member['role'][] = hasToolUpgrade ? [...ROLE_ORDER] : ['worker', 'reviewer', 'planner'];

 const selectedEntries = Object.entries(team)
  .filter(([, v]) => v.role !== 'none')
  .map(([character, v]) => ({ character, role: v.role as Member['role'], mode: v.mode }));

 const roleFullText = (r: Member['role']) =>
  ({
   worker: tr('执行者 · 主力推进工作量', 'Worker · Primary progress output'),
   reviewer: tr('审查者 · 拆雷与提升验收质量', 'Reviewer · Hazard audit & quality boost'),
   planner: tr('负责人 · 统筹提效（限 1 人）', 'Planner · Team coordination (max 1)'),
   tool: tr('工具人 · MCP 工具辅助（限 1 人）', 'Tool · MCP tool support (max 1)')
  })[r];

 const pickInitialRole = (): Member['role'] => {
  if (!selectedEntries.some(m => m.role === 'worker')) return 'worker';
  if (job.handover?.kind === 'legacy' && !selectedEntries.some(m => m.role === 'reviewer')) return 'reviewer';
  return 'worker';
 };

 const cycleRole = (actorId: string, currentRole: Member['role'], currentMode: Member['mode']) => {
  const idx = legalRoles.indexOf(currentRole);
  for (let step = 1; step <= legalRoles.length; step++) {
   const cand = legalRoles[(idx + step) % legalRoles.length]!;
   if (cand === 'planner' && selectedEntries.some(m => m.character !== actorId && m.role === 'planner')) continue;
   if (cand === 'reviewer' && selectedEntries.some(m => m.character !== actorId && m.role === 'reviewer')) continue;
   if (cand === 'tool' && selectedEntries.some(m => m.character !== actorId && m.role === 'tool')) continue;
   onUpdateMember(actorId, { role: cand, mode: currentMode }, cand);
   return;
  }
 };

 const toggleMode = (actor: GameView['actors'][number], currentRole: Member['role'], currentMode: Member['mode']) => {
  const nextMode: Member['mode'] = currentMode === 'local' ? 'cloud' : 'local';
  if (localOnly && nextMode === 'cloud') return;
  if (!actor.modes.includes(nextMode)) return;
  onUpdateMember(actor.id, { role: currentRole, mode: nextMode });
 };

 const stationUsed = selectedEntries.filter(m => {
  const needsComputer =
   !!view.office?.requirements.find(r => r.actor === m.character)?.computerSupport ||
   !!view.office?.computerTemplates.includes(job.template);
  return needsComputer || ['worker', 'tool'].includes(m.role);
 }).length;
 const meetingUsed = selectedEntries.length - stationUsed;

 return (
  <div class="ui3-squad-widget ui4-squad-widget" aria-label={tr('编队立牌与候选伙伴', 'Squad standees & roster')}>
   <div class="ui3-squad-header">
    <span
     tabIndex={0}
     class="ui3-seat-pill ui4-enamel-pill"
     data-tip={buildTipText({
      title: tr('编队席位上限', 'Squad capacity'),
      lines: [
       `${tr('当前已选', 'Selected')}: ${selectedEntries.length} / ${maxSlots}`,
       multiAgentLocked
        ? tr(`上限说明: 研发「${multiAgentName}」扩至 6 人`, `Cap rule: Research ${multiAgentName} for 6 slots`)
        : null,
       view.office ? `${tr('电脑工位占用', 'Workstations')}: ${stationUsed} / ${view.office.capacity.work}` : null,
       view.office ? `${tr('白板会议席占用', 'Meeting seats')}: ${meetingUsed} / ${view.office.capacity.meeting}` : null
      ],
      note: tr('点击立牌下方黄铜拨片切换职责与本地/云端，点击下方头像一键上下阵', 'Tap brass paddles to switch role or cloud/local; tap avatars below to add/remove')
     })}
    >
     <GameGlyph name="team" size={14} /> {selectedEntries.length}/{maxSlots}
     {multiAgentLocked && <span class="ui4-cap-hint"> · {tr('6席待研', '6-slot tech')}</span>}
     {view.office && (
      <>
       {' · '}<GameGlyph name="mode-local" size={14} /> {stationUsed}/{view.office.capacity.work}
       {' · '}<GameGlyph name="board" size={14} /> {meetingUsed}/{view.office.capacity.meeting}
      </>
     )}
    </span>
   </div>

   <div class="ui3-squad-slots-grid ui4-standee-grid" style={{ '--slot-cols': 2 } as Record<string, number>}>
    {Array.from({ length: maxSlots }, (_, idx) => {
     const entry = selectedEntries[idx];
     if (!entry) {
      return (
       <div
        key={`empty-${idx}`}
        class="ui4-standee-slot is-empty"
        data-tip={buildTipText({
         title: tr(`空编队立牌席 #${idx + 1}`, `Empty standee slot #${idx + 1}`),
         note: tr('点选下方空闲伙伴头像即可破框落位', 'Tap an available teammate below to place standee')
        })}
       >
        <div class="ui3-squad-card ui4-standee-card is-empty">
         <span class="ui3-empty-plus">+</span>
        </div>
       </div>
      );
     }
     const actor = view.actors.find(a => a.id === entry.character);
     const canFlipMode = !!actor && actor.modes.length > 1 && !localOnly;
     const needsDesk =
      !!view.office?.requirements.find(r => r.actor === entry.character)?.computerSupport ||
      !!view.office?.computerTemplates.includes(job.template) ||
      ['worker', 'tool'].includes(entry.role);
     const rig = rigId(view, entry.character);
     const stageArt = resolveCharacterStageArt(rig, {
      versionId: actor?.version,
      forceForm: isFlagshipVersion(entry.character, actor?.version) ? 'flagship' : 'base'
     });
     const fallbackExpr = resolveExpressionAvatarArt(rig, actor && actor.energy < 35 ? 'flustered' : 'focused');
     const themeColor = characterPosters[entry.character]?.themeColor ?? '#d4a359';
     const shortName =
      (entry.character === 'bluewhale_flash' ? 'Flash' : names[entry.character] ?? entry.character) +
      (isFlagshipVersion(entry.character, actor?.version) ? ' ★' : '');
     const roleTag = english ? ROLE_SHORT_EN[entry.role] : ROLE_SHORT_ZH[entry.role];

     return (
      <div
       key={entry.character}
       class="ui4-standee-slot is-filled"
       data-squad-actor={entry.character}
       onPointerEnter={() => onHoverActor?.(entry.character)}
       onPointerLeave={() => onHoverActor?.(null)}
      >
       <div
        class="ui3-squad-card ui4-standee-card is-filled"
        style={{
         '--standee-color': themeColor,
         '--standee-glow': hexGlow(themeColor)
        } as Record<string, string>}
        data-tip={buildTipText({
         title: `${names[entry.character] ?? entry.character} · ${roleTag}`,
         tag: needsDesk ? tr('电脑席', 'Desk') : tr('白板席', 'Board'),
         lines: actor
          ? [
             `✦ ${tr('精力', 'Energy')}: ${actor.energy} · ${tr('心情', 'Mood')}: ${actor.mood}`,
             `${tr('负载', 'Load')}: ${actor.load} · ${tr('单价', 'Cost')}: ${actor.price} T/WP`,
             ...topSkills.map(t => `${skillText[t.skill][english ? 1 : 0]}: ${actor.skills[t.skill]}`)
            ]
          : []
        })}
       >
        <button
         type="button"
         class="ui3-squad-remove"
         disabled={locked}
         aria-label={`${tr('移除', 'Remove')} ${names[entry.character] ?? entry.character}`}
         data-tip={buildTipText({
          title: `${tr('撤下', 'Remove')} ${names[entry.character] ?? entry.character}`,
          note: tr('仅修改当前派遣草稿', 'Edits current draft only')
         })}
         onClick={() => onUpdateMember(entry.character, { role: 'none', mode: entry.mode })}
        >
         <span class="ui3-squad-remove-pill">×</span>
        </button>

        <div class="ui4-standee-bust">
         <img
          src={stageArt.src}
          alt=""
          style={resolveBustCropStyle(rig, stageArt.tier)}
          onError={e => {
           if (e.currentTarget.src !== fallbackExpr) e.currentTarget.src = fallbackExpr;
          }}
         />
        </div>

        <div class="ui4-standee-plate">
         <b class="ui3-squad-name ui4-standee-name">{shortName}</b>
         <span class="ui4-standee-role-tag ui4-standee-vitals">
          {roleTag} · {needsDesk ? tr('电脑', 'Desk') : tr('白板', 'Board')}
         </span>
        </div>
       </div>

       <div
        class="ui3-squad-paddles ui4-standee-paddles ui5-brass-toggle-deck"
        data-role={entry.role}
        data-mode={entry.mode}
       >
        <button
         type="button"
         class="ui3-paddle-btn ui5-brass-rocker is-role"
         data-brass-rocker="role"
         data-active-state={entry.role}
         disabled={locked}
         aria-label={`${names[entry.character] ?? entry.character} ${tr('切换岗位', 'Cycle role')}`}
         data-tip={buildTipText({
          title: tr('一体式黄铜职责拨杆', 'Walnut-Brass Role Toggle'),
          tag: roleTag,
          lines: [roleFullText(entry.role)],
          note: tr('拨动轮换：执行 → 审校 → 统筹', 'Flip rocker: Work → Review → Lead')
         })}
         onClick={() => cycleRole(entry.character, entry.role, entry.mode)}
        >
         <span class="ui5-rocker-knob" aria-hidden="true" />
         <GameGlyph name={ROLE_GLYPH[entry.role]} size={14} />
         <span>{roleTag}</span>
        </button>
        <button
         type="button"
         class="ui3-paddle-btn is-mode ui5-brass-rocker"
         data-brass-rocker="mode"
         data-active-state={entry.mode}
         disabled={locked || !canFlipMode}
         aria-label={`${names[entry.character] ?? entry.character} ${tr('切换部署模式', 'Switch deployment mode')}`}
         data-tip={buildTipText({
          title: entry.mode === 'local' ? tr('本地算力档位', 'Local Compute Gear') : tr('云端配额档位', 'Cloud Quota Gear'),
          lines: [
           entry.mode === 'local'
            ? tr('消耗本地单槽算力 (U)，0 云配额扣费', 'Uses local rack capacity (U), 0 cloud tokens')
            : tr('消耗每日/备用云配额 (T)', 'Uses daily/purchased cloud tokens (T)')
          ],
          note: !canFlipMode
           ? localOnly
             ? tr('本合同要求全程本地部署', 'Contract requires local deployment')
             : tr('当前模型版本仅支持单一部署方式', 'Current model supports one mode only')
           : tr('拨动切换：本地 ⇄ 云端', 'Flip rocker: Local ⇄ Cloud')
         })}
         onClick={() => actor && toggleMode(actor, entry.role, entry.mode)}
        >
         <span class="ui5-rocker-knob" aria-hidden="true" />
         <GameGlyph name={entry.mode === 'local' ? 'mode-local' : 'mode-cloud'} size={14} />
         <span>{entry.mode === 'local' ? tr('本地', 'Local') : tr('云端', 'Cloud')}</span>
        </button>
       </div>
      </div>
     );
    })}
   </div>

   <div class="ui3-roster-strip" role="group" aria-label={tr('点选伙伴上下阵', 'Tap teammates to toggle assignment')}>
    {view.actors.map(a => {
     const offDuty = !!p.duty && !p.duty.front.includes(a.id);
     const row = team[a.id];
     const assigned = !!row && row.role !== 'none';
     const inThisJob = job.team.some(m => m.character === a.id);
     const full = !assigned && selectedEntries.length >= maxSlots;
     const primarySkill = topSkills[0]?.skill;
     const statusTag = offDuty
      ? tr('休息室', 'Lounge')
      : inThisJob
       ? tr('本单在岗', 'On job')
       : a.busy
        ? tr('忙碌', 'Busy')
        : tr('空闲', 'Free');
     return (
      <button
       key={a.id}
       type="button"
       draggable={false}
       onDragStart={e => e.preventDefault()}
       class={`ui3-roster-chip ui5-enamel-token${assigned ? ' is-selected' : ''}${a.busy && !inThisJob ? ' is-busy' : ''}`}
       data-token-actor={a.id}
       aria-pressed={assigned}
       disabled={locked || (offDuty && !assigned) || full}
       onPointerEnter={() => onHoverActor?.(a.id)}
       onPointerLeave={() => onHoverActor?.(null)}
       onPointerDown={e => {
        if (locked || (offDuty && !assigned) || (e.pointerType === 'mouse' && e.button !== 0)) return;
        startActorDragGesture({
         actorId: a.id,
         source: 'tray',
         pointerId: e.pointerId,
         startX: e.clientX,
         startY: e.clientY
        });
       }}
       data-tip={buildTipText({
        title: `${names[a.id] ?? a.id}`,
        tag: statusTag,
        lines: [
         `✦ ${tr('精力', 'Energy')}: ${a.energy} · ${tr('负载', 'Load')}: ${a.load}`,
         `${tr('单价', 'Cost')}: ${a.price} T/WP · ${a.modes.map(m => (m === 'local' ? tr('本地', 'Local') : tr('云端', 'Cloud'))).join('/')}`,
         ...topSkills.map(t => `${skillText[t.skill][english ? 1 : 0]} (${t.pct}%): ${a.skills[t.skill]}`)
        ],
        note: offDuty
         ? tr('当前在休息室，可在工作室值班页换上一线', 'In lounge — switch duty in Studio planner')
         : assigned
          ? tr('点击撤下，或按住棋子拖拽至工坊指定工位', 'Tap to remove, or drag token onto a workshop desk')
          : full
           ? multiAgentLocked
             ? tr(`已满 4 人上限 · 研发「${multiAgentName}」可扩至 6 人`, `4-member cap reached — research ${multiAgentName} for 6`)
             : tr('编队席位已满，请先撤下一名成员', 'Squad full — remove a member first')
           : tr('点击磁吸上阵，或按住拎起拖拽至工坊工位', 'Tap to place standee, or drag directly onto a workshop desk')
       })}
       onClick={() => {
        const mode = row?.mode ?? defaultModeFor(a.modes, localOnly);
        if (assigned) {
         onUpdateMember(a.id, { role: 'none', mode });
        } else {
         const nextRole = pickInitialRole();
         onUpdateMember(a.id, { role: nextRole, mode }, nextRole);
        }
       }}
      >
       <span class="ui3-chip-avatar-wrap ui5-enamel-medallion">
        <img src={resolveAvatarArt(rigId(view, a.id))} alt="" draggable={false} />
        <i class="ui3-chip-dot" data-state={offDuty ? 'rest' : a.energy < 35 ? 'low' : a.busy && !inThisJob ? 'busy' : 'ok'} />
        {primarySkill && <small class="ui3-chip-stat ui5-token-skill-pip">{a.skills[primarySkill]}</small>}
       </span>
       <span class="ui3-chip-label">{a.id === 'bluewhale_flash' ? 'Flash' : names[a.id] ?? a.id}</span>
      </button>
     );
    })}
   </div>
  </div>
 );
}
