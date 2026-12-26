import {execFileSync} from 'node:child_process';
import {appendFileSync,mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import {arch,cpus,platform,release,totalmem} from 'node:os';
import {dirname,join,resolve} from 'node:path';
import {engineVersion} from 'oot-core';
import {loadCityCandidate} from 'oot-content';
import {hash,hashRules} from 'oot-persistence';
import {evidenceRoot,markOpening,oneShot,parseBatch,verifyRegistry} from './city-seeds.js';
import {fingerprint,runWorkers} from './city-worker.js';
import type {Progress} from './city-worker.js';
import {frozen,requireClean} from './city-freeze.js';
import {measureCash} from './city-timing.js';
import {json,summarize} from './city-report.js';

export const root=resolve(evidenceRoot,'../..');
const git=(...args:string[])=>execFileSync('git',args,{cwd:root,encoding:'utf8'}).trim();
const digest=(name:string)=>fingerprint(readFileSync(resolve(root,name)));
const group=(names:string[])=>hash(names.map(n=>[n,digest(n)]));
export function identity(){
    const content=loadCityCandidate(),processors=cpus();
    return {candidate:git('rev-parse','HEAD'),baseline:'04748e1',
        runtime:{engineVersion,node:process.version,os:[platform(),release(),arch()].join(' '),
            cpu:processors[0]?.model,logical:processors.length,totalmem:totalmem()},
        contentVersion:content.version,contentHash:hash(content),rulesHash:hashRules(content),
        policyHash:group(['apps/sim-cli/src/city-work-policy.ts','apps/sim-cli/src/city-market-policy.ts']),
        scenarioHash:group(['harness/m6/scenarios/policy-v1.md',...['episode','panel','measures','accounts','statistics','report','worker','batch','seeds','timing','freeze']
            .map(n=>'apps/sim-cli/src/city-'+n+'.ts')])};
}
export async function batch(args:string[]){
    const request=parseBatch(args,verifyRegistry());
    requireClean();
    const current=identity();
    const lock=oneShot(request.use)?frozen(current,request.use):null;
    if(lock)request.workers=lock.workers;
    const id=lock?.release??current,out=resolve(request.out),started=Date.now();
    mkdirSync(dirname(out),{recursive:true});
    mkdirSync(out);
    mkdirSync(join(out,'seeds'));
    json(out,'manifest.json',{...id,request,record:lock?.record??null,command:['pnpm','sim:city','batch',...args],
        started:new Date(started).toISOString(),data:'seeds/*.json.gz'});
    const journal=join(out,'journal.jsonl'),progress:Progress[]=[];
    writeFileSync(journal,'',{flag:'wx'});
    markOpening(request.use,id.candidate);
    try{
        const inputs=lock?{...request,standard:measureCash(loadCityCandidate(),out,request.first,request.last)}:request;
        await runWorkers(inputs,r=>{
            appendFileSync(journal,JSON.stringify(r)+'\n',{flush:true});
            progress.push(r);
            if(progress.length%10===0||r.failed)
                console.log(progress.length,'/',request.last-request.first+1,r.seed,r.failed);
        });
        const summary=summarize(loadCityCandidate(),request,progress);
        const result={elapsedMs:Date.now()-started,count:summary.count,missing:summary.missing,
            failed:summary.hard.length,holm:summary.holmRejected};
        json(out,'completion.json',result);
        console.log(JSON.stringify(result));
        if(result.failed)process.exitCode=1;
    }catch(error){
        json(out,'interrupted.json',{error:String(error),completed:progress.length});
        throw error;
    }
}
