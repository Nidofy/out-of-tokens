import assert from 'node:assert/strict';
import {loadNegotiationContent} from '../../../../../packages/oot-content/dist/index.js';
import {createInitialState,dispatchCommand,enterCity,planCity} from '../../../../../packages/oot-core/dist/index.js';
import {projectCity} from '../../../../../packages/oot-platform/dist/experience-projection.js';
import {hash} from '../../../../../packages/oot-persistence/dist/index.js';
function start(idx,style,actor='qwen',mode='local',scout=false,later=false){
 const c=loadNegotiationContent();c.events=[];const r=c.campaign.city.rules;
 if(later)[r.tenders[3],r.tenders[5]]=[r.tenders[5],r.tenders[3]];else r.tenders.unshift(r.tenders.splice(idx,1)[0]);
 let s=createInitialState(c,41);s.absoluteSlot=later?139:128;s.cash=60000;s.debtPaid=true;s.campaign.chapter=2;enterCity(s,c,[]);
 const t=()=>s.campaign.city.tenders[later?'city:1:4':'city:1:1'];const key=()=>({tenderId:t().id,expectedVersion:t().version});
 const vm=()=>projectCity(s,c,{contract:1,contentVersion:c.version,lineageId:'audit',revision:1});const row=()=>vm().tenders.find(x=>x.tenderId===t().id);
 const send=(cmd,err=null)=>{const before=hash(s);const result=dispatchCommand(s,cmd,c);assert.equal(result.error,err,JSON.stringify(cmd)+' -> '+result.error);assert.equal(before,hash(s));if(err){assert.equal(result.state,s);assert.deepEqual(result.events,[])}s=result.state;return result;};
 const city=(action,args={})=>send({...key(),type:'city',action,...args});
 const until=n=>{while(s.absoluteSlot<n)send({type:'advance'})};
 if(later)until(223);
 const def=r.tenders.find(x=>x.templateId===t().templateId);
 if(scout){
  city('scout',{focus:'coffee-chat',actorId:'qwen'});until(129);
  const budget=vm().reports.at(-1).ranges[0],quote=planCity(s,c,'demo',{...key(),pricePermille:def.idealPermille}).quote;
  assert.equal(budget.perPhase,true);
  const each=quote.feeCents/t().phaseWP.length;
  assert.ok(budget.low<=each&&each<=budget.high);assert.ok(budget.high<quote.feeCents);
  console.log('scouted',t().templateId,budget.low,budget.high,'perPhase',budget.perPhase,'quote',each,'x',t().phaseWP.length,'=',quote.feeCents);
 }
 city('start-demo',{style,tier:'deep',team:[{character:actor,role:'worker',mode}]});assert.equal(row().investment.offlineRun,undefined);
 until(later?233:137);
 if(scout)assert.deepEqual(vm().reports.at(-1).ranges,[]);
 assert.equal(!!row().investment.offlineRun,mode==='local');assert.equal(!!row().investment.localCommitment,style==='local');
 city('submit-bid',{pricePermille:def.idealPermille});until(later?236:140);
 for(const optionId of ['accept-scope','show-proof','keep-terms']){
   if(t().status!=='hearing')break;
   const req={round:t().defense.round,speakerId:actor,optionId};
   const p=planCity(s,c,'defense',{...key(),...req});
   if(p.error==='EVIDENCE_REQUIRED'){req.optionId='retest';send({...key(),type:'city',action:'defend-round',...req,optionId:'show-proof'},'EVIDENCE_REQUIRED');}
   city('defend-round',req);
 }
 const score=vm().receipts.find(x=>x.tenderId===t().id),d=score.own.parts.at(-1);
 const expected=t().defense.answers.includes('show-proof')?5:t().defense.answers.includes('retest')?4:3;
 assert.deepEqual(d,{key:'D',value:expected,max:expected});
 assert.ok(!score.actionableKeys.includes('improve-D'));
 console.log('receipt',t().templateId,style,mode,row().investment.evidence,!!row().investment.offlineRun,!!row().investment.localCommitment,t().defense.answers,d,score.actionableKeys);
 if(t().status!=='offered')return;
 assert.equal(t().offer.terms.localOnly,def.localOnly||style==='local');
 if(later){
   const corrupt=structuredClone(s);corrupt.campaign.city.tenders[t().id].offer.terms.localOnly=false;
   const fault=dispatchCommand(corrupt,{type:'city',action:'confirm-contract',...key()},c);
   assert.equal(fault.error,'INVALID_CONTRACT');assert.equal(fault.state,corrupt);assert.deepEqual(fault.events,[]);
   console.log('corrupt offer refused',fault.error);
 }
 city('confirm-contract');until(later?237:141);
 const job=()=>s.jobs.find(x=>x.id===t().jobId);
 const assign=(mode,err=null)=>send({type:'assign',job:t().jobId,team:[{character:actor,role:'worker',mode}]},err);
 if(t().offer.terms.localOnly){
   assign('cloud','HARD_CONSTRAINT');assign('local');until(s.absoluteSlot+1);assign('cloud','HARD_CONSTRAINT');
   assert.ok(s.resources.filter(x=>x.job===t().jobId).every(x=>x.mode==='local'));
   if(later){
     while(job().status==='working'&&s.absoluteSlot<247)send({type:'advance'});
     console.log('first phase',s.absoluteSlot,job().status,job().quality,job().deadline);
     if(job().quality<55&&s.absoluteSlot<=job().deadline){send({type:'rework',job:t().jobId});while(job().status==='working'&&s.absoluteSlot<250)send({type:'advance'});}
     send({type:'deliver',job:t().jobId});assert.equal(job().phase,1);until(job().resumeAt);
     assign('cloud','HARD_CONSTRAINT');assert.equal(job().team[0].mode,'local');
     console.log('real second phase',s.absoluteSlot,job().status,job().phase,job().team[0].mode,vm().contracts.find(x=>x.jobId===job().id).phases[0].settledCents);
   }
 }else{
   assign('cloud');until(s.absoluteSlot+1);assert.ok(s.resources.some(x=>x.job===t().jobId&&x.mode==='cloud'));console.log('flexible execution retained');
 }
}
start(1,'local');
start(3,'local','qwen','local',true);
start(5,'experience','bluewhale','cloud');
start(5,'experience','qwen','local',true);
start(5,'local','qwen','local',false,true);
