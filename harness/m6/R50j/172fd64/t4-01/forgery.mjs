import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {loadCityCandidate} from './tree/packages/oot-content/dist/index.js';
import {verifyPack,verifyOrigins} from './tree/apps/sim-cli/dist/city-panel.js';
const c=loadCityCandidate(),seed=41,scenario='chapter2';
const pack=JSON.parse(gunzipSync(readFileSync('../matrix41/seeds/41.json.gz')));assert.equal(pack.seed,41);
pack.trials=pack.trials.filter(t=>t.scenario===scenario);pack.prefix=pack.prefix.slice(0,pack.trials[0].origin.prefix);
verifyPack(pack,seed,scenario);verifyOrigins(c,pack);
for(const key of ['begin','inSlot','prefix','hash']){
 const copy=structuredClone(pack);
 for(const t of copy.trials){
  if(key==='begin'){
   t.origin.begin-=100;
   for(const x of [t.score,t.score.details.ledger]){x.begin-=100;x.delta+=100}
  }else if(key==='hash')t.origin.hash='f'.repeat(64);else t.origin[key]--;
 }
 verifyPack(copy,seed,scenario);
 assert.throws(()=>verifyOrigins(c,copy),/REPLAY_ORIGIN/);
 console.log('all nine forged',key,'rejected by prefix replay');
}
