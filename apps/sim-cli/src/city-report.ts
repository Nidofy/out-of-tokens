import {appendFileSync,mkdirSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {hash,replay,save} from 'oot-persistence';
import type {Content} from 'oot-core';
import {liquidCash} from 'oot-core';
import {cents} from './city-accounts.js';
import {cases,commandLog,keyOf,matrix,verifyOrigins} from './city-panel.js';
import type {Trial} from './city-panel.js';
import type {Outcome} from './city-measures.js';
import {average,comparisons,describe,infer} from './city-statistics.js';
import {policies,order} from './city-work-policy.js';
import {readPack} from './city-worker.js';
import type {Progress} from './city-worker.js';
import type {BatchRequest} from './city-seeds.js';

export function json(out:string,name:string,data:unknown){
    writeFileSync(join(out,name),JSON.stringify(data,null,2)+'\n',{flag:'wx'});
}
export function csv<T extends object>(rows:T[]){
    const escape=(s:unknown)=>{
        const x=s==null?'':String(s);
        return /[,"\r\n]/.test(x)?'"'+x.replaceAll('"','""')+'"':x;
    };
    if(!rows.length)return '';
    const columns=Object.keys(rows[0]!) as (keyof T)[];
    return [columns.join(','),...rows.map(x=>columns.map(k=>escape(x[k])).join(','))].join('\n')+'\n';
}
const features=['from','to','chapter','bankrupt','commands','bids','wins','signs','fulfilled','failed','pending',
    'scouts','rest','slots','overtime','stops','crises','earned','contribution','margin','begin','finish','delta'] as const;
function row(t:Trial){
    const x=t.score,d=x?.details;
    const scores=Object.fromEntries(features.map(k=>[k,x?.[k]??null])) as {
        [K in typeof features[number]]:Outcome[K]|null
    };
    return {seed:t.seed,scenario:t.scenario,policy:t.policy,reason:t.reason,error:t.error,
        prefix:t.origin?.prefix??null,initial:t.origin?.hash??null,final:t.endHash,...scores,
        chapter1:d?.chapters[1]??null,chapter2:d?.chapters[2]??null,chapter3:d?.chapters[3]??null,
        chapter4:d?.chapters[4]??null,first:d?.completed[0]?.slot??null,next:d?.completed[1]?.slot??null,
        firstKind:d?.completed[0]?.kind??null,nextKind:d?.completed[1]?.kind??null,
        cityFirst:d?.deliveries[0]??null,cityNext:d?.deliveries[1]??null,
        rescue:d?.tenders.filter(x=>x.kind==='rescue').length??null,
        subcontract:d?.tenders.filter(x=>x.kind==='subcontract').length??null};
}
type Row=ReturnType<typeof row>;

function aggregate(rows:Row[]){
    const active=rows.filter(x=>x.initial&&x.delta!==null);
    const stats=(k:keyof Row)=>describe(active.flatMap(r=>{
        const v=r[k];return typeof v==='number'?[v]:[];
    }));
    const distribution=Object.fromEntries([...features,'first','next','cityFirst','cityNext','rescue','subcontract'].
        filter(k=>k!=='bankrupt').map(k=>[k,stats(k as keyof Row)]));
    const ratio=(n:number)=>active.length?n/active.length:null;
    return {requested:rows.length,n:active.length,missing:rows.length-active.length,
        reasons:Object.fromEntries([...new Set(rows.map(x=>x.reason))].map(k=>[k,rows.filter(x=>x.reason===k).length])),
        bankrupt:ratio(active.filter(x=>x.bankrupt).length),zeroBids:ratio(active.filter(x=>!x.bids).length),
        reach:[1,2,3,4].map(i=>{
            const result=stats(('chapter'+i) as keyof Row);
            return {chapter:i,rate:ratio(result.n),slot:result};
        }),distribution};
}
function chooseReplays(rows:Row[]){
    const keys=new Set<string>();
    for(const name of cases)for(const p of policies){
        const group=rows.filter(x=>x.scenario===name&&x.policy===p);
        const active=group.filter(x=>x.delta!==null);
        const worst=active.reduce<Row|undefined>((prev,x)=>!prev||x.delta!<prev.delta!?x:prev,undefined);
        for(const row of [active[0],worst,group.find(x=>x.bankrupt),group.find(x=>!x.initial),
            ...group.filter(x=>x.error||x.reason.includes('timeout'))])if(row)keys.add(keyOf(row));
    }
    return keys;
}
function representatives(c:Content,request:BatchRequest,digests:Map<number,string>,rows:Row[]){
    const folder=join(request.out,'replays');
    mkdirSync(folder);
    const keys=chooseReplays(rows),proofs:{key:string;hash:string;commands:number}[]=[];
    for(const [seed,digest] of digests){
        if(![...keys].some(x=>x.startsWith(seed+'-')))continue;
        const pack=readPack(request.out,seed,request.scenario,digest);
        for(const t of pack.trials){
            const key=keyOf(t);
            if(!keys.has(key))continue;
            const log=commandLog(pack,t);
            if(t.error||!t.origin||t.reason==='timeout'){
                json(folder,key+'-diagnostic.json',{reason:t.reason,error:t.error,seed,commands:log});
                continue;
            }
            const state=replay(c,seed,log),actual=hash(state);
            if(actual!==t.endHash||cents(liquidCash(state))!==t.score?.finish)throw Error('REPLAY_DIVERGENCE:'+key);
            writeFileSync(join(folder,key+'.json'),save(c,seed,log,state),{flag:'wx'});
            proofs.push({key,hash:actual,commands:log.length});
        }
    }
    return proofs;
}
export function summarize(c:Content,request:BatchRequest,progress:Progress[]){
    const {out,scenario,first,last}=request;
    const seeds=Array.from({length:last-first+1},(_,i)=>first+i),rows:Row[]=[];
    const digests=new Map([...progress].sort((a,b)=>a.seed-b.seed).map(p=>[p.seed,p.digest]));
    if(digests.size!==seeds.length||progress.length!==seeds.length)throw Error('INCOMPLETE_QUEUE');
    const trace=join(out,'event-trace.jsonl');
    writeFileSync(trace,'',{flag:'wx'});
    for(const seed of seeds){
        const pack=readPack(out,seed,scenario,digests.get(seed)!);
        verifyOrigins(c,pack);
        for(const t of pack.trials)rows.push(row(t));
        appendFileSync(trace,pack.trials.map(x=>JSON.stringify({key:keyOf(x),details:x.score?.details??null})).join('\n')+'\n');
    }
    if(rows.length!==seeds.length*policies.length*matrix(scenario).length)throw Error('ROW_COUNT');
    writeFileSync(join(out,'runs.csv'),csv(rows),{flag:'wx'});
    const pairs=comparisons(rows,seeds);
    writeFileSync(join(out,'pairs.csv'),csv(pairs),{flag:'wx'});
    const reports=matrix(scenario).flatMap(name=>[...policies].sort(order).map(policy=>({
        scenario:name,policy,...aggregate(rows.filter(x=>x.scenario===name&&x.policy===policy))
    })));
    const hard=rows.filter(x=>x.error||x.reason.includes('timeout')||
        x.delta!==null&&!Number.isSafeInteger(x.delta)).map(keyOf);
    const summary={scenario,range:[first,last],count:rows.length,inference:infer,hard,
        missing:rows.filter(x=>x.delta===null).length,reports,
        meanSeedMs:average(progress.map(x=>x.ms)),holmRejected:pairs.filter(x=>x.reject).length};
    json(out,'summary.json',summary);
    json(out,'verified.json',representatives(c,request,digests,rows));
    return summary;
}
