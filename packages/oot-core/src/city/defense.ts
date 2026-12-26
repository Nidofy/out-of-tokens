import {grantAsset} from './assets.js';

import type {Content,DomainEvent,State} from '../model.js';
import type {ContractTerms,TenderState} from './model.js';
import {liquidCash} from '../economy.js';
import {reserveAttendance} from './availability.js';
import {definition,record,rules,requireCity as check} from './invariants.js';
import {defenseTerms,prompts,publicPricing,priceScore} from './negotiation.js';
import {publicTerms,totalWP} from './contract.js';
import {award} from './rival-economy.js';

export function slack(t:TenderState,terms:ContractTerms){
    const p=terms.phases[0]!,ref=t.submitted?.ref??0;
    return ref>0?p.workSlots+terms.extraWorkSlots-Math.ceil(p.committedWP/ref):-1;
}
export function startHearing(s:State,c:Content,t:TenderState,events:DomainEvent[]){
    const r=rules(c),ids=prompts(c,t);
    t.status='hearing';
    t.defense={round:1,maxRounds:ids.length,promptId:ids[0]!,...(r.negotiation?{prompts:ids}:{}),
        evidenceIds:[...t.submitted!.evidenceIds],answers:[],delta:0,
        draftTerms:publicTerms(c,t),until:s.absoluteSlot+r.cadence.hearingSlots};
    s.campaign!.city!.market.hearings++;
    record(s,events,'HearingOpened',t);
}
function score(c:Content,t:TenderState,style:string,evidence:string[],bid:number,q:number,trust:number,
    heads:number,buffer:number,breach:boolean,delta:number){
    const def=definition(c,t),prefs=t.preferences;
    const weights=c.campaign!.city!.organizations.find(o=>o.id===t.orgId)!.weights;
    const fit=50+(style===prefs.primary?25:style===prefs.secondary?10:0)+15*Number(evidence.includes(def.proof.id));
    const credibility=100-20*Number(buffer<1)-15*Number(bid<publicPricing(c,t).low)
        -20*Number(breach)-20*Number(heads<def.minTeamSize);
    const clamp=(n:number)=>Math.max(0,Math.min(100,n));
    const raw=[Math.round(q),fit,priceScore(bid,prefs.idealPricePermille),trust,credibility].map(clamp);
    return [...raw,delta,clamp(Math.round(raw.reduce((n,v,i)=>n+v*weights[i]!,0)/100)+delta)];
}
export function ranking(c:Content,scores:Record<string,number[]>){
    return Object.keys(scores).filter(id=>scores[id]![6]!>=rules(c).evaluation.cutoff)
        .sort((a,b)=>{
            for(const k of [6,1,4,0]){
                const d=scores[b]![k]!-scores[a]![k]!;
                if(d)return d;
            }
            return a<b?-1:a>b?1:0;
        });
}
export function settleBids(s:State,c:Content,t:TenderState,events:DomainEvent[]){
    check(!t.scoreReceipt&&!t.marketResolved,'BID_CLOSED');
    const scores:Record<string,number[]>={};
    for(const b of t.sealedRivals)if(b.action!=='pass')
        scores[b.orgId]=score(c,t,b.style,b.evidenceIds,b.pricePermille,b.quality,b.trust!,b.heads,
            b.slack!,!!b.recentBreach,rules(c).evaluation.rivalDefense);
    if(t.status==='hearing'){
        const b=t.submitted!,d=t.defense!;
        scores.player=score(c,t,t.demo!.style,b.evidenceIds,b.pricePermille,b.quality,b.trust!,b.heads!,
            slack(t,d.draftTerms),!!b.recentBreach,d.delta);
    }
    const winner=ranking(c,scores)[0];
    t.scoreReceipt={winnerOrgId:winner??'',scores};
    if(winner==='player'){
        if(rules(c).market)s.campaign!.city!.market.expanded=true;
        t.status='offered';
        const b=t.defense!.draftTerms;
        t.offer={terms:{...b,evidenceIds:[...b.evidenceIds],riskFlags:[...b.riskFlags],phases:b.phases.map(p=>({...p}))},
            offerUntil:s.absoluteSlot+rules(c).cadence.offerSlots};
    }else{
        if(t.status==='hearing')t.status='lost';
        award(s,c,t,winner);
    }
    record(s,events,'BidEvaluated',t);
    if(t.status==='lost')grantAsset(s,c,t,events);
}
export function passOffer(s:State,c:Content,t:TenderState,events:DomainEvent[],expired:boolean){
    t.status=expired?'expired':'declined';
    award(s,c,t,t.scoreReceipt?ranking(c,t.scoreReceipt.scores).find(id=>id!=='player'):undefined);
    record(s,events,expired?'OfferExpired':'OfferDeclined',t);
}
export function answer(s:State,c:Content,t:TenderState,option:string,actors:string[],events:DomainEvent[],preview=false){
    const d=t.defense!;
    const {terms,delta,duo}=defenseTerms(s,c,t,option,actors);
    if(option==='written')check(!actors.length,'INVALID_TEAM');
    else{
        check(actors.length,'SPEAKER_REQUIRED');
        if(totalWP(terms)>totalWP(d.draftTerms)&&totalWP(terms)>4000)check(liquidCash(s)>=0,'CRISIS_SMALL_ONLY');
        const previous=s.campaign!.city!.attendance?.[actors[0]!];
        reserveAttendance(s,c,'defense',t.id,actors);
        if(rules(c).negotiation&&(!previous||previous.until<=s.absoluteSlot))d.attendeeSlots=(d.attendeeSlots??0)+actors.length;
        d.speakerId=actors[0]!;
        if(actors[1])d.leadId=actors[1];else delete d.leadId;
    }
    if(preview)return;
    if(duo){
        d.duoReply={...duo,slot:s.absoluteSlot};
        record(s,events,'PartnerEvidence',t);
    }
    d.draftTerms=terms;
    d.delta=Math.max(-6,Math.min(6,d.delta+delta));
    d.answers.push(option);
    if(option==='quote-later')t.followUp='quote-later';
    record(s,events,'DefenseAnswered',t);
    if(option!=='written'&&d.round<d.maxRounds){
        d.promptId=d.prompts![d.round++]!;
    }else settleBids(s,c,t,events);
}
