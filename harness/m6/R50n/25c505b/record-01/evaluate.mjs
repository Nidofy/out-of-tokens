import {pathToFileURL} from 'node:url';
import {Worker,parentPort,workerData} from 'node:worker_threads';
import {readFileSync,appendFileSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {performance} from 'node:perf_hooks';
import assert from 'node:assert/strict';
const root=process.cwd(),here=import.meta.dirname;
if(parentPort){
    const {createInitialState,liquidCash}=await import(pathToFileURL(resolve(root,'packages/oot-core/dist/index.js')));
    const {loadCityCandidate}=await import(pathToFileURL(resolve(root,'packages/oot-content/dist/index.js')));
    const {episode,root:start}=await import(pathToFileURL(resolve(root,'apps/sim-cli/dist/city-episode.js')));
    const {decideWork}=await import('./candidate.mts');
    const c=loadCityCandidate();
    parentPort.on('message',seed=>{
        assert.ok((seed>=260001&&seed<=260300)||seed===41);
        const s=createInitialState(c,seed),enter=[],t0=performance.now();
        let week=[],breaches=0,lo=5000,stops=0;
        const test=episode(c,start(s),480,b=>decideWork(b,workerData.policy),(s,a,r,b)=>{
            const n=r.state;
            if(s.absoluteSlot!==n.absoluteSlot&&n.absoluteSlot%28===0)week.push(Math.round(liquidCash(n)));
            if(s.campaign.chapter!==n.campaign.chapter)enter.push(n.absoluteSlot);
            if(s.absoluteSlot===56&&n.absoluteSlot===56||n.absoluteSlot>=56)lo=Math.min(lo,Math.round(liquidCash(n)));
            if(n.ledger.length>s.ledger.length)breaches+=n.ledger.slice(s.ledger.length).filter(x=>x.reason.startsWith('breach:')).length;
            stops+=r.events.filter(e=>e.type==='ResourceStopped').length;
        },4);
        const n=test.state;
        parentPort.postMessage({seed,stop:test.reason,error:test.error,chapter:n.campaign.chapter,enter,slot:n.absoluteSlot,
            cash:Math.round(liquidCash(n)),lo,week,breaches,stops,ms:Math.round(performance.now()-t0),
            ...(test.reason!=='reached'?{commands:test.commands}:{} )});
    });
}else{
    const [count='50',policy='cash',nt='2',from='1']=process.argv.slice(2),n=Number(count);
    assert.ok(n>=1&&n<=300&&+from>=1&&n+(+from)-1<=300);
    const queue=Array.from({length:n},(_,i)=>260000+i+Number(from));
    const all=[],journal=resolve(here,'out-'+policy+'-'+count+'-'+from+'.jsonl');
    writeFileSync(journal,'',{flag:'wx'});
    const pool=Array.from({length:Number(nt)},()=>new Worker(new URL(import.meta.url),{workerData:{policy},execArgv:[]}));
    try {
        await Promise.all(pool.map(w=>new Promise((resolve,reject)=>{
            w.on('error',reject);
            w.on('message',row=>{
                all.push(row);
                appendFileSync(journal,JSON.stringify(row)+'\n');
                if(all.length%25===0)console.log(all.length,all.filter(x=>x.stop!=='reached').length);
                if(queue.length)w.postMessage(queue.shift());else resolve();
            });
            if(queue.length)w.postMessage(queue.shift());else resolve();
        })));
    }finally{await Promise.all(pool.map(w=>w.terminate()))}
    const missed=all.filter(x=>x.stop!=='reached');
    console.log('n',all.length,'missed',missed.length,'avgSlot',Math.round(all.reduce((s,x)=>s+x.slot,0)/n),
        'breaches',all.reduce((s,x)=>s+x.breaches,0),'avgCash',Math.round(all.reduce((s,x)=>s+x.cash,0)/n));
    for(const x of missed.slice(0,15))console.log(x.seed,x.stop,x.error,x.enter,x.slot,x.cash,x.week.slice(-3));
}
