// Only synthetic identifiers and a disposable directory. No batch is run.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {join} from 'node:path';
import {execFileSync} from 'node:child_process';
import {mkdtempSync,readFileSync,existsSync,mkdirSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {checkMatrix,claimOnce,requireUnclaimed} from './source.mjs';

test('formal input requires the exact frozen identity and one exclusive claim',()=>{
    const current={candidate:'a'.repeat(40),contentVersion:'sample',contentHash:'x',rulesHash:'y',
        policyHash:'p',scenarioHash:'s',runtime:{engineVersion:'dev'}};
    const m={...current,request:{use:'formal',first:41,last:41,scenario:'matrix',workers:1},record:'b'.repeat(40)};
    const registry=[{purpose:'formal',status:'closed',first:41,last:41,firstOpen:{candidate:m.candidate}}];
    const proof={version:1,scenario:'matrix',workers:1,subject:current};
    const check=(source,stamp=proof)=>checkMatrix(source,current,{failed:0,count:45},
        [{seed:41,failed:0,digest:'c'.repeat(64)}],registry,stamp);
    check(m);
    const extra={...m,request:{...m.request,use:'replication'}};
    const first={failed:0,count:45},row=[{seed:41,failed:0,digest:'d'.repeat(64)}];
    const queue=[{...registry[0],purpose:'replication'}];
    checkMatrix(extra,current,first,row,queue,proof);
    assert.throws(()=>check(extra));
    assert.throws(()=>checkMatrix(extra,current,first,row,queue,null));
    assert.throws(()=>checkMatrix(extra,current,first,row,[{...queue[0],last:42}],proof));
    for(const key of ['policyHash','contentHash','scenarioHash','rulesHash'])assert.throws(()=>check({...m,[key]:'wrong'}));
    assert.throws(()=>check({...m,runtime:{engineVersion:'wrong'}}));
    assert.throws(()=>check(m,null));
    assert.throws(()=>check(m,{...proof,workers:2}));
    const file=join(mkdtempSync(join(tmpdir(),'oot-study-')),'one.json');
    claimOnce(file,m);
    assert.throws(()=>claimOnce(file,{...m,record:'replacement'}),/EEXIST/);
    assert.deepEqual(JSON.parse(readFileSync(file,'utf8')),m);
});

test('study reservation survives a merge that discarded its only visible copy',()=>{
    const cwd=mkdtempSync(join(tmpdir(),'oot-study-history-'));
    const env=Object.fromEntries(Object.entries(process.env).filter(([key])=>!/^GIT_/i.test(key)));
    const git=(...args)=>execFileSync('git',['-c','user.name=Fixture','-c','user.email=fixture@localhost',
        '-c','commit.gpgsign=false',...args],{cwd,env,encoding:'utf8'}).trim();
    git('init','--quiet','--template=','-b','sealed');
    assert.ok(existsSync(join(cwd,'.git/HEAD')));
    git('commit','--allow-empty','--quiet','-m','fixture');
    requireUnclaimed(cwd);
    git('switch','--detach','--quiet');
    const file='harness/m6/openings/formal-study.json';
    mkdirSync(join(cwd,'harness/m6/openings'),{recursive:true});
    claimOnce(join(cwd,file),{fixture:true});
    git('add','--',file);
    git('commit','--quiet','-m','synthetic claim');
    const other=git('rev-parse','HEAD');
    git('switch','--quiet','sealed');
    git('merge','--quiet','--no-ff','-s','ours','-m','discard synthetic file',other);
    assert.ok(!existsSync(join(cwd,file)));
    assert.equal(git('log','--all','-1','--format=%H','--',file),'');
    assert.throws(()=>requireUnclaimed(cwd),/FORMAL_STUDY_CONSUMED/);
    requireUnclaimed(cwd,'replication');
    const extra='harness/m6/openings/replication-study.json';
    mkdirSync(join(cwd,'harness/m6/openings'),{recursive:true});
    claimOnce(join(cwd,extra),{fixture:true});
    git('add','--',extra);
    git('commit','--quiet','-m','synthetic second claim');
    assert.throws(()=>requireUnclaimed(cwd,'replication'),/FORMAL_STUDY_CONSUMED/);
});
