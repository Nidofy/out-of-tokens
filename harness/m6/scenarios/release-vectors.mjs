import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {createInitialState,dispatchCommand,engineVersion} from '../../../packages/oot-core/dist/index.js';
import {loadFullContent} from '../../../packages/oot-content/dist/index.js';
import {hash,hashRules} from '../../../packages/oot-persistence/dist/index.js';
const c=loadFullContent();
const before=JSON.parse(readFileSync('harness/m6/R01/b43179d/contract-24ab/before/traces.json','utf8'));
const r10=JSON.parse(readFileSync('harness/m6/R10/df87a9f/precomputed.json','utf8'));
const result={source:execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim(),
    from:engineVersion,to:'0.17.0',profile:c.version,contentHash:hash(c),rulesHash:hashRules(c),projected:{}};
assert.equal(engineVersion,'0.17.0-dev.r10');
assert.equal(result.contentHash,before.contentHash);
assert.equal(result.rulesHash,before.rulesHash);
const summarize=values=>({length:values.length,digest:hash(values),final:values.at(-1)});
for(const [id,row] of Object.entries(before.traces)){
    let s=createInitialState(c,row.seed);
    const now=[],future=[];
    for(let i=0;i<row.steps.length;i++){
        if(i){
            const sent=dispatchCommand(s,row.commands[i-1],c);
            assert.equal(sent.error,null);
            s=sent.state;
        }
        assert.equal(hash({...s,engineVersion:before.engineVersion}),row.steps[i].state);
        now.push(hash(s));future.push(hash({...s,engineVersion:result.to}));
    }
    assert.deepEqual(summarize(now),r10.projected[id]);
    result.projected[id]=summarize(future);
}
console.log(JSON.stringify(result,null,2));
if(process.argv[2])writeFileSync(process.argv[2],JSON.stringify(result,null,2)+'\n',{flag:'wx'});
