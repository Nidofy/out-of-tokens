import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {createInitialState,dispatchCommand} from './tree/packages/oot-core/dist/index.js';
import {loadCityCandidate} from './tree/packages/oot-content/dist/index.js';
import {observeDecisions} from './tree/packages/oot-platform/dist/index.js';
import {hash} from './tree/packages/oot-persistence/dist/index.js';
import {policyFor} from './tree/apps/sim-cli/dist/city-market-policy.js';
import {commandLog,verifyPack,verifyOrigins} from './tree/apps/sim-cli/dist/city-panel.js';
const p=JSON.parse(gunzipSync(readFileSync('../matrix41/seeds/41.json.gz'))),c=loadCityCandidate();assert.equal(p.seed,41);
verifyPack(p,41,'matrix');verifyOrigins(c,p);
const raw=p.trials.find(t=>t.scenario==='stress'&&t.policy==='blind'),commands=commandLog(p,raw);
let s=createInitialState(c,41),count=0,first=null;
for(const [i,cmd] of commands.entries()){
 const active=cmd.type==='city'&&cmd.action==='start-demo';
 if(active){
   const before=hash(s),b=observeDecisions(s,c,i),t=b.city.tenders.find(t=>t.tenderId===cmd.tenderId);
   if(t.asset?.remaining&&['infra-index','launch-brief'].includes(t.templateId)&&cmd.tier==='standard'){
     const calls=[],wrap={view:b.view,city:b.city,preview:(kind,what)=>{const r=b.preview(kind,what);calls.push({kind,what,err:r.error,legal:r.legal,targetWP:r.targetWP});return r;}};
     const selected=policyFor('blind')(wrap);
     assert.deepEqual(selected,cmd);assert.equal(cmd.assetId,undefined);
     assert.equal(calls.length,2);
     assert.equal(calls[0].err,'ASSET_NO_SAVING');
     assert.equal(calls[1].targetWP,4);assert.equal(calls[1].legal,true);
     const {assetId,...bare}=calls[0].what;assert.equal(assetId,t.asset.id);
     assert.deepEqual(bare,calls[1].what);assert.equal(before,hash(s));
     const actual=dispatchCommand(s,cmd,c);assert.equal(actual.error,null);
     assert.deepEqual(actual.state.campaign.city.assets,s.campaign.city.assets);
     const item={index:i,slot:s.absoluteSlot,tender:t.tenderId,template:t.templateId,retained:t.asset.remaining};
     if(!first)first=item;
     console.log('detached repeat preview accepted',JSON.stringify(item));
     count++;
   }
 }
 const out=dispatchCommand(s,cmd,c);assert.equal(out.error,null);s=out.state;
}
assert.equal(first.index,613);assert.equal(first.slot,174);assert.equal(first.tender,'city:1:5');assert.ok(count>0);
assert.equal(hash(s),raw.endHash);
console.log('fixed',count,'no-debit 4 WP starts','bids',raw.score.bids);
