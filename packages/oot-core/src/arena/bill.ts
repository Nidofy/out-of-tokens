import type {Content,State} from '../model.js';
import {balance,liquidCash} from '../economy.js';
import {availableCompute} from '../m7-life.js';
import {availability} from '../city/availability.js';
import {equipped} from '../studio.js';
import {effectiveVersion} from '../campaign.js';
import {onDuty} from '../staff.js';
import type {Bill,Fee,Rider} from './types.js';
const round=(n:number)=>Math.round(n*100)/100;

// Same fixed charges and rounding order as the clock. Do not count future
// deliveries, plugin grants or optional spending as money already in hand.
export function mondayCash(s:State,c:Content){
    const b=balance(c);
    const slot=28*(Math.floor(s.absoluteSlot/28)+1);
    const subscription=[0,120,420][s.campaign?.subscription??0]!;
    const weekly=round(b.weekly+s.electricity+subscription);
    const interest=round(s.loan*b.interest);
    const debt=!s.debtPaid&&slot>=b.debtSlot?b.debt:0;
    // The old-debt gate and crisis checks treat both principal and open
    // advances as liabilities. A loan must never make a costly tier legal.
    const liquid=liquidCash(s);
    const advances=round(s.cash-s.loan-liquid);
    return {slot,subscription,weekly,interest,debt,liquid,principal:s.loan,advances,
        net:round(liquid-weekly-interest-debt)};
}
export function feeBill(s:State,c:Content,fee:Fee,ticket:boolean):Bill {
    const local=fee.id==='local'?fee.tokens:0;
    const cloud=fee.tokens-local;
    const quota=Math.min(s.quota,cloud),purchased=round(cloud-quota);
    const electricity=round(local*.1);
    const cost=round(electricity+fee.cash);
    const monday=round(mondayCash(s,c).net-cost);
    const blocked=fee.id!=='quick'&&(monday<0||fee.cash>s.cash)?'cash':fee.id==='ticket'&&!ticket?'ticket':
        purchased>s.purchased?'cloud':local>availableCompute(s)?'local':null;
    return {...fee,cost,quota,purchased,local,electricity,monday,blocked};
}
export const leads=(s:State,id:string,reason:number)=>reason>=8||s.jobs.some(j=>
    ['working','pre-review','hotspot','waiting','review'].includes(j.status)&&
    j.team.some(m=>m.character===id&&m.role==='planner'));
export function players(s:State,c:Content):Rider[]{
    return s.actors.filter(a=>onDuty(s,a.id)).map(a=>{
        // A daytime assignment keeps its desk and roster lock. At dusk only
        // actual attendance, overtime, study, travel or a scan blocks play.
        const check=availability(s,c,a,'life');
        const activity=s.campaign?.evening;
        const owner=activity?.slot===s.absoluteSlot?activity.uses[a.id]:null;
        const trip=s.campaign?.finale?.expeditions.some(t=>t.actor===a.id&&t.until>s.absoluteSlot);
        return {id:a.id,energy:a.energy,kit:equipped(s,a.id)??null,
            planner:leads(s,a.id,effectiveVersion(s,c,a).skills.reason),busy:trip?'expedition':check.legal?null:check.reason,
            owner:trip?'expedition':owner??check.owner??null};
    });
}
