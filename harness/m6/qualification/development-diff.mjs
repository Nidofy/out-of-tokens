// Compare the exact development games and deterministic tables, excluding
// the clock, CLI bookkeeping, and order in which parallel jobs finished.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';

const reference={train:'8ab4175/train-03',validation:'3f9e73b/validation-02'};
const json=(dir,name)=>JSON.parse(readFileSync(join(dir,name+'.json'),'utf8'));
export function checkDevelopment(dir){
    const m=json(dir,'manifest'),{use,first,last}=m.request;
    assert.ok(Object.hasOwn(reference,use));
    const previous='harness/m6/R50/'+reference[use];
    const original=json(previous,'manifest');
    assert.notEqual(m.scenarioHash,original.scenarioHash);
    assert.notEqual(m.candidate,original.candidate);
    assert.deepEqual({...m.request,out:null},{...original.request,out:null});
    for(const k of ['runtime','contentVersion','contentHash','rulesHash','policyHash'])
        assert.deepEqual(m[k],original[k],k);
    const old=json(previous,'inventory'),now=json(dir,'inventory');
    const n=last-first+1;
    assert.equal(Object.keys(old.archives).length,n);
    assert.deepEqual(now.archives,old.archives,'SEED_PACK_DRIFT');
    assert.deepEqual(now.replays,old.replays,'REPLAY_DRIFT');
    const hashes={};
    for(const name of ['pairs.csv','runs.csv','event-trace.jsonl','verified.json']){
        assert.deepEqual(now.files[name],old.files[name],name);
        hashes[name]=old.files[name].sha256;
    }
    const bytes=keys=>createHash('sha256').update(JSON.stringify(Object.entries(keys).sort(([a],[b])=>a<b?-1:1))).digest('hex');
    const summary=p=>({...json(p,'summary'),meanSeedMs:null});
    assert.deepEqual(summary(dir),summary(previous));
    return {use,first,last,previous:original.candidate,current:m.candidate,runs:45*n,archives:n,
        replays:Object.keys(now.replays).length,seedIndex:bytes(now.archives),replayIndex:bytes(now.replays),hashes};
}
