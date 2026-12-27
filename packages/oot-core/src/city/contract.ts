import type {Content,Job,State,Template} from '../model.js';
import type {ContractPhase,ContractTerms,TenderState} from './model.js';
import {phaseWork} from './windows.js';
import {deadlineAfterWorkSlots} from '../clock.js';
import {balance,liquidCash,round} from '../economy.js';
import {postedJob} from '../jobs.js';
import {definition,rules,requireCity as check} from './invariants.js';

const positive=(x:number)=>Number.isSafeInteger(x)&&x>0;
function checked(n:bigint){
    const value=Number(n);
    check(Number.isSafeInteger(value),'UNSAFE_AMOUNT');
    return value;
}
function ratio(n:bigint,d:bigint){
    check(d>0n&&n>=0n,'INVALID_CONTRACT');
    return checked((2n*n+d)/(2n*d));
}
// Tier, lateness and the retainer benefit share one final half-up rounding.
export function cityGrossCents(p:ContractPhase,tier:'excellent'|'good'|'pass'|'fail',late:number,crm:boolean){
    const percent={excellent:135n,good:115n,pass:100n,fail:0n}[tier];
    return ratio(BigInt(p.feeCents)*percent*BigInt(Math.max(0,10-late))*(crm?12n:10n),10000n);
}
export function pricePhase(rewardCents:number,templateCents:number,taken:number,total:number,price:number,scale:number){
    check([rewardCents,templateCents,taken,total,price,scale].every(positive)&&taken<=total,'INVALID_CONTRACT');
    const scope=BigInt(rewardCents)*BigInt(taken),base=scope*BigInt(scale);
    const units=BigInt(total)*1000n;
    const num=scope*BigInt(price),den=BigInt(templateCents)*units;
    let a=num,b=den;
    while(b)[a,b]=[b,a%b];
    return {originalRewardCents:rewardCents,shareNum:taken,shareDen:total,
        penaltyBaseCents:ratio(base,units),feeCents:ratio(base*BigInt(price),units*1000n),
        factorNum:checked(num/a),factorDen:checked(den/a)};
}
export const advanceOf=(phase:Pick<ContractPhase,'feeCents'>,rate:number)=>ratio(BigInt(phase.feeCents)*BigInt(rate),1000n);
export const reworkOf=(phase:ContractPhase)=>ratio(BigInt(phase.reworkBaseWP)*20n,100n)/100;
export const penaltyOf=(phase:Pick<ContractPhase,'penaltyBaseCents'>)=>ratio(BigInt(phase.penaltyBaseCents)*300n,1000n);
export const totalWP=(terms:ContractTerms)=>terms.phases.reduce((n,p)=>n+p.committedWP,0);
export function publicTerms(c:Content,t:TenderState){
    const bid=t.submitted!,notice=definition(c,t);
    const job=c.commissions.find(j=>j.id===t.templateId)!;
    const cents=Math.round(job.reward*100);
    return {termsVersion:1,tenderId:t.id,orgId:t.orgId,templateId:t.templateId,major:t.major,
        sourceKind:'public',pricePermille:bid.pricePermille,advancePermille:bid.advancePermille!,
        localOnly:notice.localOnly||t.demo?.style==='local',minTeamSize:notice.minTeamSize,extraWorkSlots:0,
        evidenceIds:[...bid.evidenceIds],riskFlags:[],
        phases:t.phaseWP.map(wp=>({
            workSlots:job.workSlots,frozenWorkWP:wp,extraWork:0,committedWP:wp,reworkBaseWP:wp,
            ...pricePhase(cents,cents,wp,wp,bid.pricePermille,rules(c).evaluation.rewardScalePermille)
        }))} satisfies ContractTerms;
}
export function effectiveTerms(j:Job,phase:number,c:Content){
    const terms=j.cityTerms;
    if(!terms){
        check(!j.id.startsWith('job:city:')&&!c.campaign?.city?.rules?.tenders.some(d=>d.templateId===j.template)&&
            !c.campaign?.city?.rules?.negotiation?.phases.some(d=>d.relay===j.template),'MISSING_CONTRACT');
        return null;
    }
    const p=terms.phases[phase],t=c.commissions.find(t=>t.id===j.template);
    check(t&&p&&terms.termsVersion===1&&terms.templateId===j.template&&terms.tenderId&&
        j.id==='job:'+terms.tenderId&&
        (c.campaign?.city?.rules?.negotiation&&terms.sourceKind==='public'?[200,300,400,500]:[300,500]).includes(terms.advancePermille)&&
        Number.isSafeInteger(terms.extraWorkSlots)&&terms.extraWorkSlots>=0&&terms.extraWorkSlots<=56&&
        positive(p.workSlots)&&p.workSlots<=56&&p.frozenWorkWP===p.shareNum&&
        Number.isSafeInteger(p.extraWork)&&p.extraWork>=0&&(phase===0||!p.extraWork)&&
        p.committedWP===p.frozenWorkWP+p.extraWork&&positive(p.committedWP)&&
        p.reworkBaseWP===p.committedWP,'INVALID_CONTRACT');
    const partial=terms.sourceKind==='subcontract'||terms.sourceKind==='rescue';
    check(partial?terms.sourceId&&terms.phases.length===1&&p.extraWork===0:
        (terms.sourceKind==='public'||terms.sourceKind==='direct')&&p.shareNum===p.shareDen,'INVALID_CONTRACT');
    const cents=Math.round(t.reward*100);
    const source=p.originalRewardCents??cents;
    check(partial||source===cents,'INVALID_CONTRACT');
    const expected=pricePhase(source,cents,p.shareNum,p.shareDen,terms.pricePermille,Math.round(balance(c).rewardScale*1000));
    check(expected.feeCents===p.feeCents&&expected.penaltyBaseCents===p.penaltyBaseCents&&positive(p.factorNum)&&
        positive(p.factorDen)&&BigInt(p.factorNum)*BigInt(expected.factorDen)===BigInt(p.factorDen)*BigInt(expected.factorNum),'INVALID_CONTRACT');
    return p;
}

export function incidentalWorkDelta(j:Pick<Job,'phase'|'cityTerms'>,base:number){
    if(!j.cityTerms)return base;
    const p=j.cityTerms.phases[j.phase];
    check(p&&positive(p.shareNum)&&positive(p.shareDen)&&p.shareNum<=p.shareDen,'INVALID_CONTRACT');
    return Math.sign(base)*ratio(BigInt(Math.round(Math.abs(base)*100))*BigInt(p.shareNum),BigInt(p.shareDen))/100;
}

export function applyPhaseTerms(j:Job,c:Content,start:number){
    const p=effectiveTerms(j,j.phase,c);
    if(!p)return;
    const count=p.workSlots+(j.phase===0?j.cityTerms!.extraWorkSlots:0);
    j.work=p.committedWP/100;
    j.progress=0;
    j.deadline=deadlineAfterWorkSlots(start,count);
    j.duration=count*2;
    j.rewardFactor=p.factorNum/p.factorDen;
}
export function canAccept(s:State,j:Job,t:Template){
    if(j.status!=='posted')return 'NOT_POSTED';
    if(j.clarifyingUntil>s.absoluteSlot)return 'STILL_CLARIFYING';
    const small=j.cityTerms?totalWP(j.cityTerms)<=4000:
        (t.workload+(t.requirements??[]).reduce((n,r)=>n+r.work,0))*(t.phases??1)<=40;
    return liquidCash(s)<0&&!small?'CRISIS_SMALL_ONLY':null;
}
export type Pay=(s:State,amount:number,reason:string)=>void;
import {startPhase} from '../studio.js';
export function activate(s:State,c:Content,j:Job,t:Template,pay:Pay){
    const error=canAccept(s,j,t);
    if(error)throw Error(error);
    j.status='accepted';
    j.resumeAt=s.absoluteSlot;
    if(t.requirements)j.work=t.workload+t.requirements.reduce((n,r)=>n+r.work,0);
    if(j.cityTerms){
        for(let i=0;i<j.cityTerms.phases.length;i++)effectiveTerms(j,i,c);
        applyPhaseTerms(j,c,s.absoluteSlot);
        j.advance=advanceOf(j.cityTerms.phases[0]!,j.cityTerms.advancePermille)/100;
    }else{
        effectiveTerms(j,0,c);
        j.deadline=deadlineAfterWorkSlots(s.absoluteSlot,j.handover?.kind==='legacy'?j.handover.workSlots:t.workSlots);
        j.duration=t.workSlots*2;
        j.advance=round(t.reward*(j.rewardFactor??1)*balance(c).rewardScale*(s.campaign?.software.includes('contract')?.5:.3));
    }
    startPhase(s,j);
    pay(s,j.advance,'advance:'+j.id);
}
export function sign(s:State,c:Content,t:TenderState,pay:Pay,preview=false){
    const terms=t.offer!.terms,template=c.commissions.find(item=>item.id===t.templateId);
    check(template&&terms.tenderId===t.id&&terms.orgId===t.orgId&&terms.sourceKind===t.kind&&
        terms.phases.length>0&&Number.isSafeInteger(totalWP(terms)),'INVALID_CONTRACT');
    if(terms.sourceKind==='public')
        check(terms.localOnly===(definition(c,t).localOnly||t.demo?.style==='local'),'INVALID_CONTRACT');
    check(!t.jobId&&!s.jobs.some(j=>j.id==='job:'+t.id||j.cityTerms?.tenderId===t.id||
        (terms.sourceId&&j.cityTerms?.sourceId===terms.sourceId)),'CONTRACT_EXISTS');
    if(terms.sourceKind!=='public'&&c.campaign?.city?.rules?.market){
        const source=terms.sourceId&&s.campaign!.city!.tenders[terms.sourceId];
        check(source&&source.orgId===t.orgId,'INVALID_CONTRACT');
        const family=definition(c,source).templateId;
        const relay=rules(c).negotiation?.phases.find(p=>p.id===family)?.relay;
        const direct=terms.sourceKind==='direct';
        check(t.templateId===(direct?family:relay??family)&&
            (terms.sourceKind==='direct'?source.kind!=='direct'&&source.status==='fulfilled'&&source.directIssued&&
            terms.phases.length===(template.phases??1):source.kind==='public'&&source.relayScheduled&&source.publicWinner===t.sourceStudio&&!!t.sourceStudio)&&
            terms.phases.length===t.phaseWP.length&&terms.phases.every((p,i)=>p.shareNum===t.phaseWP[i]&&
                (direct?phaseWork(template)===p.shareDen:source.phaseWP[terms.sourcePhase??0]===p.shareDen&&
                    (!relay||terms.sourcePhase!==undefined&&p.originalRewardCents===Math.round(c.commissions.find(x=>x.id===family)!.reward*100)))),
            'INVALID_CONTRACT');
    }
    const j=postedJob(template,'job:'+t.id,s.absoluteSlot);
    j.cityTerms={...terms,evidenceIds:[...terms.evidenceIds],riskFlags:[...terms.riskFlags],phases:terms.phases.map(p=>({...p}))};
    if(preview){
        const error=canAccept(s,j,template);
        if(error)throw Error(error);
        for(let i=0;i<terms.phases.length;i++)effectiveTerms(j,i,c);
        return j;
    }
    activate(s,c,j,template,pay);
    s.jobs.push(j);
    t.jobId=j.id;
    t.signedAt=s.absoluteSlot;
    t.status='signed';
    return j;
}


/** Shared by assignment, forecasts and each production slot. */
export function checkDeployment(j:Pick<Job,'cityTerms'>,team:Job['team']){
    if(j.cityTerms?.localOnly)check(team.every(m=>m.mode==='local'),'HARD_CONSTRAINT');
}
