import {test,expect} from 'vitest';
import {mkdtempSync,mkdirSync,writeFileSync,existsSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {loadCityCandidate} from 'oot-content';
import {measureCash,loadCash} from './src/city-timing.js';
import {compareFreeze,fileFor,requireUnopened,sameProduct} from './src/city-freeze.js';
import {readPack,runWorkers} from './src/city-worker.js';
import type {Progress} from './src/city-worker.js';
import {simulateSeed,verifyOrigins} from './src/city-panel.js';

test('B01/X02 · timed fresh cash is the exact matrix cell and the worker cannot replace its command log',async()=>{
    const seed=41,c=loadCityCandidate();
    const out=mkdtempSync(join(tmpdir(),'city-standard-'));
    mkdirSync(join(out,'seeds'));
    const standard=measureCash(c,out,seed,seed);
    expect(()=>loadCash(out,seed,'bad')).toThrow('SINGLE_DIGEST');
    const row=loadCash(out,seed,standard[seed]!);
    expect(()=>simulateSeed(c,seed,'natural',{...row,policy:'warm'})).toThrow('WRONG_SINGLE_RUN');
    const request={scenario:'natural',out,use:'train',workers:1,first:seed,last:seed,standard} as const;
    const journal:Progress[]=[];
    await runWorkers(request,x=>journal.push(x));
    expect(journal).toHaveLength(1);
    const pack=readPack(out,seed,'natural',journal[0]!.digest);
    verifyOrigins(c,pack);
    expect(pack.trials.find(x=>x.policy==='cash')).toEqual(row);
    const ordinary=simulateSeed(c,seed,'natural');
    expect(pack).toEqual(JSON.parse(JSON.stringify(ordinary)));
},45000);
test('B01 · freeze comparison fails closed on content, input, worker or compiled asset drift',()=>{
    const stamp={subject:{candidate:'a',policyHash:'b',contentHash:'c'},workers:2,
        source:'d',artifacts:[{sum:'e',files:12}]};
    compareFreeze(stamp,structuredClone(stamp));
    for(const patch of [{workers:1},{source:'f'},{artifacts:[]},{subject:{...stamp.subject,policyHash:'x'}},
        {subject:{...stamp.subject,contentHash:'x'}},{subject:{...stamp.subject,candidate:'x'}}])
        expect(()=>compareFreeze(stamp,{...stamp,...patch})).toThrow('FROZEN_CANDIDATE_DRIFT');
});

test('B01 · a consumption record on another local ref prevents reopening an older sealed tree',()=>{
    const cwd=mkdtempSync(join(tmpdir(),'city-history-'));
    const env=Object.fromEntries(Object.entries(process.env).filter(([k])=>!/^GIT_/i.test(k)));
    const git=(...args:string[])=>execFileSync('git',['-c','user.name=Fixture','-c','user.email=fixture@localhost',
        '-c','commit.gpgsign=false',...args],{cwd,env,encoding:'utf8'});
    git('init','--quiet','--template=','-b','sealed');
    expect(existsSync(join(cwd,'.git','HEAD'))).toBe(true);
    git('commit','--allow-empty','--quiet','-m','initial state');
    requireUnopened(cwd);
    git('switch','--quiet','-c','evidence');
    const relative='harness/m6/openings/formal.json';
    mkdirSync(join(cwd,'harness/m6/openings'),{recursive:true});
    writeFileSync(join(cwd,relative),'{"fixture":true}\n');
    git('add','--',relative);
    git('commit','--quiet','-m','recorded in a different branch');
    git('switch','--quiet','sealed');
    expect(existsSync(join(cwd,relative))).toBe(false);
    expect(()=>requireUnopened(cwd)).toThrow('SEEDS_CONSUMED');
    requireUnopened(cwd,'replication');
    git('switch','--quiet','evidence');
    const extra='harness/m6/openings/replication-study.json';
    writeFileSync(join(cwd,extra),'{}');
    git('add','--',extra);
    git('commit','--quiet','-m','independent study claim');
    git('switch','--quiet','sealed');
    expect(()=>requireUnopened(cwd,'replication')).toThrow('SEEDS_CONSUMED');
},20000);

test('B01 · the independent cohort changes the CLI only, preserving the six product builds and policy',()=>{
    expect(fileFor('replication')).not.toBe(fileFor('formal'));
    const old={candidate:'a',runtime:{engineVersion:'0.17.0'},contentHash:'x',rulesHash:'y',policyHash:'p',scenarioHash:'old'};
    const next={...old,candidate:'b',scenarioHash:'new'};
    const builds=['apps/sim-cli','apps/web','apps/dsh','packages/oot-core','packages/oot-content',
        'packages/oot-persistence','packages/oot-platform'].map(base=>({base,files:1,sum:'a'}));
    const revised=builds.map((x,i)=>i?x:{...x,sum:'b'});
    sameProduct(old,next,builds,revised);
    for(const drift of [{policyHash:'z'},{contentHash:'z'},{rulesHash:'z'},{runtime:{engineVersion:'dev'}}])
        expect(()=>sameProduct(old,{...next,...drift},builds,revised)).toThrow('FROZEN_CANDIDATE_DRIFT');
    for(const k of [1,2,3,4,5,6]){
        const changed=revised.map((x,i)=>i===k?{...x,sum:'c'}:x);
        expect(()=>sameProduct(old,next,builds,changed)).toThrow('FROZEN_CANDIDATE_DRIFT');
        expect(()=>sameProduct(old,next,builds.slice(0,k),revised.slice(0,k))).toThrow('FROZEN_CANDIDATE_DRIFT');
    }
});
