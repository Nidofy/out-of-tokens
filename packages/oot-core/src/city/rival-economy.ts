import {publicPricing} from './negotiation.js';
import {studioOutcome,updateRest} from './client-state.js';
import type {Content,State,DomainEvent} from '../model.js';
import type {CityState,RivalProject,TenderState} from './model.js';
import {deadlineAfterWorkSlots} from '../clock.js';
import {ordered,definition,rules} from './invariants.js';
import {choose,evaluate,quality} from './rival-policy.js';
import type {RivalDecisionContext} from './rival-policy.js';
import {drawCity} from './rng.js';

const priority=(a:RivalProject,b:RivalProject)=>a.dueSlot-b.dueSlot||(a.sourceId<b.sourceId?-1:a.sourceId>b.sourceId?1:0);
function allocate(queue:RivalProject[],slot:number,cap:number){
    let left=cap;
    for(const p of queue){
        if(p.phaseStart>slot||p.dueSlot<=slot)continue;
        const take=Math.min(left,p.remainingWork);
        p.remainingWork-=take;
        left-=take;
    }
    return cap-left;
}
// Project all possible award times. Earlier work takes capacity once and only once.
function peak(queue:RivalProject[],slot:number,from:number,last:number,slots:number,capacity:number){
    let scheduledWP=0,heads=0,start=from;
    for(let award=from;award<=last;award++){
        const tasks=queue.map(q=>({...q})).sort(priority),end=deadlineAfterWorkSlots(award,slots);
        let used=0;
        for(let s=slot;s<award;s++)if(s%4<2)allocate(tasks,s,capacity);
        const locked=tasks.filter(q=>q.remainingWork>0&&q.dueSlot>award&&q.phaseStart<end)
            .reduce((n,q)=>n+q.reservedHeads,0);
        for(let s=award;s<end;s++)if(s%4<2)used+=allocate(tasks,s,capacity);
        if(used>scheduledWP){scheduledWP=used;start=award}
        heads=Math.max(heads,locked);
    }
    return {scheduledWP,start,heads};
}
export function context(c:Content,city:CityState,t:TenderState,id:string):RivalDecisionContext{
    const r=rules(c),def=definition(c,t),p=r.rivals.find(v=>v.id===id)!,studio=city.rivals[id]!;
    const job=c.commissions.find(v=>v.id===t.templateId)!;
    const reserved=ordered(city).filter(v=>v.id!==t.id&&!v.marketResolved)
        .flatMap(v=>v.sealedRivals.filter(b=>b.orgId===id).flatMap(b=>b.schedule));
    const window=peak([...studio.projects,...reserved],t.postedAt,t.closeSlot,
        t.closeSlot+r.cadence.hearingSlots+r.cadence.offerSlots,job.workSlots,studio.capacity);
    const prefix=r.market?t.templateId+':':'';
    const history=Object.fromEntries(Object.entries(studio.performance??{}).filter(([k])=>k.startsWith(prefix))
        .map(([a,h])=>[a.slice(prefix.length),{...h}]));
    return {
        self:{id,weights:[...c.campaign!.city!.organizations.find(o=>o.id===id)!.weights],
            cashCents:studio.cashCents,lockedCents:reserved.reduce((n,x)=>n+x.costCents,0),
            capacityWP:studio.capacity/100,costPerWP:p.costPerWP,canLocal:p.canLocal,heads:Math.max(0,p.heads-window.heads),
            specialty:p.specialty,baseQ:p.baseQ,proof:p.proof,proofStyle:p.proofStyle,lowBonus:p.lowBonus,performance:history},
        notice:{publicTag:def.tag,sample:def.sample,localOnly:def.localOnly,workWP:t.phaseWP[0]!,
            workSlots:job.workSlots,scheduledWP:window.scheduledWP,minTeamSize:def.minTeamSize,
            rank:def.major?r.evaluation.rank.major:r.evaluation.rank.ordinary,rewardCents:Math.round(job.reward*100),
            scale:r.evaluation.rewardScalePermille,prices:[...r.pricesPermille],maxPrice:def.maxPermille,
            low:publicPricing(c,t).low,streakBonus:r.evaluation.lowStreakBonus,loadCap:r.evaluation.loadCapPercent},
        market:{prices:city.market.publicOutcomes.filter(x=>x.priceBandPermille&&city.tenders[x.tenderId]?.templateId===t.templateId)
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
        const schedule=pass?[]:[{sourceId:t.id,phaseIndex:0,phaseStart:t.closeSlot,
            dueSlot:deadlineAfterWorkSlots(t.closeSlot,ctx.notice.workSlots),remainingWork:ctx.notice.workWP,
            reservedHeads:Math.min(p.heads,ctx.notice.minTeamSize),costCents:choice.costCents,feeCents:choice.feeCents,rescueIssued:false}];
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
        studio.projects.push({...winner.schedule[0]!,phaseStart:slot,dueSlot:deadlineAfterWorkSlots(slot,job.workSlots)});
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
        studio.projects=studio.projects.filter(p=>{
            if(p.remainingWork>0&&p.dueSlot>slot)return true;
            const done=p.remainingWork===0;
            if(done)studio.cashCents+=p.feeCents;
            if(frame)updateRest(frame.c,city,id);
            if(p.background)return false;
            if(frame)studioOutcome(frame.s,frame.c,frame.events,id,p);
            studio.reputation=Math.max(0,studio.reputation+(done?2:-4));
            studio.recentActions=[...studio.recentActions.slice(-1),done?'delivered':'failed'];
            const t=city.tenders[p.sourceId]!;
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
