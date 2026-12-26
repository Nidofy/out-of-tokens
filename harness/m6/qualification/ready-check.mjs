// node --test harness/m6/qualification/ready-check.mjs
// Uses a published development record. No game seed is run or reserved.
import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readFileSync} from 'node:fs';
import {checkReceipt,requireComplete} from './ready.mjs';

const read=file=>JSON.parse(readFileSync(new URL('../R50/3b8fb33/train-02/'+file+'.json',import.meta.url)));
const m=read('manifest'),done=read('completion'),s=read('summary');
const inventory=read('inventory'),audit=read('audit');
const verify=(meta=m,result=done,panel=s)=>requireComplete('train',m,meta,result,panel);
test('a complete panel and its archived independent audit agree',()=>{
    verify();
    checkReceipt(m,s,inventory,audit);
});
test('a one-seed panel cannot become a full run by changing a total',()=>{
    assert.throws(()=>verify({...m,request:{...m.request,first:41,last:41}}));
    assert.throws(()=>verify(m,{...done,count:45}));
    assert.throws(()=>verify(m,done,{...s,reports:[]}));
    assert.throws(()=>verify(m,done,{...s,range:[41,41]}));
});
test('a missing, replaced or short group, a hard failure and source drift all block freezing',()=>{
    for(const reports of [s.reports.slice(1),[s.reports[1],...s.reports.slice(1)],
        [{...s.reports[0],n:1},...s.reports.slice(1)]])
        assert.throws(()=>verify(m,done,{...s,reports}));
    for(const patch of [{missing:1},{hard:['timeout']},{inference:{}}])
        assert.throws(()=>verify(m,done,{...s,...patch}));
    for(const field of ['contentVersion','policyHash','contentHash','rulesHash','scenarioHash'])
        assert.throws(()=>verify({...m,[field]:'wrong'}));
    assert.throws(()=>verify(m,{...done,failed:1}));
    assert.throws(()=>requireComplete('validation',m,m,done,s));
});
test('the receipt must cover these files and the complete set of 108 primary comparisons',()=>{
    for(const patch of [{hashes:{...audit.hashes,'runs.csv':'c'.repeat(64)}},{complete:false},
        {pairs:107},{alerts:['blind']},{missing:1},{candidate:'b'.repeat(40)}])
        assert.throws(()=>checkReceipt(m,s,inventory,{...audit,...patch}));
});
