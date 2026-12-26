// node harness/m6/studies/report.mjs <completed matrix> <completed study> <new directory>
import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync,readFileSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {gunzipSync} from 'node:zlib';
import {fingerprint,readPack} from '../../../apps/sim-cli/dist/city-worker.js';
import {recorder} from './metrics.mjs';
import {verifyStudy} from './replay.mjs';
import {staticEngine} from './ablation.mjs';

const [matrix,out,report]=process.argv.slice(2).map(x=>resolve(x));
const data=(p,name)=>JSON.parse(readFileSync(join(p,name+'.json'),'utf8'));
const input=data(matrix,'manifest'),study=data(out,'manifest');
assert.equal(study.source,input.candidate);
assert.equal(study.sourceManifest,fingerprint(readFileSync(join(matrix,'manifest.json'))));
assert.equal(study.engine,input.runtime.engineVersion);
for(const key of ['policyHash','scenarioHash','contentHash','rulesHash','record'])
    assert.equal(study[key],input[key],key);
if(input.request.use==='formal'){
    const receipt=JSON.parse(readFileSync(new URL('../openings/formal-study.json',import.meta.url),'utf8'));
    assert.deepEqual(receipt,study);
}
assert.deepEqual(study.request,input.request);
const {first,last}=study.request;
const n=last-first+1;
assert.equal(data(matrix,'completion').failed,0);
assert.equal(data(out,'completion').n,n);
const queue=p=>{
    const bytes=readFileSync(join(p,'journal.jsonl'));
    const rows=bytes.toString().trim().split(/\r?\n/).map(x=>JSON.parse(x)).sort((a,b)=>a.seed-b.seed);
    assert.equal(rows.length,n);
    rows.forEach((x,i)=>assert.equal(x.seed,i+first));
    return {rows,digest:fingerprint(bytes)};
};
const panel=queue(matrix),branches=queue(out);
assert.equal(panel.digest,study.sourceJournal);
mkdirSync(report);
const record=recorder(),replayed=[];
const rival=await staticEngine(out,study.stamp);
for(const [i,{seed,digest}] of panel.rows.entries()){
    const pack=readPack(matrix,seed,'matrix',digest);
    const bytes=readFileSync(join(out,'branches',seed+'.json.gz'));
    assert.equal(fingerprint(bytes),branches.rows[i].digest);
    const trial=JSON.parse(gunzipSync(bytes));
    record.compare(pack,trial);
    if(i===0||i===Math.floor(n/2)||i===n-1)replayed.push(await verifyStudy(pack,trial,rival));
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
