import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {gzipSync} from 'node:zlib';
import {loadCityCandidate} from './tree/packages/oot-content/dist/index.js';
import {createInitialState} from './tree/packages/oot-core/dist/index.js';
import {verifyPack,verifyOrigins} from './tree/apps/sim-cli/dist/city-panel.js';
import {policies} from './tree/apps/sim-cli/dist/city-work-policy.js';
import {fingerprint,packPath} from './tree/apps/sim-cli/dist/city-worker.js';
import {summarize} from './tree/apps/sim-cli/dist/city-report.js';
const c=loadCityCandidate(),seed=41,scenario='chapter3';
const s=createInitialState(c,seed);
assert.equal(s.bankrupt,false);assert.equal(s.absoluteSlot,0);
for(const prefixStop of ['bankrupt','limit']){
 const pack={seed,prefix:[],prefixError:null,prefixStop,trials:policies.map(policy=>({seed,scenario,policy,origin:null,commands:[],endHash:null,score:null,reason:'unreached-'+prefixStop,error:null}))};
 const out=resolve('../isolated-censor-'+prefixStop);mkdirSync(out);mkdirSync(join(out,'seeds'));
 const bytes=gzipSync(JSON.stringify(pack)),digest=fingerprint(bytes);
 writeFileSync(packPath(out,seed),bytes,{flag:'wx'});
 try{
  verifyPack(pack,seed,scenario);verifyOrigins(c,pack);
  const r=summarize(c,{first:seed,last:seed,scenario,out},[{seed,digest,ms:0,failed:0}]);
  console.log('accepted synthetic censor',prefixStop,'initial bankrupt',s.bankrupt,'slot',s.absoluteSlot,'commands',pack.prefix.length,'requested',r.count,'missing',r.missing,'hard',r.hard);
 }catch(error){console.log('refused',error.message)}
}
