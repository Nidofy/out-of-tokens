import {candidates,activeJob} from '../job-directory.js';
import type { Actor, Content, Member, State } from '../model.js';
import {onDuty,creditWork} from '../staff.js';
import { planOffice } from '../office.js';
import { activeDemos } from './model.js';
import type { DemoState, TenderState } from './model.js';

type Intent='assign'|'team'|'life'|'story'|'overtime'|'scout'|'defense'|'demo';
type Availability={legal:boolean;reason:string|null;owner?:string;until?:number;facility?:'work'|'meeting'};
export function assignmentLocks(s:State){
    const locks=new Set<string>();
    for(const j of candidates(s)){
        if(!activeJob(j))continue;
        for(const m of j.team)locks.add(m.character);
        if(j.status==='pre-review'&&j.handover?.kind==='legacy'&&j.handover.pendingDeepScan)
            locks.add(j.handover.pendingDeepScan.character);
    }
    for(const t of activeDemos(s))for(const m of t.demo.team)locks.add(m.character);
    for(const a of s.actors){
        const lock=s.campaign?.city?.attendance?.[a.id];
        if(!onDuty(s,a.id)||a.busyUntil>s.absoluteSlot||lock&&lock.until>s.absoluteSlot)locks.add(a.id);
    }
    return locks;
}
export function availability(s:State,c:Content,a:Actor,intent:Intent,exceptOwner?:string):Availability {
    const slot=s.absoluteSlot, day=slot%4<2;
    const busy=(owner:string,until?:number):Availability=>({legal:false,reason:'ACTOR_BUSY',owner,
        ...(until===undefined?{}:{until})});
    if(!onDuty(s,a.id)&&intent!=='story'&&intent!=='life')return {legal:false,reason:'OFF_DUTY'};
    const scan=candidates(s).find(j=>j.status==='pre-review'&&j.handover?.kind==='legacy'&&j.handover.pendingDeepScan?.character===a.id);
    if(scan)return busy(scan.id);
    const lock=s.campaign?.city?.attendance?.[a.id];
    if(lock && lock.until>slot)return busy(lock.owner,lock.until);
    if(a.busyUntil>slot)return busy(s.campaign?.office?.reservations[a.id]?.job??'personal',a.busyUntil);
    if(intent==='story' && !s.campaign?.city)return {legal:true,reason:null};
    if(s.overtime.includes(a.id) && intent!=='assign' && intent!=='overtime')return busy('overtime',slot+1);
    const offDuty=!day && (intent==='life'||intent==='story');
    if(!offDuty){
        for(const t of activeDemos(s)){
            if(t.demo.team.some(m=>m.character===a.id))return busy(t.demo.id,t.closeSlot);
        }
        const job=candidates(s).find(j=>activeJob(j)
            && j.team.some(m=>m.character===a.id)
            && !(intent==='assign' && j.id===exceptOwner && (j.status==='accepted'||j.status==='working'||j.status==='hotspot'||j.status==='pre-review')));
        if(job && !(intent==='overtime' && (job.status==='working'||job.status==='pre-review'&&job.handover?.kind==='legacy'&&!job.handover.pendingDeepScan)))
            return busy(job.id);
        if(intent==='overtime' && !job)return {legal:false,reason:'NO_ACTIVE_ACTOR'};
    }
    if(intent==='scout'||intent==='defense'||intent==='demo'){
        if(!day && intent!=='demo')return {legal:false,reason:'NOT_WORK_SLOT'};
        if(a.energy<(intent==='defense'?5:10))return {legal:false,reason:'TIRED'};
        if(intent!=='scout'){
            const facility=intent==='demo'?'work':'meeting';
            try {
                planOffice(s,c,[{actor:a.id,job:'preview',zone:facility}]);
            } catch(e) {
                return {legal:false,reason:e instanceof Error?e.message:'NO_OFFICE',facility};
            }
            return {legal:true,reason:null,facility};
        }
    }
    return {legal:true,reason:null};
}

// Eligibility to fulfil a contract is independent of who produced the demo.
export function eligibleHeads(s:State,c:Content,mode:Member['mode']|'either'):number {
    return s.actors.filter(a=>availability(s,c,a,'team').legal &&
        c.versions.find(v=>v.id===a.version)?.modes.some(m=>(mode==='either'||m===mode)&&challengeAllows(s,c,a.version,m))).length;
}

export function canAttend(s:State,id:string):boolean {
    const a=s.actors.find(a=>a.id===id);
    return !!a && a.energy>=10 && a.busyUntil<=s.absoluteSlot &&
        (s.absoluteSlot%4<2||s.overtime.includes(id));
}

function requireAvailable(s:State,c:Content,id:string,intent:Intent) {
    const a=s.actors.find(a=>a.id===id);
    if(!a)throw Error('UNKNOWN_ACTOR');
    const result=availability(s,c,a,intent);
    if(!result.legal)throw Error(result.reason!);
    return a;
}

// Internal transaction helpers. Only a fully validated roster can change seats or energy.
export function reserveAttendance(s:State,c:Content,kind:'scout'|'defense',tenderId:string,ids:string[]) {
    if(kind==='defense' && !ids.length)return; // free written response
    const p=s.campaign,city=p?.city;
    if(!city)throw Error('CITY_LOCKED');
    if(!ids.length||ids.length>(kind==='defense'?2:1)||new Set(ids).size!==ids.length)throw Error('INVALID_TEAM');
    const tender=city.tenders[tenderId];
    if(kind==='scout' && tender){
        if(scoutWindow(s.absoluteSlot,tender.closeSlot).tooLate)throw Error('INTEL_TOO_LATE');
        if(tender.status!=='open')throw Error('ACTOR_BUSY');
    }
    const owner=kind+':'+tenderId,until=s.absoluteSlot+1;
    const existing=Object.entries(city.attendance??{}).filter(([,lock])=>lock.owner===owner&&lock.until>s.absoluteSlot);
    if(existing.length){
        if(kind==='defense' && existing.length===ids.length && existing.every(([id,lock])=>ids[lock.position]===id))return;
        throw Error('ACTOR_BUSY');
    }
    const actors=ids.map(id=>requireAvailable(s,c,id,kind));
    if(kind==='defense'){
        const seats=planOffice(s,c,ids.map(actor=>({actor,job:owner,zone:'meeting',until})));
        p!.office!.reservations=seats;
    }
    for(const [position,a] of actors.entries()){
        creditWork(s,a.id);
        const before=a.energy;
        a.energy-=kind==='scout'?10:5;
        a.busyUntil=until;
        (city.attendance??={})[a.id]={owner,position,until,energyBefore:before,energyAfter:a.energy};
    }
}

export function reserveDemo(s:State,c:Content,t:TenderState,d:DemoState) {
    const p=s.campaign;
    if(!p?.city || p.city.tenders[t.id]!==t)throw Error('UNKNOWN_TENDER');
    if(t.status!=='open'||s.absoluteSlot>=t.closeSlot||d.id!=='demo:'+t.id)throw Error('INVALID_DEMO');
    if(Object.values(p.city.attendance??{}).some(lock=>lock.owner==='scout:'+t.id&&lock.until>s.absoluteSlot))
        throw Error('ACTOR_BUSY');
    if(d.team.length<1||d.team.length>2||new Set(d.team.map(m=>m.character)).size!==d.team.length)
        throw Error('INVALID_TEAM');
    for(const m of d.team){
        if(m.role!=='worker')throw Error('INVALID_ROLES');
        const a=requireAvailable(s,c,m.character,'demo');
        if(!c.versions.find(v=>v.id===a.version)?.modes.includes(m.mode))throw Error('UNSUPPORTED_DEPLOYMENT');
        if(!challengeAllows(s,c,a.version,m.mode))throw Error('CHALLENGE_TEAM');
    }
    const seats=planOffice(s,c,d.team.map(m=>({actor:m.character,job:d.id,zone:'work'})));
    p.office!.reservations=seats;
    t.demo={...d,team:d.team.map(m=>({...m})),contributors:[...d.contributors],
        referenceContributors:[...d.referenceContributors],evidenceIds:[...d.evidenceIds]};
    t.status='building';
}

export function challengeAllows(s:State,c:Content,version:string,mode:string):boolean{
 if(!s.campaign?.finale?.endless)return true;
 const challenge=Math.floor(s.absoluteSlot/28)%3,v=c.versions.find(v=>v.id===version)!;
 return challenge===0?v.price<=8:challenge===1?mode==='local':v.context<=6;
}
/** Always pass the slot before the clock advances, including when observing a choice. */
export function restEligible(s:Pick<State,'absoluteSlot'>, actor:Pick<Actor,'busyUntil'|'id'>, worked:ReadonlySet<string>):boolean {
    return !worked.has(actor.id) && actor.busyUntil <= s.absoluteSlot;
}

// A slot can produce a submittable demo only when its end precedes closing.
export function lastProductionSlot(closeSlot:number) {
    if(closeSlot<2)return null;
    const slot=closeSlot-2;
    return slot-Math.max(0,slot%4-1);
}
export function scoutWindow(slot:number,closeSlot:number) {
    const daylightBefore=(end:number)=>Math.floor(end/4)*2+Math.min(2,end%4);
    const reportAt=slot+1;
    return {reportAt,tooLate:reportAt>=closeSlot,lastProductionSlot:lastProductionSlot(closeSlot),
        remainingWorkSlots:Math.max(0,daylightBefore(closeSlot-1)-daylightBefore(reportAt))};
}
