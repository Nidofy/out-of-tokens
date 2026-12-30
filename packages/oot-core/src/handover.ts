import {handovers} from './job-directory.js';
import {mix} from './city/rng.js';
import type {Content,State,Job,Member,DomainEvent,ResourceEntry,Hazard,Version} from './model.js';
import {round} from './economy.js';
import {postedJob} from './jobs.js';
import {owns,effectiveVersion} from './campaign.js';
import {stationDetail} from './office.js';
import {hasHazardReward,rewardHazard,scheduleIncident} from './m7-life.js';
import {equipped,adjustQuality} from './studio.js';

export type AuditRoute='audit'|'rewrite';
export type Hotspot='loop'|'retry';
export interface HandoverContent {
    fridayWorkSlots:number;
    ratio:number;
    legacyQualityBaseline:[number,number];
    hazards:Hazard[];
}
export interface Scan {
    character:string; mode:Member['mode'];slot:number;units:number;energy:number;count:number;rate:number;
}
export interface Inherited {
    kind:'legacy'; practice?:true; legacyQualityBaseline:number; workSlots:number;
    route?:AuditRoute;
    informed:boolean;
    cleared:number;
    // Earn one detection at 100 points. Never borrow from the quality RNG.
    detection:number;
    pendingDeepScan?:Scan;
    frozen?:{base:number;floor:number;bonus:number};
}
export interface Rescue {
    kind:'rescue'; hotspot:Hotspot;
    // Diagnostic decisions are made once after a full shift.
    diagnosed:boolean; passed:boolean; originalCrew:string[];
    profile:number; speedup:number; weighted:number; wp:number;
}
export type Handover=Inherited|Rescue;
export type HandoverCommand={type:'seal'|'reset-audit';job:string}|{type:'deep-scan';job:string;character:string;mode:Member['mode']};
// Unrank just the requested card of a chapter-local permutation. For a fixed
// chapter, *any* consecutive pool.length visits to that kind cover it once.
// No cursor is stored, and entering a chapter midway through a cycle is safe.
function brief(c:Content,seed:number,chapter:number,n:number){
    const kind=n%2?'rescue':'legacy';
    const turn=Math.floor(n/2);
    if(chapter<2)return {t:c.commissions.find(t=>t.id===(kind==='legacy'?'m7-book':'m7-rescue'))!,variant:turn%2};
    const pool=c.commissions.filter(t=>t.kind===kind&&(t.minChapter??0)<=chapter);
    let word=mix(seed^(chapter<<16)^(kind==='legacy'?0:0x52534355));
    const index=turn%pool.length;
    // Odd decks already invert A/B on each return. For an even deck flip
    // the starting side every lap so each brief still exercises both cases.
    const variant=(turn+(pool.length%2?0:(word&1)+Math.floor(turn/pool.length)))%2;
    for(let i=0;i<index;i++){
        pool.splice(word%pool.length,1);
        word=mix(word);
    }
    return {t:pool[word%pool.length]!,variant};
}
export function hazardsFor(c:Content,j:Pick<Job,'template'>):Hazard[]{
    return c.commissions.find(t=>t.id===j.template)?.hazards??c.campaign!.handover!.hazards;
}
// A rescue exposes exactly one cause. Classic saves can have no diagnosis yet.
export function hotspotFor(c:Content,j:Job){
    const h=j.handover;
    if(h?.kind!=='rescue'||!h.diagnosed)return;
    return c.commissions.find(t=>t.id===j.template)?.hazards?.[h.hotspot==='loop'?0:1];
}
/** Both dimensions matter. A speed upgrade alone cannot qualify a review. */
export function rigor(v:Version){
    return Math.max(0,Math.min(1,(v.skills.reason-7)/2,(v.stability-5)/2));
}
/** A separate, deterministic client queue never consumes one of the five board rolls. */
export function postHandover(s:State,c:Content){
    const p=s.campaign,d=c.campaign?.handover;
    const opening=s.absoluteSlot===0&&p?.career?.origin==='audit';
    const rescue=p?.career?.origin==='rescue';
    if(!d||!p||(p.chapter<2&&!opening&&!rescue))return;
    const previous=handovers(s);
    const last=previous.at(-1),n=previous.length;
    if(last){
        const age=s.absoluteSlot-last.posted;
        if(age>=4&&last.status==='posted')last.status='expired';
        if(age<(rescue?6:12))return;
    }
    const legacy=n%2===0;
    const {t,variant}=brief(c,s.seed,p.chapter,n);
    const j=postedJob(t,'handover:'+n,s.absoluteSlot);
    j.handover=legacy?{
        kind:'legacy',...(opening?{practice:true as const}:{}),legacyQualityBaseline:d.legacyQualityBaseline[variant]!,
        workSlots:opening?7:Math.floor(s.absoluteSlot/4)%7===4?d.fridayWorkSlots:t.workSlots,
        informed:false,cleared:0,detection:0
    }:{kind:'rescue',hotspot:variant?'retry':'loop',diagnosed:false,passed:false,originalCrew:[],
        profile:0,speedup:1,weighted:0,wp:0};
    s.jobs.push(j);
}
export function lockRoute(s:State,c:Content,j:Job,team:Member[],route?:AuditRoute){
    const h=j.handover;
    if(h?.kind!=='legacy'&&route!==undefined)throw Error('INVALID_ROUTE');
    if(!h)return;
    if(j.status==='working')throw Error('ROUTE_LOCKED');
    if(h.kind==='legacy'){
        if(h.route||!route)throw Error(h.route?'ROUTE_LOCKED':'CHOOSE_ROUTE');
        h.route=route;
        if(route==='audit'){
            h.informed=team.some(m=>m.role==='reviewer')||owns(s,'explain');
            j.progress=round(c.commissions.find(t=>t.id===j.template)!.workload*c.campaign!.handover!.ratio);
            j.weighted=round(j.progress*h.legacyQualityBaseline/100);
        }
    }else if(j.status==='accepted')h.originalCrew=team.map(m=>m.character);
}
export const bountyOf=(hazards:Hazard[],count:number)=>hazards.slice(0,count).reduce((n,r)=>n+r.bounty,0);
function payBounty(s:State,j:Job,r:Hazard,reviewer?:string){
    if(!rewardHazard(s,j.id,r.id))return;
    s.cash=round(s.cash+r.bounty);
    s.ledger.push({slot:s.absoluteSlot,reason:'hazard:'+j.id+':'+r.id,amount:r.bounty});
    if(reviewer)s.campaign!.relations[reviewer]!.xp+=4;
}
export function clearHazards(s:State,c:Content,j:Job,n:number,reviewer?:string){
    const h=j.handover;
    if(h?.kind!=='legacy'||h.route!=='audit')return;
    const hazards=hazardsFor(c,j);
    for(let i=0;i<n&&h.cleared<hazards.length;i++)payBounty(s,j,hazards[h.cleared++]!,reviewer);
}
// A rescue pays at delivery. A historical receipt must use the actual ledger
// (an older engine might not have paid this bounty at all).
export function rescueAward(s:State,c:Content,j:Job){
    const h=j.handover;
    if(h?.kind!=='rescue'||h.speedup<3)return 0;
    const cause=hotspotFor(c,j);
    if(!cause)return 0;
    if(j.status==='delivered')
        return s.ledger.find(l=>l.reason==='hazard:'+j.id+':'+cause.id)?.amount??0;
    return j.status==='review'&&!hasHazardReward(s,j.id,cause.id)?cause.bounty:0;
}
export function handoverDelivery(s:State,c:Content,j:Job){
    const h=j.handover;
    j.closedSlot=s.absoluteSlot;
    if(h?.kind==='legacy'){
        const hazards=hazardsFor(c,j);
        if(h.route==='audit')for(const r of hazards.slice(h.cleared))scheduleIncident(s,j.id,r.id,true);
        if(h.route==='rewrite'||h.cleared===hazards.length)
            s.campaign!.libraryStamp??={job:j.id,slot:s.absoluteSlot,remedy:false};
    }else if(h?.kind==='rescue'){
        const cause=hotspotFor(c,j);
        if(cause&&rescueAward(s,c,j)>0)payBounty(s,j,cause);
        if(h.speedup>=4.5)s.campaign!.research+=2;
    }
}
export function premium(j:Job,grade:string,late:number){
    const h=j.handover;
    if(!h||grade==='fail')return 0;
    if(h.kind==='legacy')return h.route==='rewrite'&&late===0&&grade!=='pass'?.25:0;
    return h.speedup>=4.5?.4:h.speedup>=3?.2:0;
}

/** Only chargeable, attended slots count for detection or profiling. */
export function handoverShift(s:State,c:Content,j:Job,rows:ResourceEntry[],before:number,events:DomainEvent[]){
    const h=j.handover;
    const amount=round(j.progress-before);
    if(!h||amount<=0)return;
    const actual=j.team.filter(m=>rows.some(r=>!r.automatic&&r.job===j.id&&r.character===m.character));
    const version=(m:Member)=>effectiveVersion(s,c,s.actors.find(a=>a.id===m.character)!,m.mode);
    const reviewer=actual.find(m=>m.role==='reviewer');
    if(h.kind==='legacy'){
        if(h.route!=='audit'||!actual.length)return;
        const software=owns(s,'explain');
        if(software)h.informed=true;
        if(!h.informed)return;
        const v=reviewer&&version(reviewer);
        const points=reviewer&&v?10+v.skills.reason*5+
            (c.commissions.find(t=>t.id===j.template)?.highAssurance?35*rigor(v):0)+
            stationDetail(s,c,reviewer.character,j.id,'reviewer').reviewBonus*100+
            (equipped(s,reviewer.character)==='claude-code'?18:0):0;
        h.detection=round(h.detection+points+(software?15:0));
        if(h.detection>=100){
            clearHazards(s,c,j,Math.floor(h.detection/100),reviewer?.character);
            h.detection=round(h.detection%100);
        }
        return;
    }
    const workers=actual.filter(m=>m.role==='worker');
    const average=(f:(m:Member)=>number)=>workers.length?workers.reduce((n,m)=>n+f(m),0)/workers.length:0;
    const template=c.commissions.find(t=>t.id===j.template)!;
    // A caption encoder and a shader lab need different specialists. Preserve
    // the classic queue's original tight-loop measurement in old saves.
    const skill=(v:Version)=>{
        if(template.id==='m7-rescue')return v.skills.code;
        let score=0;
        for(const key of Object.keys(template.weights) as (keyof Version['skills'])[])
            score+=template.weights[key]*v.skills[key];
        return score;
    };
    let pace=workers.length?Math.min(2.2,1.14+average(m=>skill(version(m))*.1+(version(m).skills.reason-5)*.03)):1.8;
    if(h.diagnosed&&workers.length){
        const same=j.team.length===h.originalCrew.length&&j.team.every(m=>h.originalCrew.includes(m.character));
        if(h.hotspot==='loop'){
            const throughput=average(m=>skill(version(m))*(version(m).speed+(equipped(s,m.character)==='antigravity'?.15:0)));
            pace=Math.max(1.4,1.8+(throughput-5)*.9);
        }else if(reviewer){
            const v=version(reviewer);
            pace=1.8+Math.max(0,(v.stability+v.skills.reason)/2-5)*.95+(same?1.65:-.35);
        }
    }
    h.wp=round(h.wp+amount);
    h.weighted=round(h.weighted+amount*Math.min(6.25,pace));
    h.speedup=round(Math.min(h.diagnosed?5.5:2.2,h.weighted/h.wp+(j.reworked?.55:0)));
    if(h.passed)return;
    h.profile=round(h.profile+amount*(actual.some(m=>equipped(s,m.character)==='antigravity')?2:1));
    if(h.profile>=j.work*.25){
        h.passed=true;
        if(j.progress<j.work&&(reviewer||actual.some(m=>m.role==='planner')||owns(s,'monitor'))){
            h.diagnosed=true;
            j.status='hotspot';
            events.push({type:'Hotspot',message:j.id});
        }
    }
}
export function pauseAudit(s:State,j:Job,base:number,events:DomainEvent[]){
    const h=j.handover;
    if(h?.kind!=='legacy'||h.route!=='audit')return false;
    const bonus=adjustQuality(s,j,0,0);
    h.frozen={base,floor:adjustQuality(s,j,0,-5)-bonus,bonus};
    j.status='pre-review';
    events.push({type:'PreReview',message:j.id});
    return true;
}
export function sealedGrade(h:Inherited,noise:number){
    const f=h.frozen!;
    return Math.max(0,Math.min(100,round(f.base+Math.max(f.floor,noise)+f.bonus)));
}
export const restartFee=240;
export function resetAudit(s:State,j:Job,pay:import('./city/contract.js').Pay){
    const h=j.handover;
    if(j.status!=='working'||h?.kind!=='legacy'||h.route!=='audit'||h.cleared||h.frozen)throw Error('ROUTE_LOCKED');
    if(s.cash<restartFee)throw Error('INSUFFICIENT_CASH');
    pay(s,-restartFee,'rewrite:'+j.id);
    h.route='rewrite';h.detection=0;h.informed=false;delete j.assurance;
    j.progress=0;j.weighted=0;j.defects=0;j.review=0;j.reviewCoverage=0;j.qualityBonus=0;
}
export function seal(j:Job,quality:()=>number){
    const h=j.handover;
    if(j.status!=='pre-review'||h?.kind!=='legacy'||!h.frozen||h.pendingDeepScan)throw Error('NOT_SEALABLE');
    j.quality=sealedGrade(h,quality()*10-5);
    j.status='review';
}
