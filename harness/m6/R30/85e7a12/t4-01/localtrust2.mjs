import assert from 'node:assert/strict';
import {loadNegotiationContent} from '../../../../../packages/oot-content/dist/index.js';
import {createInitialState,dispatchCommand,enterCity,planCity} from '../../../../../packages/oot-core/dist/index.js';
import {projectCity} from '../../../../../packages/oot-platform/dist/experience-projection.js';
function game(idx,style,actor='qwen',scout=false){
 const c=loadNegotiationContent();c.events=[];const r=c.campaign.city.rules;
 r.tenders.unshift(r.tenders.splice(idx,1)[0]);const def=r.tenders[0];
 let s=createInitialState(c,41);s.absoluteSlot=128;s.cash=60000;s.debtPaid=true;s.campaign.chapter=2;enterCity(s,c,[]);
 const t=()=>s.campaign.city.tenders['city:1:1'];const key=()=>({tenderId:t().id,expectedVersion:t().version});
 s.campaign.city.organizations[t().orgId].trust=90;t().trustAtPost=90;const vm=()=>projectCity(s,c,{contract:1,contentVersion:c.version,lineageId:'audit',revision:1});
 const send=(cmd,allowError=false)=>{const result=dispatchCommand(s,cmd,c);if(!allowError)assert.equal(result.error,null,JSON.stringify(cmd)+' -> '+result.error);s=result.state;return result;};
 const city=(action,args={})=>send({...key(),type:'city',action,...args});
 const until=n=>{while(s.absoluteSlot<n)send({type:'advance'})};
 if(scout){city('scout',{focus:'coffee-chat',actorId:'qwen'});until(129);console.log('budget',def.templateId,vm().reports.at(-1).ranges[0],planCity(s,c,'demo',{...key(),pricePermille:def.idealPermille}).quote);}
 city('start-demo',{style,tier:'deep',team:[{character:actor,role:'worker',mode:'local'}]});
 until(137);
 city('submit-bid',{pricePermille:def.idealPermille});until(140);
 console.log('bid',t().templateId,actor,style,t().submitted.evidenceIds,t().defense.prompts,t().defense.draftTerms.localOnly,t().submitted.quality);
 for(const optionId of ['accept-scope','show-proof','keep-terms']) {
    if(t().status!=='hearing')break;
    const req={round:t().defense.round,speakerId:actor,optionId};
    const p=planCity(s,c,'defense',{...key(),...req});
    if(p.error==='EVIDENCE_REQUIRED'){req.optionId='retest';console.log('retest');}
    city('defend-round',req);
 }
 console.log('score',t().scoreReceipt.scores.player,t().scoreReceipt.winnerOrgId,t().defense.answers);
 if(t().status!=='offered')return;
 const contract=vm().contracts[0];console.log('contract',contract.localOnly,contract.totalFeeCents);
 city('confirm-contract');until(141);
 const res=send({type:'assign',job:t().jobId,team:[{character:actor,role:'worker',mode:'cloud'}]},true);
 console.log('cloud assign',res.error,s.jobs.find(j=>j.id===t().jobId).status);
 until(142);
 console.log('worked',s.resources.filter(x=>x.job===t().jobId).map(x=>[x.slot,x.character,x.mode,x.units]));
}
for(const idx of [5,3,1,2])game(idx,'local','qwen');
game(5,'experience','qwen',true);game(3,'technical','qwen',true);
