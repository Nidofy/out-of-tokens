// Usage: node harness/m6/studies/run.mjs <completed matrix directory> <new evidence directory> [workers]
import assert from 'node:assert/strict';
import {readFileSync,appendFileSync,mkdirSync,writeFileSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {Worker,parentPort,workerData} from 'node:worker_threads';
import {gzipSync} from 'node:zlib';
import {verifySource,reserveStudy} from './source.mjs';
import {hash,hashRules} from '../../../packages/oot-persistence/dist/index.js';
import {readPack,fingerprint} from '../../../apps/sim-cli/dist/city-worker.js';
import {identity} from '../../../apps/sim-cli/dist/city-batch.js';
import {verifyOrigins} from '../../../apps/sim-cli/dist/city-panel.js';
import {c,startOf} from './shared.mjs';
import {ablations,prepareStatic,staticEngine} from './ablation.mjs';
import {information} from './triptych.mjs';
import {sensitivity} from './sensitivity.mjs';
import {coverage,references,verifyShape} from './coverage.mjs';

export function study(pack,staticDispatch,full){
    verifyOrigins(c,pack);
    const start=startOf(pack,'chapter2'),late=startOf(pack,'chapter4');
    const controls=ablations(pack,start,staticDispatch),forks=information(start),swaps=sensitivity(late,full);
    return {seed:pack.seed,refs:references(pack),full,controls,forks,swaps,coverage:coverage(pack,forks,swaps,full)};
}

async function run(source,out,workers){
    assert.ok(Number.isInteger(workers)&&workers>=1&&workers<=16);
    const manifest=JSON.parse(readFileSync(join(source,'manifest.json'),'utf8'));
    const info=identity(),q=manifest.request;
    assert.equal(q.scenario,'matrix');
    assert.equal(manifest.contentHash,hash(c));
    assert.equal(manifest.rulesHash,hashRules(c));
    assert.equal(manifest.policyHash,info.policyHash);
    const finished=JSON.parse(readFileSync(join(source,'completion.json'),'utf8'));
    assert.equal(finished.failed,0);
    const journal=readFileSync(join(source,'journal.jsonl'),'utf8');
    const queue=journal.trim().split(/\r?\n/).map(x=>JSON.parse(x)).sort((a,b)=>a.seed-b.seed);
    assert.equal(queue.length,q.last-q.first+1);
    verifySource(manifest,info,finished,queue);
    mkdirSync(out);
    mkdirSync(join(out,'branches'));
    const stamp=prepareStatic(out);
    const meta={source:manifest.candidate,study:info.candidate,record:manifest.record,
        sourceManifest:fingerprint(readFileSync(join(source,'manifest.json'))),policyHash:info.policyHash,
        scenarioHash:info.scenarioHash,contentHash:info.contentHash,rulesHash:info.rulesHash,
        sourceJournal:fingerprint(journal),request:q,stamp,workers,engine:info.runtime.engineVersion};
    writeFileSync(join(out,'manifest.json'),JSON.stringify(meta,null,2)+'\n',{flag:'wx'});
    reserveStudy(meta);
    const started=Date.now();
    let done=0;
    const pool=Array.from({length:Math.min(workers,queue.length)},()=>new Worker(new URL(import.meta.url),
        {workerData:{source,out,stamp,first:q.first},execArgv:[]}));
    try{
        await Promise.all(pool.map(worker=>new Promise((resolve,reject)=>{
            let closed=false,current=queue.shift();
            worker.once('error',reject);
            worker.once('exit',code=>{if(!closed)reject(Error('STUDY_EXIT:'+code))});
            worker.on('message',msg=>{
                try{
                    assert.equal(msg.seed,current.seed);
                    appendFileSync(join(out,'journal.jsonl'),JSON.stringify(msg)+'\n',{flush:true});
                    if(++done%10===0)console.log(done,'studies');
                    if(!queue.length){closed=true;resolve();return}
                    current=queue.shift();
                    worker.postMessage(current);
                }catch(e){reject(e)}
            });
            worker.postMessage(current);
        })));
    }finally{await Promise.all(pool.map(w=>w.terminate()))}
    const summary={n:done,elapsedMs:Date.now()-started};
    writeFileSync(join(out,'completion.json'),JSON.stringify(summary)+'\n',{flag:'wx'});
    console.log(summary);
}
if(parentPort){
    const {source,out,stamp,first}=workerData;
    const staticDispatch=await staticEngine(out,stamp);
    parentPort.on('message',({seed,digest})=>{
        const now=performance.now();
        const pack=readPack(source,seed,'matrix',digest);
        const full=seed-first<48;
        const data=study(pack,staticDispatch,full);
        const bytes=gzipSync(JSON.stringify(data),{level:3});
        writeFileSync(join(out,'branches',seed+'.json.gz'),bytes,{flag:'wx',flush:true});
        verifyShape(pack,data,full);
        parentPort.postMessage({seed,digest:fingerprint(bytes),ms:Math.round(performance.now()-now)});
    });
}else if(import.meta.main)await run(resolve(process.argv[2]),resolve(process.argv[3]),Number(process.argv[4]??1));
