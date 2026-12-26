import assert from 'node:assert/strict';
import {createInitialState,dispatchCommand,enterCity,planCity} from '../../../../../packages/oot-core/dist/index.js';
import {loadLivingCityContent} from '../../../../../packages/oot-content/dist/index.js';
export const team=(...actors)=>actors.map(character=>({character,role:'worker',mode:'local'}));
export const kit='retrieval-kit';
export function game({index=3,seed=41,sw=false,assetCount=0,duo=false}={}){
 const c=loadLivingCityContent(),r=c.campaign.city.rules;c.events=[];
 r.tenders.unshift(r.tenders.splice(index,1)[0]);
 let s=createInitialState(c,seed);
 Object.assign(s,{absoluteSlot:128,cash:60000,debtPaid:true});s.campaign.chapter=2;
 if(sw)s.campaign.software.push('search','rag','prompt');
 if(duo)s.campaign.duos=['bluewhale-qwen'];
 enterCity(s,c,[]);
 const city=()=>s.campaign.city,t=()=>city().tenders['city:1:1'],job=()=>s.jobs.find(j=>j.id===t().jobId);
 if(assetCount)city().assets[kit]={templateFamily:kit,remaining:assetCount,evidenceIds:['poc:prior']};
 const send=(cmd,error=null)=>{
   const old=JSON.stringify(s);
   const o=dispatchCommand(s,cmd,c);assert.equal(JSON.stringify(s)===old,true);
   assert.equal(o.error,error,JSON.stringify({cmd,actual:o.error,slot:s.absoluteSlot,job:job()?.status,quality:job()?.quality,progress:job()?.progress}));
   if(error){assert.equal(o.state,s);assert.deepEqual(o.events,[])}
   s=o.state;return o.events.map(e=>e.type);
 };
 const until=target=>{while(s.absoluteSlot<target)send({type:'advance'})};
 const key=()=>({tenderId:t().id,expectedVersion:t().version});
 const act=(action,args={},error)=>send({type:'city',...key(),action,...args},error);
 const plan=(action,args={})=>planCity(s,c,action,{...key(),...args});
 const bid=(args={})=>{act('start-demo',{tier:'deep',style:'local',team:team('qwen'),...args});until(137);act('submit-bid',{pricePermille:1000});until(140);};
 const answer=(round,optionId,options={},error)=>act('defend-round',{round,optionId,speakerId:'qwen',...options},error);
 return {s:()=>s,c,city,t,job,send,until,act,key,plan,bid,answer};
}
