import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {getViewModel} from '../../packages/oot-core/dist/index.js';
import {hash} from '../../packages/oot-persistence/dist/index.js';
import {c,step,sample,report} from './balance-kit.mjs';

// Reuse each official click log, never its reported payoff. Verify the new
// settlement before clicking deliver, then verify actual ledger settlement.
const smoke=JSON.parse(readFileSync('harness/m7/0191/delivery/package-smoke-chrome.json'));
const cases=[['book-a','audit','rewrite',45879],['book-b','rewrite','audit',3921],
    ['rescue-loop','swap','keep',36784],['rescue-retry','keep','swap',34598]];
const tests=[],rows=[];
const cents=n=>Math.round(n*100);
for(const [key,winner,loser,difference] of cases){
    const {state,prefix}=sample(key),startHash=hash(state);
    const compare=route=>{
        const {commands}=smoke.rows.find(x=>x.key===key&&x.job.route===route).job;
        const deliver=commands.at(-1);
        assert.equal(deliver.type,'deliver');
        const id=deliver.job;
        let s=state;
        for(const cmd of commands.slice(0,-1))s=step(s,cmd);
        const j=getViewModel(s,c).jobs.find(j=>j.id===id);
        assert.equal(j.status,'review');
        const {gross,late}=j.settlement,{cost,bounty=0}=j.handover;
        const net=cents(gross+bounty-cost.electricity-cost.fee);
        const end=step(s,deliver);
        assert.equal(end.jobs.find(x=>x.id===id).status,'delivered');
        assert.equal(cents(end.cash-s.cash),cents(j.settlement.net));
        assert.equal(hash(state),startHash);
        rows.push({key,route,seed:state.seed,from:state.absoluteSlot,prefixHash:hash(prefix),startHash,commands,
            gross:cents(gross),bounty:cents(bounty),electricity:cents(cost.electricity),fee:cents(cost.fee),net,
            quality:j.quality,late,to:end.absoluteSlot,endHash:hash(end)});
        return net;
    };
    const winCents=compare(winner),loseCents=compare(loser),delta=winCents-loseCents;
    assert.equal(delta,difference);
    tests.push({key,winner,loser,winCents,loseCents,delta});
}
report('classics',{unit:'CNY cents',tests},rows);
console.table(tests);
