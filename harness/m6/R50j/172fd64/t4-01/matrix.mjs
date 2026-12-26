import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync,readFileSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {loadCityCandidate} from './tree/packages/oot-content/dist/index.js';
import {hash,replay} from './tree/packages/oot-persistence/dist/index.js';
import {runWorkers,readPack} from './tree/apps/sim-cli/dist/city-worker.js';
import {summarize} from './tree/apps/sim-cli/dist/city-report.js';
import {commandLog} from './tree/apps/sim-cli/dist/city-panel.js';
const c=loadCityCandidate(),seed=41;
const out=resolve('../matrix41');
const request={first:41,last:41,scenario:'matrix',out,workers:2};
const progress=[];
mkdirSync(out);mkdirSync(join(out,'seeds'));
console.log('begin development input 41',c.version,request);
await runWorkers(request,r=>{
  assert.equal(r.seed,seed);progress.push(r);
  writeFileSync(join(out,'dev-progress.json'),JSON.stringify(r),{flag:'wx'});
  console.log('development input completed',r)
});
assert.equal(progress.length,1);
const pack=readPack(out,seed,request.scenario,progress[0].digest);
assert.equal(pack.trials.length,45);
for (const t of pack.trials)console.log([t.scenario,t.policy,t.origin?.slot,t.origin?.prefix,t.commands.length,t.score?.delta,t.score?.bids,t.reason,t.error].join(' '));
const summary=summarize(c,request,progress);
assert.equal(summary.count,45);assert.equal(summary.missing,0);
console.log('summary hard',summary.hard);
const proofs=JSON.parse(readFileSync(join(out,'verified.json'),'utf8'));
console.log('replay checks',proofs.length);
assert.equal(proofs.length,45);
for(const scenario of ['natural','chapter2','chapter3','chapter4','stress']){
 const t=pack.trials.find(t=>t.scenario===scenario);
 const pre=commandLog(pack,t).slice(0,t.origin.prefix),start=replay(c,seed,pre);
 assert.equal(hash(start),t.origin.hash);
 assert.equal(start.absoluteSlot,t.origin.slot);
 assert.ok(pre.every(x=>x.type!=='city'));
 console.log('verified natural prefix',scenario,start.campaign.chapter,t.origin);
}
console.log('PASS development matrix');
