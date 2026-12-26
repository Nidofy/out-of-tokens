import {readFileSync,mkdirSync,writeFileSync,appendFileSync} from 'node:fs';
import {join} from 'node:path';
import {gzipSync,gunzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';
import {performance} from 'node:perf_hooks';
import type {Content} from 'oot-core';
import {timedCash} from './city-panel.js';
import type {Trial} from './city-panel.js';

// Run the actual A/cash cell once, in ascending order on the main thread.
// It will be inserted in the matrix as-is, never rerolled in a worker.
const sha=(x:Buffer)=>createHash('sha256').update(x).digest('hex');
const name=(out:string,seed:number)=>join(out,'single',seed+'.json.gz');
export function measureCash(c:Content,out:string,first:number,last:number){
    const folder=join(out,'single');
    mkdirSync(folder);
    const digests:Record<number,string>={};
    let elapsed=0,bankrupt=0,interrupted=0,commands=0;
    const start=performance.now();
    for(let seed=first;seed<=last;seed++){
        const begin=performance.now();
        const row=timedCash(c,seed);
        const time=performance.now()-begin;
        elapsed+=time;
        commands+=row.commands.length;
        if(row.reason==='bankrupt')bankrupt++;
        else if(row.reason!=='limit')interrupted++;
        const bytes=gzipSync(JSON.stringify(row),{level:3});
        const digest=digests[seed]=sha(bytes);
        writeFileSync(name(out,seed),bytes,{flag:'wx'});
        const entry={seed,time,digest,reason:row.reason,hash:row.endHash,slots:row.score?.to??null};
        appendFileSync(join(folder,'journal.jsonl'),JSON.stringify(entry)+'\n',{flush:true});
    }
    const report={first,last,n:last-first+1,commands,bankrupt,interrupted,workers:1,days:60,
        scenario:'natural',policy:'cash',computeMs:elapsed,withOutputMs:performance.now()-start};
    writeFileSync(join(folder,'completion.json'),JSON.stringify(report,null,2)+'\n',{flag:'wx'});
    return digests;
}
export function loadCash(out:string,seed:number,digest:string){
    const bytes=readFileSync(name(out,seed));
    if(sha(bytes)!==digest)throw Error('SINGLE_DIGEST');
    return JSON.parse(gunzipSync(bytes).toString('utf8')) as Trial;
}
