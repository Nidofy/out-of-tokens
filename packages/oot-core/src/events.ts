import {stationDetail} from './office.js';
import {incidentalWorkDelta} from './city/contract.js';
import {canAttend,challengeAllows} from './city/availability.js';
import type { Card, Content, Job, State, Effect, Template } from './model.js';
import { round } from './economy.js';
import {effectiveVersion} from './campaign.js';
function resourced(s:State,c:Content,m:Job['team'][number]){
    if(!canAttend(s,m.character)||(m.mode==='cloud'?s.quota+s.purchased:s.localCapacity)<=0)return false;
    return !s.campaign?.finale?.endless||challengeAllows(s,c,s.actors.find(a=>a.id===m.character)!.version,m.mode);
}
interface Target { job:Job; template:Template }
// Worker attendance, deployment and the starting resource pool are shared by
// every card at the same boundary. Preserve the original board order.
export function eventTargets(s:State,c:Content,jobs:Job[]){
    const targets:Target[]=[];
    if(s.absoluteSlot%4>=2&&!s.overtime.length)return targets;
    for(const job of jobs){
        if(job.status!=='working'||!job.team.some(m=>m.role==='worker'&&resourced(s,c,m)))continue;
        targets.push({job,template:c.commissions.find(t=>t.id===job.template)!});
    }
    return targets;
}
export function matchesCard(s:State,c:Content,card:Card,{job:j,template:t}:Target){
    if((card.minChapter??0)>(s.campaign?.chapter??0)||
        s.absoluteSlot-(s.eventLast[card.id]??-10000)<(card.cooldown??0))return false;
    switch (card.trigger) {
        case 'bluewhale-cloud': return j.team.some(m => m.character === 'bluewhale' && m.mode === 'cloud' && canAttend(s,m.character) && s.quota + s.purchased > 0);
        case 'cloud': return j.team.some(m => m.mode === 'cloud' && resourced(s,c,m));
        case 'write':
        case 'design':
        case 'media':
        case 'code':
        case 'data':
        case 'research': return t.category === card.trigger;
        case 'multi': return t.delivery !== 'oneshot';
        case 'novice': return t.client === 'novice';
        case 'overload': return j.team.some(m => { const a = s.actors.find(a => a.id === m.character)!; return resourced(s,c,m) && a.load > effectiveVersion(s,c,a,m.mode).context+stationDetail(s,c,a.id,j.id,m.role).context; });
        default: return true;
    }
}
export function applyEffects(s: State, j: Job, effects: Effect[]): number {
    let rate = 1;
    for (const e of effects) {
        if (e.kind === 'work')
            j.work = round(Math.max(j.progress, j.work + incidentalWorkDelta(j,e.value)));
        if (e.kind === 'quality')
            j.qualityBonus = round(Math.max(-100, Math.min(100, j.qualityBonus + e.value)));
        if (e.kind === 'defects')
            j.defects = Math.max(0, j.defects + e.value);
        if (e.kind === 'reset') {
            j.progress = 0;
            j.weighted = 0;
            j.reviewCoverage = 0;
            j.review = 0;
        }
        if (e.kind === 'tokenRate')
            rate = e.value;
        if (e.kind === 'cashPercent') {
            const amount = -round(Math.max(0, s.cash) * e.value);
            s.cash = round(s.cash + amount);
            s.ledger.push({ slot: s.absoluteSlot, reason: `event-loss:${j.id}`, amount });
        }
        if (e.kind === 'compact' || e.kind === 'mood')
            for (const m of j.team) {
                const a = s.actors.find(a => a.id === m.character)!;
                if (e.kind === 'compact')
                    a.load = Math.floor(a.load * e.value);
                else
                    a.mood = Math.min(100, Math.max(0, a.mood + e.value));
            }
    }
    return rate;
}
