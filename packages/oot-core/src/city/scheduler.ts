import type { Content, DomainEvent, Job, Member, ResourceEntry, State, Version } from '../model.js';
import { round, moodFactor, shiftRhythm } from '../economy.js';
import { stationEffects, workEnergyCost } from '../office.js';
import { challengeAllows } from '../finale.js';
import { effectiveVersion, owns, needsFactor, activeJobDuos, duoEfficiency, duoValue, duoEnergyCost } from '../campaign.js';

const clamp = (n:number) => Math.max(0, Math.min(100, round(n)));
type WorkItem = Pick<Job,'id'|'template'|'team'|'work'|'progress'|'weighted'|'defects'|'reviewCoverage'>;
interface Execution {
    events:DomainEvent[];
    quality:()=>number;
    multiplier:number;
    target:string|undefined;
    eventJob:string|undefined;
    tokenRate:number;
}
interface ResourcePool {quota:number; purchased:number; local:number; electricity:number}
interface WorkFrame {
    pool:ResourcePool;
    spent:ResourceEntry[];
    worked:Set<string>;
    stops:{character:string; job:string; mode:Member['mode']; shortage:number}[];
}
const order = { planner: 0, worker: 2, tool: 1, reviewer: 3 };
function ordered(team:Member[]) {
    return [...team].sort((a,b)=>order[a.role]-order[b.role] || (a.character<b.character?-1:a.character>b.character?1:0));
}
const remaining=(pool:ResourcePool,mode:Member['mode'])=>mode==='cloud'?pool.quota+pool.purchased:pool.local;
function spend(pool:ResourcePool,slot:number,job:string,m:Member,units:number):ResourceEntry {
    const quota=m.mode==='cloud'?Math.min(pool.quota,units):0;
    const purchased=m.mode==='cloud'?round(units-quota):0;
    const electricity=m.mode==='local'?round(units*.1):0;
    if(m.mode==='local'){
        pool.local=round(pool.local-units);
        pool.electricity=round(pool.electricity+electricity);
    } else {
        pool.quota=round(pool.quota-quota);
        pool.purchased=round(pool.purchased-purchased);
    }
    return {slot,job,character:m.character,mode:m.mode,units,quota,purchased,electricity};
}
function matchingScore(c: Content, j: WorkItem, v: Version): number { const w = c.commissions.find(t => t.id === j.template)!.weights; return Object.entries(w).reduce((sum, [key, value]) => sum + value * v.skills[key as keyof typeof w] / 10, 0); }
function tRecall(c: Content, j: WorkItem) { return c.commissions.find(t => t.id === j.template)!.weights.recall > 0; }

// A conservative per-slot estimate: final partial work, events and outages can lower actual spend.
export function estimateResources(s: State, c: Content, j: WorkItem, partial = false) {
    const duos=activeJobDuos(s,c,j);
    let cloud = 0, local = 0;
    let progress = j.progress, weighted = 0, coverage = 0;
    const members: {character:string;mode:string;cost:number;energyCost:number;efficiency:number;station:string|null}[]=[];
    const attending = (id: string) => s.actors.find(a => a.id === id)!.busyUntil <= s.absoluteSlot && s.actors.find(a => a.id === id)!.energy >= 10 && (s.absoluteSlot % 4 < 2 || s.overtime.includes(id));
    const allowed = (m: Job['team'][number]) => attending(m.character) && challengeAllows(s,c,s.actors.find(a=>a.id===m.character)!.version,m.mode);
    const planner = j.team.find(m => m.role === 'planner' && allowed(m));
    const pv = planner ? effectiveVersion(s, c, s.actors.find(a => a.id === planner.character)!, planner.mode) : undefined;
    for (const m of ordered(j.team)) {
        const a = s.actors.find(a => a.id === m.character)!;
        const v = effectiveVersion(s, c, a, m.mode);
        if (!attending(a.id) || !challengeAllows(s,c,a.version,m.mode))
            continue;
        const match = matchingScore(c,j,v);
        const role = m.role === 'worker' ? (1 + (pv?.skills.reason ?? 0) * .015) * (1 - (owns(s,'management')?0:.05) * Math.max(0, j.team.filter(m => m.role === 'worker').length - 2)) : m.role === 'planner' || m.role === 'tool' ? .5 : .3;
        const station=stationEffects(s,c,a.id,j.id,m.role);
        const units = (owns(s, 'prompt') && j.progress === 0 ? ((m.role==='worker'||m.role==='reviewer')&&j.team.some(m=>m.role==='tool'&&allowed(m))?1.4:1.2) : 1) * 10 * match * v.speed * (1 + (s.campaign?.hardware.office ?? 0) * .1) * (1+station.efficiency) * duoEfficiency(duos,a.id) * role * moodFactor(a.mood) * needsFactor(s,a.id) * (a.energy >= 60 ? 1 : a.energy >= 30 ? .85 : .6) * shiftRhythm(a, v, s.absoluteSlot) * (a.load > v.context ? .7 : 1);
        if (partial && m.role === 'reviewer' && progress === j.progress && j.defects === 0) continue;
        const output = partial && m.role !== 'reviewer' ? Math.min(Math.round(units * 100) / 100, Math.max(0, Math.round((j.work - progress) * 100) / 100)) : Math.round(units * 100) / 100;
        if (partial && (m.role === 'worker' || m.role === 'planner')) { progress = Math.round((progress + output) * 100) / 100; weighted += output * match; }
        if (partial && m.role === 'reviewer' && output > 0) coverage += (progress - j.progress) * match * 10;
        const cost = Math.round(output * v.price * 100) / 100;
        members.push({character:a.id,mode:m.mode,cost:Math.round(cost*100)/100,energyCost:output>0?Math.min(a.energy,duoEnergyCost(workEnergyCost(s.absoluteSlot,station.energyCost),duos,a.id)):0,efficiency:station.efficiency,station:station.station});
        if (m.mode === 'cloud')
            cloud += cost;
        else
            local += cost;
    }
    return { members, cloud: Math.round(cloud * 100) / 100, local: Math.round(local * 100) / 100, progress, weighted, coverage };
}

// A projection mutates only the temporary pool and the scalar copy of each item.
// Execution receives the transaction's detached state and an explicit quality sampler.
function runItem(s:State,c:Content,j:WorkItem,frame:WorkFrame,execution?:Execution) {
    const {pool,worked,stops,spent}=frame;
    const {multiplier=1,target,eventJob,tokenRate=1}=execution??{};
    const progressBefore = j.progress;
    const duos=activeJobDuos(s,c,j);
    let defectGuard=duoValue(duos,'defectGuard');
    let bonus = 1, toolReady = false;
    // Reserve the support budget once, before any member spends resources.
    const budget = estimateResources(s, c, j, true);
    const supportBudgetReady = !j.team.some(m => m.role === 'tool') || (budget.cloud <= pool.quota + pool.purchased && budget.local <= pool.local);
    for (const m of ordered(j.team)) {
        const a = s.actors.find(a => a.id === m.character)!;
        if(!challengeAllows(s,c,a.version,m.mode))continue;
        const v = effectiveVersion(s,c,a,m.mode);
        const matching = matchingScore(c, j, v);
        if (s.absoluteSlot % 4 >= 2 && !s.overtime.includes(a.id))
            continue;
        if (a.energy < 10 || a.busyUntil > s.absoluteSlot)
            continue;
        if (m.role === 'worker' && j.progress >= j.work)
            continue;
        const station=stationEffects(s,c,a.id,j.id,m.role);
        const energy = a.energy >= 60 ? 1 : a.energy >= 30 ? 0.85 : 0.6;
        const overloaded = a.load > v.context;
        const affected = (!eventJob || eventJob === j.id) && (!target || (m.character === target && m.mode === 'cloud'));
        const effect = affected ? (m.role === 'worker' ? multiplier : Math.min(1, multiplier)) : 1;
        const teamCost = 1 - (owns(s, 'management') ? 0 : .05) * Math.max(0, j.team.filter(m => m.role === 'worker').length - 2);
        if (m.role === 'reviewer' && j.progress === progressBefore && j.defects === 0)
            continue;
        let units = round((owns(s, 'prompt') && progressBefore === 0 ? 1 + .2 * (toolReady ? 2 : 1) : 1) * 10 * matching * v.speed * (1 + (s.campaign?.hardware.office ?? 0) * .1) * (1+station.efficiency) * duoEfficiency(duos,a.id) * energy * moodFactor(a.mood) * needsFactor(s,a.id) * shiftRhythm(a, v, s.absoluteSlot) * (overloaded ? 0.7 : 1) * effect * (m.role === 'worker' ? bonus * teamCost : m.role === 'planner' || m.role === 'tool' ? 0.5 : 0.3));
        if (m.role === 'worker' || m.role === 'planner' || m.role === 'tool')
            units = Math.min(units, round(j.work - j.progress));
        if (units <= 0)
            continue;
        const cost = round(units * v.price * (affected ? tokenRate : 1));
        if (m.role === 'planner' || m.role === 'tool') {
            if (!supportBudgetReady) continue;
            const ready = j.team.filter(w => w.role === 'worker').some(w => {
                const wa = s.actors.find(a => a.id === w.character)!;
                const wv = effectiveVersion(s,c,wa,w.mode);
                if(!challengeAllows(s,c,wa.version,w.mode))return false;
                if (wa.energy < 10 || wa.busyUntil > s.absoluteSlot || (s.absoluteSlot % 4 >= 2 && !s.overtime.includes(wa.id)))
                    return false;
                const workerAffected = (!eventJob || eventJob === j.id) && (!target || (w.character === target && w.mode === 'cloud'));
                const wf = workerAffected ? multiplier : 1;
                if (wf === 0)
                    return false;
                const wp = Math.min(Math.max(0, round(j.work - j.progress - units)), round((owns(s, 'prompt') && progressBefore === 0 ? 1.2 : 1) * (1 + (s.campaign?.hardware.office ?? 0) * .1) * (1+stationEffects(s,c,wa.id,j.id,w.role).efficiency) * duoEfficiency(duos,wa.id) * 10 * matchingScore(c, j, wv) * wv.speed * shiftRhythm(wa, wv, s.absoluteSlot) * (wa.energy >= 60 ? 1 : wa.energy >= 30 ? .85 : .6) * moodFactor(wa.mood) * needsFactor(s,wa.id) * (wa.load > wv.context ? .7 : 1) * wf * (m.role === 'planner' ? 1 + v.skills.reason * .015 : bonus) * teamCost));
                const available = remaining(pool,w.mode) - (w.mode === m.mode ? cost : 0);
                return round(available) >= round(wp * wv.price * (workerAffected ? tokenRate : 1));
            });
            if (!ready)
                continue;
        }
        const available=remaining(pool,m.mode);
        if (available < cost) {
            stops.push({job:j.id,character:a.id,mode:m.mode,shortage:round(cost-available)});
            execution?.events.push({ type: 'OutOfTokens', message: a.id+' 资源不足，停工' });
            continue;
        }
        const entry=spend(pool,s.absoluteSlot,j.id,m,cost);
        spent.push(entry);
        worked.add(a.id);
        if (execution) {
            s.resources.push(entry);
            execution.events.push({ type: 'ResourceSpent', message: `${a.id}: ${cost} ${m.mode === 'cloud' ? 'T' : '本地算力'}，委托 ${j.id}` });
            s.tokensUsed = round(s.tokensUsed + cost);
            if (s.campaign) {s.campaign.relations[a.id]!.xp++;if((c.campaign?.maxChapter??0)>=2)s.campaign.relations[a.id]!.stress=clamp(s.campaign.relations[a.id]!.stress+4);}
            a.energy = clamp(a.energy - duoEnergyCost(workEnergyCost(s.absoluteSlot,station.energyCost),duos,a.id));
            if (s.absoluteSlot % 4 < 2) a.mood = clamp(a.mood - 1);
            a.load++;
        }
        if (m.role === 'tool') toolReady = true;
        if (m.role === 'planner')
            bonus = 1 + v.skills.reason * 0.015;
        if (m.role === 'worker' || m.role === 'planner') {
            const delivered = Math.min(units, Math.max(0, j.work - j.progress));
            j.progress = round(j.progress + delivered);
            j.weighted = round(j.weighted + delivered * matching);
            if (execution && m.role === 'worker' && execution.quality() < 0.25 * (owns(s, 'rag') ? 1 - .25 * (toolReady ? 2 : 1) : 1) * (owns(s, 'search') && tRecall(c, j) ? 1 - .2 * (toolReady ? 2 : 1) : 1) * (1 - v.stability / 10) * (energy === 0.6 ? 1.5 : 1) * (overloaded ? 1.5 : 1))
                { if(defectGuard>0)defectGuard--;else j.defects++; }
        }
        if (execution && m.role === 'reviewer') {
            j.reviewCoverage = round(j.reviewCoverage + (j.progress - progressBefore) * matching * 10);
            const defects = j.defects;
            for (let n = 0; n < defects; n++)
                if (execution.quality() < Math.min(1, 0.4 + 0.05 * v.skills.reason + (owns(s, 'autotest') ? .15 : 0))) {
                    j.defects--;
                    j.work += 5;
                }
        }
    }
    return duos;
}

export function scheduleWork(s:State,c:Content,execution?:Execution):WorkFrame {
    const frame:WorkFrame={
        pool:{quota:s.quota,purchased:s.purchased,local:s.localCapacity,electricity:s.electricity},
        spent:[],worked:new Set(),stops:[],
    };
    if(s.absoluteSlot%4>=2 && !s.overtime.length)return frame;
    for(const j of s.jobs) {
        if(j.status!=='working' && !(j.status==='waiting' && j.resumeAt<=s.absoluteSlot))continue;
        const duos=runItem(s,c,execution?j:{...j},frame,execution);
        if(!execution)continue;
        j.review = round(j.reviewCoverage / Math.max(1, j.progress));
        if (j.progress >= j.work) {
            j.status = 'review';
            j.quality = clamp(100 * j.weighted / Math.max(1, j.progress) + j.review + j.qualityBonus + duoValue(duos,'quality') - 8 * j.hidden - 6 * j.defects + (execution.quality() * 10 - 5));
            execution.events.push({ type: 'Ready', message: `${j.id} 待交付，质量 ${j.quality}` });
        }
    }
    if(execution){
        s.quota=frame.pool.quota;
        s.purchased=frame.pool.purchased;
        s.electricity=frame.pool.electricity;
    }
    return frame;
}
