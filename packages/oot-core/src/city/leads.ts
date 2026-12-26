import type {Content,DomainEvent,State} from '../model.js';
import type {CityCommand,CityState} from './model.js';
import {ordered,record,requireCity as check} from './invariants.js';
import {actorScene} from '../campaign.js';
import {availability,lastProductionSlot} from './availability.js';

// A lead points at the public posting. It never reserves attendance, runs a
// scout, consumes a draw, or simulates a visit in the player's absence.
export function currentLead(city:CityState,slot:number){
    const lead=city.lead;
    if(!lead||slot>=lead.expiresAt||city.tenders[lead.tenderId]?.status!=='open')return;
    if(lead.status==='new'||lead.status==='kept')return lead;
}
export function shareLead(s:State,c:Content,events:DomainEvent[]){
    const city=s.campaign?.city,spec=c.campaign?.city?.rules?.life?.lead,u=s.absoluteSlot;
    if(!city||!spec||s.pending||u%4!==2||currentLead(city,u))return;
    if(city.lead&&Math.floor(city.lead.postedAt/28)===Math.floor(u/28))return;
    const actor=s.actors.find(a=>a.id===spec.actor);
    if(!actor||actorScene(s,actor)==='expedition'||actor.energy<spec.minEnergy||!availability(s,c,actor,'team').legal)return;
    const t=ordered(city).find(t=>t.kind==='public'&&t.status==='open'&&t.id!==city.lead?.tenderId&&
        (lastProductionSlot(t.closeSlot)??-1)>u&&spec.templates.includes(t.templateId)&&
        !Object.values(city.deployments).some(d=>d.tenderId===t.id));
    if(!t)return;
    city.lead={id:'lead:'+t.id,version:1,tenderId:t.id,actorId:actor.id,actorVersion:actor.version,
        postedAt:u,expiresAt:t.closeSlot,status:'new'};
    record(s,events,'LeadShared',t);
}
export function respondLead(s:State,cmd:Extract<CityCommand,{action:'respond-lead'}>,events:DomainEvent[]){
    const city=s.campaign!.city!,lead=city.lead;
    check(lead&&lead.id===cmd.leadId,'UNKNOWN_LEAD');
    check(lead.version===cmd.expectedVersion,'STALE_LEAD');
    check(currentLead(city,s.absoluteSlot)&&lead.status==='new','LEAD_CLOSED');
    lead.status=cmd.choice==='inspect'?'inspected':cmd.choice==='keep'?'kept':'rested';
    lead.version++;
    record(s,events,{inspect:'LeadInspected',keep:'LeadKept',rest:'LeadRested'}[cmd.choice],city.tenders[lead.tenderId]!);
}
