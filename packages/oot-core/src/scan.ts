import {candidates} from './job-directory.js';
import type {Content,Job,Member,State} from './model.js';
import type {Inherited,Scan} from './handover.js';
import {starTokens} from './career.js';
import {bountyOf,hazardsFor,hotspotFor,restartFee,sealedGrade,rigor} from './handover.js';
import {round,balance} from './economy.js';
import {effectiveVersion} from './campaign.js';
import {availability,challengeAllows} from './city/availability.js';
import {planOffice,stationDetail,workEnergyCost} from './office.js';
import {equipped,policy,weekendBan} from './studio.js';
import {estimateResources} from './city/scheduler.js';
import {availableCompute} from './m7-life.js';
import {settlement} from './settlement.js';

const scanOf=(j:Job)=>j.status==='pre-review'&&j.handover?.kind==='legacy'?j.handover.pendingDeepScan:undefined;
const last=(j:Job)=>j.deadline+Math.floor(j.duration/2);

// Book the full quoted price. Multiple scans share the same slot budget.
// An overnight quote never depends on optional token carry or on a future purchase.
export function checkScans(s:State,c:Content,extra?:Scan){
    const used=new Map<number,{local:number;cloud:number}>();
    function reserve(r:Scan){
        const a=s.actors.find(a=>a.id===r.character);
        if(!a||a.energy<r.energy||a.busyUntil>r.slot)throw Error('TIRED');
        if(!challengeAllows({...s,absoluteSlot:r.slot},c,a.version,r.mode))throw Error('CHALLENGE_TEAM');
        const now=s.absoluteSlot===r.slot;
        const free=used.get(r.slot)??{
            local:now?availableCompute(s):Math.floor(s.localCapacity*(policy(s,'night')?.85:1)),
            cloud:now?round(s.quota+s.purchased):
                starTokens(s)+(r.slot<8?balance(c).dailyQuota:balance(c).upgradedQuota)+[0,120,300][s.campaign?.subscription??0]!
        };
        free[r.mode]=round(free[r.mode]-r.units);
        if(free[r.mode]<0)throw Error('OUT_OF_TOKENS');
        used.set(r.slot,free);
    }
    for(const j of candidates(s)){const r=scanOf(j);if(r)reserve(r);}
    if(extra)reserve(extra);
}
function scanSlot(s:State,id:string){
    return s.absoluteSlot%4<2||s.overtime.includes(id)?s.absoluteSlot:Math.ceil(s.absoluteSlot/4)*4;
}
function quote(s:State,c:Content,j:Job,character:string,mode:Member['mode']):Scan{
    const h=j.handover,d=c.campaign!.handover;
    const hazards=d&&hazardsFor(c,j);
    if(j.status!=='pre-review'||h?.kind!=='legacy'||h.route!=='audit'||h.pendingDeepScan||!hazards||h.cleared>=hazards.length)
        throw Error('NO_SCAN');
    const a=s.actors.find(a=>a.id===character);
    if(!a)throw Error('UNKNOWN_ACTOR');
    const slot=scanSlot(s,character);
    if(slot+1>last(j))throw Error('SCAN_TOO_LATE');
    const free=availability(s,c,a,'assign',j.id);
    if(!free.legal)throw Error(free.reason!);
    if(!c.versions.find(v=>v.id===a.version)?.modes.includes(mode))throw Error('UNSUPPORTED_DEPLOYMENT');
    const p=s.campaign!,o=p.office!;
    const seats=j.team.some(m=>m.character===character)?o.reservations:planOffice(s,c,[{actor:character,zone:'work',job:j.id}]);
    const plan={...s,absoluteSlot:slot,campaign:{...p,office:{...o,reservations:seats}}};
    if(!challengeAllows(plan,c,a.version,mode))throw Error('CHALLENGE_TEAM');
    const station=stationDetail(plan,c,character,j.id,'worker',new Set([character]));
    const energy=workEnergyCost(slot,station.energyCost);
    if(a.energy<Math.max(10,energy))throw Error('TIRED');
    const price=estimateResources(plan,c,{...j,team:[{character,mode,role:'worker'}]}).members[0]!;
    const v=effectiveVersion(s,c,a,mode);
    const high=c.commissions.find(t=>t.id===j.template)?.highAssurance;
    const thorough=(high?rigor(v)===1:v.skills.reason>=8)||equipped(s,character)==='claude-code';
    const scan={character,mode,energy,slot,units:price.cost,rate:.1*station.electricity,
        count:thorough?hazards.length-h.cleared:1};
    checkScans(s,c,scan);
    return scan;
}
export function requestScan(s:State,c:Content,j:Job,cmd:Pick<Scan,'mode'|'character'>){
    const r=quote(s,c,j,cmd.character,cmd.mode);
    (j.handover as Inherited).pendingDeepScan=r;
}
function bill(s:State,c:Content,j:Job,h:Inherited,finish:number,cleared:number,energyBill=0){
    const hazards=hazardsFor(c,j);
    const bounty=bountyOf(hazards,cleared),unpaid=bounty-bountyOf(hazards,h.cleared);
    function at(noise:number){
        const quality=sealedGrade(h,noise);
        const result=settlement({...s,absoluteSlot:finish},c,{...j,status:'review',quality});
        return {quality,tier:result.tier,gross:result.gross,net:result.net,
            total:round(result.net+j.advance+bounty-energyBill),canRework:result.canRework};
    }
    const late=Math.max(0,finish-j.deadline);
    return {finish,late,discount:Math.min(100,late*10),bounty,unpaid,residual:cleared<hazards.length,
        energyBill,invalid:finish>last(j),low:at(-5),base:at(0),high:at(5)};
}
export function handoverCard(s:State,c:Content,j:Job){
    const h=j.handover!,d=c.campaign!.handover!,hazards=hazardsFor(c,j);
    const paid=s.resources.filter(row=>row.job===j.id);
    const cost={
        electricity:round(paid.reduce((n,r)=>n+r.electricity,0)),
        tokens:round(paid.reduce((n,r)=>n+r.units,0)),
        fee:s.ledger.some(l=>l.reason==='rewrite:'+j.id)?restartFee:0
    };
    if(h.kind==='rescue'){
        const cause=hotspotFor(c,j);
        return {kind:h.kind,cause:cause?{...cause}:null,bountyAt:3,
        bounty:cause?s.ledger.find(l=>l.reason==='hazard:'+j.id+':'+cause.id)?.amount??0:0,
        diagnosed:h.diagnosed,hotspot:h.diagnosed?h.hotspot:null,
        speedup:h.speedup,profile:Math.min(100,round(h.profile*400/j.work)),passed:h.passed,
        cost,originalCrew:[...h.originalCrew]};
    }
    const audit=h.route==='audit',residual=h.cleared<hazards.length;
    const halted=j.status==='pre-review',pending=h.pendingDeepScan;
    const choices=halted&&residual&&!pending?s.actors.flatMap(a=>
        c.versions.find(v=>v.id===a.version)!.modes.map(mode=>{
            const character=a.id,slot=scanSlot(s,character);
            // An evening commitment pays mood before quoting the current shift.
            // A next-morning quote can be too late even though this slot is legal.
            const extra=()=>{
                if(slot===s.absoluteSlot||weekendBan(s)||!availability(s,c,a,'overtime').legal)return null;
                const mood=s.absoluteSlot%4===3?20:10;
                const actors=s.actors.map(x=>x.id!==character?x:{...x,mood:Math.max(0,x.mood-mood)});
                const plan={...s,actors,overtime:[...s.overtime,character]};
                try{
                    const r=quote(plan,c,j,character,mode);
                    return {...r,mood,bill:bill(plan,c,j,h,r.slot+1,h.cleared+r.count,mode==='local'?round(r.rate*r.units):0)};
                }catch{return null;}
            };
            const overtime=extra();
            try{
                const r=quote(s,c,j,character,mode);
                return {...r,overtime,error:null,bill:bill(s,c,j,h,r.slot+1,h.cleared+r.count,mode==='local'?round(r.rate*r.units):0)};
            }catch(err){
                return {character,mode,slot,overtime,error:err instanceof Error?err.message:'NO_SCAN',bill:null};
            }
        })):[];
    return {kind:h.kind,baseline:h.legacyQualityBaseline,practice:!!h.practice,route:h.route??null,ratio:d.ratio,
        last:last(j),bountyPool:bountyOf(hazards,hazards.length),bounty:bountyOf(hazards,h.cleared),cost,fee:restartFee,
        canReset:j.status==='working'&&audit&&!h.cleared&&!h.frozen,
        details:audit&&h.informed?{cleared:h.cleared,total:hazards.length,points:h.detection,
            hazards:hazards.slice(h.cleared).map(r=>({...r}))}:null,
        warning:audit&&(h.informed||!!h.frozen)?residual:null,
        now:halted?bill(s,c,j,h,s.absoluteSlot,h.cleared):null,choices,
        pending:pending?{...pending,bill:bill(s,c,j,h,pending.slot+1,h.cleared+pending.count,
            pending.mode==='local'?round(pending.rate*pending.units):0)}:null};
}
