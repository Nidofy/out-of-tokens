// R50n recorded an obsolete event ID in the temporary ordinary-work probe.
// Preserve the original rows, verify every untimed field, and publish the
// corrected stop count for those same training seeds only.
import assert from 'node:assert/strict';
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {createInitialState,liquidCash} from '../../../packages/oot-core/dist/index.js';
import {verifyRegistry} from '../../../apps/sim-cli/dist/city-seeds.js';
import {episode,root} from '../../../apps/sim-cli/dist/city-episode.js';
import {decideWork} from '../../../apps/sim-cli/dist/city-work-policy.js';
import {c} from './shared.mjs';
import {fingerprint} from '../../../apps/sim-cli/dist/city-worker.js';

const files=new URL('../R50n/25c505b/record-01/',import.meta.url);
const [policy,destination]=process.argv.slice(2);
assert.ok(['cash','warm','risk'].includes(policy));
const queue=verifyRegistry().queues.find(x=>x.purpose==='train');
assert.equal(queue.status,'open');
const previous=readFileSync(new URL('ordinary-'+policy+'.jsonl',files),'utf8');
const rows=previous.trimEnd().split(/\r?\n/).map(x=>JSON.parse(x));
assert.equal(rows.length,queue.last-queue.first+1);
const out=resolve(destination);
mkdirSync(out);
const differences=[];
let stops=0,affected=0;
for(const [i,r] of rows.entries()){
    const {ms,stops:old,...ref}=r;
    assert.ok(Number.isFinite(ms));
    assert.equal(ref.seed,queue.first+i);
    const enter=[],week=[];
    let breaches=0,lo=5000,count=0;
    const run=episode(c,root(createInitialState(c,ref.seed)),480,b=>decideWork(b,policy),(s,cmd,result)=>{
        const n=result.state;
        if(s.absoluteSlot!==n.absoluteSlot&&n.absoluteSlot%28===0)week.push(Math.round(liquidCash(n)));
        if(s.campaign.chapter!==n.campaign.chapter)enter.push(n.absoluteSlot);
        if(n.absoluteSlot>=56)lo=Math.min(lo,Math.round(liquidCash(n)));
        breaches+=n.ledger.slice(s.ledger.length).filter(x=>x.reason.startsWith('breach:')).length;
        count+=result.events.filter(e=>e.type==='OutOfTokens').length;
    },4);
    const final=run.state;
    assert.deepEqual({seed:ref.seed,stop:run.reason,error:run.error,chapter:final.campaign.chapter,enter,
        slot:final.absoluteSlot,cash:Math.round(liquidCash(final)),lo,week,breaches},ref);
    differences.push({seed:r.seed,previous:old,corrected:count});
    stops+=count;
    affected+=Number(count!==old);
    if((i+1)%50===0)console.log(policy,i+1,stops,affected);
}
const summary={policy,source:fingerprint(previous),checked:rows.length,stops,affected};
writeFileSync(join(out,'stops.json'),JSON.stringify({...summary,differences},null,2)+'\n',{flag:'wx'});
console.log(summary);
