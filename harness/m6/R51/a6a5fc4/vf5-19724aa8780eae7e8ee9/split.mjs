// Diagnostic split of already measured inputs, no new samples.
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import assert from 'node:assert/strict';
const root=import.meta.dirname;
const get=f=>JSON.parse(readFileSync(join(root,f+'.json'),'utf8'));
const all=[];
for(const stage of ['first','confirm']){
    const outcome=get(stage+'/verdict');
    assert.ok(outcome.complete);
    for(let i=1;i<=36;i++){
        const {raw,scenario,version}=get(stage+'/'+i);
        assert.equal(raw.inputs.length,12);
        for(const [n,x] of raw.inputs.entries()){
            assert.ok(x.trusted&&x.correct);
            const action=n%2?'close':n?'reopen':'initial';
            const click=raw.clicks[n].time-x.start;
            all.push({stage,scenario,version,action,click,ms:x.latency});
        }
    }
}
const percentile=(xs,p)=>xs.toSorted((a,b)=>a-b)[Math.ceil(xs.length*p/100)-1];
const tab=[];
for(const version of ['current','1745653','c68541d']){
    for(const scenario of ['standard','twelve'])for(const action of ['initial','reopen','close']){
        const group=all.filter(r=>r.version===version&&r.scenario===scenario&&r.action===action);
        const t=group.map(x=>x.ms);
        tab.push({version,scenario,action,n:group.length,p50:percentile(t,50),p95:percentile(t,95),
            click95:percentile(group.map(x=>x.click),95),atLeast16:t.filter(ms=>ms>=16).length});
    }
}
assert.equal(all.length,864);
console.log(JSON.stringify(tab,null,2));
