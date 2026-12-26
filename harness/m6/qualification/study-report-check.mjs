// node --test harness/m6/qualification/study-report-check.mjs
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,mkdtempSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {execFileSync} from 'node:child_process';
import {join} from 'node:path';

test('offline training report converts T to money and separates pending bids',()=>{
    const out=join(mkdtempSync(join(tmpdir(),'study-report-')),'study.md');
    const archive='harness/m6/R50/3b8fb33/train-02';
    const args=['harness/m6/qualification/study-report.mjs',archive];
    execFileSync(process.execPath,[...args,out]);
    const result=readFileSync(out,'utf8');
    assert.equal(result,readFileSync(join(archive,'study.md'),'utf8').replaceAll('\r',''));
    for(const [title,cost] of [['公开','4476950.12'],['直邀','1383273.60'],['救火','24202.87'],['分包','15873.54']]){
        const row=result.split('\n').find(x=>x.startsWith('|'+title+'|')).split('|');
        assert.equal(row[5],cost,title);
        if(title==='公开'){
            assert.equal(row[7],'152827466.74');
            assert.equal(row[9],'737315.75');
        }
    }
    assert.ok(result.includes('8/8551（0.1%）|126|'));
    assert.ok(result.includes('调查后跳过样机制作 0，已决未投 2，未决 0'));
    assert.throws(()=>execFileSync(process.execPath,[...args,out],{stdio:'pipe'}),e=>e.stderr.includes('EEXIST'));
});
