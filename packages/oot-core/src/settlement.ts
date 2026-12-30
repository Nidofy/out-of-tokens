import {cityGrossCents,effectiveTerms,penaltyOf} from './city/contract.js';
import type {Content,Job,State} from './model.js';
import {premium,rescueAward} from './handover.js';
import {balance} from './economy.js';
import {owns} from './campaign.js';
const round=(n:number)=>Math.round(n*100)/100;
// Contract income feeds referrals and its own ledger row. The public
// settlement also quotes the separate payment due at the same stamp.
export function settlement(s:State,c:Content,j:Job){
 const terms=contractSettlement(s,c,j);
 const bonus=terms.tier!=='fail'&&j.handover?.kind==='rescue'?rescueAward(s,c,j):0;
 if(!bonus)return terms;
 return {...terms,rescueBounty:bonus,contractGross:terms.gross,contractNet:terms.net,
     net:round(terms.net+bonus),gross:round(terms.gross+bonus)};
}
export function contractSettlement(s:State,c:Content,j:Job){
 const t=c.commissions.find(t=>t.id===j.template)!;
 const lines=t.qualityLines??[60,75,90];
 const tier:'excellent'|'good'|'pass'|'fail'=j.handover?.kind==='rescue'&&j.handover.speedup<1.8?'fail':j.quality>=lines[2]!?'excellent':j.quality>=lines[1]!?'good':j.quality>=lines[0]!?'pass':'fail';
 const rating=tier==='excellent'?1.35:tier==='good'?1.15:tier==='pass'?1:0;
 const late=Math.max(0,(j.closedSlot??s.absoluteSlot)-j.deadline),lateFactor=Math.max(0,1-late*.1);
 const extra=premium(j,tier,late),multiplier=round(rating+extra);
 const p=effectiveTerms(j,j.status==='delivered'?j.phase-1:j.phase,c);
 const crm=owns(s,'crm')&&t.delivery==='retainer';
 const contract=p?cityGrossCents(p,'pass',0,crm)/100:t.reward*(j.rewardFactor??1)*balance(c).rewardScale*(crm?1.2:1);
 const grossCents=p?cityGrossCents(p,tier,late,crm):0;
 const gross=p?grossCents/100:round(contract*multiplier*lateFactor);
 const penalty=p?penaltyOf(p)/100:round(t.reward*balance(c).rewardScale*(j.handover?.kind==='legacy'&&j.handover.practice ? .1 : .3));
 const net=p?((tier==='fail'?-penaltyOf(p):grossCents)-Math.round(j.advance*100))/100:
     tier==='fail'?round(-j.advance-penalty):round(gross-j.advance);
 const canRework=j.status==='review'&&tier==='fail'&&!j.reworked&&s.absoluteSlot<=j.deadline;
 return {tier,multiplier,...(j.handover?{rating,extra}:{}),late,lateFactor,contract:p?contract:round(contract),gross,advance:j.advance,net,penalty,canRework,
  canDeliver:j.status==='review'&&!canRework,reputation:tier==='excellent'?4:tier==='good'?2:tier==='pass'?1:-8};
}
