// Shared by the matrix brief and the detailed study. All amounts arrive in
// cents. Round half away from zero once, before formatting yuan.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';

export const amount=x=>{
    if(x==null)return '—';
    const value=Math.round(Math.abs(x));
    assert.ok(Number.isSafeInteger(value));
    return (x<0&&value?'-':'')+Math.trunc(value/100)+'.'+String(value%100).padStart(2,'0');
};

export function summaryTable({reports}){
    const money=x=>x==null?'NA':amount(x);
    return [
        '|场景|策略|起跑/请求|破产|到第 4 章|净变动 p10|中位|投标均次|胜出均次|',
        '|---|---|---:|---:|---:|---:|---:|---:|---:|',
        ...reports.map(x=>{
            const d=x.distribution;
            return '|'+[x.scenario,x.policy,x.n+'/'+x.requested,x.reasons.bankrupt??0,x.reach.at(-1).slot.n,
                money(d.delta.p10),money(d.delta.median),d.bids.mean?.toFixed(2),d.wins.mean?.toFixed(2)].join('|')+'|';
        })
    ].join('\n');
}

// With a single argument print the table. With a packet verify all 45 rows.
if(import.meta.main){
    const [folder,packet]=process.argv.slice(2);
    assert.ok(folder&&process.argv.length<=4,'summary-table.mjs <archive> [packet]');
    const summary=JSON.parse(readFileSync(join(folder,'summary.json'),'utf8'));
    assert.equal(summary.reports.length,45);
    const table=summaryTable(summary);
    if(!packet)console.log(table);
    else{
        const lines=readFileSync(packet,'utf8').split(/\r?\n/);
        const at=lines.indexOf(table.split('\n')[0]);
        assert.ok(at>=0,'missing matrix');
        assert.equal(lines.slice(at,at+47).join('\n'),table);
        assert.ok(!lines[at+47]?.startsWith('|'),'unexpected row');
        console.log(packet,'45 rows verified');
    }
}

// Keep partial matrices readable without treating them as release evidence.
export function coverageWarning(audit,summary,done){
    assert.equal(done.failed,0);
    assert.deepEqual(summary.hard,[]);
    assert.deepEqual([done.count,done.missing,done.holm],[summary.count,summary.missing,summary.holmRejected]);
    assert.deepEqual([audit.rows,audit.missing,audit.holmRejected],[done.count,done.missing,done.holm]);
    assert.equal(audit.complete,done.missing===0);
    assert.equal(audit.pairs,108);
    const groups=new Set(Object.keys(audit.measures));
    assert.equal(groups.size,45);
    let requested=0,missing=0;
    for(const {scenario,policy,n,missing:lost,requested:total} of summary.reports){
        const key=scenario+'/'+policy;
        assert.ok(groups.delete(key),key);
        const m=audit.measures[key];
        assert.ok([n,lost].every(x=>Number.isSafeInteger(x)&&x>=0),key);
        assert.deepEqual([m.n,m.missing,total],[n,lost,n+lost],key);
        requested+=total;
        missing+=lost;
    }
    assert.deepEqual([groups.size,requested,missing],[0,done.count,done.missing]);
    return missing===0?[]:[
        '> **证据不足，以下只作诊断。** '+requested+' 个请求中有 '+missing+' 个未到达规定的章节起点。保留原分母和已完成的观察，不补样，不据此判定策略支配或签认经济验收。',''
    ];
}
