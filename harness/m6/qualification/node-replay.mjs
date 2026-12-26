// node node-replay.mjs <completed matrix or development directory> <new evidence directory> [workers]
import {mkdirSync,readFileSync,writeFileSync,appendFileSync} from 'node:fs';
import {gzipSync,gunzipSync} from 'node:zlib';
import {join,resolve} from 'node:path';
import {Worker,parentPort,workerData} from 'node:worker_threads';
import {createInitialState,dispatchCommand,engineVersion} from '../../../packages/oot-core/dist/index.js';
import {loadCityCandidate} from '../../../packages/oot-content/dist/index.js';
import {hash,hashRules} from '../../../packages/oot-persistence/dist/index.js';
import {commandLog,verifyOrigins,verifyPack} from '../../../apps/sim-cli/dist/city-panel.js';
import {fingerprint,readPack} from '../../../apps/sim-cli/dist/city-worker.js';
import {trace} from './trace.mjs';
import assert from 'node:assert/strict';

const c=loadCityCandidate(),api={c,createInitialState,dispatchCommand,hash};
const put=(out,name,data)=>writeFileSync(join(out,name+'.json'),JSON.stringify(data,null,2)+'\n',{flag:'wx'});
const get=(dir,file)=>JSON.parse(readFileSync(join(dir,file+'.json'),'utf8'));
if(parentPort){
    const {source,out,dev}=workerData;
    parentPort.on('message',async({seed,digest})=>{
        const pack=dev?JSON.parse(gunzipSync(readFileSync(join(source,'pack.json.gz')))):readPack(source,seed,'matrix',digest);
        verifyPack(pack,seed,'matrix');
        verifyOrigins(c,pack);
        const lookup=scenario=>pack.trials.find(t=>t.policy==='intel'&&t.scenario===scenario);
        const late=lookup('chapter2'),trial=late.origin?late:lookup('natural');
        const commands=commandLog(pack,trial),text=JSON.stringify(commands);
        const expected=await trace(api,seed,commands);
        const {prefix,hash:initial}=trial.origin;
        assert.equal(expected.windows.find(w=>w[0]===prefix)?.[2],initial,'chapter origin');
        const final=expected.windows.at(-1)[2];
        assert.equal(trial.endHash,final);
        const raw=JSON.stringify(expected);
        const data=gzipSync(JSON.stringify({seed,text,expected}),{level:3});
        writeFileSync(join(out,'seeds',seed+'.json.gz'),data,{flag:'wx'});
        parentPort.postMessage({seed,source:digest,scenario:trial.scenario,prefix,initial,commands:commands.length,
            commandText:fingerprint(text),windows:expected.windows.length,final,trace:fingerprint(raw),file:fingerprint(data)});
    });
}else{
    const source=resolve(process.argv[2]),out=resolve(process.argv[3]),workers=Number(process.argv[4]??1);
    assert.ok(Number.isInteger(workers)&&workers>=1&&workers<=16);
    const dev=process.argv[5]==='development';
    const candidate=dev?null:get(source,'manifest');
    if(!dev){
        assert.equal(candidate.request.scenario,'matrix');
        assert.equal(candidate.contentHash,hash(c));
        assert.equal(candidate.rulesHash,hashRules(c));
        assert.equal(candidate.runtime.engineVersion,engineVersion);
        assert.equal(get(source,'completion').failed,0);
    }
    const q=candidate?.request??{first:41,last:41,use:'development'};
    const queue=dev?[{seed:41,digest:fingerprint(readFileSync(join(source,'pack.json.gz')))}]:
        readFileSync(join(source,'journal.jsonl'),'utf8').trim().split(/\r?\n/).map(x=>JSON.parse(x)).sort((a,b)=>a.seed-b.seed);
    assert.equal(queue.length,q.last-q.first+1);
    queue.forEach(({seed},i)=>assert.equal(seed,q.first+i));
    if(q.use==='formal')assert.equal(queue.length,1000);
    mkdirSync(out);mkdirSync(join(out,'seeds'));
    put(out,'manifest',{candidate:candidate?.candidate??null,request:q,workers,node:process.version,
        engineVersion,content:c.version,contentHash:hash(c),rulesHash:hashRules(c),route:'chapter2-intel or unreached natural-intel',
        observer:fingerprint(readFileSync(new URL('./trace.mjs',import.meta.url)))});
    const pool=Array.from({length:Math.min(queue.length,workers)},()=>new Worker(new URL(import.meta.url),
        {workerData:{dev,source,out},execArgv:[]}));
    let done=0,commands=0,windows=0;
    const t=performance.now();
    try{
        await Promise.all(pool.map(w=>new Promise((resolve,reject)=>{
            let end=false,current=queue.shift();
            w.once('error',reject);
            w.once('exit',code=>{if(!end)reject(Error('TRACE_WORKER_EXIT '+code))});
            w.on('message',row=>{
                try{
                    assert.equal(row.seed,current.seed);
                    appendFileSync(join(out,'journal.jsonl'),JSON.stringify(row)+'\n',{flush:true});
                    commands+=row.commands;windows+=row.windows;
                    if(++done%25===0)console.log(done,commands,windows);
                    if(!queue.length){end=true;resolve();return}
                    current=queue.shift();w.postMessage(current);
                }catch(e){reject(e)}
            });
            w.postMessage(current);
        })));
    }finally{await Promise.all(pool.map(w=>w.terminate()))}
    const summary={n:done,commands,windows,elapsed:Math.round(performance.now()-t)};
    put(out,'completion',summary);
    console.log(summary);
}
