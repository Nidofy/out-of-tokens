// Only synthetic identifiers and a disposable directory. No batch is run.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {join} from 'node:path';
import {mkdtempSync,readFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {checkMatrix,claimOnce} from './source.mjs';

test('formal input requires the exact frozen identity and one exclusive claim',()=>{
    const current={candidate:'a'.repeat(40),contentVersion:'sample',contentHash:'x',rulesHash:'y',
        policyHash:'p',scenarioHash:'s',runtime:{engineVersion:'dev'}};
    const m={...current,request:{use:'formal',first:41,last:41,scenario:'matrix',workers:1},record:'b'.repeat(40)};
    const registry=[{purpose:'formal',status:'closed',first:41,last:41,firstOpen:{candidate:m.candidate}}];
    const proof={version:1,scenario:'matrix',workers:1,subject:current};
    const check=(source,stamp=proof)=>checkMatrix(source,current,{failed:0,count:45},
        [{seed:41,failed:0,digest:'c'.repeat(64)}],registry,stamp);
    check(m);
    for(const key of ['policyHash','contentHash','scenarioHash','rulesHash'])assert.throws(()=>check({...m,[key]:'wrong'}));
    assert.throws(()=>check({...m,runtime:{engineVersion:'wrong'}}));
    assert.throws(()=>check(m,null));
    assert.throws(()=>check(m,{...proof,workers:2}));
    const file=join(mkdtempSync(join(tmpdir(),'oot-study-')),'one.json');
    claimOnce(file,m);
    assert.throws(()=>claimOnce(file,{...m,record:'replacement'}),/EEXIST/);
    assert.deepEqual(JSON.parse(readFileSync(file,'utf8')),m);
});
