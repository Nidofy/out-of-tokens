// Recompute release metrics from the raw matched windows and policy runs.
// Neither rounded metadata nor a small test subset can qualify a release.
import {readFileSync,writeFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {execFileSync} from 'node:child_process';
import assert from 'node:assert/strict';
import {hash} from '../../packages/oot-persistence/dist/index.js';
import {engineVersion} from '../../packages/oot-core/dist/index.js';
import {root,by,c,tally,sum,write} from './balance-kit.mjs';
import {reference} from './reference-engine.mjs';
import {policies} from '../../apps/sim-cli/dist/city-work-policy.js';
import './verify-economy.mjs';

const old='harness/m7/0200/',load=path=>JSON.parse(readFileSync(path));
const zipped=path=>JSON.parse(gunzipSync(readFileSync(path)));
const content=hash(c),archives={};
function read(name,dir=root){
    const file=dir+'balance/'+name+'.json',meta=load(file),raw=zipped(file+'.gz');
    assert.equal(hash(raw),meta.rowsHash,name);
    assert.equal(meta.contentHash,content);
    assert.equal(meta.engineVersion,dir===old?'0.20.0':name==='historical-0191'?'0.19.1':engineVersion);
    if(name==='historical-0191'){
        assert.equal(meta.observer,'0.19.1/observeDecisions');
        assert.equal(meta.reference,'1d919b65953204723a4a5f702e2af20a50be69d2');
        assert.equal(new Set(raw.rows.slice(0,9).map(x=>x.commandHash)).size,9);
    }
    archives[file]=meta.rowsHash;
    return raw;
}
function metrics(rows){
    const delivered=sum(rows,r=>r.rivalDelivered),failed=sum(rows,r=>r.rivalFailed);
    const windows=rows.length,exposures=sum(rows,r=>r.count),zero=tally(rows,r=>!r.count);
    return {windows,exposures,zero,delivered,failed,defaultRate:failed/(delivered+failed),
        noBid:sum(rows,r=>r.noBid),exposureMean:exposures/windows,zeroRate:zero/windows};
}
function city(rows,guard=false){
    const three=rows.filter(x=>['cash','trust','warm'].includes(x.policy));
    const keys=rows.map(r=>[r.seed,r.chapter,r.policy].join('/'));
    assert.equal(rows.length,1728);
    assert.equal(new Set(keys).size,1728);
    assert.ok(rows.every(r=>r.to-r.from===112&&[2,3,4].includes(r.chapter)&&policies.includes(r.policy)));
    assert.equal(three.length,576);
    const measure=rs=>({...metrics(rs),chapter2:metrics(rs.filter(x=>x.chapter===2))});
    const result={three:measure(three),nine:measure(rows)};
    if(guard){
        for(const x of Object.values(result)){
            assert.ok(x.exposureMean>=1.8&&x.exposureMean<=3&&x.zeroRate<=.15);
            assert.ok(x.defaultRate<=.22&&x.chapter2.defaultRate<=.25);
        }
        assert.ok(result.nine.noBid<=220);
        assert.deepEqual(three,read('city-after').rows);
    }
    return result;
}
function warm(rows,n){
    const groups=Object.values(by(rows,x=>x.key));
    assert.equal(groups.length,n);
    let first=0,tied=0,win=0,loss=0;
    for(const group of groups){
        assert.deepEqual(group.map(r=>r.policy),policies);
        const score=id=>group.find(r=>r.policy===id).delta;
        const diff=score('warm')-score('cash'),others=group.filter(r=>r.policy!=='warm').map(r=>r.delta);
        first+=Number(score('warm')>Math.max(...others));
        tied+=Number(score('warm')===Math.max(...others));
        win+=Number(diff>0);loss+=Number(diff<0);
    }
    return {n,first,tied,win,loss,draw:n-win-loss};
}
const past=read('historical-0191'),current=read('city-panel-after').rows;
const history={
    '0.19.1':{...city(past.rows),fixed:warm(past.operating,20)},
    '0.20.0':{...city(read('city-panel-after',old).rows),fixed:warm(read('origins-after',old).rows,20),
        rotation:warm(read('rotation',old).operating,320)},
    '0.20.1':{...city(current,true),fixed:warm(read('origins-after').rows,20),rotation:warm(read('rotation-business').operating,320)}
};
assert.equal(history['0.20.0'].nine.noBid,442);
const cast=load(root+'balance/cast.json');
read('cast');
assert.equal(cast.coverage.length,26);
assert.equal(new Set(cast.coverage.map(x=>x.id)).size,26);
for(const row of cast.coverage)assert.ok(row.sameBoardAndMode&&row.win.both&&row.loss.both&&row.win.template!==row.loss.template);
const solo=read('solo'),day=solo.filter(r=>r.forecast==='daylight');
assert.equal(day.length,1000);
const paid=day.flatMap(r=>r.solo).filter(r=>r.delivered&&r.paidCents>0);
const daylight={paid:paid.length,mistral:tally(paid,x=>x.actor==='mistral'),llama:tally(paid,x=>x.actor==='llama')};
const wardrobe=read('wardrobe'),style=read('styles');
assert.ok(style.rows.some(x=>x.flipped));
const corpus=zipped(root+'trajectories-tuned.json.gz'),trace=load(root+'trace-tuned-candidate.json');
const {rows}=corpus;
assert.equal(reference,execFileSync('git',['write-tree','--prefix=packages/'],{encoding:'utf8'}).trim());
assert.equal(corpus.reference,reference);
assert.equal(corpus.content,content);
assert.equal(rows.length,1064);
assert.deepEqual(rows.find(x=>x.name==='wardrobe').commands,wardrobe.commands);
assert.ok(rows.every(r=>r.commands.length===r.hashes.length&&r.hashes.every(x=>/^[a-f0-9]{64}$/.test(x))));
assert.equal(trace.commandHash,hash(rows.map(({name,seed,commands})=>({name,seed,commands}))));
const digest=hash(rows.map(r=>r.hashes)),commands=sum(rows,r=>r.commands.length);
const inheritance=load(root+'inheritance.json'),continued=load(root+'continuations.json');
assert.equal(continued.count,69);
assert.deepEqual(Object.keys(continued.results).sort(),inheritance.results.map(x=>x.name).sort());
assert.equal(new Set(inheritance.results.map(x=>x.source)).size,9);
for(const name of ['node','chromium','webkit']){
    assert.deepEqual([trace[name].trajectories,trace[name].commands,trace[name].digest,trace[name].stateHashDiff],
        [rows.length,commands,digest,0]);
    if(name==='node')continue;
    const b=inheritance.browsers[name];
    assert.deepEqual([b.matched,b.autoUnchanged,b.occupiedRejected,b.digest],[69,69,69,inheritance.digest]);
}
const timing=load(root+'inheritance-timing.json');
assert.equal(timing.timings.length,138);
assert.ok(timing.timings.every(x=>x.prepareMs<x.timeoutMs));
const throughput=load(root+'throughput-final.json');
assert.deepEqual([throughput.engineVersion,throughput.threads,throughput.n,throughput.first,throughput.last,throughput.days],
    [engineVersion,1,1000,721001,722000,60]);
assert.deepEqual([throughput.policy,throughput.scenario,throughput.commands,throughput.slots,
    throughput.crises,throughput.bankrupt,throughput.endHashDigest],
    ['cash','natural',832603,240000,29,0,'ea9efcdbd7a71285200c2b05d0d9efd82e0a5d3c90d2fd5ccaaf974fcd80d488']);
assert.ok(throughput.computeMs>0&&throughput.computeMs<=throughput.wallMs&&throughput.wallMs<=30000);
assert.deepEqual(throughput,load(root+'throughput-cpu15363.json'));
for(const id of ['run1','run2','cpu63','heap','native','cpu15363']){
    const r=load(root+'throughput-'+id+'.json');
    assert.equal(r.batchesMs.length,10);
    assert.ok(Math.abs(sum(r.batchesMs,x=>x)-r.computeMs)<=6);
    assert.deepEqual({...r,batchesMs:throughput.batchesMs,computeMs:throughput.computeMs,wallMs:throughput.wallMs},throughput);
}
const closure={engineVersion,content,reference,archives,history,daylight,cast:cast.coverage.length,
    reversals:load(root+'strategy-reversals.json').fresh.reversals,trace:{trajectories:rows.length,commands,digest},
    inheritance:{count:inheritance.count,digest:inheritance.digest,continued:continued.digest,slowest:timing.slowest},
    throughput};
const path=root+'closure.json';
if(write)writeFileSync(path,JSON.stringify(closure,null,2)+'\n');
else assert.deepEqual(load(path),closure);
console.log(JSON.stringify(closure,null,2));
