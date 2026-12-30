// Case selection is mechanical: every worse cash result, the greatest gain
// and loss in each panel, and the most and least favorable warm outcomes.
// An unchanged decision stream is also valid. Include it in the archive.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {gzipSync,gunzipSync} from 'node:zlib';
import {execFileSync} from 'node:child_process';
import {loadControl} from './referral-variant.mjs';

const flags=process.argv.slice(2);
const zero=flags.includes('--zero'),write=flags.includes('--write'),check=flags.includes('--archived');
assert.deepEqual(flags,zero?['--zero']:write?['--write']:check?['--archived']:[]);
const {c,root,step,qualify,tally,sum}=zero?await loadControl():await import('./balance-kit.mjs');
const {archive}=await import('./balance-archive.mjs');
const {hash}=await import('../../packages/oot-persistence/dist/index.js');
const {meters}=await import('../../apps/sim-cli/dist/city-measures.js');
const {measuredEpisode}=await import('../../apps/sim-cli/dist/measured-episode.js');
const {policyFor}=await import('../../apps/sim-cli/dist/city-market-policy.js');
const {referralReport}=await import('./verify-referrals.mjs');

const cases=[],report=referralReport();
const controls=JSON.parse(gunzipSync(readFileSync(root+'referral-control.json.gz')));
for(const [name,panel] of Object.entries(report.panels)){
    const {operating}=archive(name).raw;
    const chosen=new Set([panel.overall.lowest,panel.overall.highest,panel.effects.warm.lowest,
        panel.effects.warm.highest].map(x=>x.key+'/'+x.policy));
    for(const [i,a] of operating.entries()){
        const b=controls[name][i],{key,policy}=a;
        if(a.delta<b.delta||chosen.has(key+'/'+policy))cases.push({name,key,policy,on:a,off:b});
    }
}
const cents=x=>Math.round(x*100);
function exercise(test){
    const expected=zero?test.off:test.on;
    const [seed,origin,difficulty]=test.key.split('/');
    const first=qualify(Number(seed)),graduate={type:'career',action:'graduate',origin,iron:difficulty==='iron'};
    const start={state:step(first.state,graduate),prefix:[...first.prefix,graduate],inSlot:0};
    const startHash=hash(start.state),meter=meters(c,start.state),decide=policyFor(test.policy);
    const timeline=[];
    const run=measuredEpisode(c,start,240,board=>{
        const {absoluteSlot,cash,liquidCash}=board.view;
        timeline.push([absoluteSlot,cents(cash),cents(liquidCash)]);
        return decide(board);
    },meter);
    assert.equal(run.error,null);
    const {delta}=meter.finish(run);
    const row={startHash,endHash:hash(run.state),delta,timeline,commands:run.commands,
        // A free event choice can debit -0. JSON stores both signed zeros as 0.
        ledger:run.state.ledger.slice(start.state.ledger.length).map(row=>
            Object.is(row.amount,-0)?{...row,amount:0}:row)};
    verify(row,expected);
    return row;
}
function verify(row,expected){
    assert.deepEqual([row.startHash,row.endHash,row.delta,hash(row.commands)],
        [expected.startHash,expected.endHash,expected.delta,expected.commandHash]);
    assert.equal(row.commands.length,row.timeline.length);
    assert.ok(row.timeline.every(t=>t.length===3&&t.every(Number.isSafeInteger)));
    const rewards=row.ledger.filter(x=>x.reason.startsWith('referrals:'));
    assert.equal(sum(rewards,t=>cents(t.amount)),expected.referrals??0);
}
function compare(test,on,off){
    verify(on,test.on);
    verify(off,test.off);
    const n=Math.max(on.commands.length,off.commands.length);
    let i=0;
    while(i<n&&JSON.stringify(on.commands[i])===JSON.stringify(off.commands[i]))i++;
    const describe=(x,i)=>({step:i,at:x.timeline[i]?.[0]??null,cash:x.timeline[i]?.[1]??null,
        liquid:x.timeline[i]?.[2]??null,input:x.commands[i]??null});
    const divergence=i<n?{on:describe(on,i),off:describe(off,i)}:null;
    if(divergence){
        const first=on.ledger.find(r=>r.reason.startsWith('referrals:'));
        assert.ok(first&&first.slot<=(divergence.on.at??divergence.off.at));
        assert.equal(divergence.on.at,divergence.off.at);
        const prior=on.ledger.filter(r=>r.reason.startsWith('referrals:')&&r.slot<=divergence.on.at);
        assert.equal(divergence.on.liquid-divergence.off.liquid,sum(prior,r=>cents(r.amount)));
    }
    const info={panel:test.name,key:test.key,policy:test.policy,referrals:test.on.referrals,
        on:on.delta,off:off.delta,change:on.delta-off.delta,divergence};
    if(!divergence)assert.equal(info.change,info.referrals);
    return info;
}
const path=root+'referral-examples.json';
if(zero)process.stdout.write(JSON.stringify(cases.map(exercise)));
else{
    const before=check?JSON.parse(gunzipSync(readFileSync(path+'.gz'))):null;
    const control=check?null:JSON.parse(execFileSync(process.execPath,[import.meta.filename,'--zero'],{maxBuffer:32<<20}));
    const results=cases.map((test,i)=>{
        const {on,off}=check?before[i]:{on:exercise(test),off:control[i]};
        return {info:compare(test,on,off),on,off};
    });
    const summary={rowsHash:hash(results),controlHash:report.controlHash,cases:cases.length,
        losses:tally(results,r=>r.info.change<0),examples:results.map(r=>r.info)};
    assert.equal(summary.losses,sum(Object.values(report.panels),p=>p.overall.negative));
    if(write){
        writeFileSync(path,JSON.stringify(summary,null,2)+'\n');
        writeFileSync(path+'.gz',gzipSync(JSON.stringify(results),{level:9}));
    }else{
        assert.deepEqual(summary,JSON.parse(readFileSync(path)));
        assert.deepEqual(results,before??JSON.parse(gunzipSync(readFileSync(path+'.gz'))));
    }
    console.log('Paired referral cases',summary.cases,'worse outcomes',summary.losses,summary.rowsHash);
}
