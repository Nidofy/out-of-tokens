import {publicPricing} from './negotiation.js';
import {shareOverflow,studioOutcome,studioPenalty,updateRest} from './client-state.js';
import type {Content,State,DomainEvent} from '../model.js';
import type {CityState,TenderState} from './model.js';
import {allocate,peak,priority,windows} from './windows.js';
import {pendingTenders} from './tender-directory.js';
import {definition,rules} from './invariants.js';
import {choose,evaluate,quality} from './rival-policy.js';
import type {RivalDecisionContext} from './rival-policy.js';
import {drawCity} from './rng.js';

export function context(c:Content,city:CityState,t:TenderState,id:string):RivalDecisionContext{
    const r=rules(c),def=definition(c,t),p=r.rivals.find(v=>v.id===id)!,studio=city.rivals[id]!;
    const job=c.commissions.find(v=>v.id===t.templateId)!;
    const reserved=pendingTenders(city).filter(v=>v.id!==t.id&&!v.marketResolved)
        .flatMap(v=>v.sealedRivals.filter(b=>b.orgId===id).flatMap(b=>b.schedule));
    const window=peak([...studio.projects,...reserved],t.postedAt,t.closeSlot,
        t.closeSlot+r.cadence.hearingSlots+r.cadence.offerSlots,job,studio.capacity,t.phaseWP);
    // A peak crew conflict in one shift does not exhaust a multi-shift
    // bid. One rotating seat can cover the free shifts. The EDF load cap
    // and sealed cash constraints still apply to the full commitment.
    const rotating=c.campaign?.origins&&city.market.expanded&&
        2*window.scheduledWP<=job.workSlots*studio.capacity;
    const prefix=r.market?t.templateId+':':'';
    const history=Object.fromEntries(Object.entries(studio.performance??{}).filter(([k])=>k.startsWith(prefix))
        .map(([a,h])=>[a.slice(prefix.length),{...h}]));
    return {
        self:{id,weights:[...c.campaign!.city!.organizations.find(o=>o.id===id)!.weights],
            cashCents:studio.cashCents,lockedCents:reserved.reduce((n,x)=>n+x.costCents,0),
            capacityWP:studio.capacity/100,costPerWP:p.costPerWP,canLocal:p.canLocal,heads:Math.max(rotating?1:0,p.heads-window.heads),
            specialty:p.specialty,baseQ:p.baseQ,proof:p.proof,proofStyle:p.proofStyle,lowBonus:p.lowBonus,performance:history},
        notice:{publicTag:def.tag,sample:def.sample,localOnly:def.localOnly,workWP:t.phaseWP[0]!,
            workSlots:job.workSlots,scheduledWP:window.scheduledWP,
            ...(t.phaseWP.length>1?{phaseCount:t.phaseWP.length,firstScheduledWP:window.firstScheduledWP}:{}),minTeamSize:def.minTeamSize,
            rank:def.major?r.evaluation.rank.major:r.evaluation.rank.ordinary,rewardCents:Math.round(job.reward*100),
            scale:r.evaluation.rewardScalePermille,prices:[...r.pricesPermille],maxPrice:def.maxPermille,
            low:publicPricing(c,t).low,streakBonus:r.evaluation.lowStreakBonus,...(c.campaign?.origins&&city.market.expanded?{passDiscount:22}:{}),
            loadCap:r.evaluation.loadCapPercent+(c.campaign?.origins?35:0)},
        market:{prices:city.market.publicOutcomes.filter(x=>x.priceBandPermille&&city.tenders[x.tenderId]?.kind==='public'&&city.tenders[x.tenderId]?.templateId===t.templateId)
            .map(x=>x.priceBandPermille![0])}
    };
}
export function seal(c:Content,city:CityState,t:TenderState){
    const draw=()=>drawCity(city.rng,'rival');
    for(const id of Object.keys(city.rivals).sort()){
        if(city.market.expanded===false&&id!=='budget'&&id!=='boutique')continue;
        const ctx=context(c,city,t,id),p=ctx.self;
        const choice=choose(evaluate(ctx),draw);
        const pass=choice.action==='pass',q=pass?0:quality(p.baseQ,p.specialty,choice,draw);
        const job=c.commissions.find(x=>x.id===t.templateId)!;
        const n=t.phaseWP.length;
        const schedule=pass?[]:windows(job,t.closeSlot,n).map(w=>({...w,sourceId:t.id,
            remainingWork:t.phaseWP[w.phaseIndex]!,reservedHeads:Math.min(p.heads,ctx.notice.minTeamSize),
            costCents:choice.costCents/n,feeCents:choice.feeCents/n,rescueIssued:false}));
        t.sealedRivals.push({orgId:id,action:choice.action,pricePermille:choice.price,style:choice.style,
            evidenceIds:choice.proof?[definition(c,t).proof.id]:[],quality:q,heads:p.heads,schedule,
            slack:choice.slack,trust:city.rivals[id]!.trustByClient?.[t.orgId]??rules(c).rivals.find(v=>v.id===id)!.trust,costCents:choice.costCents,
            recentBreach:city.rivals[id]!.recentActions.slice(-2).includes('failed'),publicHistoryCutoff:t.postedAt});
    }
}
export function award(s:State,c:Content,t:TenderState,id?:string){
    if(t.marketResolved)return;
    t.marketResolved=true;
    const city=s.campaign!.city!;
    const winner=t.sealedRivals.find(b=>b.orgId===id);
    for(const b of t.sealedRivals){
        if(b.action==='pass')continue;
        const studio=city.rivals[b.orgId]!;
        // A first head-to-head bid establishes contact. Further trust
        // still requires delivery. Never re-grant it on subsequent bids.
        if(c.campaign?.origins&&t.submitted&&studio.relation===50)studio.relation+=5;
        const group=rules(c).market?t.templateId+':'+b.action:b.action;
        const h=((studio.performance??={})[group]??={wins:0,assessed:0});
        h.assessed++;if(b.orgId===id)h.wins++;
    }
    if(rules(c).market)city.market.expanded=true;
    if(!id)return;
    t.publicWinner=id;
    const slot=s.absoluteSlot,org=city.organizations[t.orgId]!;
    if(winner){
        const studio=city.rivals[id]!,job=c.commissions.find(v=>v.id===t.templateId)!;
        studio.cashCents-=winner.costCents;
        updateRest(c,city,id);
        for(const w of windows(job,slot,winner.schedule.length))studio.projects.push({...winner.schedule[w.phaseIndex]!,...w});
    }
    const price=winner?.pricePermille??t.submitted?.pricePermille??t.offer!.terms.pricePermille;
    const outcome={slot,tenderId:t.id,winnerOrgId:id,priceBandPermille:[price,price] as [number,number]};
    city.market.publicOutcomes.push(outcome);
    org.recentOutcomes.push({...outcome,priceBandPermille:[price,price]});
    if(org.recentOutcomes.length>8)org.recentOutcomes.shift();
}
export function runStudios(city:CityState,slot:number,frame?:{s:State;c:Content;events:DomainEvent[]}){
    for(const id of Object.keys(city.rivals).sort()){
        const studio=city.rivals[id]!;
        if((slot-1)%4<2)allocate(studio.projects.sort(priority),slot-1,studio.capacity);
        if(frame?.c.campaign?.origins&&(slot-1)%4<2&&studio.projects.length)
            shareOverflow(frame.s,frame.c,frame.events,id);
        const aborted=new Set<string>();
        studio.projects=studio.projects.filter(p=>{
            if(aborted.has(p.sourceId))return false;
            if(p.remainingWork>0&&p.dueSlot>slot)return true;
            const done=p.remainingWork===0;
            if(done)studio.cashCents+=p.feeCents;
            if(frame)updateRest(frame.c,city,id);
            if(p.background)return false;
            const t=city.tenders[p.sourceId]!;
            // A paid intermediate phase is not a second reputation or trust award.
            if(done&&p.phaseIndex<t.phaseWP.length-1)return false;
            if(!done)aborted.add(p.sourceId);
            if(frame)studioOutcome(frame.s,frame.c,frame.events,id,p);
            const penalty=!done&&frame?studioPenalty(frame.c,t,p,4):4;
            studio.reputation=Math.max(0,studio.reputation+(done?2:-penalty));
            studio.recentActions=[...studio.recentActions.slice(-1),done?'delivered':'failed'];
            for(const list of [city.market.publicOutcomes,city.organizations[t.orgId]!.recentOutcomes]){
                const entry=list.find(x=>x.tenderId===p.sourceId);
                if(entry){
                    entry.delivery=done?'on-time':'failed';
                    if(done)entry.style=t.sealedRivals.find(b=>b.orgId===id)!.style;
                }
            }
            return false;
        });
    }
}
