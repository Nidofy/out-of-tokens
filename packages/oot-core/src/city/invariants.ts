import type {Content,DomainEvent,State} from '../model.js';
import type {CityState,TenderState} from './model.js';

export function requireCity(value:unknown,message:string):asserts value {
    if(!value)throw Error(message);
}
export function rules(c:Content){
    const data=c.campaign?.city?.rules;
    requireCity(data,'CITY_LOCKED');
    return data;
}
export function definition(c:Content,t:TenderState){
    const r=rules(c),id=r.negotiation?.phases.find(x=>x.relay===t.templateId)?.id??t.templateId;
    const entry=r.tenders.find(x=>x.templateId===id);
    requireCity(entry,'UNKNOWN_TENDER');
    return entry;
}
export const ordered=(city:CityState)=>Object.keys(city.tenders).sort().map(id=>city.tenders[id]!);

export function record(s:State,events:DomainEvent[],kind:string,t:TenderState,amount?:number){
    const city=s.campaign!.city!;
    const eventId=[t.id,t.version,kind,s.absoluteSlot].join(':');
    const item={eventId,kind,slot:s.absoluteSlot,tenderId:t.id,...(t.jobId?{jobId:t.jobId}:{}),
        ...(amount!==undefined?{amount}:{})};
    if(['ContractSigned','OfferExpired','OfferDeclined','BidWithdrawn','CityDeliveryRecorded'].includes(kind)||
        (kind==='BidEvaluated'&&t.scoreReceipt?.scores.player))
        (city.receiptIndex??=[]).push({...item});
    city.history.push(item);
    if(city.history.length>28)city.history.shift();
    events.push({type:kind,message:eventId});
}
