import type {Content,DomainEvent,State} from '../model.js';
import type {CityDirection,CityWeekReport} from './model.js';
import {ordered,definition} from './invariants.js';
import {restEligible} from './availability.js';

// Sample the same rest predicate as the real clock, before it clears overtime.
// No estimates or time spent before the studio entered the city.
export function observeRest(s:State,c:Content,worked:ReadonlySet<string>){
    const city=s.campaign?.city;
    if(!city||!c.campaign?.city?.rules?.life)return;
    const w=city.weekActivity??={restSlots:0,overtimeSlots:0,attended:[]};
    for(const [id,lock] of Object.entries(city.attendance??{}))
        if(lock.until>s.absoluteSlot&&!w.attended.includes(id))w.attended.push(id);
    w.overtimeSlots+=s.overtime.length;
    for(const a of s.actors)if(!s.overtime.includes(a.id)&&restEligible(s,a,worked))w.restSlots++;
}

// A half-open interval of game actions [start,end). Monetary fields are signed
// job cash flow in cents, including advances and refunds, never profit.
export function closeCityWeek(s:State,c:Content,events:DomainEvent[]){
    const city=s.campaign!.city!,life=c.campaign?.city?.rules?.life;
    const end=s.absoluteSlot,start=Math.max(city.unlockedAtSlot,end-28);
    if(!life||start>=end||!city.weekActivity)return;
    const inside=(u:number)=>start<=u&&u<end;
    const {restSlots,overtimeSlots,attended}=city.weekActivity;
    const w:CityWeekReport={start,end,restSlots,overtimeSlots,ordinaryCents:0,cityCents:0,
        ordinaryPhases:0,cityPhases:0,clients:0,onTime:0,directions:[],contributors:[]};
    const jobs=new Map(s.jobs.map(j=>[j.id,j])),clients=new Set<string>(),tags=new Set<CityDirection>();
    const crew=new Set(attended);
    for(const p of s.ledger){
        if(!inside(p.slot))continue;
        const [reason,...tail]=p.reason.split(':');
        if(!['advance','delivery','breach'].includes(reason!))continue;
        const j=jobs.get(tail.join(':'));
        if(!j)continue;
        const source=j.cityTerms?'cityCents':'ordinaryCents';
        w[source]+=Math.round(p.amount*100);
        if(reason!=='delivery')continue;
        if(j.cityTerms){
            clients.add(j.cityTerms.orgId);
            w.cityPhases++;
            if(j.cityTerms.sourceKind==='subcontract'&&j.cityTerms.localOnly)tags.add('open');
        }else w.ordinaryPhases++; // Ordinary client is an experience band, not an organization ID.
    }
    w.clients=clients.size;
    if(w.clients>=2)tags.add('service');
    if(w.ordinaryPhases&&w.restSlots&&!w.overtimeSlots)tags.add('warm');
    // A returning client can span several weeks and different crews.
    // Attribute this week's story only to someone who worked on that item this week.
    const contributors=new Map<string,string>();
    for(const row of s.resources)if(!row.automatic&&inside(row.slot)&&row.units>0){
        crew.add(row.character);
        if(!contributors.has(row.job))contributors.set(row.job,row.character);
    }
    for(const report of Object.values(city.intelligence))if(inside(report.observedAtSlot))crew.add(report.sourceActorId);
    const notes:NonNullable<CityWeekReport['story']>[]=[];
    for(const t of ordered(city)){
        const d=t.demo,partner=t.defense?.duoReply;
        if(partner&&inside(partner.slot)){
            crew.add(partner.actorId);
            notes.push({actorId:partner.actorId,key:partner.key,slot:partner.slot,tenderId:t.id});
        }
        if(!d||d.completedAt===undefined||!inside(d.completedAt)||!d.contributors.length)continue;
        const proof=definition(c,t).proof.id;
        if(!d.evidenceIds.includes(proof))continue;
        let key='';
        if(d.tier==='standard')tags.add('service');
        if(d.tier==='deep'&&d.style==='technical'){tags.add('tech');key='story-tech'}
        if(d.evidenceIds.includes('offline-run')&&life.lead.templates.includes(t.templateId)){tags.add('open');key='story-open'}
        if(proof==='storyboard'){tags.add('creative');key='story-creative'}
        const actorId=contributors.get(d.id);
        if(key&&actorId)notes.push({actorId,slot:d.completedAt,key,tenderId:t.id});
    }
    for(const e of city.receiptIndex??[]){
        if(!e.tenderId||!inside(e.slot))continue;
        const id=e.tenderId,t=city.tenders[id]!;
        if(e.kind==='CityDeliveryRecorded'&&e.jobId){
            const j=jobs.get(e.jobId)!;
            const kind=j.status==='breached'?'failed':e.slot<=j.deadline?'on-time':'late';
            w.highlight={slot:e.slot,tenderId:id,kind};
            if(kind==='on-time'){
                w.onTime++;
                const actor=contributors.get(j.id);
                if(actor)notes.push({actorId:actor,key:'story-return',slot:e.slot,tenderId:id});
            }
        }else if(e.kind==='ContractSigned')w.highlight={slot:e.slot,tenderId:id,kind:'signed'};
        else if(e.kind==='OfferDeclined'||e.kind==='OfferExpired'||e.kind==='BidWithdrawn')
            w.highlight={slot:e.slot,tenderId:id,kind:e.kind==='OfferDeclined'?'declined':e.kind==='OfferExpired'?'expired':'withdrawn'};
        else if(e.kind==='BidEvaluated'&&t.scoreReceipt?.scores.player)
            w.highlight={slot:e.slot,tenderId:id,kind:t.scoreReceipt.winnerOrgId==='player'?'selection':'lost'};
    }
    const story=notes.sort((a,b)=>b.slot-a.slot)[0];
    if(story)w.story=story;
    w.directions=life.directions.filter(d=>tags.has(d));
    w.contributors=[...crew].sort();
    city.lastWeek=w;
    delete city.weekActivity;
    events.push({type:'CityWeekRecorded',message:'week:'+start+':'+end});
}
