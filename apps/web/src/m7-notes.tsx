import type {Command,Incident} from 'oot-core';
import type {GameView} from 'oot-platform';
import {names} from './presentation.js';
import {formatCalendarRange} from './tooltip-copy.js';

export function scopeReply(job:GameView['jobs'][number],english:boolean){
    const line=(zh:string,en:string)=>english?en:zh;
    if(job.scope==='small')return line('幸好听你们的，先只做急用的部分。大家今天就用上了！','Glad we kept the essentials. People are already using them!');
    if(job.scope==='phased')return job.phase===1?
        line('第一期的款已付。先试过这版，我们才知道下一步要看什么。','First payment sent. Trying this version showed us what to check next.'):
        line('先试后补，第二期正好接上。两笔款都结清了。','The second release fits the pilot perfectly. Both payments are settled.');
    if(job.scope==='original')return line('原清单一项没落，等这一整套很值得。','Every item on the original list is here. Worth the wait.');
    return null;
}

export function morningLines(view:GameView,english:boolean,history=false){
    const p=view.campaign;
    if(!p?.researchedVersions)return [];
    const tr=(zh:string,en:string)=>english?en:zh;
    const lines:{at:number;line:string}[]=[];
    const at=p.studio?.forecastNoiseAt;
    if(at!==undefined&&(at===view.absoluteSlot||history))lines.push({at,line:tr('机柜试坐 · DeepSeek 借风扇声盖住了雨声。第 4 列有点热，GLM 却很喜欢这种白噪音。','Rack trial · DeepSeek tuned out the rain with the fan. Column four runs hot, but GLM enjoys the hum.')});
    const tip=p.studio?.latestTips;
    if(tip&&(history||tip.week*28===view.absoluteSlot))lines.push({at:tip.week*28,line:tr('开源周报 · 精选赞赏 ¥','Featured plugin · ¥')+tip.amount+' · ★ '+tip.stars});
    for(const {id} of view.actors){
        const r=p.relations[id]!;
        const message=(at:number,s:string)=>lines.push({at,line:(names[id]??id)+' · '+s});
        for(const m of r.remembered??[])if(m.morning===view.absoluteSlot||(history&&m.morning<view.absoluteSlot)){
            message(m.morning,m.kind==='meal'?tr('昨天那顿热饭，我把做法也记住了。','I wrote down the recipe from our meal.'):
                m.kind==='rescue'?tr('昨天救火的步骤，我整理成了清单。','I made a checklist from that incident.'):
                tr('昨天删掉的功能，客户一点都没想念。','The client never missed those extras we cut.'));
        }
        if(r.inspirationAt!==undefined&&(history||r.inspirationAt===view.absoluteSlot))message(r.inspirationAt,tr('给你留了张灵感便签。+1 RP','Left an idea at your desk. +1 RP'));
    }
    return lines.sort((a,b)=>b.at-a.at).map(({at,line})=>history?tr('第 '+(at/4+1)+' 天','Day '+(at/4+1))+' · '+line:line);
}

export function IncidentCard({view,item,locked,english,send}:{view:GameView;item:Incident;locked:boolean;english:boolean;send:(cmd:Command)=>Promise<boolean>}){
    const tr=(zh:string,en:string)=>english?en:zh;
    const job=view.jobs.find(j=>j.id===item.job);
    const high=item.severity==='high-severity',early=view.absoluteSlot<item.at;
    const extraItem=item as Incident & {hazardName?:string|undefined;hazardNameEn?:string|undefined};
    const matchedHazard=job?.handover?.kind==='legacy'
        ?(job.handover.details?.hazards??(job.handover as {hazards?:readonly {id:string;name:string;nameEn:string}[]}).hazards??[]).find(r=>r.id===item.hazardId)
        :undefined;
    const hazardLabel=extraItem.hazardName&&extraItem.hazardNameEn
        ?tr(extraItem.hazardName,extraItem.hazardNameEn)
        :matchedHazard
            ?tr(matchedHazard.name,matchedHazard.nameEn)
            :item.hazardId;
    const act=(method:'hotfix'|'root'|'vendor',character='',mode:'cloud'|'local'='cloud')=>
        void send({type:'respond',job:item.job,method,character,mode,...(item.hazardId?{hazardId:item.hazardId}:{})});
    return <article class="ui2-incident-row m7-incident">
        <b>{high?tr('高危隐患','Critical risk'):tr('线上缺陷','Live defect')} · {job?tr(job.title,job.titleEn):item.job}</b>
        <p>{hazardLabel} · {formatCalendarRange(item.at,item.deadline,english,view.absoluteSlot)} · {high?'−¥300 / −6':'−¥150 / −3'} {tr('声望','reputation')}</p>
        {high&&<p>{job&&tr(job.description,job.descriptionEn)} {tr('上次直接封版留下了这处隐患。带审校或深扫可预防。','The last release shipped with this hazard. Use a reviewer or deep scan next time.')}</p>}
        <small>{tr('热修需 15 精力，代码 ≥5 或主属性 ≥6。','Hotfix costs 15 energy. Code ≥5 or a skill ≥6.')}
            {item.recurred?tr('已复发，本次修复永久有效。','Already recurred. This fix will last.'):tr('有 25% 概率复发一次。','25% chance of one recurrence.')}</small>
        <div class="button-row">{view.actors.filter(a=>a.skills.code>=5||Math.max(...Object.values(a.skills))>=6).map(a=>
            <button key={a.id} disabled={locked||early||a.busy||a.energy<15} onClick={()=>act('hotfix',a.id,a.modes[0])}>{tr('热修','Patch')} · {names[a.id]}</button>)}</div>
        <small>{tr('根治需代码加推理 ≥15、20 精力和 25 T 或本地算力。每处至多奖励 1 RP。','Root fix requires code + reasoning ≥15, 20 energy and 25 cloud or local units. At most 1 RP per hazard.')}</small>
        <div class="button-row">{view.actors.flatMap(a=>a.modes.map(mode=>{
            const local=mode==='local';
            const can=a.skills.code+(local&&view.campaign!.software.includes('vllm')?Math.min(10,a.skills.reason*1.3):a.skills.reason)>=15;
            return !can?null:<button key={a.id+mode} disabled={locked||early||a.busy||a.energy<20||(local?view.localCapacity:view.quota+view.purchased)<25}
                onClick={()=>act('root',a.id,mode)}>{tr('根治','Resolve')} · {names[a.id]} {local?tr('本地','Local'):tr('云','Cloud')}</button>;
        }))}</div>
        <button disabled={locked||early||view.cash<240} onClick={()=>act('vendor')}>{tr('请外部顾问永久处理','Hire a specialist for a permanent fix')} · ¥240</button>
    </article>;
}
