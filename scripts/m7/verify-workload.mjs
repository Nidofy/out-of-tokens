// A correctness run, not a timed run. Let the full interactive observer choose
// every input again instead of replaying decisions from the measured simulator.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync,writeFileSync} from 'node:fs';
import {gzipSync,gunzipSync} from 'node:zlib';
import {hash,hashRules} from '../../packages/oot-persistence/dist/index.js';
import {createInitialState,engineVersion} from '../../packages/oot-core/dist/index.js';
import {root as start,episode} from '../../apps/sim-cli/dist/city-episode.js';
import {timedCash} from '../../apps/sim-cli/dist/city-panel.js';
import {meters} from '../../apps/sim-cli/dist/city-measures.js';
import {policyFor} from '../../apps/sim-cli/dist/city-market-policy.js';
import {root,c,seeds,sum} from './balance-kit.mjs';

const file=root+'workload-parity.json';
const batch=seeds('validation',1001,1000);
function totals(rows){
    assert.equal(rows.length,1000);
    const digest=createHash('sha256');
    for(const [i,x] of rows.entries()){
        assert.equal(x.seed,batch[i]);
        assert.ok([x.startHash,x.commandHash,x.endHash,x.scoreHash].every(x=>/^[a-f0-9]{64}$/.test(x)));
        assert.equal(x.reason,x.bankrupt?'bankrupt':'limit');
        assert.ok(x.commands>0&&x.slots<=240&&(x.bankrupt||x.slots===240));
        digest.update(x.endHash);
    }
    return {engineVersion,contentHash:hash(c),rulesHash:hashRules(c),n:rows.length,
        policy:'cash',scenario:'natural',days:60,first:batch[0],last:batch.at(-1),
        commands:sum(rows,r=>r.commands),slots:sum(rows,r=>r.slots),bankrupt:sum(rows,r=>Number(r.bankrupt)),
        crises:sum(rows,r=>r.crises),endHashDigest:digest.digest('hex'),rowsHash:hash(rows)};
}
export function auditWorkload(){
    const rows=JSON.parse(gunzipSync(readFileSync(file+'.gz'))),summary=totals(rows);
    assert.deepEqual(summary,JSON.parse(readFileSync(file)));
    return summary;
}
function compare(seed){
    const fast=timedCash(c,seed);
    const initial=createInitialState(c,seed),startHash=hash(initial);
    const meter=meters(c,initial);
    const full=episode(c,start(initial),240,policyFor('cash'),meter.audit);
    assert.equal(full.error,null);
    assert.equal(fast.error,null);
    assert.equal(fast.origin.hash,startHash);
    assert.equal(hash(initial),startHash);
    assert.equal(fast.reason,full.reason);
    assert.equal(fast.commands.length,full.commands.length);
    for(let i=0;i<full.commands.length;i++)assert.deepEqual(fast.commands[i],full.commands[i],seed+' step '+i);
    const score=meter.finish(full);
    assert.deepEqual(fast.score,score,seed+' score');
    const endHash=hash(full.state);
    assert.equal(fast.endHash,endHash,seed+' final state');
    return {seed,startHash,commands:full.commands.length,commandHash:hash(full.commands),
        endHash,scoreHash:hash(score),reason:full.reason,slots:score.to,crises:score.crises,bankrupt:full.state.bankrupt};
}
if(import.meta.main){
    const write=process.argv.includes('--write');
    assert.deepEqual(process.argv.slice(2),write?['--write']:[]);
    const rows=[];
    for(const seed of batch){
        rows.push(compare(seed));
        if(rows.length%25===0)console.log('Interactive parity',rows.length,seed);
    }
    const summary=totals(rows);
    if(write){
        writeFileSync(file,JSON.stringify(summary,null,2)+'\n');
        writeFileSync(file+'.gz',gzipSync(JSON.stringify(rows),{level:9}));
    }
    assert.deepEqual(summary,auditWorkload());
    console.log(summary);
}
