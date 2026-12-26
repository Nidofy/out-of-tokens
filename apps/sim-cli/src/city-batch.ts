import {execFileSync} from 'node:child_process';
import {appendFileSync,mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import {arch,cpus,platform,release,totalmem} from 'node:os';
import {dirname,join,resolve} from 'node:path';
import {engineVersion} from 'oot-core';
import {loadCityCandidate} from 'oot-content';
import {hash,hashRules} from 'oot-persistence';
import {evidenceRoot,markOpening,parseBatch,verifyRegistry} from './city-seeds.js';
import type {BatchRequest} from './city-seeds.js';
import {fingerprint,runWorkers} from './city-worker.js';
import type {Progress} from './city-worker.js';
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
        scenarioHash:group(['harness/m6/scenarios/policy-v1.md',...['episode','panel','measures','accounts','statistics','report','worker','batch']
            .map(n=>'apps/sim-cli/src/city-'+n+'.ts')])};
}
function guard(request:BatchRequest){
    if(request.use==='formal')throw Error('CANDIDATE_NOT_FROZEN');
    if(git('status','--porcelain','--untracked-files=normal','--','apps','packages','content',
        'package.json','pnpm-lock.yaml','harness/m6/scenarios'))throw Error('DIRTY_CANDIDATE');
}
export async function batch(args:string[]){
    const request=parseBatch(args,verifyRegistry());
    guard(request);
    const id=identity(),out=resolve(request.out),started=Date.now();
    mkdirSync(dirname(out),{recursive:true});
    mkdirSync(out);
    mkdirSync(join(out,'seeds'));
    json(out,'manifest.json',{...id,request,command:['pnpm','sim:city','batch',...args],
        started:new Date(started).toISOString(),data:'seeds/*.json.gz'});
    const journal=join(out,'journal.jsonl'),progress:Progress[]=[];
    writeFileSync(journal,'',{flag:'wx'});
    markOpening(request.use,id.candidate);
    try{
        await runWorkers(request,r=>{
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
