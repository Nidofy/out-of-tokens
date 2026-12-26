import assert from 'node:assert/strict';
import {game,team,kit} from './game.mjs';
import {projectCity} from '../../../../../packages/oot-platform/dist/experience-projection.js';
const args={index:0,seed:5,sw:true,assetCount:1,duo:true};
const both={speakerId:'qwen',leadId:'bluewhale'};
const draft={style:'technical',tier:'deep',team:team('bluewhale','qwen')};
function inspect(g){
 const {s,c,city,t}=g;
 const id={contract:1,contentVersion:c.version,lineageId:'audit',revision:1};
 const value=projectCity(s(),c,id),json =JSON.stringify(value);
 assert.doesNotMatch(json,/sealedRivals|idealPermille|rng|clarifyRng|scoreReceipt|privatePreference|weekActivity/);
 return value;
}
function detach(g,kind,options,edit){
 const {s,c,plan}=g;
 const raw=JSON.stringify([s(),c]);
 for(let n=0;n<100;n++){
   const p=kind?plan(kind,options):null;
   const v=inspect(g);
   if(kind)assert.equal(p.error,undefined);
   edit(p,v);
 }
 assert.equal(JSON.stringify([s(),c])===raw,true);
}
{
 const g=game(args),{s,t,act,until,city,plan,bid,answer,key,send}=g;
 const start={...draft,assetId:kit};
 detach(g,'demo',start,(p,v)=>{assert.equal(p.savedWP,2);assert.equal(p.targetWP,10);v.assets[0].sources.push('new');v.tenders[0].asset.remaining=1e6;p.shortages.push(null)});
 act('start-demo',start);s().localCapacity=0;until(129);assert.equal(city().assets[kit].remaining,1);
 s().localCapacity=120;until(137);assert.equal(city().assets[kit].remaining,0);
 act('submit-bid',{pricePermille:1000});until(140);
 assert.equal(city().history.filter(e=>e.kind==='AssetUsed').length,1);
 console.log('demo',t().demo.assetUsedAt,t().demo.partners,city().assets[kit]);
 answer(1,'reuse-scope',both,'ASSET_ALREADY_USED');
 assert.equal(city().assets[kit].remaining,0);
}
{
 const g=game(args),{s,t,act,until,city,plan,bid,answer,key,send}=g;
 bid(draft);
 const first={round:1,optionId:'reuse-scope',...both};
 detach(g,'defense',first,(p,v)=>{
   assert.equal(p.terms.totalWP,42);assert.equal(p.terms.scoreDelta,3);
   assert.equal(p.terms.duo.actorId,'bluewhale');
   p.terms.duo.version='bad';v.tenders.find(a=>a.tenderId===t().id).partners.actors[0].version='bad';
   v.lastWeek.contributors.push('bad');v.lastWeek.story.key='bad';
 });
 const before=s();
 act('defend-round',first);answer(2,'show-proof',both);
 assert.equal(city().history.filter(e=>e.kind==='PartnerEvidence').length,1);
 assert.equal(t().defense.attendeeSlots,2);assert.equal(city().assets[kit].remaining,1);
 assert.equal(t().status,'offered');
 detach(g,'contract',{},(p,v)=>{assert.equal(p.terms.totalWP,42);assert.equal(p.terms.canSignNow,true);v.assets[0].remaining=0;v.tenders.find(a=>a.tenderId===t().id).duoReply.version='bad'});
 city().assets[kit].remaining=0;
 console.log('empty preview',JSON.stringify(plan('contract')));
 act('confirm-contract',{},'ASSET_EMPTY');
 city().assets[kit].remaining=1;
 const cash=s().cash;s().cash=-1;
 assert.equal(plan('contract').terms.reason,'CRISIS_WP_CAP');act('confirm-contract',{},'CRISIS_SMALL_ONLY');s().cash=cash;
 const old=key();act('confirm-contract');assert.equal(city().assets[kit].remaining,0);act('confirm-contract',old,'STALE_TENDER');
 const job=t().jobId;until(141);send({type:'assign',job,team:team('bluewhale','qwen')});
 until(149);send({type:'deliver',job});
 assert.equal(t().status,'fulfilled');assert.equal(city().assets[kit].remaining,2);
 until(168);assert.equal(city().history.filter(e=>e.kind==='AssetUsed').length,1);
 assert.equal(city().history.filter(e=>e.kind==='AssetGranted').length,1);
 assert.equal(city().lastWeek.cityCents,166000);
 assert.equal(before.campaign.city.assets[kit].remaining,1);
 console.log('signed',JSON.stringify({duo:t().defense.duoReply,stock:city().assets[kit],report:city().lastWeek}));
}
console.log('PASS all 300 nested preview tamper attempts did not alter state or content');
