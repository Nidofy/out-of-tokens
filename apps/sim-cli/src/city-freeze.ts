import {execFileSync} from 'node:child_process';
import {existsSync,readFileSync,readdirSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {isDeepStrictEqual} from 'node:util';
import {hash} from 'oot-persistence';
import {evidenceRoot,verifyRegistry} from './city-seeds.js';
import {fingerprint} from './city-worker.js';

const root=resolve(evidenceRoot,'../..');
export const freezeFile='harness/m6/frozen-candidate.json';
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
    if(git('status','--porcelain','--untracked-files=normal','--',...paths,freezeFile))throw Error('DIRTY_CANDIDATE');
}
export function requireUnopened(cwd=root){
    // A checkout of the freeze record can look sealed again. Follow every
    // local ref, including the branch that recorded consumption and later
    // merges that might have removed that record from the current tree.
    const previous=execFileSync('git',['log','--all','--full-history','-1','--format=%H','--',
        'harness/m6/openings/formal.json','harness/m6/openings/formal-study.json'],{cwd,encoding:'utf8'});
    if(previous.trim())throw Error('SEEDS_CONSUMED');
}
type Stamp={candidate:string;runtime:{engineVersion:string};contentHash:string;rulesHash:string;
    policyHash:string;scenarioHash:string};
export function freezeIdentity<T extends Stamp>(identity:T,workers:number){
    if(!Number.isInteger(workers)||workers<1||workers>16)throw Error('BAD_FROZEN_WORKERS');
    requireUnopened();
    const queues=verifyRegistry().queues;
    if(queues[1]!.status!=='open'||queues[2]!.status!=='open'||queues[3]!.status!=='sealed')
        throw Error('INVALID_FREEZE_STAGE');
    if(identity.runtime.engineVersion!=='0.17.0')throw Error('CANDIDATE_VERSION');
    return {version:1,subject:identity,workers,single:'natural/cash',scenario:'matrix',
        source:fingerprint(git('ls-tree','-r','HEAD','--',...paths)),artifacts:builds.map(inventory)};
}
export function compareFreeze(expected:unknown,actual:unknown){
    if(!isDeepStrictEqual(expected,actual))throw Error('FROZEN_CANDIDATE_DRIFT');
}
export function frozen<T extends Stamp>(current:T){
    requireClean();
    if(!existsSync(join(root,freezeFile)))throw Error('CANDIDATE_NOT_FROZEN');
    const pinned=JSON.parse(git('show','HEAD:'+freezeFile)) as {subject:T;workers:number};
    // A record commit after the product checkpoint avoids a self-referential SHA.
    if(pinned.subject.candidate!==git('rev-parse','HEAD^'))throw Error('FREEZE_PARENT_MISMATCH');
    const subject={...current,candidate:pinned.subject.candidate};
    const fresh=freezeIdentity(subject,pinned.workers);
    compareFreeze(pinned,fresh);
    return {release:subject,workers:pinned.workers,record:current.candidate};
}
