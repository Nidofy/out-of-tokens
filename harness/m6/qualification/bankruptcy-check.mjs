// Historical development fixtures. No policy choices or new simulations.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {join} from 'node:path';
import {loadCityCandidate} from '../../../packages/oot-content/dist/index.js';
import {restore} from '../../../packages/oot-persistence/dist/index.js';
import {failures,coverage,failureCommands,bankruptcySave,verifyBankruptcy} from './bankruptcy.mjs';

const base='harness/m6/R50/8d3ced4/train-01';
const root=join(import.meta.dirname,'fixtures/train-01');
const read=f=>readFileSync(join(base,f));
const failuresByKey=failures(gunzipSync(read('runs.csv.gz')));
const verified=new Set(JSON.parse(read('verified.json')).map(r=>r.key));
const {archives,replays}=JSON.parse(read('inventory.json'));
const c=loadCityCandidate();
const key='260008-chapter2-warm',row=failuresByKey.get(key);
const derived=Object.fromEntries([...failuresByKey].filter(([k])=>!verified.has(k))
    .map(([k,r])=>[k,{source:archives['seeds/'+r.seed+'.json.gz'],sha256:r.final}]));
const index={archives,replays,derivedBankruptcies:derived};
const all=new Set(failuresByKey.keys());

test('reconcile every bankruptcy including those beyond first and worst',()=>{
    assert.equal(all.size,1488);
    assert.equal(Object.keys(derived).length,1410);
    assert.ok(!verified.has(key)&&verified.has('260005-chapter2-warm'));
    assert.equal(coverage('formal',index,failuresByKey,verified,all),derived);
    assert.throws(()=>coverage('replication',{archives,replays},failuresByKey,verified,all),/MISSING_BANKRUPTCY_INVENTORY/);
    assert.deepEqual(coverage('train',{archives,replays},failuresByKey,verified,new Set()),{});
    assert.throws(()=>coverage('formal',{archives,replays},failuresByKey,verified,all),/MISSING_BANKRUPTCY_INVENTORY/);
    assert.throws(()=>coverage('formal',{...index,derivedBankruptcies:{}},failuresByKey,verified,all),/BANKRUPTCY_INVENTORY/);
    const missing=new Set(all);missing.delete(key);
    assert.throws(()=>coverage('formal',index,failuresByKey,verified,missing),/MISSING_BANKRUPTCY/);
    const wrong=structuredClone(index);
    wrong.derivedBankruptcies[key].source='0'.repeat(64);
    assert.throws(()=>coverage('formal',wrong,failuresByKey,verified,all),/260008-chapter2-warm/);
});

test('natural and chapter records recover exact cash, prefix and final state from a pinned pack',()=>{
    const commands=failureCommands(c,root,archives);
    for(const k of ['260008-natural-warm',key]){
        const item=failuresByKey.get(k);
        const log=commands(item);
        assert.equal(log.length,item.prefix+item.steps);
        assert.equal(item.prefix,k===key?303:0);
        const data=bankruptcySave(c,item,log);
        const {state,commands:restored}=restore(c,data.toString());
        assert.deepEqual(restored,log);
        verifyBankruptcy(item,state);
        assert.throws(()=>verifyBankruptcy({...item,to:item.to-1},state),/260008/);
        assert.throws(()=>verifyBankruptcy({...item,finish:item.finish-1},state),/260008/);
    }
});

test('reject changed pack, swapped row and mismatched prefix before writing any supplement',()=>{
    assert.throws(()=>failureCommands(c,root,{'seeds/260008.json.gz':'0'.repeat(64)})(row),/SEED_FILE_MISMATCH/);
    const commands=failureCommands(c,root,archives);
    for(const change of [{prefix:0},{final:'f'.repeat(64)},{initial:'a'.repeat(64)},
        {steps:row.steps+1},{key:'260008-natural-warm'}]){
        assert.throws(()=>commands({...row,...change}),/260008/);
    }
});
