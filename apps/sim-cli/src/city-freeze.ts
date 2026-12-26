import {execFileSync} from 'node:child_process';
import {existsSync,readFileSync,readdirSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {isDeepStrictEqual} from 'node:util';
import {hash} from 'oot-persistence';
import {evidenceRoot,intervals,verifyRegistry} from './city-seeds.js';
import type {LockedUse} from './city-seeds.js';
import {fingerprint} from './city-worker.js';

const root=resolve(evidenceRoot,'../..');
export const freezeFile='harness/m6/frozen-candidate.json';
export const replicationFile='harness/m6/replication-candidate.json';
export const fileFor=(use:LockedUse)=>use==='replication'?replicationFile:freezeFile;
const product='56eec4ad704bd10ec75bc2178ae6f33e7b9e2f12';
const git=(...args:string[])=>execFileSync('git',args,{cwd:root,encoding:'utf8',maxBuffer:64*1024*1024}).trim();
const paths=['apps','packages','content','scripts','art','tools/m6-legacy-export','pnpm-workspace.yaml','tsconfig.json','package.json','pnpm-lock.yaml',
    'tsconfig.base.json','harness/m6/scenarios','harness/m6/studies','harness/m6/qualification',
    'harness/m6/openings','harness/m6/R50','harness/m6/seed-registry.json','docs/M6_BALANCE_PROTOCOL.md','docs/M6_ACCEPTANCE.md'];
const builds=['apps/sim-cli','apps/web','apps/dsh','packages/oot-core','packages/oot-content',
    'packages/oot-persistence','packages/oot-platform'];
const inventory=(base:string)=>{
    const dir=join(root,base,'dist');
    const files=readdirSync(dir,{recursive:true,withFileTypes:true}).filter(f=>f.isFile())
        .map(f=>join(f.parentPath,f.name).slice(dir.length+1).replaceAll('\\','/')).sort();
    if(!files.length)throw Error('EMPTY_DIST');
    const sum=hash(files.map(f=>[f,fingerprint(readFileSync(join(dir,f)))]));
    return {base,files:files.length,sum};
};
export function requireClean(){
    if(git('status','--porcelain','--untracked-files=normal','--',...paths,freezeFile,replicationFile))throw Error('DIRTY_CANDIDATE');
}
export function requireUnopened(cwd=root,use:LockedUse='formal'){
    // A checkout of the freeze record can look sealed again. Follow every
    // local ref, including the branch that recorded consumption and later
    // merges that might have removed that record from the current tree.
    const previous=execFileSync('git',['log','--all','--full-history','-1','--format=%H','--',
        'harness/m6/openings/'+use+'.json','harness/m6/openings/'+use+'-study.json'],{cwd,encoding:'utf8'});
    if(previous.trim())throw Error('SEEDS_CONSUMED');
}
type Stamp={candidate:string;runtime:{engineVersion:string};contentHash:string;rulesHash:string;
    policyHash:string;scenarioHash:string};
// The second cohort is allowed to change the reservation mechanism only.
// Compare both the product build and the inputs to the experiment.
type Output=ReturnType<typeof inventory>;
export function sameProduct(before:Stamp,after:Stamp,original:Output[],fresh:Output[]){
    const stable=({runtime,contentHash,rulesHash,policyHash}:Stamp)=>({runtime,contentHash,rulesHash,policyHash});
    compareFreeze(stable(before),stable(after));
    const productBuilds=(items:Output[])=>items.filter(x=>x.base!=='apps/sim-cli');
    compareFreeze(builds.slice(1),productBuilds(original).map(x=>x.base));
    compareFreeze(productBuilds(original),productBuilds(fresh));
}
function checkOriginal(id:Stamp,artifacts:Output[]){
    const original=JSON.parse(git('show','2c1af1a548e85861dd5286be166af8ed6850472b:'+freezeFile)) as {subject:Stamp;artifacts:Output[]};
    compareFreeze(product,original.subject.candidate);
    sameProduct(original.subject,id,original.artifacts,artifacts);
    git('diff','--exit-code','2c1af1a548e85861dd5286be166af8ed6850472b','HEAD','--',freezeFile);
    const reservation=intervals.find(([use])=>use==='replication')![3];
    git('merge-base','--is-ancestor',reservation,'HEAD');
    git('diff','--exit-code',reservation,'HEAD','--','harness/m6/scenarios/replication-v1.md',
        'harness/m6/openings/formal.json','harness/m6/openings/formal-study.json',
        'harness/m6/R50/56eec4a/formal-01','harness/m6/R50/8ab4175/train-03','harness/m6/R50/3f9e73b/validation-02');
    const changes=git('diff','--name-only',product,'HEAD','--','packages','content','apps','scripts','art',
        'tools/m6-legacy-export','tsconfig.json','tsconfig.base.json','package.json','pnpm-lock.yaml',
        'pnpm-workspace.yaml','harness/m6/scenarios/policy-v1.md','harness/m6/studies');
    const allowed=new Set(['apps/sim-cli/src/city-seeds.ts','apps/sim-cli/src/city-freeze.ts',
        'apps/sim-cli/src/city-batch.ts','apps/sim-cli/city-seeds.test.ts','apps/sim-cli/city-freeze.test.ts',
        'harness/m6/studies/source.mjs','harness/m6/studies/inputs.mjs','harness/m6/studies/source-check.mjs']);
    if(changes.split('\n').some(f=>f&&!allowed.has(f)))throw Error('EXPERIMENT_CHANGED');
}
export function freezeIdentity<T extends Stamp>(identity:T,workers:number,use:LockedUse='formal'){
    if(!Number.isInteger(workers)||workers<1||workers>16)throw Error('BAD_FROZEN_WORKERS');
    requireUnopened(root,use);
    const queues=verifyRegistry().queues;
    const ready=use==='formal'?queues[3]!.status==='sealed':
        queues[3]!.status==='closed'&&queues[3]!.firstOpen?.candidate===product&&queues[4]!.status==='sealed'&&
        existsSync(join(evidenceRoot,'openings','formal-study.json'))&&workers===10;
    if(queues[1]!.status!=='open'||queues[2]!.status!=='open'||!ready)
        throw Error('INVALID_FREEZE_STAGE');
    if(identity.runtime.engineVersion!=='0.17.0')throw Error('CANDIDATE_VERSION');
    const artifacts=builds.map(inventory);
    if(use==='replication')checkOriginal(identity,artifacts);
    return {version:1,subject:identity,workers,single:'natural/cash',scenario:'matrix',
        source:fingerprint(git('ls-tree','-r','HEAD','--',...paths)),artifacts};
}
export function compareFreeze(expected:unknown,actual:unknown){
    if(!isDeepStrictEqual(expected,actual))throw Error('FROZEN_CANDIDATE_DRIFT');
}
export function frozen<T extends Stamp>(current:T,use:LockedUse='formal'){
    const path=fileFor(use);
    requireClean();
    if(!existsSync(join(root,path)))throw Error('CANDIDATE_NOT_FROZEN');
    const pinned=JSON.parse(git('show','HEAD:'+path)) as {subject:T;workers:number};
    // A record commit after the product checkpoint avoids a self-referential SHA.
    if(pinned.subject.candidate!==git('rev-parse','HEAD^'))throw Error('FREEZE_PARENT_MISMATCH');
    const subject={...current,candidate:pinned.subject.candidate};
    const fresh=freezeIdentity(subject,pinned.workers,use);
    compareFreeze(pinned,fresh);
    return {release:subject,workers:pinned.workers,record:current.candidate};
}
