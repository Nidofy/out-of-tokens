// node --test harness/m6/qualification/study-report-check.mjs
import {test} from 'node:test';
import {amount,coverageWarning} from './summary-table.mjs';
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

test('the brief and the study round positive and negative half cents alike',()=>{
    assert.equal(amount(11896066.5),'118960.67');
    assert.equal(amount(-11896066.5),'-118960.67');
    assert.equal(amount(99.5),'1.00');
    assert.equal(amount(-0.5),'-0.01');
    assert.equal(amount(-0.01),'0.00');
    assert.equal(amount(null),'—');
    assert.throws(()=>amount(Number.NaN));
    assert.throws(()=>amount(2**53));
});

test('all development briefs agree with the archived cent distributions',()=>{
    for(const [batch,id] of [['train-01','8d3ced4'],['train-02','3b8fb33'],['train-03','8ab4175'],['validation-01','85a20c2']]){
        const archive='harness/m6/R50/'+id+'/'+batch;
        const packet='harness/reviews/m6-'+batch+'-'+id+'-packet.md';
        const out=execFileSync(process.execPath,['harness/m6/qualification/summary-table.mjs',archive,packet]);
        assert.match(out.toString(),/45 rows verified/);
    }
});

test('incomplete development cohorts remain diagnostic, contradictory totals are rejected',()=>{
    const get=(d,f)=>JSON.parse(readFileSync(join('harness/m6/R50',d,f+'.json')));
    const full='8ab4175/train-03',early='8d3ced4/train-01';
    assert.deepEqual(coverageWarning(get(full,'audit'),get(full,'summary'),get(full,'completion')),[]);
    const summary=get(early,'summary'),done=get(early,'completion');
    const measures=Object.fromEntries(summary.reports.map(x=>[x.scenario+'/'+x.policy,{n:x.n,missing:x.missing}]));
    const audit={complete:false,rows:13500,missing:1935,holmRejected:96,pairs:108,measures};
    assert.match(coverageWarning(audit,summary,done)[0],/证据不足.*13500.*1935/);
    for(const fields of [{complete:true},{rows:13499},{missing:0},{measures:{}},{pairs:107}])
        assert.throws(()=>coverageWarning({...audit,...fields},summary,done));
    assert.throws(()=>coverageWarning(audit,summary,{...done,failed:1}));
    measures['chapter4/warm'].missing--;
    assert.throws(()=>coverageWarning(audit,summary,done));
});
