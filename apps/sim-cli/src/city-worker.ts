import {readFileSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {gzipSync,gunzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';
import {Worker,workerData,parentPort} from 'node:worker_threads';
import {loadCityCandidate} from 'oot-content';
import {loadCash} from './city-timing.js';
import {simulateSeed,verifyPack} from './city-panel.js';
import type {Pack} from './city-panel.js';
import type {BatchRequest,Scenario} from './city-seeds.js';

export const fingerprint=(data:Buffer|string)=>createHash('sha256').update(data).digest('hex');
export const packPath=(out:string,seed:number)=>join(out,'seeds',seed+'.json.gz');
export function readPack(out:string,seed:number,scenario:Scenario,digest:string){
    const bytes=readFileSync(packPath(out,seed));
    if(fingerprint(bytes)!==digest)throw Error('SEED_FILE_MISMATCH');
    const pack=JSON.parse(gunzipSync(bytes).toString('utf8')) as Pack;
    verifyPack(pack,seed,scenario);
    return pack;
}
export interface Progress {seed:number;digest:string;ms:number;failed:number}

type Inputs=Pick<BatchRequest,'scenario'|'out'> & {standard?:Record<number,string>};
function runner({scenario,out,standard}:Inputs){
    const c=loadCityCandidate();
    return (seed:number):Progress=>{
        const before=performance.now();
        const pack=simulateSeed(c,seed,scenario,standard?loadCash(out,seed,standard[seed]!):undefined);
        const bytes=gzipSync(JSON.stringify(pack),{level:3});
        writeFileSync(packPath(out,seed),bytes,{flag:'wx',flush:true});
        verifyPack(pack,seed,scenario);
        return {seed,ms:Math.round(performance.now()-before),digest:fingerprint(bytes),
            failed:pack.trials.filter(t=>t.error||t.reason.includes('timeout')).length};
    };
}

if(parentPort&&workerData?.cityBatch===true){
    const simulate=runner(workerData);
    parentPort.on('message',(seed:number)=>parentPort!.postMessage(simulate(seed)));
}

export async function runWorkers(request:BatchRequest & Inputs,record:(r:Progress)=>void){
    const {first,last,workers}=request;
    if(workers===1){
        const simulate=runner(request);
        for(let seed=first;seed<=last;seed++)record(simulate(seed));
        return;
    }
    let next=first;
    const pool=Array.from({length:Math.min(workers,last-first+1)},()=>new Worker(new URL(import.meta.url),{
        execArgv:[],workerData:{...request,cityBatch:true}
    }));
    try{
        await Promise.all(pool.map(worker=>new Promise<void>((resolve,reject)=>{
            let done=false,seed=next++;
            worker.once('exit',code=>{if(!done)reject(Error('EARLY_WORKER_EXIT:'+code))});
            worker.once('error',reject);
            worker.on('message',(r:Progress)=>{
                try{
                    if(r.seed!==seed)throw Error('OUT_OF_ORDER_SEED');
                    record(r);
                    if(next>last){done=true;resolve();return}
                    seed=next++;
                    worker.postMessage(seed);
                }catch(error){reject(error)}
            });
            worker.postMessage(seed);
        })));
    }finally{
        await Promise.all(pool.map(w=>w.terminate()));
    }
}
