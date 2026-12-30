import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {createInitialState,dispatchCommand,engineVersion} from '../../packages/oot-core/dist/index.js';
import {hash,hashRules} from '../../packages/oot-persistence/dist/index.js';
import {loadFullContent,loadCityCandidate} from '../../packages/oot-content/dist/index.js';

const base=loadFullContent(),current=loadCityCandidate();
const old=JSON.parse(readFileSync('harness/m6/R01/b43179d/contract-24ab/before/traces.json','utf8'));
const projected={};
if(hash(base)!==old.contentHash||hashRules(base)!==old.rulesHash)throw Error('Base catalog drift');
for(const [id,trace] of Object.entries(old.traces)){
    const digests=[];
    let s=createInitialState(base,trace.seed);
    for(const [i,step] of trace.steps.entries()){
        if(i){
            const r=dispatchCommand(s,trace.commands[i-1],base);
            if(r.error)throw Error(id+' #'+i+' '+r.error);
            s=r.state;
        }
        if(hash({...s,engineVersion:old.engineVersion})!==step.state)throw Error(id+' #'+i+' drift');
        digests.push(hash(s));
    }
    projected[id]={length:digests.length,digest:hash(digests),final:digests.at(-1)};
}
const vector={engineVersion,contentVersion:current.version,contentHash:hash(current),rulesHash:hashRules(current),projected};
console.log(vector);
const target='harness/m7/0210/vectors-'+engineVersion+'.json';
if(process.argv.includes('--write'))writeFileSync(target,JSON.stringify(vector,null,2)+'\n');
else assert.deepEqual(vector,JSON.parse(readFileSync(target,'utf8')));
