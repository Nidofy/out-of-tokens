import type {Content,DomainEvent,State,Version} from '../model.js';
import type {TenderState} from './model.js';
import {effectiveVersion,owns} from '../campaign.js';
import {definition,record,rules} from './invariants.js';

// Called on a positive, debited contribution before the actor's version can change.
export function noteProof(c:Content,t:TenderState,v:Version){
    if(!c.campaign?.city?.rules)return;
    const d=t.demo!;
    if(definition(c,t).proof.anyOf.some(x=>x.when==='contributor'&&(!x.style||x.style===d.style)&&
        Object.entries(x.skills).every(([k,min])=>v.skills[k as keyof typeof v.skills]>=min)))d.proofMatched=true;
}
export function finishProof(s:State,c:Content,t:TenderState){
    const d=t.demo!,proof=definition(c,t).proof;
    if(c.campaign?.city?.rules?.negotiation&&d.contributors.length&&d.team.every(m=>m.mode==='local'))
        d.evidenceIds.push('offline-run');
    const research=proof.anyOf.find(x=>x.when==='research'&&x.styles.includes(d.style));
    if(d.contributors.length&&research?.when==='research'&&owns(s,research.softwareId))d.evidenceIds.push(research.sample);
    if(d.contributors.length&&(d.proofMatched||(research?.when==='research'&&owns(s,research.softwareId))))
        d.evidenceIds.push(proof.id);
}
export function deliverReports(s:State,c:Content,events:DomainEvent[]){
    const city=s.campaign!.city!,scout=rules(c).scout;
    for(const id of Object.keys(city.deployments).sort()){
        const trip=city.deployments[id]!;
        if(trip.status!=='active'||trip.until>s.absoluteSlot)continue;
        const t=city.tenders[trip.tenderId]!;
        const actor=s.actors.find(a=>a.id===trip.actor)!;
        const {reason,recall,write,create}=effectiveVersion(s,c,actor).skills;
        const visit=trip.focus==='coffee-chat',research=trip.focus==='market-research';
        const clear=(visit?write:research?Math.max(recall,create):Math.max(reason,recall))>=scout.verifiedAt;
        const intel:import('./model.js').IntelReport['payload']={tags:[],constraints:[...t.hardLines],riskKeys:[]};
        if(visit){
            const [low,high]=t.publicRange??definition(c,t).softPermille;
            const radius=clear?30:80,ideal=t.preferences.idealPricePermille;
            const job=c.commissions.find(x=>x.id===t.templateId)!;
            const cents=(p:number)=>Math.round(job.reward*100*rules(c).evaluation.rewardScalePermille*p/1000000);
            intel.budgetCents=[cents(Math.max(low,ideal-radius)),cents(Math.min(high,ideal+radius))];
        }else if(research){
            for(const id of Object.keys(city.rivals).sort()){
                if(city.market.expanded===false&&id!=='budget'&&id!=='boutique')continue;
                intel.tags.push(id,city.rivals[id]!.publicLoad??'unpublished');
                const last=city.market.publicOutcomes.filter(x=>x.winnerOrgId===id&&x.delivery).at(-1);
                if(clear&&last)intel.tags.push(last.delivery!);
            }
        }else{
            intel.tags.push(t.preferences.primary);
            intel.riskKeys.push(t.templateId+'.risk');
        }
        trip.status='completed';
        city.intelligence[id]={id,orgId:t.orgId,tenderId:t.id,sourceActorId:actor.id,kind:trip.focus,
            observedAtSlot:s.absoluteSlot,expiresAtSlot:Math.min(t.closeSlot,s.absoluteSlot+scout.validSlots),
            confidencePermille:clear?1000:600,evidenceId:visit||research?trip.focus:definition(c,t).proof.id,payload:intel};
        t.version++;
        record(s,events,'IntelReported',t);
    }
}
