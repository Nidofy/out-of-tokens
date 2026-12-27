import {hiddenCost} from './staff.js';
import {cloneForPlanning} from './city/clone.js';
import {projectCrewSlot} from './simulation.js';
import {round} from './economy.js';
import {seating,stationDetail} from './office.js';
import {adjustQuality,kitFactors} from './studio.js';
import {checkDeployment} from './city/contract.js';
import type { Content, State, Job } from './model.js';
import { activeJobDuos, duoValue, effectiveVersion, needsFactor } from './campaign.js';
import { estimateResources, scheduleWork } from './city/scheduler.js';

// Scenario projection only: freeze personal condition, assume resources are supplied,
// no events/new defects/rework. Never read or advance RNG. Only this phase is planned.
export function forecastAssignment(s: State, c: Content, job: Job) {
    checkDeployment(job,job.team);
    if(s.campaign?.studio)return studioForecast(s,c,job);
    const j = {...job}, horizon = 112;
    let cloud = 0, local = 0, workSlots = 0, completion: number | null = null;
    let capacityRisk = false;
    const plan=s.campaign?.city?scheduleWork({...s,jobs:s.jobs.map(item=>item.id===job.id?job:item)},c):undefined;
    const firstSlot = estimateResources(s,c,j,true,plan);
    const supply=firstSlot.available;
    if(supply)capacityRisk=firstSlot.local>supply.local;
    // Personal stats stay frozen, but an already scheduled shift is known.
    const projectedActors = s.overtime.length ? s.actors.map(a =>
        s.overtime.includes(a.id) ? {...a, lastOvertimeSlot: s.absoluteSlot} : a) : s.actors;
    for (let offset = 0; offset < horizon; offset++) {
        const slot = s.absoluteSlot + offset;
        const frame = {...s, actors: projectedActors, absoluteSlot: slot, overtime: offset === 0 ? s.overtime : []};
        const step = estimateResources(frame, c, j, true);
        const required = step;
        cloud += step.cloud; local += step.local;
        capacityRisk ||= required.local > s.localCapacity;
        if (step.progress > j.progress) workSlots++;
        j.progress = step.progress; j.weighted += step.weighted; j.reviewCoverage += step.coverage;
        if (j.progress >= j.work) { completion = slot + 1; break; }
    }
    const base = 100 * j.weighted / Math.max(1,j.progress) + j.reviewCoverage / Math.max(1,j.progress) + j.qualityBonus + duoValue(activeJobDuos({...s,absoluteSlot:completion===null?s.absoluteSlot:completion-1},c,j),'quality') - 8 * j.hidden - 6 * j.defects;
    const cap = (n:number) => Math.round(Math.max(0,Math.min(100,n)));
    const conditions = job.team.map(m => {
        const a = s.actors.find(a=>a.id===m.character)!;
        const v = effectiveVersion(s,c,a,m.mode);
        return {character:a.id,energy:a.energy,mood:a.mood,overloaded:a.load>v.context,needs:needsFactor(s,a.id)<1};
    });
    return {studio:null,...(plan?{stops:plan.stops}:{}),firstSlot, completion, workSlots, horizon, cloud:Math.round(cloud*100)/100,local:Math.round(local*100)/100,electricity:Math.round(local*10)/100,
        quality:completion===null?null:[cap(base-5),cap(base+5)],
        risks:{noProgress:completion===null,late:completion!==null&&completion>job.deadline,capacity:capacityRisk,cloud:firstSlot.cloud>(supply?.cloud??s.quota+s.purchased),hidden:job.hidden>0,condition:conditions.some(a=>a.energy<60||a.mood<50||a.overloaded||a.needs)},conditions};
}

// Run exactly the production queue on detached active work. No board, quality,
// market or incident draws. Stop at the end of the current phase or its grace.
function studioForecast(s:State,c:Content,job:Job){
    const state=cloneForPlanning({...s,ledger:[],resources:s.resources.filter(r=>r.slot===s.absoluteSlot),jobs:s.jobs.map(x=>x.id===job.id?job:x)
        .filter(x=>x.id===job.id||['pre-review','hotspot','working','waiting','accepted','review'].includes(x.status))});
    const j=state.jobs.find(x=>x.id===job.id)!;
    const horizon=Math.max(0,Math.min(112,j.deadline+Math.floor(j.duration/2)-s.absoluteSlot));
    const plan=scheduleWork(state,c);
    const firstSlot=estimateResources(state,c,j,true,plan);
    const actual=new Set(plan.spent.filter(e=>e.job===j.id&&!e.automatic).map(e=>e.character));
    const desks=seating(state).filter(x=>x.job===job.id).map(x=>{
        const m=j.team.find(m=>m.character===x.id)!;
        const def=state.campaign!.office!.items.find(i=>i.slot===x.slot)?.kind;
        const cat=c.campaign!.office!.catalog.find(d=>d.id===def);
        return {...x,seatName:cat?.name,seatNameEn:cat?.nameEn,active:actual.has(x.id),
            ...(plan.stations?.get(x.id)??stationDetail(state,c,x.id,j.id,m.role,new Set())),contextSaving:kitFactors(state,j,m).context};
    });
    const conditions=j.team.map(m=>{
        const a=state.actors.find(a=>a.id===m.character)!;
        const v=effectiveVersion(state,c,a,m.mode);
        const context=desks.find(x=>x.id===a.id)?.context??0;
        return {character:a.id,energy:a.energy,mood:a.mood,overloaded:a.load>v.context+context,needs:needsFactor(s,a.id)<1};
    });
    let cloud=0,local=0,electricity=0,workSlots=0,completion:number|null=null,firstWP=0;
    let capacity=false,cloudRisk=false,duo=0;
    for(let i=0;i<horizon;i++){
        const start=j.progress;
        duo=duoValue(activeJobDuos(state,c,j),'quality');
        const frame=projectCrewSlot(state,c);
        for(const e of frame.spent)if(e.job===j.id){
            if(e.mode==='cloud')cloud+=e.units;
            else {local+=e.units;electricity+=e.electricity;}
            if(e.automatic&&j.progress>=j.work)duo=0;
        }
        for(const t of frame.stops)if(t.job===j.id){
            if(t.mode==='local')capacity=true;else cloudRisk=true;
        }
        if(j.progress>start){
            if(!workSlots++)firstWP=round(j.progress-start);
        }
        if(j.progress>=j.work){completion=state.absoluteSlot;break;}
        for(const other of state.jobs)if(other.status==='working'&&state.absoluteSlot>other.deadline+Math.floor(other.duration/2))other.status='breached';
    }
    const base=100*j.weighted/Math.max(1,j.progress)+j.review+j.qualityBonus+duo-hiddenCost(j)-6*j.defects;
    const quality=completion===null?null:[-5,5].map(x=>round(Math.max(0,Math.min(100,adjustQuality(state,j,base,x)))));
    const gateWP=job.strictGate?round(job.work-job.work/1.08):0;
    return {studio:{desks,firstWP,gateWP},stops:plan.stops,firstSlot,completion,workSlots,horizon,cloud:round(cloud),
        local:round(local),electricity:round(electricity),quality,conditions,risks:{noProgress:completion===null,
        late:completion!==null&&completion>job.deadline,capacity,cloud:cloudRisk,hidden:job.hidden>0,
        condition:conditions.some(a=>a.energy<60||a.mood<50||a.overloaded||a.needs)}};
}

export function compareOffice(before:State,after:State,c:Content){
    if(!before.campaign?.studio)return [];
    return before.jobs.filter(j=>['working','waiting'].includes(j.status)&&j.team.length).map(j=>{
        const a=studioForecast(before,c,j),b=studioForecast(after,c,after.jobs.find(x=>x.id===j.id)!);
        const def=c.commissions.find(t=>t.id===j.template)!;
        return {job:j.id,title:def.title,titleEn:def.titleEn??def.title,deadline:j.deadline,
            fromWP:a.studio.firstWP,toWP:b.studio.firstWP,before:a.completion,after:b.completion,
            improved:b.completion!==null&&(a.completion===null||b.completion<a.completion),
            desks:b.studio.desks};
    });
}

export function weekConflict(s:State,c:Content){
    const end=s.absoluteSlot+28-s.absoluteSlot%28;
    if(!s.campaign?.studio)return null;
    for(const j of s.jobs.filter(j=>j.team.length&&j.deadline>=s.absoluteSlot&&j.deadline<end&&
        ['working','waiting'].includes(j.status)).sort((a,b)=>a.deadline-b.deadline)){
        const f=studioForecast(s,c,j);
        if(f.completion!==null&&f.completion<=j.deadline)continue;
        const t=c.commissions.find(t=>t.id===j.template)!;
        return {id:j.id,title:t.title,titleEn:t.titleEn??t.title,deadline:j.deadline,
            late:f.completion===null?null:f.completion-j.deadline};
    }
    return null;
}
