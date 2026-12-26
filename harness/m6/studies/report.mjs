// node harness/m6/studies/report.mjs <completed matrix> <completed study> <new directory>
import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {inputs,readStudy} from './inputs.mjs';
import {fingerprint,readPack} from '../../../apps/sim-cli/dist/city-worker.js';
import {recorder} from './metrics.mjs';
import {verifyAll} from './verify-all.mjs';

const [matrix,out,report]=process.argv.slice(2).map(x=>resolve(x));
const {study,n,panel,branches}=inputs(matrix,out);
mkdirSync(report);
const record=recorder();
const replayed=await verifyAll(matrix,out,report,study,panel.rows,branches.rows,study.workers);
for(const [i,{seed,digest}] of panel.rows.entries()){
    const pack=readPack(matrix,seed,'matrix',digest);
    const trial=readStudy(out,branches.rows[i]);
    assert.equal(replayed[i].seed,seed);
    record.compare(pack,trial);
}
const result=record.summary();
const inventory={source:study.source,study:study.study,request:study.request,n,
    panel:panel.digest,branches:branches.digest,replayed,files:{}};
for(const [key,value] of Object.entries(result)){
    if(key==='n')continue;
    const file=key+'.json';
    const text=JSON.stringify(value,null,2)+'\n';
    writeFileSync(join(report,file),text,{flag:'wx'});
    inventory.files[file]=fingerprint(text);
}
writeFileSync(join(report,'index.json'),JSON.stringify(inventory,null,2)+'\n',{flag:'wx'});
console.log(n,'seeds',replayed,result.choices);
