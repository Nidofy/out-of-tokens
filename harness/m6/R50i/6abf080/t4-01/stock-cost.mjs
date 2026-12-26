import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {loadCityCandidate} from './tree/packages/oot-content/dist/index.js';
import {observeDecisions} from './tree/packages/oot-platform/dist/index.js';
import {createInitialState,dispatchCommand} from './tree/packages/oot-core/dist/index.js';
import {hash,replay} from './tree/packages/oot-persistence/dist/index.js';
import {prepare,draft,market,policyFor} from './tree/apps/sim-cli/dist/city-market-policy.js';
import {commandLog} from './tree/apps/sim-cli/dist/city-panel.js';
import assert from 'node:assert/strict';
export const pack=JSON.parse(gunzipSync(readFileSync('../matrix41/seeds/41.json.gz')));
assert.equal(pack.seed,41);
export const c=loadCityCandidate();
const sample=pack.trials.find(x=>x.scenario==='stress'&&x.policy==='blind');
console.log('observed',sample.score.details.tenders.filter(x=>x.kind==='public').map(x=>[x.id,x.template,x.posted,x.status]));
let s=createInitialState(c,41);
const hit=new Map();
for(const [i,cmd] of commandLog(pack,sample).entries()){
 if(i>=sample.origin.prefix&&cmd.type==='advance'){
   const b=observeDecisions(s,c,i);
   for(const t of b.city.tenders.filter(t=>t.actions.includes('start-demo')&&t.asset?.remaining&&['infra-index','launch-brief'].includes(t.templateId))){
     const calls=[],wrap={view:b.view,city:b.city,preview:(kind,what)=>{let r=b.preview(kind,what);calls.push({kind,what,err:r.error});return r}};
     const planned=policyFor('blind')(wrap);
     assert.deepEqual(planned,cmd);
     const fallback=policyFor('blind',{noReuse:true})(b);
     if(calls.some(a=>a.err==='ASSET_NO_SAVING')&&fallback?.action==='start-demo'){
       const accepted=dispatchCommand(s,fallback,c);
       assert.equal(accepted.error,null);
       if(!hit.has(t.tenderId))hit.set(t.tenderId,{input:41,scenario:sample.scenario,policy:sample.policy,command:i,slot:s.absoluteSlot,template:t.templateId,asset:t.asset,close:t.closeSlot,actual:cmd,calls,fallback,bareTarget:accepted.state.campaign.city.tenders[t.tenderId].demo.targetWP/100,count:0});
       hit.get(t.tenderId).count++;
     }
   }
 }
 const r=dispatchCommand(s,cmd,c);assert.equal(r.error,null);s=r.state;
}
assert.equal(hash(s),sample.endHash);console.log('misses',hit.size);for(const [id,row] of hit)console.log('unexpected pass',id,JSON.stringify(row));
