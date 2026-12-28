import type { Member, Skill } from 'oot-core';
import type { GameView } from 'oot-platform';
import { rigId } from './art/appearance.js';
import { resolveAvatarArt, resolveExpressionAvatarArt } from './art/portrait-resolver.js';
import { names } from './presentation.js';
import { skillText } from './ui-labels.js';
import { buildTipText } from './tooltip-copy.js';

export type SquadDraftMap = Record<string, { role: 'none' | Member['role']; mode: Member['mode'] }>;

const ROLE_ORDER: readonly Member['role'][] = ['worker', 'reviewer', 'planner', 'tool'];

const ROLE_ICON: Record<Member['role'], string> = {
 worker: '⚒️',
 reviewer: '🔍',
 planner: '🧭',
 tool: '🔧'
};

export function SquadSlotsGrid({
 view,
 job,
 team,
 maxSlots,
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
 localOnly?: boolean | undefined;
 english: boolean;
 locked: boolean;
 topSkills: readonly { skill: Skill; weight: number; pct: number }[];
 defaultModeFor: (modes: readonly Member['mode'][], localOnly?: boolean) => Member['mode'];
 onUpdateMember: (actorId: string, next: { role: 'none' | Member['role']; mode: Member['mode'] }, triggeredRole?: Member['role']) => void;
 onHoverActor?: ((actorId: string | null) => void) | undefined;
}) {
 const tr = (zh: string, en: string) => (english ? en : zh);
 const p = view.campaign!;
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
  <div class="ui3-squad-widget" aria-label={tr('编队卡槽与候选伙伴', 'Squad slots & roster')}>
   <div class="ui3-squad-header">
    <span
     class="ui3-seat-pill"
     data-tip={buildTipText({
      title: tr('编队席位上限', 'Squad capacity'),
      lines: [
       `${tr('当前已选', 'Selected')}: ${selectedEntries.length} / ${maxSlots}`,
       view.office ? `${tr('电脑工位占用', 'Workstations')}: ${stationUsed} / ${view.office.capacity.work}` : null,
       view.office ? `${tr('白板会议席占用', 'Meeting seats')}: ${meetingUsed} / ${view.office.capacity.meeting}` : null
      ],
      note: tr('点击卡槽内图标切换职责与本地/云端，点击下方头像一键上下阵', 'Tap icons to switch role or cloud/local; tap avatars below to add/remove')
     })}
    >
     👥 {selectedEntries.length}/{maxSlots}
     {view.office && (
      <>
       {' · '}🖥️ {stationUsed}/{view.office.capacity.work}
       {' · '}📋 {meetingUsed}/{view.office.capacity.meeting}
      </>
     )}
    </span>
   </div>

   <div class="ui3-squad-slots-grid" style={{ '--slot-cols': Math.min(maxSlots, 3) } as Record<string, number>}>
    {Array.from({ length: maxSlots }, (_, idx) => {
     const entry = selectedEntries[idx];
     if (!entry) {
      return (
       <div
        key={`empty-${idx}`}
        class="ui3-squad-card is-empty"
        data-tip={buildTipText({
         title: tr(`空编队席位 #${idx + 1}`, `Empty slot #${idx + 1}`),
         note: tr('点选下方空闲伙伴头像即可入列', 'Tap an available teammate below to assign')
        })}
       >
        <span class="ui3-empty-plus">+</span>
       </div>
      );
     }
     const actor = view.actors.find(a => a.id === entry.character);
     const canFlipMode = !!actor && actor.modes.length > 1 && !localOnly;
     const needsDesk =
      !!view.office?.requirements.find(r => r.actor === entry.character)?.computerSupport ||
      !!view.office?.computerTemplates.includes(job.template) ||
      ['worker', 'tool'].includes(entry.role);
     return (
      <div
       key={entry.character}
       class="ui3-squad-card is-filled"
       data-squad-actor={entry.character}
       onPointerEnter={() => onHoverActor?.(entry.character)}
       onPointerLeave={() => onHoverActor?.(null)}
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
        ×
       </button>
       <img
        class="ui3-squad-avatar"
        src={resolveExpressionAvatarArt(rigId(view, entry.character), actor && actor.energy < 35 ? 'flustered' : 'focused')}
        alt=""
        data-tip={buildTipText({
         title: names[entry.character] ?? entry.character,
         tag: needsDesk ? tr('电脑席', 'Desk') : tr('白板席', 'Board'),
         lines: actor
          ? [
             `⚡ ${tr('精力', 'Energy')}: ${actor.energy} · 😊 ${tr('心情', 'Mood')}: ${actor.mood}`,
             `🧠 ${tr('负载', 'Load')}: ${actor.load} · 算力单价: ${actor.price} T/WP`,
             ...topSkills.map(t => `${skillText[t.skill][english ? 1 : 0]}: ${actor.skills[t.skill]}`)
            ]
          : []
        })}
       />
       <b class="ui3-squad-name">{entry.character === 'bluewhale_flash' ? 'Flash' : names[entry.character] ?? entry.character}</b>
       <div class="ui3-squad-paddles">
        <button
         type="button"
         class="ui3-paddle-btn"
         disabled={locked}
         aria-label={`${names[entry.character] ?? entry.character} ${tr('切换岗位', 'Cycle role')}`}
         data-tip={buildTipText({
          title: tr('切换岗位职责', 'Switch role'),
          tag: ROLE_ICON[entry.role],
          lines: [roleFullText(entry.role)],
          note: tr('点击轮换：执行 ⚒️ → 审查 🔍 → 负责 🧭', 'Tap to cycle role')
         })}
         onClick={() => cycleRole(entry.character, entry.role, entry.mode)}
        >
         {ROLE_ICON[entry.role]}
        </button>
        <button
         type="button"
         class="ui3-paddle-btn is-mode"
         disabled={locked || !canFlipMode}
         aria-label={`${names[entry.character] ?? entry.character} ${tr('切换部署模式', 'Switch deployment mode')}`}
         data-tip={buildTipText({
          title: entry.mode === 'local' ? tr('🖥️ 本地机房部署', '🖥️ Local compute') : tr('☁️ 云端配额部署', '☁️ Cloud quota'),
          lines: [
           entry.mode === 'local'
            ? tr('消耗本地单槽算力 (U)，0 云配额扣费', 'Uses local rack capacity (U), 0 cloud tokens')
            : tr('消耗每日/备用云配额 (T)', 'Uses daily/purchased cloud tokens (T)')
          ],
          note: !canFlipMode
           ? localOnly
             ? tr('本合同要求全程本地部署', 'Contract requires local deployment')
             : tr('当前模型版本仅支持单一部署方式', 'Current model supports one mode only')
           : tr('点击切换本地 🖥️ / 云端 ☁️', 'Tap to toggle Local / Cloud')
         })}
         onClick={() => actor && toggleMode(actor, entry.role, entry.mode)}
        >
         {entry.mode === 'local' ? '🖥️' : '☁️'}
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
       class={`ui3-roster-chip${assigned ? ' is-selected' : ''}${a.busy && !inThisJob ? ' is-busy' : ''}`}
       aria-pressed={assigned}
       disabled={locked || (offDuty && !assigned) || full}
       onPointerEnter={() => onHoverActor?.(a.id)}
       onPointerLeave={() => onHoverActor?.(null)}
       data-tip={buildTipText({
        title: `${names[a.id] ?? a.id}`,
        tag: statusTag,
        lines: [
         `⚡ ${tr('精力', 'Energy')}: ${a.energy} · 🧠 ${tr('负载', 'Load')}: ${a.load}`,
         `${tr('单价', 'Cost')}: ${a.price} T/WP · ${a.modes.map(m => (m === 'local' ? tr('本地', 'Local') : tr('云端', 'Cloud'))).join('/')}`,
         ...topSkills.map(t => `${skillText[t.skill][english ? 1 : 0]} (${t.pct}%): ${a.skills[t.skill]}`)
        ],
        note: offDuty
         ? tr('当前在休息室，可在工作室值班页换上一线', 'In lounge — switch duty in Studio planner')
         : assigned
          ? tr('点击从草稿撤下', 'Tap to remove from squad')
          : full
           ? tr('编队席位已满，请先撤下一名成员', 'Squad full — remove a member first')
           : tr('点击加入编队', 'Tap to add to squad')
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
       <span class="ui3-chip-avatar-wrap">
        <img src={resolveAvatarArt(rigId(view, a.id))} alt="" />
        <i class="ui3-chip-dot" data-state={offDuty ? 'rest' : a.energy < 35 ? 'low' : a.busy && !inThisJob ? 'busy' : 'ok'} />
       </span>
       <span class="ui3-chip-label">{a.id === 'bluewhale_flash' ? 'Flash' : names[a.id] ?? a.id}</span>
       {primarySkill && <small class="ui3-chip-stat">{a.skills[primarySkill]}</small>}
      </button>
     );
    })}
   </div>
  </div>
 );
}
