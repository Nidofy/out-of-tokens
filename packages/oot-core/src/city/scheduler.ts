import {availableCompute} from '../m7-life.js';
import {archivePartners} from './partners.js';

import {consumeAsset,qualifyAsset} from './assets.js';

import {effectiveTerms,incidentalWorkDelta,checkDeployment} from './contract.js';
import {finishProof,noteProof} from './intelligence.js';
import type { Content, DomainEvent, Job, Member, ResourceEntry, State, Version } from '../model.js';
import { round, moodFactor, shiftRhythm } from '../economy.js';
import { stationEffects, workEnergyCost } from '../office.js';
import { challengeAllows, canAttend, lastProductionSlot } from './availability.js';
import { activeDemos } from './model.js';
import type { TenderState } from './model.js';
import { drawCity } from './rng.js';
import { effectiveVersion, owns, needsFactor, activeJobDuos, duoEfficiency, duoValue, duoEnergyCost } from '../campaign.js';

const clamp = (n:number) => Math.max(0, Math.min(100, round(n)));
type WorkItem = Pick<Job,'deadline'|'id'|'template'|'team'|'work'|'progress'|'weighted'|'defects'|'reviewCoverage'> & Partial<Pick<Job,'phase'|'cityTerms'>>;
interface Execution {
    events:DomainEvent[];
    projection?:boolean;
    quality:()=>number;
    multiplier:number;
    target:string|undefined;
    eventJob:string|undefined;
    tokenRate:number;
}
interface ResourcePool {quota:number; purchased:number; local:number; electricity:number}
export interface WorkStop {
    character:string;
    job:string;
    mode:Member['mode'];
    shortage:number;
    until:number|null;
}
interface WorkFrame {
    pool:ResourcePool;
    spent:ResourceEntry[];
    available?:Map<string,{cloud:number;local:number}>;
    worked:Set<string>;
    stops:WorkStop[];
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
export function estimateResources(s: State, c: Content, j: WorkItem, partial = false, plan?:WorkFrame) {
    const duos=activeJobDuos(s,c,j);
    let cloud = 0, local = 0;
    let progress = j.progress, weighted = 0, coverage = 0;
    const members: {character:string;mode:string;cost:number;energyCost:number;efficiency:number;station:string|null}[]=[];
    const attending = (id:string)=>canAttend(s,id);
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
    const available=plan?.available?.get(j.id);
    return { ...(plan?{stops:plan.stops.filter(r=>r.job===j.id).map(r=>({...r}))}:{}),
        ...(available?{available}:{}), members, cloud: Math.round(cloud * 100) / 100, local: Math.round(local * 100) / 100, progress, weighted, coverage };
}

// A projection mutates only the temporary pool and the scalar copy of each item.
// Execution receives the transaction's detached state and an explicit quality sampler.
function runItem(s:State,c:Content,j:WorkItem,frame:WorkFrame,execution?:Execution,demo?:DemoRun) {
    const {pool,worked,stops,spent}=frame;
    const {multiplier=1,target,eventJob,tokenRate=1}=execution??{};
    const progressBefore = j.progress;
    const duos=activeJobDuos(s,c,j);
    let defectGuard=duoValue(duos,'defectGuard');
    let bonus = 1, toolReady = false;
    // Reserve the support budget once, before any member spends resources.
    const budget = j.team.some(m=>m.role==='tool') ? estimateResources(s,c,j,true) : null;
    const supportBudgetReady = !budget || (budget.cloud <= pool.quota + pool.purchased && budget.local <= pool.local);
    for (const m of ordered(j.team)) {
        const a = s.actors.find(a => a.id === m.character)!;
        if(!challengeAllows(s,c,a.version,m.mode))continue;
        const v = effectiveVersion(s,c,a,m.mode);
        const matching = matchingScore(c, j, v);
        if (!canAttend(s,a.id)) continue;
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
        const prompt=owns(s,'prompt') && progressBefore===0 ? 1+.2*(toolReady?2:1) : 1;
        const office=1+(s.campaign?.hardware.office??0)*.1;
        const efficiency=duoEfficiency(duos,a.id);
        const mood=moodFactor(a.mood), needs=needsFactor(s,a.id), rhythm=shiftRhythm(a,v,s.absoluteSlot);
        const role=m.role==='worker'?bonus*teamCost:m.role==='reviewer'?.3:.5;
        // Preserve the original floating point operation order for formal jobs.
        const factors=demo?[v.speed,office,1+station.efficiency,mood,needs,overloaded?.7:1]:null;
        let units=factors
            ? demoOutput(c,j,v,[...factors,prompt,efficiency,energy],[rhythm])/100
            : round(prompt*10*matching*v.speed*office*(1+station.efficiency)*efficiency*energy*
                mood*needs*rhythm*(overloaded?.7:1)*effect*role);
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
                if (!canAttend(s,wa.id))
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
        const available=demo?round(remaining(pool,m.mode)):remaining(pool,m.mode);
        if (available < cost) {
            stops.push({job:j.id,character:a.id,mode:m.mode,shortage:round(cost-available),
                until:demo?lastProductionSlot(demo.tender.closeSlot):j.deadline});
            if(!execution?.projection)execution?.events.push({ type: 'OutOfTokens', message: a.id+' 资源不足，停工' });
            continue;
        }
        if(demo && factors && execution && !execution.projection){
            const stable=duos.filter(d=>d.id!=='mistral-seedance');
            const wp=demoOutput(c,j,v,[...factors,duoEfficiency(stable,a.id)],[v.rhythm[0]??1,v.rhythm[1]??1]);
            recordReference(demo,m,v,wp,s.absoluteSlot);
            noteProof(c,demo.tender,v);
            if(c.campaign?.city?.rules?.life)(demo.tender.demo!.contributorVersions??={})[m.character]??=v.id;
        }
        const entry=spend(pool,s.absoluteSlot,j.id,m,cost);
        if(s.campaign?.city)entry.role=m.role;
        if(demo)entry.templateId=j.template;
        spent.push(entry);
        worked.add(a.id);
        if (execution) {
            if(!execution.projection)s.resources.push(entry);
            if(!execution.projection)execution.events.push({ type: 'ResourceSpent', message: `${a.id}: ${cost} ${m.mode === 'cloud' ? 'T' : '本地算力'}，${demo?'样机':'委托'} ${j.id}` });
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
            if (execution && !execution.projection && m.role === 'worker' && execution.quality() < 0.25 * (owns(s, 'rag') ? 1 - .25 * (toolReady ? 2 : 1) : 1) * (owns(s, 'search') && tRecall(c, j) ? 1 - .2 * (toolReady ? 2 : 1) : 1) * (1 - v.stability / 10) * (energy === 0.6 ? 1.5 : 1) * (overloaded ? 1.5 : 1))
                { if(defectGuard>0)defectGuard--;else j.defects++; }
        }
        if (execution && !execution.projection && m.role === 'reviewer') {
            j.reviewCoverage = round(j.reviewCoverage + (j.progress - progressBefore) * matching * 10);
            const defects = j.defects;
            for (let n = 0; n < defects; n++)
                if (execution.quality() < Math.min(1, 0.4 + 0.05 * v.skills.reason + (owns(s, 'autotest') ? .15 : 0))) {
                    j.defects--;
                    j.work=j.cityTerms?round(j.work+incidentalWorkDelta({phase:j.phase!,cityTerms:j.cityTerms},5)):j.work+5;
                }
        }
    }
    return duos;
}

export function scheduleWork(s:State,c:Content,execution?:Execution):WorkFrame {
    const frame:WorkFrame={
        pool:{quota:s.quota,purchased:s.purchased,local:availableCompute(s),electricity:s.electricity},
        spent:[],worked:new Set(),stops:[],
        ...(!execution && s.campaign?.city?{available:new Map()}:{}),
    };
    if(s.absoluteSlot%4>=2 && !s.overtime.length)return frame;
    for(const j of s.jobs) {
        if(j.status!=='working' && !(j.status==='waiting' && j.resumeAt<=s.absoluteSlot))continue;
        if(j.cityTerms||j.id.startsWith('job:city:')){
            effectiveTerms(j,j.phase,c);
            checkDeployment(j,j.team);
        }
        frame.available?.set(j.id,{cloud:round(remaining(frame.pool,'cloud')),local:frame.pool.local});
        const duos=runItem(s,c,execution?j:{...j},frame,execution);
        if(!execution)continue;
        j.review = round(j.reviewCoverage / Math.max(1, j.progress));
        if (j.progress >= j.work) {
            j.status = 'review';
            if(execution.projection)continue;
            j.quality = clamp(100 * j.weighted / Math.max(1, j.progress) + j.review + j.qualityBonus + duoValue(duos,'quality') - 8 * j.hidden - 6 * j.defects + (execution.quality() * 10 - 5));
            execution.events.push({ type: 'Ready', message: `${j.id} 待交付，质量 ${j.quality}` });
        }
    }
    runDemos(s,c,frame,execution);
    if(execution){
        s.quota=frame.pool.quota;
        s.purchased=frame.pool.purchased;
        s.electricity=frame.pool.electricity;
    }
    return frame;
}

// Decimal content factors must survive ties (7 × .945 = 6.615). Keep the
// ratio local to the calculation. Neither the state nor the replay contains bigint.
type Ratio={n:bigint;d:bigint};
function ratio(value:number):Ratio {
    const [mantissa,exponent='0']=String(value).split('e');
    const [whole,fraction='']=mantissa!.split('.');
    const scale=fraction.length-Number(exponent);
    return {n:BigInt(whole!+fraction)*10n**BigInt(Math.max(0,-scale)),d:10n**BigInt(Math.max(0,scale))};
}
const times=(a:Ratio,b:Ratio):Ratio=>({n:a.n*b.n,d:a.d*b.d});
const plus=(a:Ratio,b:Ratio):Ratio=>({n:a.n*b.d+b.n*a.d,d:a.d*b.d});
function demoOutput(c:Content,j:WorkItem,v:Version,factors:number[],rhythm:number[]):number {
    const weights=c.commissions.find(t=>t.id===j.template)!.weights;
    let score=ratio(0);
    for(const [key,w] of Object.entries(weights)){
        score=plus(score,times(ratio(w),ratio(v.skills[key as keyof Version['skills']])));
    }
    const total=rhythm.reduce((sum,r)=>plus(sum,ratio(r)),ratio(0));
    const average={n:total.n,d:total.d*BigInt(rhythm.length)};
    let exact=times(score,average);
    for(const factor of factors)exact=times(exact,ratio(factor));
    return Number((200n*exact.n+exact.d)/(2n*exact.d));
}

interface DemoRun {
    tender:TenderState;
    referencePool:ResourcePool;
    contributors:string[];
    normalizedRefWP:number;
}

// Recompute from pre-attendance inputs. Only actual contributors consume this
// temporary budget. Do not invert rounded output or use the final target cap.
function recordReference(run:DemoRun,m:Member,v:Version,wp:number,slot:number) {
    const affordable=v.price>0 ? Math.floor(Math.round(remaining(run.referencePool,m.mode)*100)/v.price) : wp;
    const counted=Math.min(wp,affordable);
    spend(run.referencePool,slot,run.tender.id,m,round(counted*v.price/100));
    run.normalizedRefWP+=counted;
    run.contributors.push(m.character);
}

function runDemos(s:State,c:Content,frame:WorkFrame,execution?:Execution) {
    if(!s.campaign?.city || s.absoluteSlot%4>=2)return;
    const city=s.campaign.city;
    for(const t of activeDemos(s)){
        const d=t.demo;
        const work:WorkItem={id:d.id,deadline:t.closeSlot,template:t.templateId,team:d.team,work:d.targetWP/100,
            progress:d.progress,weighted:d.weighted,defects:d.defects,reviewCoverage:0};
        const run:DemoRun={tender:t,referencePool:{...frame.pool},contributors:[],normalizedRefWP:0};
        // Formal event effects and quality draws must not cross this boundary.
        const commit=execution?.projection?execution:execution?{events:execution.events,quality:()=>drawCity(city.rng,'demo')/4294967296,
            multiplier:1,tokenRate:1,eventJob:undefined,target:undefined}:undefined;
        const duos=runItem(s,c,work,frame,commit,run);
        if(execution?.projection){
            d.progress=work.progress;
            if(work.progress>=work.work)t.status='ready';
            continue;
        }
        if(!commit || !run.contributors.length)continue;
        if(d.assetId&&d.assetUsedAt===undefined){
            consumeAsset(s,c,t,d.assetId,commit.events);
            d.assetUsedAt=s.absoluteSlot;
        }
        const complete=work.progress>=work.work;
        if(!complete || d.actorSlots===0){
            d.normalizedRefWP=run.normalizedRefWP;
            d.referenceContributors=run.contributors;
            d.referenceSlot=s.absoluteSlot;
        }
        if(c.campaign?.city?.rules)t.version++;
        d.actorSlots+=run.contributors.length;
        for(const actor of run.contributors)if(!d.contributors.includes(actor))d.contributors.push(actor);
        d.progress=work.progress;
        d.weighted=work.weighted;
        d.defects=work.defects;
        if(complete){
            d.quality=clamp(100*d.weighted/d.progress+duoValue(duos,'quality')-6*d.defects+commit.quality()*10-5);
            d.evidenceIds.push('poc:'+t.id);
            if(c.campaign?.city?.rules&&s.absoluteSlot+1<t.closeSlot){
                if(c.campaign.city.rules.life)d.completedAt=s.absoluteSlot+1;
                finishProof(s,c,t);
                qualifyAsset(s,c,t);
                archivePartners(s,c,t);
            }
            t.status='ready';
        }
    }
}

/** Close after attendance. Production finishing on the deadline cannot be submitted. */
export function releaseSlot(s:State) {
    const city=s.campaign?.city;
    if(!city)return;
    const locks=city.attendance;
    if(locks)for(const [id,lock] of Object.entries(locks))if(lock.until<=s.absoluteSlot)delete locks[id];
    for(const t of Object.values(city.tenders??{})){
        if(t.demo && (t.status==='building'||t.status==='ready') && t.closeSlot<=s.absoluteSlot)t.status='expired';
    }
}
