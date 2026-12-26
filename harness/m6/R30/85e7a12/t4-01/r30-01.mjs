import assert from 'node:assert/strict';
import {loadNegotiationContent} from '../../../../../packages/oot-content/dist/index.js';
import {createInitialState,dispatchCommand,enterCity,planCity} from '../../../../../packages/oot-core/dist/index.js';
for(const i of [3])for(const u of [139]){
 const c=loadNegotiationContent(); c.events=[];const r=c.campaign.city.rules;[r.tenders[i],r.tenders[5]]=[r.tenders[5],r.tenders[i]];
 let s=createInitialState(c,41);s.absoluteSlot=u;s.campaign.chapter=2;s.cash=60000;s.debtPaid=true;enterCity(s,c,[]);
 const city=()=>s.campaign.city;
 const notices=()=>Object.values(city().tenders);
 const send=(cmd,allowError=false)=>{const next=dispatchCommand(s,cmd,c);if(!allowError)assert.equal(next.error,null,JSON.stringify(cmd)+' -> '+next.error);s=next.state;return next.error;};
 const until=n=>{while(s.absoluteSlot<n)send({type:'advance'})};
 for(let w=0;w<=3;w++){
  until(u+w*28);
  const source=notices().find(t=>t.postedAt===s.absoluteSlot&&t.kind==='public');
  if(source.templateId!=='launch-brief')continue;
  const t=()=>city().tenders[source.id];
  const tx=(action,args={})=>send({type:'city',tenderId:source.id,expectedVersion:t().version,action,...args});
  const start=s.absoluteSlot;const trend=city().market.currentTrend[0];const price=trend==='savings'?850:900;
  tx('start-demo',{style:'local',tier:'deep',team:[{character:'qwen',role:'worker',mode:'local'}]});
  until(start+10);tx('submit-bid',{pricePermille:price});until(start+12);while(s.absoluteSlot%4>=2)send({type:'advance'});
  for(const optionId of ['accept-scope','show-proof','keep-terms']){
   if(t().status!=='hearing')break;
   tx('defend-round',{round:t().defense.round,speakerId:'qwen',optionId});
  }
  console.log({u,i,start,trend,price,id:t().id,trust:t().trustAtPost,answers:t().defense.answers,score:t().scoreReceipt.scores.player,winner:t().scoreReceipt.winnerOrgId});
  if(t().status!=='offered')continue;
  tx('confirm-contract');
  do{send({type:'advance'})}while(s.absoluteSlot%4>=2);
  const assigned=s.absoluteSlot;
  const saved=structuredClone(s);const err=send({type:'assign',job:t().jobId,team:[{character:'qwen',role:'worker',mode:'cloud'}]},true);
  until(assigned+1);
  console.log('cloud',assigned,t().offer.terms.localOnly,err,s.resources.filter(x=>x.job===t().jobId).map(x=>[x.slot,x.mode,x.units]));
  s=saved;send({type:'assign',job:t().jobId,team:[{character:'qwen',role:'worker',mode:'local'}]});const change=send({type:'assign',job:t().jobId,team:[{character:'qwen',role:'worker',mode:'cloud'}]},true);console.log('switch to cloud',change);
 }
}
