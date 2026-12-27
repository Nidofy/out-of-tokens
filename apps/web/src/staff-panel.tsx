import {useState} from 'preact/hooks';
import type {GameView} from 'oot-platform';
import type {Command} from 'oot-core';
import {rigId} from './art/appearance.js';
import {resolveAvatarArt} from './art/portrait-resolver.js';
import {names} from './presentation.js';

type Props={view:GameView;english:boolean;locked:boolean;send:(cmd:Command)=>Promise<boolean>};
const effects:Record<string,[string,string]>={
    gpt:['星图剪枝 · ≤45 WP 匹配下界 +0.05，至多 0.90','Star pruning · ≤45 WP, match floor +0.05 up to 0.90'],
    bluewhale:['迷你思维链 · 本地深思有 15% 概率质量 +5','Mini reflection · local deep thought has a 15% chance of +5 quality'],
    claude_fable:['宪章速记 · 澄清 +15%，首次失手返 5 精力','Shorthand · +15% clarification, first miss restores 5 energy'],
    gemini_neon:['光谱 · 代码缺陷率 ×0.8','Spectrum · code defect risk ×0.8'],
    gemini:['光谱 · 媒体质量 +4','Spectrum · +4 media quality'],
    gemini_helium:['光谱 · 首槽产出 +15%','Spectrum · +15% opening output'],
    qwen:['清单化接口 · 开发单少罚 1 条隐藏需求','Interface checklist · waive one hidden code requirement'],
    kimi:['长卷索引 · 上下文 +2','Long index · +2 context'],
    glm:['对照笔记 · 自习 +1 RP，每周 2 次','Field notes · +1 RP for library study twice per week'],
    mistral_large:['花剑突刺 · 早班产出 1.20 → 1.28','Foil lunge · morning output 1.20 → 1.28']
};
effects.claude_opus=effects.claude_fable!;
export function StaffPanel({view,english,locked,send}:Props){
    const d=view.campaign!.duty!,staff=view.staff!,slot=view.absoluteSlot,tr=(zh:string,en:string)=>english?en:zh;
    const [draft,edit]=useState<Record<string,string>>({});
    const saved=(id:string)=>d.front.includes(id)?'front':d.aides.includes(id)?'aide':'rest';
    const role=(id:string)=>draft[id]??saved(id);
    const list=(which:string)=>staff.actors.filter(a=>role(a.id)===which).map(a=>a.id);
    const front=list('front'),aides=list('aide');
    const changed=staff.actors.some(a=>role(a.id)!==saved(a.id));
    const remove=d.aides.filter(id=>!aides.includes(id));
    const energy=(id:string)=>view.actors.find(a=>a.id===id)!.energy;
    const canRead=slot%4>=2&&view.campaign!.scene==='library';
    const ok=front.length&&front.length<=staff.limit&&aides.length<=3;
    const locks:Record<string,string>={
        contract:tr('正式合同','Contract'),demo:tr('样机','Demo'),training:tr('训练','Training'),
        expedition:tr('远征','Expedition'),city:tr('城市外派','City duty'),overtime:tr('加班','Overtime'),personal:tr('个人安排','Personal time')
    };
    return <div class="m7-staff">
        <h4>{tr('本周一线','On duty')} {front.length}/{staff.limit} · {tr('助教','Aides')} {aides.length}/3</h4>
        <p>{tr('同门助教给一线澄清 +10%，同族不叠加。做过一线工作或助教生效后，本周不可换到另一种岗位。休息室仍可送礼、聊天和伴读。','An aide gives family members +10% clarification, once per family. Work or assist this week to lock out the opposite role. Lounge members can still chat, receive gifts and study together.')}</p>
        <div class="m7-roster">{staff.actors.map(({id,lock,familyId,teacher})=>{
            const held=!!lock&&saved(id)==='front';
            const helped=d.helped.includes(id),worked=d.worked.includes(id);
            const aid=aides.find(other=>other!==id&&staff.actors.some(a=>a.id===other&&a.familyId===familyId));
            return <label key={id} class="m7-person" data-duty={role(id)}>
                <img loading="lazy" src={resolveAvatarArt(rigId(view,id))} alt=""/>
                <span><b>{names[id]}</b> · {energy(id)}
                    <small>{familyId}{teacher?' ★ '+names[teacher]:''}{role(id)==='front'&&aid?' +10% ← '+names[aid]:''}</small>
                    {lock&&<small>{locks[lock.kind]} · {lock.owner}</small>}
                    {(helped||worked)&&<small>{helped?tr('本周已助教','Assisted'):tr('本周已出勤','Worked')}</small>}
                </span>
                <select data-person={id} aria-label={names[id]} value={role(id)} disabled={locked||held}
                    onChange={e=>edit({...draft,[id]:e.currentTarget.value})}>
                    <option value="front" disabled={helped}>{tr('一线','Duty')}</option>
                    <option value="aide" disabled={worked||!!lock}>{tr('助教','Aide')}</option>
                    <option value="rest">{tr('休息','Rest')}</option>
                </select>
            </label>;
        })}</div>
        <div aria-live="polite">
            {!ok&&<p>{tr('至少保留 1 位一线成员，请按各岗位上限排班。','Keep at least one teammate on duty and respect both limits.')}</p>}
            {remove.map(id=><p key={id}>{tr('换下 '+names[id]+' 将停用其同门澄清 +10%','Removing '+names[id]+' ends their +10% family clarification bonus.')}</p>)}
        </div>
        <div class="button-row">
            <button class="primary" data-save-roster disabled={locked||!changed||!ok} onClick={()=>void send({type:'staff',action:'roster',front,aides}).then(saved=>{if(saved)edit({});})}>{tr('保存排班','Save duty roster')}</button>
            <button disabled={!changed} onClick={()=>edit({})}>{tr('撤销更改','Discard changes')}</button>
        </div>
        <h4>{tr('同门蒸馏','Family mentoring')}</h4>
        <p>{tr('同班出工后交付时可选带教，导师额外消耗 3 精力，学徒额外 +6 XP。也可晚间到图书馆伴读，两人各用 10 精力和 1 槽。学徒仅激活最新一条，持续 28 槽，满 3 次可常驻。','Teach on delivery after a shared shift for 3 extra mentor energy and +6 student XP, or read together at the library in the evening for 10 energy each and one slot. One active lesson lasts 28 slots. Three sessions make it permanent.')}</p>
        {!staff.pairs.length&&<p>{tr('邀请同门师徒后，在此查看讲义。','Recruit a mentor and student to see lessons here.')}</p>}
        {staff.pairs.map(({mentor,student})=>{
            const r=d.lessons[student],active=staff.actors.find(a=>a.id===student)?.teacher===mentor;
            const permanent=r?.count===3&&r.known.includes(mentor);
            const ready=[mentor,student].every(id=>energy(id)>=10&&view.actors.find(a=>a.id===id)!.busyUntil<=slot&&!view.overtime.includes(id));
            return <div class="m7-lesson" key={mentor+student}>
                <b>{names[mentor]} → {names[student]} · {r?.count??0}/3</b>
                <span>{effects[mentor]?.[english?1:0]}</span>
                {active&&<strong>{permanent?tr('常驻生效','Permanent'):tr('有效至槽 ','Expires at slot ')+r!.until}</strong>}
                {permanent?<button disabled={locked} onClick={()=>void send({type:'staff',action:'focus',mentor:active?'':mentor,student})}>{active?tr('暂停','Pause'):tr('设为常驻','Activate')}</button>:
                <button data-read={student} disabled={locked||!canRead||!ready} onClick={()=>void send({type:'staff',action:'read',mentor,student})}>{!canRead?tr('晚间前往图书馆','Visit library at dusk'):ready?tr('同门讲义 · 各 −10','Read together · −10 each'):tr('需两人有空且精力 ≥10','Both need time and 10 energy')}</button>}
            </div>;
        })}
        {view.actors.some(a=>a.id==='bluewhale_flash')&&<button data-reflect aria-pressed={d.reflective} disabled={locked} onClick={()=>void send({type:'staff',action:'reflect',enabled:!d.reflective})}>
            {tr('Flash 本地深思','Flash local reflection')} · {d.reflective?tr('已开','On'):tr('已关','Off')}
        </button>}
    </div>;
}
