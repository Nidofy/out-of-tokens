import {useState} from 'preact/hooks';
import type {GameView} from 'oot-platform';
import type {Command} from 'oot-core';
import {rigId} from './art/appearance.js';
import {isFlagshipVersion, resolveAvatarArt} from './art/portrait-resolver.js';
import {GameGlyph} from './game-glyphs.js';
import {names} from './presentation.js';
import {buildTipText,formatCalendarSlot} from './tooltip-copy.js';

type Props={view:GameView;english:boolean;locked:boolean;send:(cmd:Command)=>Promise<boolean>};
export type DutyPresetKind='energy'|'audit'|'arena';

const FAMILY_LABELS:Record<string,[string,string]>={
    qwen:['通义谱系','Qwen family'],
    bluewhale:['深海谱系','DeepSeek family'],
    llama:['羊驼谱系','Llama family'],
    mistral:['疾风谱系','Mistral family'],
    gpt:['星辰谱系','GPT family'],
    claude:['宪章谱系','Claude family'],
    gemini:['双子谱系','Gemini family'],
    glm:['智谱谱系','GLM family'],
    kimi:['月暗谱系','Kimi family'],
    minimax:['海螺谱系','MiniMax family'],
    seedance:['跃动谱系','Seedance family'],
    grok:['骇客谱系','Grok family']
};

const effects:Record<string,[string,string]>={
    gpt:['星图剪枝 · ≤45 WP 匹配下界 +0.05，至多 0.90','Star pruning · ≤45 WP, match floor +0.05 up to 0.90'],
    bluewhale:['迷你思维链 · 本地深思有 15% 概率质量 +5','Mini reflection · local deep thought has a 15% chance of +5 quality'],
    claude_fable:['宪章速记 · 澄清 +15%，首次失手返 5 精力','Shorthand · +15% clarification, first miss restores 5 energy'],
    gemini_neon:['光谱 · 代码缺陷率 ×0.8','Spectrum · code defect risk ×0.8'],
    gemini:['光谱 · 媒体质量 +4','Spectrum · +4 media quality'],
    gemini_helium:['光谱 · 首时段产出 +15%','Spectrum · +15% opening output'],
    qwen:['清单化接口 · 开发单少罚 1 条隐藏需求','Interface checklist · waive one hidden code requirement'],
    kimi:['长卷索引 · 上下文 +2','Long index · +2 context'],
    glm:['对照笔记 · 自习 +1 RP，每周 2 次','Field notes · +1 RP for library study twice per week'],
    mistral_large:['花剑突刺 · 早班产出 1.20 → 1.28','Foil lunge · morning output 1.20 → 1.28']
};
effects.claude_opus=effects.claude_fable!;

/**
 * Pure deterministic 26-member weekly duty roster preset solver (`0` kernel commands, `0` `state.rng`).
 * Strictly respects mid-week locks (`held`, `helped`, `worked`, `staff.limit`, and `aides <= 3`).
 */
export function computeDutyRosterPreset(
    view:GameView,
    preset:DutyPresetKind
):Record<string,'front'|'aide'|'rest'>{
    const d=view.campaign?.duty;
    const staff=view.staff;
    if(!d||!staff)return {};

    const saved=(id:string):'front'|'aide'|'rest'=>
        d.front.includes(id)?'front':d.aides.includes(id)?'aide':'rest';

    const actorMap=new Map(view.actors.map(a=>[a.id,a]));
    const result:Record<string,'front'|'aide'|'rest'>={};
    const frontSet=new Set<string>();
    const aideSet=new Set<string>();

    // 1. Keep locked front-duty members (`held`) and preserve forced constraints
    for(const row of staff.actors){
        const isHeld=!!row.lock&&saved(row.id)==='front';
        if(isHeld&&frontSet.size<staff.limit){
            frontSet.add(row.id);
        }
    }

    const arenaPower=(id:string):number=>{
        const a=actorMap.get(id);
        if(!a)return 0;
        const vals=Object.values(a.skills);
        const top=Math.max(...vals);
        const sum=vals.reduce((acc,n)=>acc+n,0);
        return top*2.4+sum*0.45+(isFlagshipVersion(id,a.version)?6:0);
    };

    // For `'arena'`, reserve up to 3 unlocked arena aces in Lounge (`rest`) so they enter weekend cups fresh,
    // while ensuring at least `min(staff.limit, max(1, total - 3))` high-energy teammates cover front duty.
    const arenaRestIds=new Set<string>();
    if(preset==='arena'){
        const unlockedCandidates=staff.actors
            .filter(r=>!frontSet.has(r.id)&&!d.worked.includes(r.id))
            .sort((a,b)=>arenaPower(b.id)-arenaPower(a.id));
        const maxReserve=Math.max(0,Math.min(3,staff.actors.length-Math.max(2,Math.min(4,staff.limit))));
        for(const cand of unlockedCandidates.slice(0,maxReserve)){
            arenaRestIds.add(cand.id);
        }
    }

    const frontScore=(id:string):number=>{
        const a=actorMap.get(id);
        if(!a)return 0;
        const stress=view.campaign?.relations[id]?.stress??0;
        if(preset==='energy'){
            const skillSum=Object.values(a.skills).reduce((s,n)=>s+n,0);
            return a.energy*3.0+a.mood*0.45-stress*0.5+skillSum*0.2;
        }
        if(preset==='audit'){
            return a.skills.reason*14+a.skills.recall*10+a.skills.code*7+a.clarifyChance*25+a.energy*0.45;
        }
        // `'arena'`: non-reserved high-energy shift crew keeps weekday commissions moving
        const penalty=arenaRestIds.has(id)?-500:0;
        const skillSum=Object.values(a.skills).reduce((s,n)=>s+n,0);
        return penalty+a.energy*2.2+skillSum*0.65+a.mood*0.3;
    };

    const eligibleForFront=staff.actors
        .filter(r=>!frontSet.has(r.id)&&!d.helped.includes(r.id))
        .sort((a,b)=>frontScore(b.id)-frontScore(a.id));

    for(const cand of eligibleForFront){
        if(frontSet.size>=staff.limit)break;
        if(preset==='arena'&&arenaRestIds.has(cand.id)&&frontSet.size>=1)continue;
        frontSet.add(cand.id);
    }
    if(frontSet.size===0&&eligibleForFront[0]){
        frontSet.add(eligibleForFront[0].id);
    }

    // 2. Pick up to 3 family aides covering distinct families present on front duty (`+10%` clarification)
    const frontFamilies=new Set(
        staff.actors.filter(r=>frontSet.has(r.id)).map(r=>r.familyId)
    );
    const coveredAideFamilies=new Set<string>();

    // First retain already-assisted aides (`helped`) so we don't needlessly drop active weekly bonuses
    for(const row of staff.actors){
        if(aideSet.size>=3)break;
        if(frontSet.has(row.id)||d.worked.includes(row.id)||!!row.lock)continue;
        if(d.helped.includes(row.id)&&frontFamilies.has(row.familyId)&&!coveredAideFamilies.has(row.familyId)){
            aideSet.add(row.id);
            coveredAideFamilies.add(row.familyId);
        }
    }

    const eligibleAides=staff.actors
        .filter(r=>!frontSet.has(r.id)&&!aideSet.has(r.id)&&!d.worked.includes(r.id)&&!r.lock&&!arenaRestIds.has(r.id))
        .sort((a,b)=>{
            const famA=frontFamilies.has(a.familyId)&&!coveredAideFamilies.has(a.familyId)?1:0;
            const famB=frontFamilies.has(b.familyId)&&!coveredAideFamilies.has(b.familyId)?1:0;
            if(famB!==famA)return famB-famA;
            return (actorMap.get(b.id)?.energy??0)-(actorMap.get(a.id)?.energy??0);
        });

    for(const cand of eligibleAides){
        if(aideSet.size>=3)break;
        if(!frontFamilies.has(cand.familyId)||coveredAideFamilies.has(cand.familyId))continue;
        aideSet.add(cand.id);
        coveredAideFamilies.add(cand.familyId);
    }

    for(const row of staff.actors){
        result[row.id]=frontSet.has(row.id)?'front':aideSet.has(row.id)?'aide':'rest';
    }
    return result;
}

export function StaffPanel({view,english,locked,send}:Props){
    const d=view.campaign!.duty!,staff=view.staff!,slot=view.absoluteSlot,tr=(zh:string,en:string)=>english?en:zh;
    const [draft,edit]=useState<Record<string,string>>({});
    const [activePreset,setActivePreset]=useState<DutyPresetKind|null>(null);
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
    const options:[string,string][]=[
        ['front',tr('一线','Duty')],
        ['aide',tr('助教','Aide')],
        ['rest',tr('休息','Rest')]
    ];
    const applyPreset=(kind:DutyPresetKind)=>{
        const next=computeDutyRosterPreset(view,kind);
        setActivePreset(kind);
        edit(next);
    };
    return <div class="m7-staff">
        <div class="m7-week-title">
            <h4>{tr('本周一线','On duty')} {front.length}/{staff.limit} · {tr('助教','Aides')} {aides.length}/3</h4>
            <span class="ui3-kpi-pill"
                data-tip={buildTipText({
                    title:tr('周值班与同门助教规则','Duty & family aide rules'),
                    lines:[
                        tr('同门助教为一线同族伙伴提供 +10% 澄清率（同族不叠加）','Aides grant +10% clarification to same-family teammates (once per family)'),
                        tr('本周已出勤一线或助教生效后，不可互换至另一岗位','Working or assisting locks out switching to the opposite role this week'),
                        tr('休息室成员仍可正常聊天、收礼与晚间伴读','Lounge teammates remain available for chat, gifts & evening study')
                    ]
                })}>ⓘ {tr('规则','Rules')}</span>
        </div>

        <div class="ui5-duty-presets" role="group" aria-label={tr('一键排班草稿预设','Quick duty roster presets')}>
            <button
                type="button"
                class="ui5-duty-preset-pill"
                data-duty-preset="energy"
                aria-pressed={activePreset==='energy'&&changed}
                disabled={locked}
                data-tip={buildTipText({
                    title:tr('✦ 满精力轮换（草稿预设）','✦ Fresh Energy Rotation (Draft)'),
                    lines:[tr('优先换上高精力伙伴执勤一线，并自动匹配同族助教','Rotates high-energy teammates onto front duty with matching family aides')],
                    note:tr('仅填入排班草稿，点击下方「保存排班」后生效','Updates draft only — click Save duty roster below to commit')
                })}
                onClick={()=>applyPreset('energy')}
            >
                <GameGlyph name="sparkle" size={13}/> <span>{tr('满精力轮换','Fresh Energy')}</span>
            </button>
            <button
                type="button"
                class="ui5-duty-preset-pill"
                data-duty-preset="audit"
                aria-pressed={activePreset==='audit'&&changed}
                disabled={locked}
                data-tip={buildTipText({
                    title:tr('排雷审校优先（草稿预设）','Hazard Audit Priority (Draft)'),
                    lines:[tr('优先调派高推理、高记忆伙伴出勤并配齐澄清助教','Prioritizes high Reasoning & Recall auditors with clarification aides')],
                    note:tr('仅填入排班草稿，点击下方「保存排班」后生效','Updates draft only — click Save duty roster below to commit')
                })}
                onClick={()=>applyPreset('audit')}
            >
                <GameGlyph name="shield" size={13}/> <span>{tr('排雷审校优先','Hazard Audit')}</span>
            </button>
            <button
                type="button"
                class="ui5-duty-preset-pill"
                data-duty-preset="arena"
                aria-pressed={activePreset==='arena'&&changed}
                disabled={locked}
                data-tip={buildTipText({
                    title:tr('擂台主力备战（草稿预设）','Arena Aces Reserve (Draft)'),
                    lines:[tr('安排顶尖战力主力轮休蓄能备战周末喵喵擂台，其余高精力伙伴守一线','Rests top combat aces for weekend Meow Arena while rested crew covers shifts')],
                    note:tr('仅填入排班草稿，点击下方「保存排班」后生效','Updates draft only — click Save duty roster below to commit')
                })}
                onClick={()=>applyPreset('arena')}
            >
                <GameGlyph name="trophy" size={13}/> <span>{tr('擂台主力备战','Arena Ready')}</span>
            </button>
        </div>

        <div class="m7-roster">{staff.actors.map(({id,lock,familyId,teacher})=>{
            const held=!!lock&&saved(id)==='front';
            const helped=d.helped.includes(id),worked=d.worked.includes(id);
            const aid=aides.find(other=>other!==id&&staff.actors.some(a=>a.id===other&&a.familyId===familyId));
            const curRole=role(id);
            const familyText=FAMILY_LABELS[familyId]?.[english?1:0]??(names[familyId]??familyId);
            return <div key={id} class="m7-person ui4-duty-card" data-duty={curRole}>
                <div class="ui4-duty-card-head">
                    <img loading="lazy" src={resolveAvatarArt(rigId(view,id))} alt=""/>
                    <span class="ui4-duty-card-meta" data-tip={buildTipText({
                        title:names[id]??id,
                        tag:`✦ ${energy(id)}`,
                        lines:[
                            `${tr('谱系','Family')}: ${familyText}`,
                            teacher?`${tr('师承讲义','Mentor')}: ${names[teacher]}`:null,
                            curRole==='front'&&aid?`${tr('同门助教加成','Aide bonus')}: +10% (${names[aid]})`:null,
                            lock?`${tr('当前占用','Active')}: ${locks[lock.kind]}`:null,
                            helped?tr('本周已生效助教','Assisted this week'):worked?tr('本周已出勤一线','Worked this week'):null
                        ]
                    })}>
                        <b>{id==='bluewhale_flash'?'Flash':names[id]} · ✦{energy(id)}</b>
                        <small>{curRole==='front'&&aid?`+10% ← ${names[aid]}`:lock?locks[lock.kind]:teacher?`★ ${names[teacher]}`:familyText}</small>
                    </span>
                </div>
                <div class="ui3-seg-pills" data-person={id} role="group" aria-label={names[id]}>
                    {options.map(([val,txt])=>{
                        const optDisabled=locked||held||(val==='front'&&helped)||(val==='aide'&&(worked||!!lock));
                        return <button key={val} type="button"
                            data-role-option={val}
                            aria-pressed={curRole===val}
                            disabled={optDisabled}
                            onClick={()=>{setActivePreset(null);edit({...draft,[id]:val});}}>
                            {txt}
                        </button>;
                    })}
                </div>
            </div>;
        })}</div>
        <div aria-live="polite">
            {!ok&&<p>{tr('至少保留 1 位一线成员，并遵守一线/助教人数上限。','Keep at least 1 on duty and respect both caps.')}</p>}
            {remove.map(id=><p key={id}>{tr('换下 '+names[id]+' 将停用同门澄清 +10%','Removing '+names[id]+' ends +10% family clarification.')}</p>)}
        </div>
        <div class="button-row">
            <button type="button" class="primary" data-save-roster disabled={locked||!changed||!ok} onClick={()=>void send({type:'staff',action:'roster',front,aides}).then(savedOk=>{if(savedOk){setActivePreset(null);edit({});}})}>{tr('保存排班','Save duty roster')}</button>
            {changed&&<button type="button" onClick={()=>{setActivePreset(null);edit({});}}>{tr('撤销','Reset')}</button>}
        </div>

        <div class="m7-week-title">
            <h4>{tr('同门蒸馏','Family mentoring')}</h4>
            <span class="ui3-kpi-pill"
                data-tip={buildTipText({
                    title:tr('同门蒸馏与伴读机制','Family mentoring'),
                    lines:[
                        tr('同队交付带教：导师 -3 精力，学徒 +6 XP','Delivery lesson: Mentor -3 energy, Student +6 XP'),
                        tr('图书馆晚间伴读：师徒各 -10 精力与 1 时段','Evening library study: -10 energy & 1 period each'),
                        tr('单次讲义持续 1 周（28 时段），满 3 次永久常驻','Active lesson lasts 1 week; 3 sessions unlock permanent focus')
                    ]
                })}>ⓘ {tr('说明','Info')}</span>
        </div>
        {!staff.pairs.length&&<small>{tr('招募同门师徒后在此开启讲义','Recruit a mentor & student pair to unlock')}</small>}
        {staff.pairs.map(({mentor,student})=>{
            const r=d.lessons[student],active=staff.actors.find(a=>a.id===student)?.teacher===mentor;
            const permanent=r?.count===3&&r.known.includes(mentor);
            const ready=[mentor,student].every(id=>energy(id)>=10&&view.actors.find(a=>a.id===id)!.busyUntil<=slot&&!view.overtime.includes(id));
            return <div class="m7-lesson" key={mentor+student}
                data-tip={buildTipText({
                    title:`${names[mentor]} ➔ ${names[student]} (${r?.count??0}/3)`,
                    lines:[effects[mentor]?.[english?1:0]??'']
                })}>
                <b>{names[mentor]} → {names[student]} · {r?.count??0}/3</b>
                <span>{effects[mentor]?.[english?1:0]}</span>
                {active&&<strong>{permanent?tr('✦ 常驻生效','✦ Permanent'):`${tr('有效至 ','Until ')}${formatCalendarSlot(r!.until,english,slot,{compact:true})}`}</strong>}
                {permanent?<button type="button" disabled={locked} onClick={()=>void send({type:'staff',action:'focus',mentor:active?'':mentor,student})}>{active?tr('暂停','Pause'):tr('设为常驻','Activate')}</button>:
                <button type="button" data-read={student} disabled={locked||!canRead||!ready} onClick={()=>void send({type:'staff',action:'read',mentor,student})}>{!canRead?tr('晚间去图书馆','Library at dusk'):ready?tr('伴读讲义 · 各 −10 精力','Study · −10 energy'):tr('需两人空闲且 ≥10 精力','Need free & ≥10 energy')}</button>}
            </div>;
        })}
        {view.actors.some(a=>a.id==='bluewhale_flash')&&<button type="button" data-reflect aria-pressed={d.reflective} disabled={locked} onClick={()=>void send({type:'staff',action:'reflect',enabled:!d.reflective})}>
            {tr('Flash 本地深思','Flash local reflection')} · {d.reflective?tr('已开','On'):tr('已关','Off')}
        </button>}
    </div>;
}
