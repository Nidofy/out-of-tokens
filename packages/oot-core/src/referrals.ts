import type {State, Job} from './model.js';
import type {Pay} from './city/contract.js';
import {round} from './economy.js';

// Sample the front roster before work, once per resolved period. Changes of
// roster count prospectively. Neither hiring at the bell nor imported history
// can make up a missing week. Money is aggregated in integer cents.
export interface Referrals {
    week:number; periods:number; personSlots:number; energy:number; mood:number;
    lateNight:boolean; ordinary:number; city:number; onTimeCents:number;
}
const terms={mood:85,energy:92,rate:.3,cap:4200} as const;
function current(s:State):Referrals|undefined{
    const p=s.campaign;
    if(!p?.career||!p.studio||!p.city||!p.duty)return;
    const week=Math.floor(s.absoluteSlot/28),current=p.studio.referrals;
    return current?.week===week?current:{week,periods:0,personSlots:0,energy:0,mood:0,lateNight:false,
        ordinary:0,city:0,onTimeCents:0};
}
function observe(s:State,w:Referrals){
    const front=s.campaign!.duty!.front;
    w.periods++;
    for(const a of s.actors)if(front.includes(a.id)){
        w.personSlots++;
        w.mood+=a.mood;
        w.energy+=a.energy;
    }
    if(s.absoluteSlot%4===3&&s.overtime.length)w.lateNight=true;
}
export function observeTeam(s:State){
    const w=current(s);
    if(!w)return;
    observe(s,w);
    s.campaign!.studio!.referrals=w;
}
export function onTimeDelivery(s:State,j:Job,gross:number,late:number){
    if(late||gross<=0)return;
    const w=current(s);
    if(!w)return;
    if(j.cityTerms)w.city++;else w.ordinary++;
    w.onTimeCents+=Math.round(gross*100);
    s.campaign!.studio!.referrals=w;
}
function quote(s:State,w:Referrals){
    const n=w.personSlots;
    const rested=n>0&&!w.lateNight&&w.energy>=terms.energy*n&&w.mood>=terms.mood*n;
    // Residents refer a shop after seeing it both serve the neighborhood
    // and collaborate in town. A tea gathering also opens a referral channel.
    const tea=(s.campaign!.lastTeaDay??0)>7*w.week;
    const linked=w.ordinary>0&&(w.city>0||tea);
    const eligible=w.periods===28&&rested&&linked;
    const amount=eligible?Math.min(terms.cap,Math.round(w.onTimeCents*terms.rate)/100):0;
    return {week:w.week,periods:w.periods,lateNight:w.lateNight,ordinary:w.ordinary,city:w.city,tea,
        mood:n?round(w.mood/n):null,energy:n?round(w.energy/n):null,base:w.onTimeCents/100,
        rested,linked,eligible,amount,terms:{...terms}};
}
export function referralView(s:State,includeCurrent=false){
    const w=current(s);
    if(!w)return null;
    const snapshot={...w};
    if(includeCurrent)observe(s,snapshot);
    return quote(s,snapshot);
}
export function closeReferrals(s:State,pay:Pay){
    const b=s.campaign?.studio,w=b?.referrals;
    if(!w||!b||s.absoluteSlot!==(w.week+1)*28)return;
    const report=quote(s,w);
    b.lastReferrals=report;
    delete b.referrals;
    if(report.amount)pay(s,report.amount,'referrals:'+w.week);
}
