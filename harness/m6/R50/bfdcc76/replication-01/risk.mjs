// Descriptive only. Check recorded rows and the single-thread subset, do not play games.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {gunzipSync} from 'node:zlib';
const base=import.meta.dirname;
const get=file=>readFileSync(join(base,file));
const json=file=>JSON.parse(get(file+'.json'));
const hash=b=>createHash('sha256').update(b).digest('hex');
const inventory=json('inventory'),subject=json('manifest'),done=json('completion');
const runs=gunzipSync(get('runs.csv.gz'));
assert.equal(hash(runs),inventory.files['runs.csv'].sha256);
assert.equal(subject.request.use,'replication');
const [heading,...lines]=runs.toString('utf8').trim().split(/\r?\n/);
const keys=heading.split(',');
const policies=['cash','blind','lean','tech','intel','risk','trust','open','warm'];
const scenarios=['natural','chapter2','chapter3','chapter4','stress'];
const all=lines.map(line=>{
    assert.ok(!line.includes('"'),'Use a CSV parser if the export changes');
    const values=line.split(',');
    assert.equal(values.length,keys.length);
    const row=Object.fromEntries(keys.map((k,i)=>[k,values[i]]));
    assert.ok(policies.includes(row.policy)&&scenarios.includes(row.scenario));
    assert.ok(+row.seed>=280001&&+row.seed<=281100);
    return row;
});
assert.equal(all.length,done.count);
assert.equal(new Set(all.map(r=>[r.seed,r.scenario,r.policy].join('/'))).size,49500);
for(const name of ['completion.json','journal.jsonl'])assert.equal(
    hash(get('single-'+name)),inventory.single[name],name);
const timing=json('single-completion');
const stamps=get('single-journal.jsonl').toString('utf8').trim().split(/\r?\n/).map(line=>JSON.parse(line));
const cells=all.filter(r=>r.scenario==='natural'&&r.policy==='cash').sort((a,b)=>a.seed-b.seed);
assert.equal(stamps.length,1100);
for(const [i,entry] of stamps.entries()){
    const trial=cells[i];
    assert.ok(Number.isFinite(entry.time)&&entry.time>=0);
    assert.equal(entry.seed,280001+i);
    assert.deepEqual([entry.seed,entry.slots,entry.hash,entry.reason],
        [+trial.seed,+trial.to,trial.final,trial.reason]);
}
assert.equal(timing.commands,cells.reduce((n,t)=>n+Number(t.commands),0));
assert.equal(timing.computeMs,stamps.reduce((n,r)=>n+r.time,0));
const q=p=>stamps.map(e=>e.time).sort((a,b)=>a-b)[Math.ceil(stamps.length*p/100)-1];
const bankrupt=all.filter(r=>r.reason==='bankrupt');
const uniq=xs=>new Set(xs.map(r=>r.seed));
const summary=(rows)=>{
    const lost=rows.filter(r=>r.reason==='bankrupt');
    return {requested:rows.length,started:rows.filter(r=>r.initial).length,
        bankruptcy:lost.length,distinctSeeds:uniq(lost).size,
        preChapter2:lost.filter(r=>r.chapter!==''&&+r.chapter<2).length,
        zeroBids:lost.filter(r=>r.bids==='0').length,
        withBids:lost.filter(r=>+r.bids>0).length,
        reached4:rows.filter(r=>r.chapter4!=='').length};
};
const natural=all.filter(r=>r.scenario==='natural');
const failedOrdinary=cells.filter(r=>r.reason==='bankrupt');
assert.equal(failedOrdinary.length,timing.bankrupt);
const by=(rows,field,values)=>Object.fromEntries(values.map(key=>[key,summary(rows.filter(r=>r[field]===key))]));
const shared=failedOrdinary.map(t=>({
    seed:+t.seed,chapter:+t.chapter,slot:+t.to,cents:+t.finish,crises:+t.crises,bids:+t.bids,
    outcomes:natural.filter(r=>r.seed===t.seed).map(r=>({
        policy:r.policy,reason:r.reason,chapter:+r.chapter,slot:+r.to,bids:+r.bids,cents:+r.finish
    }))
}));
const coOccurrence=[...uniq(bankrupt)].sort().map(seed=>{
    const failures=bankrupt.filter(r=>r.seed===seed);
    const cell=r=>[r.scenario,r.policy].join('/');
    return {seed:+seed,cells:failures.map(cell),end:failures.map(r=>+r.to)};
});
console.log(JSON.stringify({
    candidate:subject.candidate,record:subject.record,independentSeeds:stamps.length,
    timing:{...timing,median:q(50),p95:q(95),p99:q(99),max:q(100)},
    matrix:summary(all),scenarios:by(all,'scenario',scenarios),natural:by(natural,'policy',policies),
    shared,coOccurrence
},null,2));
