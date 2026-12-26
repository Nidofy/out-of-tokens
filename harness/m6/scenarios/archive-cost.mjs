// Synthetic C profile: the same existing city rules under a long archive. Never an economic sample.
import {performance} from 'node:perf_hooks';
import assert from 'node:assert/strict';
import {createInitialState,dispatchCommand,enterCity,getViewModel,planCity} from '../../../packages/oot-core/dist/index.js';
import {loadCityCandidate} from '../../../packages/oot-content/dist/index.js';
import {hash} from '../../../packages/oot-persistence/dist/index.js';
const c=loadCityCandidate();
let s=createInitialState(c,41);
s.absoluteSlot=124;s.campaign.chapter=2;s.cash=90000;s.debtPaid=true;
enterCity(s,c,[]);
const out=[];
function bench(fn,n=200){
    let result;
    for(let i=0;i<20;i++)result=fn();
    const samples=[];
    for(let i=0;i<n;i++){
        const a=performance.now();result=fn();samples.push(performance.now()-a);
    }
    samples.sort((a,b)=>a-b);
    return {p50:samples[n*.50-1],p95:samples[n*.95-1],hash:hash(result)};
}
for(const day of [1,30,60,120]){
    while(s.absoluteSlot<124+day*4){
        const r=dispatchCommand(s,s.pending?{type:'choose',index:0}:{type:'advance'},c);
        assert.equal(r.error,null);s=r.state;
    }
    const t=Object.values(s.campaign.city.tenders).at(-1),before=hash(s);
    const draft={tenderId:t.id,expectedVersion:t.version,tier:'standard',style:'local',team:[{character:'qwen',role:'worker',mode:'local'}]};
    const result={
        day,slot:s.absoluteSlot,archive:s.jobs.length,bytes:Buffer.byteLength(JSON.stringify(s)),before,
        command:bench(()=>dispatchCommand(s,{type:'advance'},c)),
        view:bench(()=>getViewModel(s,c)),preview:bench(()=>planCity(s,c,'demo',draft))
    };
    assert.equal(hash(s),before);out.push(result);
}
console.log(JSON.stringify(out,null,2));
