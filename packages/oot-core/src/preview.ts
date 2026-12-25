import {checkDeployment} from './city/contract.js';
import type { Content, State, Job } from './model.js';
import { activeJobDuos, duoValue, effectiveVersion, needsFactor } from './campaign.js';
import { estimateResources, scheduleWork } from './city/scheduler.js';

// Scenario projection only: freeze personal condition, assume resources are supplied,
// no events/new defects/rework. Never read or advance RNG. Only this phase is planned.
export function forecastAssignment(s: State, c: Content, job: Job) {
    checkDeployment(job,job.team);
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
    return {...(plan?{stops:plan.stops}:{}),firstSlot, completion, workSlots, horizon, cloud:Math.round(cloud*100)/100,local:Math.round(local*100)/100,electricity:Math.round(local*10)/100,
        quality:completion===null?null:[cap(base-5),cap(base+5)],
        risks:{noProgress:completion===null,late:completion!==null&&completion>job.deadline,capacity:capacityRisk,cloud:firstSlot.cloud>(supply?.cloud??s.quota+s.purchased),hidden:job.hidden>0,condition:conditions.some(a=>a.energy<60||a.mood<50||a.overloaded||a.needs)},conditions};
}
