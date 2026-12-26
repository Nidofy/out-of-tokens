import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync,readFileSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {gunzipSync,gzipSync} from 'node:zlib';
import {createInitialState,dispatchCommand} from './tree/packages/oot-core/dist/index.js';
import {loadCityCandidate} from './tree/packages/oot-content/dist/index.js';
import {observeDecisions} from './tree/packages/oot-platform/dist/index.js';
import {hash} from './tree/packages/oot-persistence/dist/index.js';
import {meters} from './tree/apps/sim-cli/dist/city-measures.js';
import {summarize} from './tree/apps/sim-cli/dist/city-report.js';
import {fingerprint,packPath} from './tree/apps/sim-cli/dist/city-worker.js';
const raw=JSON.parse(gunzipSync(readFileSync('../../t4-172fd64-26/matrix41/seeds/41.json.gz')));
const c=loadCityCandidate(),seed=41,scenario='natural';assert.equal(raw.seed,seed);
const result={seed,prefix:[],prefixStop:'none',prefixError:null,trials:[]};
for(const t of raw.trials.filter(t=>t.scenario===scenario)){
 let s=createInitialState(c,seed);const m=meters(c,s),actual=[];
 assert.equal(hash(s),t.origin.hash);
 for(const [i,cmd] of t.commands.entries()){
  const out=dispatchCommand(s,cmd,c);assert.equal(out.error,null);
  const board=cmd.type==='city'&&cmd.action==='scout'?observeDecisions(s,c,i):undefined;
  m.audit(s,cmd,out,board,i);
  if(cmd.type==='deliver'){
   const j=out.state.jobs.find(j=>j.id===cmd.job);
   if(j.status==='delivered'){
    const x=out.state.ledger.at(-1);
    assert.equal(x.reason,'delivery:'+j.id);
    const kind=j.cityTerms?'city':j.template==='fallback-archive'?'fallback':j.id.startsWith('project:')?'project':'ordinary';
    actual.push({slot:x.slot,id:j.id,kind});
   }
  }
  s=out.state;
 }
 assert.equal(hash(s),t.endHash);
 const score=m.finish({state:s,reason:t.reason,error:t.error,commands:t.commands});
 assert.deepEqual(score.details.completed,actual);
 assert.deepEqual(score.details.deliveries,actual.filter(x=>x.kind==='city').map(x=>x.slot));
 const prior=structuredClone(score);delete prior.details.completed;assert.deepEqual(JSON.parse(JSON.stringify(prior)),t.score);
 result.trials.push({...t,score});
}
assert.equal(result.trials.length,9);
const out=resolve('../delivery-evidence-41');mkdirSync(out);mkdirSync(join(out,'seeds'));
const bytes=gzipSync(JSON.stringify(result)),digest=fingerprint(bytes);writeFileSync(packPath(out,seed),bytes,{flag:'wx'});
const summary=summarize(c,{first:seed,last:seed,scenario,out},[{seed,digest,ms:0,failed:0}]);
assert.equal(summary.count,9);assert.equal(summary.hard.length,0);
const csv=readFileSync(join(out,'runs.csv'),'utf8').trim().split('\n');
const head=csv.shift().split(',');
for(const line of csv){
 const r=Object.fromEntries(line.split(',').map((x,i)=>[head[i],x]));
 const d=result.trials.find(x=>x.policy===r.policy).score.details;
 const view=summary.reports.find(x=>x.policy===r.policy).distribution;
 const expected={first:d.completed[0]?.slot,next:d.completed[1]?.slot,cityFirst:d.deliveries[0],cityNext:d.deliveries[1]};
 for(const [key,v] of Object.entries(expected)){
   assert.equal(r[key],String(v??''));assert.equal(view[key].mean,v??null);
 }
 assert.equal(r.firstKind,d.completed[0]?.kind??'');assert.equal(r.nextKind,d.completed[1]?.kind??'');
 if(r.policy==='cash')assert.deepEqual([r.first,r.next,r.cityFirst,r.cityNext],['6','14','','']);
 if(r.policy==='blind')assert.deepEqual([r.first,r.next,r.cityFirst,r.cityNext],['6','14','114','138']);
 console.log(JSON.stringify({policy:r.policy,reason:r.reason,first:r.first,next:r.next,cityFirst:r.cityFirst,cityNext:r.cityNext,n:d.completed.length,kinds:[...new Set(d.completed.map(x=>x.kind))]}));
}
const total=result.trials.reduce((n,t)=>n+t.score.details.completed.length,0);
console.log('PASS nine natural development scenarios',total,'recorded completions, all old scores and end hashes unchanged');
