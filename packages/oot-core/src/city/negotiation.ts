import {contribution} from './partners.js';

import {scopeAsset,familyFor} from './assets.js';

import type {Content,State} from '../model.js';
import type {DemoTier,TenderState} from './model.js';
import {definition,rules,requireCity as check} from './invariants.js';
import {effectiveVersion} from '../campaign.js';

export function investmentTier(c:Content,id:DemoTier){
    const r=rules(c),tiers=r.negotiation?.tiers;
    const tier=tiers?.find(x=>x.id===id)??(!tiers&&r.demo.tier===id?{id,ratioPermille:r.demo.ratioPermille,quality:0}:null);
    check(tier,'CITY_LOCKED');
    return tier;
}
export function publicPricing(c:Content,t:TenderState){
    const d=definition(c,t),r=rules(c),alt=r.negotiation?.prices.low;
    const soft=t.publicRange??d.softPermille;
    const low=alt!==undefined&&soft[1]<=alt&&alt<=d.maxPermille&&r.pricesPermille.includes(alt)?alt:r.publicLowPermille;
    return {soft:[...soft] as [number,number],low,cap:d.maxPermille};
}

// Only the announced facts and completed demo decide which questions exist.
export function prompts(c:Content,t:TenderState){
    const d=definition(c,t),ids=[d.questionId];
    if(rules(c).negotiation&&t.major){
        if(d.localOnly||t.demo?.style==='local')ids.push('proof-offline');
        else if(d.proof.id==='dedup'||d.proof.id==='storyboard')ids.push('proof-source');
        if(t.publicTags.some(x=>x==='pressure-budget'||x==='pressure-deadline'))ids.push('terms-window');
    }
    return ids;
}
export function defenseOptions(c:Content,t:TenderState,s?:State){
    const r=rules(c),d=t.defense!;
    const q=r.negotiation?.questions.find(x=>x.id===d.promptId);
    if(!q){
        const ids:string[]=r.hearing.options.map(x=>x.id);
        const family=familyFor(c,t);
        if(d.round===1&&family&&s?.campaign?.city?.assets[family.id])ids.splice(1,0,'reuse-scope');
        return ids;
    }
    return [...q.options];
}
export function proved(t:TenderState,promptId=t.defense!.promptId){
    const d=t.defense!;
    return promptId==='proof-offline'?d.evidenceIds.includes('offline-run'):
        d.evidenceIds.some(id=>id==='storyboard'||id==='dedup');
}
// A receipt compares the answer with questions actually asked or available,
// never with an unreachable global cap or with missing evidence.
export function hearingCeiling(c:Content,t:TenderState){
    const r=rules(c),n=r.negotiation,d=t.defense;
    const scope=Math.max(...r.hearing.options.map(o=>o.scoreDelta));
    if(!n||!d)return scope;
    const extra=(d.prompts??[]).slice(1).reduce((sum,id)=>{
        const ids=n.questions.find(q=>q.id===id)?.options??[];
        return sum+Math.max(0,...n.effects.filter(e=>ids.includes(e.id)&&
            (e.id!=='show-proof'||proved(t,id))&&(e.id!=='retest'||!proved(t,id))).map(e=>e.delta));
    },0);
    return Math.min(6,scope+extra+(t.demo?.partners?r.life!.duoDelta:0));
}
export function speakerDetail(s:State,c:Content,t:TenderState,id:string,speaker?:string,lead?:string){
    if(!rules(c).negotiation)return;
    function knows(actor:string|undefined,key:'write'|'reason'|'media'){
        const a=s.actors.find(v=>v.id===actor);
        return !!a&&effectiveVersion(s,c,a).skills[key]>=8;
    }
    if(id==='quote-later'&&knows(speaker,'write'))return {actorId:speaker!,key:'visit-later'};
    if(id==='retest'&&knows(lead,'reason'))return {actorId:lead!,key:'explain-retest'};
    if(id==='show-proof'&&t.defense!.evidenceIds.includes('storyboard')){
        const actorId=[speaker,lead].find(a=>knows(a,'media')&&t.demo?.contributors.includes(a!));
        if(actorId)return {actorId,key:'show-frames'};
    }
}

// Changing a draft is pure. The command and its preview share the exact arithmetic.
export function defenseTerms(s:State,c:Content,t:TenderState,optionId:string,actors:readonly string[]){
    const r=rules(c),d=t.defense!,base=d.draftTerms;
    check(defenseOptions(c,t,s).includes(optionId),'INVALID_OPTION');
    const option=r.hearing.options.find(o=>o.id===optionId);
    const effect=r.negotiation?.effects.find(e=>e.id===optionId);
    const terms={...base,phases:base.phases.map(p=>({...p})),riskFlags:[...base.riskFlags]};
    const p=terms.phases[0]!;
    if(optionId==='reuse-scope'){
        terms.scopeAssetId=scopeAsset(s,c,t);
        p.extraWork+=Math.ceil(p.frozenWorkWP*r.life!.scopePermille/100000)*100;
        terms.riskFlags.push('scope');
    }else if(option?.id==='accept-scope'){
        p.extraWork+=Math.ceil(p.frozenWorkWP*option.extraPermille/100000)*100;
        terms.riskFlags.push('scope');
    }else if(effect){
        if(effect.id==='show-proof')check(proved(t),'EVIDENCE_REQUIRED');
        if(effect.id==='retest'){
            check(!proved(t),'ALREADY_VERIFIED');
            p.extraWork+=effect.wp!*100;
            terms.riskFlags.push('retest');
        }
        if(effect.advance){
            const next=terms.advancePermille+effect.advance;
            check(next===200||next===300||next===400||next===500,'ADVANCE_LIMIT');
            terms.advancePermille=next;
            terms.extraWorkSlots+=effect.slots??0;
        }
    }
    p.committedWP=p.reworkBaseWP=p.frozenWorkWP+p.extraWork;
    const duo=contribution(t,optionId,actors);
    const baseDelta=option?.scoreDelta??effect?.delta??r.life!.scopeDelta;
    const next=Math.max(-6,Math.min(6,d.delta+baseDelta+(duo?r.life!.duoDelta:0)));
    return {terms,delta:next-d.delta,duo};
}

export const priceScore=(bid:number,ideal:number)=>Math.max(0,100-Math.round(Math.abs(bid-ideal)/4));
