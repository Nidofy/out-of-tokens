// Run from the repo root after building. Read only archived files.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
import {gunzipSync} from 'node:zlib';
const sha=data=>createHash('sha256').update(data).digest('hex');
const at=import.meta.dirname;
const get=(...parts)=>JSON.parse(readFileSync(join(at,...parts),'utf8'));
function unpack(folder){
    const meta=get(folder,'manifest.json'),file=readFileSync(join(at,folder,'evidence.json.gz'));
    assert.equal(sha(file),meta.stored,folder);
    const base=JSON.parse(gunzipSync(file)),files=new Map();
    for(const {key,bytes,hash} of meta.items){
        assert.ok(!files.has(key));
        const data=Buffer.from(base[key],'base64');
        assert.equal(sha(data),hash,key);
        assert.equal(data.length,bytes,key);
        files.set(key,data);
    }
    assert.deepEqual([...files.keys()].sort(),Object.keys(base).sort());
    return {bytes:key=>files.get(key),json:key=>JSON.parse(files.get(key+'.json'))};
}
const {hash}=await import(pathToFileURL(resolve('packages/oot-persistence/dist/index.js')));
const quantile=(values,p)=>values.toSorted((a,b)=>a-b)[Math.ceil(values.length*p/100)-1];
const sampleStats=xs=>{
    assert.ok(xs.every(Number.isFinite));
    return {p50:quantile(xs,50),p95:quantile(xs,95),max:Math.max(...xs)};
};
const inputs=unpack('input'),save=unpack('save'),id=inputs.json('manifest');
const env=save.json('environment'),report=save.json('samples');
assert.equal(env.trial,false);
assert.deepEqual(id,env.inputs);
assert.equal(id.digest,hash(id.inputs));
assert.equal(id.digest,'242a5e3e25030f6d2a3e02e7094a29170348620804f816239c016470aceb0b8a');
for(const [key,value] of Object.entries(env.files))assert.equal(sha(save.bytes('probe/'+key)),value);
assert.equal(report.error,null);
assert.deepEqual(report.visibility,[]);
assert.equal(report.finishedVisibility,'visible');
assert.equal(report.results.length,6);
const saves={},summary=(rows,expected)=>{
    assert.equal(rows.length,30);
    for(const key of Object.keys(expected))assert.deepEqual(sampleStats(rows.map(x=>x[key])),expected[key],key);
};
for(const [i,raw] of id.inputs.entries()){
    const row=report.results[i],file=inputs.bytes(raw.name+'.json');
    assert.equal(sha(file),raw.file);
    const doc=JSON.parse(file);
    assert.deepEqual([row.name,row.steps,row.commandsHash,row.stateHash],
        [raw.name,doc.commands.length,hash(doc.commands),doc.stateHash]);
    assert.equal(doc.stateHash,raw.state);
    summary(row.phases,row.phaseSummary);
    for(const policy of ['checkpoint','boundary']){
        const {samples,summary:expected}=row.policies[policy];
        summary(samples,expected);
        for(const x of samples){
            assert.ok(x.worker&&Number.isFinite(x.returning));
            assert.equal(x.visibility,'visible');
            assert.equal(x.totalMs,x.finished-x.started);
            assert.ok(x.totalMs>=0);
        }
        const maximum=Math.max(...samples.flatMap(x=>[x.constructMs,x.captureMs,x.enqueueMs,x.postMessageMs]));
        const longTasks=report.longTasks.filter(t=>samples.some(x=>x.started<t.start+t.duration&&x.finished>t.start));
        const p95=quantile(samples.map(x=>x.totalMs),95);
        saves[row.name+'-'+policy]={n:30,p95,maximum,longTasks,pass:p95<=1000&&maximum<=50&&longTasks.every(x=>x.duration<=50)};
    }
}
assert.equal(Object.keys(saves).length,12);
assert.deepEqual(saves,save.json('summary'));
console.log('Saves',env.sha,'12 x 30',Object.values(saves).every(x=>x.pass));
const core=unpack('core'),pre=unpack('pre'),runtime=core.json('environment');
assert.equal(runtime.sha,env.sha);
const fields=['sha','node','cpu','logical','os','ram','engineVersion','content','contentHash','rules','powerPlan'];
for(const k of fields)assert.equal(runtime[k],pre.json('environment')[k],k);
assert.equal(runtime.purpose,'measure');
assert.equal(pre.json('environment').purpose,'prepare');
const pinned=core.json('inputs');
assert.deepEqual(pinned,pre.json('inputs'));
const {inputs:matrix,snapshots,digest}=pinned;
assert.equal(digest,hash({inputs:matrix,snapshots}));
const outcomes={};
for(const size of [4,12])for(const days of [60,120])for(const kind of ['ordinary','weekly']){
    const id=[size,days,kind].join('-'),pool=matrix[id];
    const {samples,heap}=core.json(id);
    assert.equal(samples.length,1000);
    assert.equal(pool.length,kind==='weekly'?2:27);
    assert.deepEqual(heap.map(x=>x.at),[-100,0,100,200,300,400,500,600,700,800,900,1000]);
    assert.ok(heap.every(x=>x.heapUsed>0&&x.heapUsed<=x.heapTotal&&x.rss>0));
    const values=samples.map(([slot,t,n],i)=>{
        const source=pool[(i+100)%pool.length];
        assert.equal(slot,source.slot);
        assert.equal((slot+1)%28===0,kind==='weekly');
        assert.equal(n,source.commands.length);
        assert.equal(source.commands[0].type,'advance');
        assert.ok(source.commands.slice(1).every(x=>x.type==='choose'));
        assert.ok(t>=0&&Number.isFinite(t));
        return t;
    });
    const stats=sampleStats(values);
    outcomes[id]={n:1000,withChoice:samples.filter(x=>x[2]>1).length,...stats,
        p99:quantile(values,99),over5:values.filter(x=>x>5).length,pass:stats.p50<=2&&stats.p95<=5};
}
assert.deepEqual(outcomes,core.json('summary'));
console.log('Core',runtime.sha,'8 x 1000',Object.values(outcomes).every(x=>x.pass));
