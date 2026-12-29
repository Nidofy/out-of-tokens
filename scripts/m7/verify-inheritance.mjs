// Only the pinned synthetic exports. Never read a browser profile or rewrite source evidence.
import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import assert from 'node:assert/strict';
import {loadCityCandidate} from '../../packages/oot-content/dist/index.js';
import {convertLegacyNode,hash,restore} from '../../packages/oot-persistence/dist/index.js';
import {legacySources,restoreBrowser} from '../../packages/oot-persistence/dist/browser.js';
import {engineVersion} from '../../packages/oot-core/dist/index.js';

const c=loadCityCandidate(),read=file=>readFileSync(file,'utf8');
const originals=JSON.parse(read('tools/m6-legacy-export/fixtures.json'));
const cases=Object.entries(originals).flatMap(([v,rows])=>
    Object.entries(rows).map(([name,data])=>[v+'/'+name,JSON.stringify(data)]));
for(const path of [
    ...legacySources.filter(r=>r.mapping===3).map(r=>'source-'+r.sourceEngine+'.json'),
    '0175/source-review.json','0180/source-retainer.json','0190/duty-0185.json',
    ...['computer','training','review','two-upgrades'].map(k=>'0185/migration/'+k+'-source.json')
])cases.push([path,read('harness/m7/'+path)]);
const results=[];
for(const [name,text] of cases){
    const input=JSON.parse(text);
    assert.throws(()=>restore(c,text),/INCOMPATIBLE_SAVE/);
    const {converted,state,baseSnapshot:{v2}}=await convertLegacyNode(c,text);
    assert.equal(v2.sourceEngine,input.engineVersion);
    assert.equal(v2.sourceStateHash,input.stateHash);
    assert.equal(v2.targetEngine,engineVersion);
    assert.equal(state.engineVersion,engineVersion);
    assert.equal(hash(restore(c,converted).state),hash(state));
    assert.equal(hash((await restoreBrowser(c,converted)).state),hash(state));
    assert.equal((await convertLegacyNode(c,text)).converted,converted);
    if(v2.mapping===3){
        assert.equal(hash(v2.fullState),input.stateHash);
        assert.ok(Array.isArray(v2.memory.receipts));
    }
    results.push({name,source:v2.sourceEngine,sourceHash:input.stateHash,targetHash:hash(state),receipts:v2.memory?.receipts.length});
}
assert.deepEqual([...new Set(results.map(x=>x.source))].sort(),['0.16.0','0.16.4','0.17.1','0.17.5','0.18.0','0.18.5']);
const old=execFileSync('git',['show','80cde556e517b42be7b32193b9a152dc771582dc:harness/m7/scenarios/metro/start.json'],{encoding:'utf8'});
assert.equal(JSON.parse(old).engineVersion,'0.19.0');
assert.throws(()=>restore(c,old),/INCOMPATIBLE_SAVE/);
await assert.rejects(restoreBrowser(c,old),/INCOMPATIBLE_SAVE/);
await assert.rejects(convertLegacyNode(c,old),/INCOMPATIBLE_SAVE/);
console.log(JSON.stringify({engineVersion,rejected:'0.19.0',count:results.length,results},null,2));
