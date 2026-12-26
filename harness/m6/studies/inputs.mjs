// Reporting and one-seed diagnostics read exactly the same recorded input.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {gunzipSync} from 'node:zlib';
import {verifySource} from './source.mjs';
import {oneShot} from '../../../apps/sim-cli/dist/city-seeds.js';
import {identity} from '../../../apps/sim-cli/dist/city-batch.js';
import {fingerprint} from '../../../apps/sim-cli/dist/city-worker.js';

export function readStudy(out,row){
    const bytes=readFileSync(join(out,'branches',row.seed+'.json.gz'));
    assert.equal(fingerprint(bytes),row.digest);
    return JSON.parse(gunzipSync(bytes));
}

export function inputs(matrix,out){
    const data=(p,name)=>JSON.parse(readFileSync(join(p,name+'.json'),'utf8'));
    const input=data(matrix,'manifest'),study=data(out,'manifest');
    assert.equal(study.source,input.candidate);
    assert.equal(study.sourceManifest,fingerprint(readFileSync(join(matrix,'manifest.json'))));
    assert.equal(study.engine,input.runtime.engineVersion);
    for(const key of ['policyHash','scenarioHash','contentHash','rulesHash','record'])
        assert.equal(study[key],input[key],key);
    if(oneShot(input.request.use)){
        const receipt=JSON.parse(readFileSync(new URL('../openings/'+input.request.use+'-study.json',import.meta.url),'utf8'));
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
    verifySource(input,identity(),data(matrix,'completion'),panel.rows,true);
    return {study,n,panel,branches};
}

export function position(raw,{first,last}){
    const seed=Number(raw);
    assert.ok(Number.isSafeInteger(seed)&&String(seed)===raw&&
        seed>=first&&seed<=last,'SEED_OUTSIDE_STUDY');
    return seed-first;
}
