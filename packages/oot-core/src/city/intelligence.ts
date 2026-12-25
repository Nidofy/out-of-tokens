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
    const research=proof.anyOf.find(x=>x.when==='research'&&x.styles.includes(d.style));
    if(research?.when==='research')d.evidenceIds.push(research.sample);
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
        const {reason,recall}=effectiveVersion(s,c,actor).skills;
        const clear=Math.max(reason,recall)>=scout.verifiedAt;
        trip.status='completed';
        city.intelligence[id]={id,orgId:t.orgId,tenderId:t.id,sourceActorId:actor.id,kind:trip.focus,
            observedAtSlot:s.absoluteSlot,expiresAtSlot:Math.min(t.closeSlot,s.absoluteSlot+scout.validSlots),
            confidencePermille:clear?1000:600,evidenceId:definition(c,t).proof.id,
            payload:{tags:[t.preferences.primary],constraints:[...t.hardLines],riskKeys:[t.templateId+'.risk']}};
        t.version++;
        record(s,events,'IntelReported',t);
    }
}
