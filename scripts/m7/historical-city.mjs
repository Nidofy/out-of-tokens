// Load the original 0.19.1 dispatcher and its matching public decision
// surface from Git. Hold the strategies and windows fixed. No historical working tree or saves written.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {Worker,workerData} from 'node:worker_threads';
import {gzipSync} from 'node:zlib';
import {hash} from '../../packages/oot-persistence/dist/index.js';
import {policies,decisionLimit} from '../../apps/sim-cli/dist/city-work-policy.js';
import {policyFor} from '../../apps/sim-cli/dist/city-market-policy.js';
import {meters,beforeMeasurement} from '../../apps/sim-cli/dist/city-measures.js';
import {c,root,seeds,splits,tally,sum} from './balance-kit.mjs';
import {loadReference} from './reference-engine.mjs';

const reference='1d919b65953204723a4a5f702e2af20a50be69d2';
const parallel=process.argv.includes('--parallel')&&!workerData;
const {engine}=parallel?{}:await loadReference(reference,true);
const createWorkDecisions=content=>(state,i)=>engine.observeDecisions(state,content,i);
const fresh=seed=>engine.createInitialState(c,seed);
if(!parallel)assert.equal(fresh(710101).engineVersion,'0.19.1');
function apply(s,cmd){
    const r=engine.dispatchCommand(s,cmd,c);
    assert.equal(r.error,null,JSON.stringify([s.seed,s.absoluteSlot,cmd,r.error]));
    return r;
}
function play(start,slots,policy,options){
    let {state,inSlot}=start;
    const measurement=meters(c,state),observe=createWorkDecisions(c),decide=policyFor(policy,options);
    const until=state.absoluteSlot+slots,commands=[];
    while(state.absoluteSlot<until&&!state.bankrupt){
        assert.ok(inSlot<decisionLimit);
        const board=observe(state,start.prefix.length+commands.length),cmd=decide(board);
        const r=apply(state,cmd);
        measurement.record(beforeMeasurement(state,cmd),cmd,r,board);
        inSlot=r.state.absoluteSlot===state.absoluteSlot?inSlot+1:0;
        commands.push(cmd);
        state=r.state;
    }
    const run={state,commands,inSlot,reason:state.bankrupt?'bankrupt':'limit',error:null};
    return {state,score:measurement.finish(run),commandHash:hash(commands),endHash:hash(state)};
}
const rows=[],operating=[];
const tasks=splits.flatMap(split=>seeds(split,101,32).map((seed,index)=>({split,seed,index})));
if(parallel){
    const parts=await Promise.all([0,1,2,3].map(index=>new Promise((resolve,reject)=>{
        const worker=new Worker(new URL(import.meta.url),{workerData:{index}});
        worker.once('message',resolve);
        worker.once('error',reject);
        worker.once('exit',code=>{if(code)reject(Error('historical worker '+index+' exited '+code));});
    })));
    rows.push(...parts.flatMap(p=>p.rows).sort((a,b)=>a.seed-b.seed));
    operating.push(...parts.flatMap(p=>p.operating));
}else for(const [i,split] of splits.entries()){
    for(const {seed,index} of tasks.filter(x=>x.split===split)){
        if(workerData&&index%4!==workerData.index)continue;
        let state=fresh(seed),inSlot=0;
        const prefix=[],observe=createWorkDecisions(c),decide=policyFor('cash');
        for(const chapter of [2,3,4]){
            while(state.campaign.chapter<chapter){
                assert.ok(inSlot<decisionLimit&&state.absoluteSlot<480&&!state.bankrupt);
                const cmd=decide(observe(state,prefix.length)),r=apply(state,cmd);
                inSlot=r.state.absoluteSlot===state.absoluteSlot?inSlot+1:0;
                prefix.push(cmd);
                state=r.state;
            }
            const startHash=hash(state);
            for(const policy of policies){
                const run=play({state,prefix,inSlot},112,policy,{maxChapter:chapter});
                const {from,to,details}=run.score;
                assert.equal(to-from,112);
                const city=run.state.campaign.city;
                const rival=city.market.publicOutcomes.filter(x=>x.slot>=from&&x.slot<to&&
                    x.winnerOrgId&&x.winnerOrgId!=='player'&&city.tenders[x.tenderId]?.kind==='public');
                const tenders=details.tenders.filter(t=>t.posted>=from&&t.posted<to);
                rows.push({seed,split,chapter,policy,from,to,startHash,commandHash:run.commandHash,endHash:run.endHash,
                    rivalFailed:tally(rival,r=>r.delivery==='failed'),rivalDelivered:tally(rival,r=>r.delivery==='on-time'),
                    noBid:tally(tenders,t=>t.kind==='public'&&t.noBids),count:tally(tenders,t=>t.relay)});
            }
            assert.equal(hash(state),startHash);
        }
        console.log('history',seed,rows.length);
        if(process.argv.includes('--pilot')){
            console.log(rows.slice(0,9).map(r=>[r.policy,r.commandHash.slice(0,8),r.rivalDelivered]));
            assert.ok(new Set(rows.map(x=>x.commandHash)).size>9);
            process.exit(0);
        }
    }
    if(workerData&&i!==workerData.index)continue;
    const dir=split==='train'?'origins':'validation';
    const {seed,entry,dictionary}=JSON.parse(readFileSync('harness/m7/0190/'+dir+'/commands.json'));
    const opening=entry.map(i=>dictionary[i]);
    const end=opening.reduce((s,cmd)=>apply(s,cmd).state,fresh(seed));
    for(const {id:origin} of c.campaign.origins)for(const iron of [false,true]){
        const cmd={type:'career',action:'graduate',origin,iron},state=apply(end,cmd).state;
        for(const policy of policies){
            const run=play({state,prefix:[...opening,cmd],inSlot:0},240,policy);
            operating.push({key:[split,origin,iron?'iron':'normal'].join('/'),policy,startHash:hash(state),
                commandHash:run.commandHash,endHash:run.endHash,delta:run.score.delta,rest:run.score.rest,chapter:run.score.chapter});
        }
    }
}
if(workerData){
    const {parentPort}=await import('node:worker_threads');
    parentPort.postMessage({rows,operating});
}else{
assert.equal(rows.length,1728);
const first=rows.slice(0,9);
assert.equal(new Set(first.map(r=>r.commandHash)).size,9,'Use the historical public preview as well as its dispatcher');
assert.deepEqual(rows.map(r=>[r.seed,r.chapter,r.policy]),tasks.flatMap(({seed})=>[2,3,4].flatMap(ch=>policies.map(p=>[seed,ch,p]))));
assert.equal(operating.length,180);
const describe=g=>({n:g.length,rivalFailed:sum(g,r=>r.rivalFailed),rivalDelivered:sum(g,r=>r.rivalDelivered),
    noBid:sum(g,r=>r.noBid),exposures:sum(g,r=>r.count)});
const data={rows,operating},three=rows.filter(r=>['cash','trust','warm'].includes(r.policy));
const meta={reference,observer:'0.19.1/observeDecisions',engineVersion:'0.19.1',contentHash:hash(c),rowsHash:hash(data),three:describe(three),nine:describe(rows),
    chapter2:[three,rows].map(g=>describe(g.filter(r=>r.chapter===2)))};
console.log(meta);
const file=root+'balance/historical-0191.json';
if(process.argv.includes('--write')){
    writeFileSync(file,JSON.stringify(meta,null,2)+'\n');
    writeFileSync(file+'.gz',gzipSync(JSON.stringify(data),{level:9}));
}else assert.deepEqual(meta,JSON.parse(readFileSync(file)));
}
