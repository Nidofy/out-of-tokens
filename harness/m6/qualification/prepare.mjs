// Run after the independent candidate review, pnpm check, verified training,
// validation, controlled performance work and a fresh scan. Does not open seeds.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {identity} from '../../../apps/sim-cli/dist/city-batch.js';
import {freezeFile,requireClean,freezeIdentity} from '../../../apps/sim-cli/dist/city-freeze.js';

const [training,validation,workers]=process.argv.slice(2);
requireClean();
const subject=identity(),expectations=['policyHash','contentHash','rulesHash','scenarioHash'];
const stamp=freezeIdentity(subject,Number(workers));
for(const [name,path,n] of [['train',training,300],['validation',validation,200]]){
    const read=filename=>JSON.parse(readFileSync(join(path,filename+'.json'),'utf8'));
    const m=read('manifest'),result=read('completion'),s=read('summary');
    for(const field of expectations)assert.equal(m[field],subject[field],field);
    assert.equal(m.request.use,name);assert.equal(m.request.scenario,'matrix');
    assert.equal(result.failed,0);assert.equal(s.count,45*n);
    assert.equal(result.missing,0);
    assert.ok(s.reports.every(x=>x.n===n));
    console.log(name,m.candidate,result);
}
writeFileSync(freezeFile,JSON.stringify(stamp,null,2)+'\n',{flag:'wx',flush:true});
console.log('Ready to pin',subject.candidate,stamp.artifacts.length,'build inventories');
