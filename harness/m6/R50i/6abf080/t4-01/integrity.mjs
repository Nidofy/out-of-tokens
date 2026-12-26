import assert from 'node:assert/strict';
import {gunzipSync,gzipSync} from 'node:zlib';
import {readFileSync,mkdirSync,writeFileSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {loadCityCandidate} from './tree/packages/oot-content/dist/index.js';
import {verifyPack} from './tree/apps/sim-cli/dist/city-panel.js';
import {fingerprint,packPath} from './tree/apps/sim-cli/dist/city-worker.js';
import {summarize} from './tree/apps/sim-cli/dist/city-report.js';
const c=loadCityCandidate(),seed=41,scenario='chapter2';
const raw=JSON.parse(gunzipSync(readFileSync('../matrix41/seeds/41.json.gz')));
assert.equal(raw.seed,seed);raw.trials=raw.trials.filter(t=>t.scenario===scenario);
verifyPack(raw,seed,scenario);
for(const [name,alter] of [
 ['bad-prefix',x=>x.trials[0].origin.prefix--],
 ['bad-inslot',x=>x.trials[0].origin.inSlot=35],
 ['bad-begin',x=>{x.trials[0].score.begin-=1000000;x.trials[0].score.delta+=1000000}],
 ['bad-reason',x=>x.trials[0].reason='unreached-bankrupt'],
 ['missing-score',x=>x.trials[0].score=null],
 ['null-financial',x=>x.trials[0].score.margin=Infinity],
 ['null-delta',x=>x.trials[0].score.delta=null],
 ['different-hash',x=>x.trials[0].origin.hash='x'],
 ['missing-trial',x=>x.trials.pop()],
 ['duplicate-trial',x=>x.trials.push(x.trials[0])]
]){
 const data=structuredClone(raw);alter(data);
 try{verifyPack(data,seed,scenario);console.log(name,'ACCEPTED');}catch(e){console.log(name,'rejected',e.message);continue;}
 if(name!=='missing-score'&&name!=='bad-begin')continue;
 const out=resolve('../failed-guard-'+name);
 mkdirSync(out);mkdirSync(join(out,'seeds'));const bytes=gzipSync(JSON.stringify(data)),digest=fingerprint(bytes);
 writeFileSync(packPath(out,seed),bytes,{flag:'wx'});
 const r=summarize(c,{first:seed,last:seed,scenario,out},[{seed,digest,ms:0,failed:0}]);
 console.log('summary accepted',name,{count:r.count,hard:r.hard,missing:r.missing,active:r.reports.find(a=>a.policy==='cash').n,cash:r.reports.find(a=>a.policy==='cash').distribution.delta.mean,actual:raw.trials[0].score.delta,verified:JSON.parse(readFileSync(join(out,'verified.json'))).length});
}
