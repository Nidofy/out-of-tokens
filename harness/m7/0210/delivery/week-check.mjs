// Confirm the Monday sample can actually submit its ready public bid.
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import assert from 'node:assert/strict';
import {loadCityCandidate} from '../../../../packages/oot-content/dist/index.js';
import {restore,hash,save} from '../../../../packages/oot-persistence/dist/index.js';
import {dispatchCommand} from '../../../../packages/oot-core/dist/index.js';
import {loadReference} from '../../../../scripts/m7/reference-engine.mjs';
const raw=readFileSync(join(process.argv[2],'examples/week.json'),'utf8');
const {seed,commands,stateHash}=JSON.parse(raw);
const c=loadCityCandidate(),{state}=restore(c,raw);
const notice=Object.values(state.campaign.city.tenders).find(t=>t.kind==='public'&&t.status==='ready');
const tenderId=notice.id;
assert.deepEqual([state.absoluteSlot,notice.closeSlot,notice.status,notice.version],[140,145,'ready',4]);
const bid={type:'city',action:'submit-bid',tenderId,expectedVersion:notice.version,pricePermille:1000};
const result=dispatchCommand(state,bid,c);
assert.equal(result.error,null);
assert.equal(result.state.campaign.city.tenders[tenderId].status,'submitted');
assert.equal(hash(state),stateHash);
const after=hash(result.state);
const steps=[...commands,bid];
assert.equal(hash(restore(c,save(c,seed,steps,result.state)).state),after);
const {engine}=await loadReference();
let baseline=engine.createInitialState(c,seed);
for(const input of steps){
    const r=engine.dispatchCommand(baseline,input,c);
    assert.equal(r.error,null);
    baseline=r.state;
}
assert.equal(await engine.hashBrowser(baseline),after);
console.log(JSON.stringify({slot:140,closeSlot:145,bid,before:stateHash,after,status:'submitted',reload:true},null,2));
