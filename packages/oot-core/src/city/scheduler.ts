import {demoCandidates} from './tender-directory.js';
import {candidates} from '../job-directory.js';
import {coachShift,matchFloor,creditWork,lessonWork,hiddenCost,defectStudy} from '../staff.js';
import {pauseAudit,handoverShift,clearHazards,seal,hazardsFor,rigor} from '../handover.js';
import {adjustQuality,policy,repairOf,kitFactors,teamFactors} from '../studio.js';
import {availableCompute} from '../m7-life.js';
import {archivePartners} from './partners.js';

import {consumeAsset,qualifyAsset} from './assets.js';

import {effectiveTerms,incidentalWorkDelta,checkDeployment} from './contract.js';
import {finishProof,noteProof} from './intelligence.js';
import type { Content, DomainEvent, Job, Member, ResourceEntry, State, Version } from '../model.js';
import { round, moodFactor, shiftRhythm } from '../economy.js';
import { stationDetail as stationEffects, workEnergyCost } from '../office.js';
import { challengeAllows, canAttend, lastProductionSlot } from './availability.js';
import { activeDemos } from './model.js';
import type { TenderState } from './model.js';
import { drawCity } from './rng.js';
import { effectiveVersion, owns, needsFactor, activeJobDuos, duoEfficiency, duoValue, duoEnergyCost } from '../campaign.js';

const clamp = (n:number) => Math.max(0, Math.min(100, round(n)));
type WorkItem = Pick<Job,'deadline'|'id'|'template'|'team'|'work'|'progress'|'weighted'|'defects'|'reviewCoverage'> & Partial<Pick<Job,'assurance'|'handover'|'phase'|'cityTerms'|'strictGate'|'previousCrew'|'changedCrew'|'credits'>>;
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
type SlotMember={character:string;mode:string;cost:number;energyCost:number;efficiency:number;station:string|null};
type SlotQuote={progress:number;weighted:number;coverage:number;members:SlotMember[]};
interface WorkFrame {
    quotes?:Map<string,SlotQuote>;
    stations?:Map<string,ReturnType<typeof stationEffects>>;
    pool:ResourcePool;
    spent:ResourceEntry[];
    available?:Map<string,{cloud:number;local:number}>;
    worked:Set<string>;
    stops:WorkStop[];
}
const order = { planner: 0, worker: 2, tool: 1, reviewer: 3 };
function ordered(team:Member[]) {
    if(team.length<2)return team;
    if(team.length===2&&(order[team[0]!.role]<order[team[1]!.role]||order[team[0]!.role]===order[team[1]!.role]&&team[0]!.character<=team[1]!.character))return team;
    return [...team].sort((a,b)=>order[a.role]-order[b.role] || (a.character<b.character?-1:a.character>b.character?1:0));
}
const remaining=(pool:ResourcePool,mode:Member['mode'])=>mode==='cloud'?pool.quota+pool.purchased:pool.local;
function spend(pool:ResourcePool,slot:number,job:string,m:Member,units:number,rate=.1):ResourceEntry {
    const quota=m.mode==='cloud'?Math.min(pool.quota,units):0;
    const purchased=m.mode==='cloud'?round(units-quota):0;
    const electricity=m.mode==='local'?(rate===.05?Math.round(Math.round(units*100)*5/100)/100:round(units*rate)):0;
    if(m.mode==='local'){
        pool.local=round(pool.local-units);
        pool.electricity=round(pool.electricity+electricity);
    } else {
        pool.quota=round(pool.quota-quota);
        pool.purchased=round(pool.purchased-purchased);
    }
    return {slot,job,character:m.character,mode:m.mode,units,quota,purchased,electricity};
}
function matchingScore(c:Content,j:WorkItem,v:Version){
    const w=c.commissions.find(t=>t.id===j.template)!.weights;
    let sum=0;
    for(const k in w){
        const key=k as keyof typeof w;
        if(Object.hasOwn(w,key))sum+=w[key]*v.skills[key]/10;
    }
    return sum;
}
function tRecall(c: Content, j: WorkItem) { return c.commissions.find(t => t.id === j.template)!.weights.recall > 0; }

// A conservative per-slot estimate: final partial work, events and outages can lower actual spend.
export function estimateResources(s: State, c: Content, j: WorkItem, partial = false, plan?:WorkFrame) {
    const exact=plan?.quotes?.get(j.id);
    if(exact&&plan){
        const rows=plan.spent.filter(r=>r.job===j.id);
        const sum=(mode:string)=>round(rows.reduce((n,r)=>n+(r.mode===mode?r.units:0),0));
        const available=plan.available?.get(j.id);
        return {...exact,stops:plan.stops.filter(r=>r.job===j.id).map(r=>({...r})),
            ...(available?{available}:{}),electricity:round(rows.reduce((n,r)=>n+r.electricity,0)),local:sum('local'),cloud:sum('cloud')};
    }
    const duos=activeJobDuos(s,c,j);
    let cloud = 0, local = 0, electricity=0;
    let progress = j.progress, weighted = 0, coverage = 0;
    const members:SlotMember[]=[];
    const attending = (id:string)=>canAttend(s,id);
    const allowed = (m: Job['team'][number]) => attending(m.character) && challengeAllows(s,c,s.actors.find(a=>a.id===m.character)!.version,m.mode);
    const planner = j.team.find(m => m.role === 'planner' && allowed(m));
    const pv = planner ? effectiveVersion(s, c, s.actors.find(a => a.id === planner.character)!, planner.mode) : undefined;
    const team=teamFactors(s,j,planner?.character);
    const arch=planner&&stationEffects(s,c,planner.character,j.id,'planner').arch;
    const projectedIds=plan?new Set(plan.spent.filter(r=>r.job===j.id&&!r.automatic).map(r=>r.character))
        :new Set(j.team.filter(allowed).map(m=>m.character));
    for (const m of ordered(j.team)) {
        const a = s.actors.find(a => a.id === m.character)!;
        const v = effectiveVersion(s, c, a, m.mode);
        if (!attending(a.id) || !challengeAllows(s,c,a.version,m.mode))
            continue;
        const match = j.id.startsWith('demo:')?matchingScore(c,j,v):matchFloor(s,j,a.id,matchingScore(c,j,v));
        const role = m.role === 'worker' ? (1 + (pv?.skills.reason ?? 0) * .015+(arch?.03:0)) * team.team*team.help : m.role === 'planner' || m.role === 'tool' ? .5 : .3;
        const station=stationEffects(s,c,a.id,j.id,m.role,projectedIds);
        const kit=kitFactors(s,j,m);
        const units = (owns(s, 'prompt') && j.progress === 0 ? ((m.role==='worker'||m.role==='reviewer')&&j.team.some(m=>m.role==='tool'&&allowed(m))?1.4:1.2) : 1) * 10 * match * (v.speed+kit.speed) * kit.output * (1 + (s.campaign?.hardware.office ?? 0) * .1) * (1+station.efficiency) * duoEfficiency(duos,a.id) * role * moodFactor(a.mood) * needsFactor(s,a.id) * (a.energy >= 60 ? 1 : a.energy >= 30 ? .85 : .6) * shiftRhythm(a, v, s.absoluteSlot) * (a.load > v.context+station.context ? .7 : 1);
        if (partial && m.role === 'reviewer' && progress === j.progress && j.defects === 0) continue;
        const output = partial && m.role !== 'reviewer' ? Math.min(Math.round(units * 100) / 100, Math.max(0, Math.round((j.work - progress) * 100) / 100)) : Math.round(units * 100) / 100;
        if (partial && (m.role === 'worker' || m.role === 'planner')) { progress = Math.round((progress + output) * 100) / 100; weighted += output * match; }
        if (partial && m.role === 'reviewer' && output > 0) coverage += (progress - j.progress) * match * 10 * kit.coverage;
        const cost = Math.round(output * v.price * kit.price * 100) / 100;
        if(m.mode==='local')electricity+=round(cost*(.1*station.electricity));
        members.push({character:a.id,mode:m.mode,cost:Math.round(cost*100)/100,energyCost:output>0?Math.min(a.energy,duoEnergyCost(workEnergyCost(s.absoluteSlot,station.energyCost),duos,a.id)):0,efficiency:station.efficiency,station:station.station});
        if (m.mode === 'cloud')
            cloud += cost;
        else
            local += cost;
    }
    const batch=plan?.spent.find(r=>r.job===j.id&&r.automatic);
    if(batch){local+=batch.units;electricity+=batch.electricity;}
    const available=plan?.available?.get(j.id);
    return { ...(plan?{stops:plan.stops.filter(r=>r.job===j.id).map(r=>({...r}))}:{}),
        ...(available?{available}:{}), members, electricity:round(electricity),cloud: Math.round(cloud * 100) / 100, local: Math.round(local * 100) / 100, progress, weighted, coverage };
}

// A projection mutates only the temporary pool and the scalar copy of each item.
// Execution receives the transaction's detached state and an explicit quality sampler.
function runItem(s:State,c:Content,j:WorkItem,frame:WorkFrame,execution?:Execution,demo?:DemoRun,working?:Set<string>,event:Pick<Execution,'multiplier'|'target'|'eventJob'|'tokenRate'>|undefined=execution) :ReturnType<typeof activeJobDuos> {
    const {pool,worked,stops,spent}=frame;
    const {multiplier=1,target,eventJob,tokenRate=1}=event??{};
    const progressBefore = j.progress;
    const quote=frame.quotes?.get(j.id);
    const weightedBefore=j.weighted,coverageBefore=j.reviewCoverage;
    // Never award a paired desk bonus for an absentee, an unfunded worker,
    // or somebody whose teammate finished all work before their turn.
    if(!working&&s.campaign?.studio&&j.team.length>1&&s.campaign.office?.items.some(i=>i.kind==='dual-coder')){
        // A teammate who cannot fund boosted output must not enable the bonus.
        // Use the actual event costs and multipliers without mutating or drawing.
        working=new Set(j.team.map(m=>m.character));
        while(working.size>1){
            const test:WorkFrame={pool:{...pool},spent:[],stops:[],worked:new Set()};
            runItem(s,c,{...j},test,undefined,demo,working,event);
            const qualified:Set<string>=new Set([...working].filter(id=>test.worked.has(id)));
            if(qualified.size===working.size)break;
            working=qualified;
        }
    }
    const duos=activeJobDuos(s,c,j);
    let defectGuard=duoValue(duos,'defectGuard');
    let bonus = 1, toolReady = false,plannerId:string|undefined;
    // Reserve the support budget once, before any member spends resources.
    const budget = j.team.some(m=>m.role==='tool') ? estimateResources(s,c,j,true) : null;
    const supportBudgetReady = !budget || (budget.cloud <= pool.quota + pool.purchased && budget.local <= pool.local);
    for (const m of ordered(j.team)) {
        const a = s.actors.find(a => a.id === m.character)!;
        if(!challengeAllows(s,c,a.version,m.mode))continue;
        if (a.energy<10||a.busyUntil>s.absoluteSlot||(s.absoluteSlot%4>=2&&!s.overtime.includes(a.id)))continue;
        if (m.role==='worker'&&j.progress>=j.work)continue;
        const v=effectiveVersion(s,c,a,m.mode);
        const matching=demo?matchingScore(c,j,v):matchFloor(s,j,a.id,matchingScore(c,j,v));
        const station=stationEffects(s,c,a.id,j.id,m.role,working);
        const kit=kitFactors(s,j,m,progressBefore);
        const energy = a.energy >= 60 ? 1 : a.energy >= 30 ? 0.85 : 0.6;
        const overloaded = a.load > v.context+station.context;
        const affected = (!eventJob || eventJob === j.id) && (!target || (m.character === target && m.mode === 'cloud'));
        const effect = affected ? (m.role === 'worker' ? multiplier : Math.min(1, multiplier)) : 1;
        const support=teamFactors(s,j,m.role==='planner'?m.character:plannerId);
        const teamCost=support.team*support.help;
        if (m.role === 'reviewer' && j.progress === progressBefore && j.defects === 0)
            continue;
        const prompt=owns(s,'prompt') && progressBefore===0 ? 1+.2*(toolReady?2:1) : 1;
        const office=1+(s.campaign?.hardware.office??0)*.1;
        const efficiency=duoEfficiency(duos,a.id);
        const mood=moodFactor(a.mood), needs=needsFactor(s,a.id), rhythm=shiftRhythm(a,v,s.absoluteSlot);
        const role=m.role==='worker'?bonus*teamCost:m.role==='reviewer'?.3:.5;
        // Preserve the original floating point operation order for formal jobs.
        const factors=demo?[(v.speed+kit.speed)*kit.output,office,1+station.efficiency,mood,needs,overloaded?.7:1]:null;
        let units=factors
            ? demoOutput(c,j,v,[...factors,prompt,efficiency,energy],[rhythm])/100
            : round(prompt*10*matching*(v.speed+kit.speed)*kit.output*office*(1+station.efficiency)*efficiency*energy*
                mood*needs*rhythm*(overloaded?.7:1)*effect*role);
        if (m.role === 'worker' || m.role === 'planner' || m.role === 'tool')
            units = Math.min(units, round(j.work - j.progress));
        if (units <= 0)
            continue;
        const cost = round(units * v.price * kit.price * (affected ? tokenRate : 1));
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
                const stationW=stationEffects(s,c,wa.id,j.id,w.role,working);
                const gear=kitFactors(s,j,w,progressBefore);
                const wp = Math.min(Math.max(0, round(j.work - j.progress - units)), round((owns(s, 'prompt') && progressBefore === 0 ? 1.2 : 1) * (1 + (s.campaign?.hardware.office ?? 0) * .1) * (1+stationW.efficiency) * duoEfficiency(duos,wa.id) * 10 * (demo?matchingScore(c,j,wv):matchFloor(s,j,wa.id,matchingScore(c,j,wv))) * (wv.speed+gear.speed) * gear.output * shiftRhythm(wa, wv, s.absoluteSlot) * (wa.energy >= 60 ? 1 : wa.energy >= 30 ? .85 : .6) * moodFactor(wa.mood) * needsFactor(s,wa.id) * (wa.load > wv.context+stationW.context ? .7 : 1) * wf * (m.role === 'planner' ? 1 + v.skills.reason * .015+(station.arch?.03:0) : bonus) * teamCost));
                const available = remaining(pool,w.mode) - (w.mode === m.mode ? cost : 0);
                return round(available) >= round(wp * wv.price * gear.price * (workerAffected ? tokenRate : 1));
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
        const entry=spend(pool,s.absoluteSlot,j.id,m,cost,.1*station.electricity);
        if(s.campaign?.studio)entry.versionName=v.name;
        if(s.campaign?.city)entry.role=m.role;
        if(demo)entry.templateId=j.template;
        spent.push(entry);
        worked.add(a.id);
        frame.stations?.set(a.id,station);
        quote?.members.push({character:a.id,mode:m.mode,cost,energyCost:Math.min(a.energy,
            duoEnergyCost(workEnergyCost(s.absoluteSlot,station.energyCost),duos,a.id)),efficiency:station.efficiency,station:station.station});
        if (execution) {
            if(!execution.projection)s.resources.push(entry);
            if(!execution.projection)execution.events.push({ type: 'ResourceSpent', message: `${a.id}: ${cost} ${m.mode === 'cloud' ? 'T' : '本地算力'}，${demo?'样机':'委托'} ${j.id}` });
            s.tokensUsed = round(s.tokensUsed + cost);
            if(s.campaign){
                if(!execution.projection)creditWork(s,a.id);
                if(!demo&&s.campaign.duty)lessonWork(s,c,j as Job,m,!!execution.projection);
                const p=s.campaign,r=p.relations[a.id]!;
                r.xp+=p.studio?2:1;
                if((c.campaign?.maxChapter??0)>=2)r.stress=clamp(r.stress+4+station.stress);
                if(p.studio&&!demo){
                    if(!j.credits?.includes(a.id))(j.credits??=[]).push(a.id);
                    if(j.changedCrew)j.changedCrew=j.changedCrew.filter(id=>id!==a.id);
                }
            }
            a.energy = clamp(a.energy - duoEnergyCost(workEnergyCost(s.absoluteSlot,station.energyCost),duos,a.id));
            if (s.absoluteSlot % 4 < 2) a.mood = clamp(a.mood - 1);
            a.load++;
        }
        if (m.role === 'tool') toolReady = true;
        if (m.role === 'planner'){
            plannerId=m.character;bonus = 1 + v.skills.reason * 0.015+(station.arch?.03:0);
        }
        if (m.role === 'worker' || m.role === 'planner') {
            const delivered = Math.min(units, Math.max(0, j.work - j.progress));
            j.progress = round(j.progress + delivered);
            j.weighted = round(j.weighted + delivered * matching);
            if (execution && !execution.projection && m.role === 'worker' && execution.quality() < 0.25 * (demo?1:defectStudy(s,a.id,c.commissions.find(x=>x.id===j.template)?.category)) * (owns(s, 'rag') ? 1 - .25 * (toolReady ? 2 : 1) : 1) * (owns(s, 'search') && tRecall(c, j) ? 1 - .2 * (toolReady ? 2 : 1) : 1) * (1 - v.stability / 10) * (energy === 0.6 ? 1.5 : 1) * (overloaded ? 1.5 : 1) * (station.station==='ergo-creative'&&['media','design','write'].includes(c.commissions.find(x=>x.id===j.template)!.category??'')?.85:1))
                { if(defectGuard>0)defectGuard--;else j.defects++; }
        }
        if ((execution||quote) && m.role === 'reviewer') {
            j.reviewCoverage = round(j.reviewCoverage + (j.progress - progressBefore) * matching * 10 * kit.coverage);
            // Credit only paid, attended review against this phase's authored
            // work. Inherited progress and a last-minute swap earn no free cover.
            if(!demo&&execution&&j.progress>progressBefore){
                const t=c.commissions.find(t=>t.id===j.template)!;
                const factor=t.highAssurance?rigor(v):0;
                if(factor){
                    const inherited=j.handover?.kind==='legacy'&&j.handover.route==='audit'?
                        round(t.workload*c.campaign!.handover!.ratio):0;
                    j.assurance=clamp((j.assurance??0)+100*factor*(j.progress-progressBefore)/Math.max(1,j.work-inherited));
                }
            }
            if(!execution||execution.projection)continue;
            const defects = j.defects;
            for (let n = 0; n < defects; n++)
                if (execution.quality() < Math.min(1, 0.4 + 0.05 * v.skills.reason + (owns(s, 'autotest') ? .15 : 0))) {
                    j.defects--;
                    const work=repairOf(s,j,a.id);
                    j.work=j.cityTerms?round(j.work+incidentalWorkDelta({phase:j.phase!,cityTerms:j.cityTerms},work)):j.work+work;
                }
        }
    }
    if(quote){
        quote.progress=j.progress;
        quote.weighted=round(j.weighted-weightedBefore);
        quote.coverage=round(j.reviewCoverage-coverageBefore);
    }
    return duos;
}

function finishPhase(s:State,j:Job,execution:Execution,duo:number) {
    j.status='review';
    if(execution.projection)return;
    const base=100*j.weighted/Math.max(1,j.progress)+j.review+j.qualityBonus+duo-hiddenCost(j)-6*j.defects;
    if(pauseAudit(s,j,base,execution.events))return;
    j.quality=clamp(adjustQuality(s,j,base,execution.quality()*10-5));
    execution.events.push({type:'Ready',message:j.id+' 待交付，质量 '+j.quality});
}

// Off-peak compute is a single room pool. It never marks a person present,
// grants attendance XP, starts a new phase or bypasses a pending review.
function batchRun(s:State,c:Content,frame:WorkFrame,execution?:Execution){
    if(!policy(s,'night')||s.absoluteSlot%4!==3)return;
    let budget=3.5;
    const queue=candidates(s).filter(j=>j.status==='working'&&j.deadline>s.absoluteSlot&&j.team.every(m=>m.mode==='local'))
        .sort((a,b)=>(a.acceptedOrder??a.posted)-(b.acceptedOrder??b.posted));
    for(const j of queue){
        const workers=ordered(j.team.filter(m=>m.role==='worker'&&challengeAllows(s,c,s.actors.find(a=>a.id===m.character)!.version,m.mode)));
        if(!workers.length||budget<=0||j.progress>=j.work)continue;
        const versions=workers.map(m=>c.versions.find(v=>v.id===s.actors.find(a=>a.id===m.character)!.version)!);
        const matching=versions.reduce((sum,v)=>sum+matchingScore(c,j,v),0)/workers.length;
        const price=versions.reduce((sum,v)=>sum+v.price,0)/workers.length;
        const take=round(Math.min(budget,j.work-j.progress,price>0?Math.floor(100*frame.pool.local/price)/100:budget));
        if(take<=0)continue;
        const cost=round(take*price);
        const entry=spend(frame.pool,s.absoluteSlot,j.id,workers[0]!,cost,.05);
        entry.automatic=true;
        entry.character='@batch';
        frame.spent.push(entry);
        const quote=frame.quotes?.get(j.id);
        if(quote){quote.progress=round(quote.progress+take);quote.weighted=round(quote.weighted+take*matching);}
        budget=round(budget-take);
        if(!execution)continue;
        s.campaign!.studio!.batchAt=s.absoluteSlot;
        if(!execution.projection)s.resources.push(entry);
        s.tokensUsed=round(s.tokensUsed+cost);
        const before=j.progress;
        j.progress=round(j.progress+take);
        if(j.handover&&!execution.projection)handoverShift(s,c,j,[entry],before,execution.events);
        j.weighted=round(j.weighted+take*matching);
        j.review=round(j.reviewCoverage/Math.max(1,j.progress));
        if(j.progress>=j.work)finishPhase(s,j,execution,0);
    }
}

function scanBookings(s:State,c:Content,frame:WorkFrame,execution?:Execution){
    for(const j of candidates(s)){
        if(j.status!=='pre-review'||j.handover?.kind!=='legacy')continue;
        const r=j.handover.pendingDeepScan;
        if(!r||r.slot!==s.absoluteSlot)continue;
        if(round(remaining(frame.pool,r.mode))<r.units)throw Error('OUT_OF_TOKENS');
        const a=s.actors.find(a=>a.id===r.character)!;
        const entry=spend(frame.pool,r.slot,j.id,{mode:r.mode,character:a.id,role:'reviewer'},r.units,r.rate);
        entry.role='reviewer';
        entry.scan=true;
        entry.versionName=effectiveVersion(s,c,a,r.mode).name;
        frame.spent.push(entry);frame.worked.add(a.id);
        if(!execution)continue;
        a.energy=clamp(a.energy-r.energy);
        if(r.slot%4<2)a.mood=clamp(a.mood-1);
        a.load++;
        delete j.handover.pendingDeepScan;
        const relation=s.campaign!.relations[a.id]!;
        relation.stress=clamp(relation.stress+4);
        s.tokensUsed=round(s.tokensUsed+r.units);
        if(execution.projection)continue;
        if(!j.credits?.includes(a.id))(j.credits??=[]).push(a.id);
        creditWork(s,a.id);
        relation.xp+=2;
        s.resources.push(entry);
        clearHazards(s,c,j,r.count,a.id);
        execution.events.push({type:'DeepScan',message:j.id});
        if(j.handover.cleared===hazardsFor(c,j).length)seal(j,execution.quality);
    }
}

export function scheduleWork(s:State,c:Content,execution?:Execution,stopsOnly=false):WorkFrame {
    const frame:WorkFrame={
        pool:{quota:s.quota,purchased:s.purchased,local:availableCompute(s),electricity:s.electricity},
        spent:[],worked:new Set(),stops:[],
        ...(!execution&&!stopsOnly&&s.campaign?.city?{available:new Map()}:{}),
        // Read the exact qualified crew and charges, including a fractional
        // last worker. Attendance alone cannot reconstruct the applied bonus.
        ...(!execution&&!stopsOnly&&s.campaign?.studio?{stations:new Map(),quotes:new Map(candidates(s)
            .filter(j=>j.status==='working'||j.status==='waiting'&&j.resumeAt<=s.absoluteSlot)
            .map(j=>[j.id,{progress:j.progress,weighted:0,coverage:0,members:[]}]))}:{}),
    };
    // For the slot quote, overtime and off-peak automation must share progress.
    // Only scalar fields change in preview. The original jobs remain untouched.
    if(!execution&&policy(s,'night')&&s.absoluteSlot%4===3)
        s={...s,jobs:s.jobs.map(j=>j.status==='working'?{...j}:j)};
    if(c.campaign?.handover)scanBookings(s,c,frame,execution);
    const personal=s.absoluteSlot%4<2||s.overtime.length>0;
    if(!personal&&!policy(s,'night'))return frame;
    if(personal)for(const j of candidates(s)) {
        if(j.status!=='working' && !(j.status==='waiting' && j.resumeAt<=s.absoluteSlot))continue;
        if(j.cityTerms||j.id.startsWith('job:city:')){
            effectiveTerms(j,j.phase,c);
            checkDeployment(j,j.team);
        }
        frame.available?.set(j.id,{cloud:round(remaining(frame.pool,'cloud')),local:frame.pool.local});
        const previewBatch=!execution&&policy(s,'night')&&s.absoluteSlot%4===3&&j.status==='working';
        const before=j.progress;
        const duos=runItem(s,c,execution||previewBatch?j:{...j},frame,execution);
        if(!execution)continue;
        if(j.handover&&!execution.projection)handoverShift(s,c,j,frame.spent,before,execution.events);
        j.review = round(j.reviewCoverage / Math.max(1, j.progress));
        if (j.progress >= j.work) {
            finishPhase(s,j,execution,duoValue(duos,'quality'));
        }
    }
    batchRun(s,c,frame,execution);
    runDemos(s,c,frame,execution);
    if(s.campaign?.duty?.aides.length)coachShift(s,c,frame.spent,!!execution);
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
    for(const t of demoCandidates(city)){
        if(t.demo && (t.status==='building'||t.status==='ready') && t.closeSlot<=s.absoluteSlot)t.status='expired';
    }
}
