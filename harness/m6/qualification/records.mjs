// Read-only cross-check of one M6 matrix evidence folder and, when present,
// its paired experiments. Accept raw directories only as explicit arguments.
// No batch runner, no fresh game seeds, no registry mutations.
import {replicationCoverage} from './replication-coverage.mjs';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createReadStream,existsSync,readFileSync,readdirSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {gunzipSync} from 'node:zlib';
import {loadCityCandidate} from '../../../packages/oot-content/dist/index.js';
import {failures,failureCommands,verifyBankruptcy,coverage} from './bankruptcy.mjs';
import {restore,replay,hash,hashRules} from '../../../packages/oot-persistence/dist/index.js';

const args=process.argv.slice(2);
assert.ok([1,2,4].includes(args.length),'records.mjs <archive> [matrix [studies report]]');
const [dir,matrix,studies,report]=args.map(p=>resolve(p));
const bytes=(base,name)=>readFileSync(join(base,name));
const file=(base,name)=>JSON.parse(bytes(base,name));
const digest=data=>createHash('sha256').update(data).digest('hex');
async function compare(base,name,expected){
    assert.match(name,/^(?:(?:seeds|branches|replays)\/)?[A-Za-z0-9_-]+\.(?:csv|jsonl|json(?:\.gz)?)$/);
    const h=createHash('sha256');
    for await(const chunk of createReadStream(join(base,name)))h.update(chunk);
    assert.equal(h.digest('hex'),expected,name);
}
function ordered(text,first,n){
    const list=text.toString().trim().split(/\r?\n/).map(x=>JSON.parse(x)).sort((a,b)=>a.seed-b.seed);
    assert.equal(list.length,n);
    list.forEach((row,i)=>assert.equal(row.seed,first+i));
    return list;
}
const c=loadCityCandidate();
const meta=file(dir,'manifest.json'),inventory=file(dir,'inventory.json');
if(meta.request.use==='replication')assert.deepEqual(file(dir,'coverage.json'),replicationCoverage(dir));
const {first,last,scenario}=meta.request,n=last-first+1;
assert.equal(scenario,'matrix');
assert.equal(meta.contentHash,hash(c));assert.equal(meta.rulesHash,hashRules(c));
const files=['manifest.json','completion.json','summary.json','journal.jsonl','verified.json','runs.csv','pairs.csv','event-trace.jsonl'];
assert.deepEqual(Object.keys(inventory.files).sort(),files.sort());
const runs=gunzipSync(bytes(dir,'runs.csv.gz'));
for(const name of files){
    const entry=inventory.files[name];
    if(name!=='event-trace.jsonl'){
        const raw=name==='runs.csv'?runs:bytes(dir,name);
        assert.equal(raw.length,entry.bytes,name);
        assert.equal(digest(raw),entry.sha256,name);
    }
    if(matrix)await compare(matrix,name,entry.sha256);
}
const completed=file(dir,'completion.json'),summary=file(dir,'summary.json');
assert.equal(completed.count,n*45);assert.equal(summary.count,completed.count);
assert.equal(summary.missing,completed.missing);assert.equal(summary.holmRejected,completed.holm);
const journal=ordered(bytes(dir,'journal.jsonl'),first,n);
assert.equal(journal.reduce((a,x)=>a+x.failed,0),completed.failed);
assert.equal(Object.keys(inventory.archives).length,n);
for(const row of journal){
    const name='seeds/'+row.seed+'.json.gz';
    assert.equal(inventory.archives[name],row.digest,name);
    if(matrix)await compare(matrix,name,row.digest);
}
const [head,...lines]=runs.toString().trim().split(/\r?\n/);
assert.equal(lines.length,completed.count);
const columns=head.split(','),col=k=>{const i=columns.indexOf(k);assert.ok(i>=0,k);return i};
const byKey=new Map(lines.map(x=>x.split(',')).map(row=>[row.slice(0,3).join('-'),row]));
assert.equal(byKey.size,completed.count);
const verified=file(dir,'verified.json');
const checks=new Map(verified.map(row=>[row.key,row]));
assert.equal(verified.length,checks.size);
for(const [key,check] of checks){
    const row=byKey.get(key);
    assert.ok(row,key);assert.equal(row[col('final')],check.hash,key);
    assert.equal(Number(row[col('commands')])+Number(row[col('prefix')]),check.commands,key);
    assert.ok(inventory.replays[key+'.json']);
}
if(matrix)for(const [name,sum] of Object.entries(inventory.replays))await compare(matrix,'replays/'+name,sum);
const samples=readdirSync(dir).filter(f=>/^\d+-.+\.json\.gz$/.test(f));
assert.ok(samples.length>0);
const bankrupt=failures(runs);
const selected=new Set(samples.map(f=>f.slice(0,-8)));
const derived=coverage(meta.request.use,inventory,bankrupt,checks,selected);
const commands=matrix&&failureCommands(c,matrix,inventory.archives);
for(const name of samples.sort()){
    const key=name.slice(0,-8),row=bankrupt.get(key),extra=derived[key];
    const raw=gunzipSync(bytes(dir,name)),check=checks.get(key);
    if(extra){
        assert.ok(row&&!check&&!inventory.replays[key+'.json'],key);
        assert.equal(digest(raw),extra.sha256,name);
    }else{
        assert.equal(digest(raw),inventory.replays[key+'.json'],name);
        assert.ok(check,name);
    }
    const doc=JSON.parse(raw);
    assert.equal(doc.seed,Number(name.split('-')[0]));
    assert.equal(doc.commands.length,extra?row.prefix+row.steps:check.commands);
    const {state}=restore(c,raw.toString());
    if(check)assert.equal(hash(state),check.hash,name);
    if(row){
        assert.ok(!doc.baseSnapshot,key);
        if(matrix)assert.deepEqual(doc.commands,commands(row),key);
        assert.equal(hash(replay(c,row.seed,doc.commands.slice(0,row.prefix))),row.initial,key);
        verifyBankruptcy(row,state);
    }
}
const result={candidate:meta.candidate,range:[first,last],rows:lines.length,missing:summary.missing,
    inventory:digest(bytes(dir,'inventory.json')),recordedReplays:verified.length,archivedReplays:samples,
    rawMatrix:!!matrix,rawStudies:!!studies,
    bankruptcies:{total:bankrupt.size,complete:[...bankrupt.keys()].every(k=>selected.has(k)),derived:Object.keys(derived).length,
        archived:[...bankrupt.keys()].filter(key=>selected.has(key)).length}};
if(['formal','replication'].includes(meta.request.use)){
    for(const f of ['completion.json','journal.jsonl']){
        const entry=inventory.single[f];
        assert.equal(digest(bytes(dir,'single-'+f)),entry,f);
        if(matrix)await compare(join(matrix,'single'),f,entry);
    }
    const timed=file(dir,'single-completion.json');
    assert.deepEqual([timed.first,timed.last,timed.n,timed.workers,timed.days,timed.scenario,timed.policy],
        [first,last,n,1,60,'natural','cash']);
    const lines=bytes(dir,'single-journal.jsonl').toString().trim().split(/\r?\n/).map(x=>JSON.parse(x));
    assert.equal(lines.length,n);
    let ms=0,commands=0,bankrupt=0;
    for(const [i,r] of lines.entries()){
        const key=r.seed+'-natural-cash',row=byKey.get(key);
        assert.equal(r.seed,first+i);assert.ok(row,key);
        assert.ok(Number.isFinite(r.time)&&r.time>=0);
        assert.match(r.digest,/^[a-f0-9]{64}$/);
        assert.equal(r.hash,row[col('final')],key);
        assert.equal(r.reason,row[col('reason')],key);
        assert.equal(r.slots,Number(row[col('to')]),key);
        ms+=r.time;commands+=Number(row[col('commands')]);
        if(r.reason==='bankrupt')bankrupt++;
        if(matrix){
            const zip=bytes(matrix,'single/'+r.seed+'.json.gz');
            assert.equal(digest(zip),r.digest,key);
            const pack=JSON.parse(gunzipSync(bytes(matrix,'seeds/'+r.seed+'.json.gz')));
            const cell=pack.trials.find(x=>x.scenario==='natural'&&x.policy==='cash');
            assert.ok(cell&&gunzipSync(zip).equals(Buffer.from(JSON.stringify(cell))),key);
        }
    }
    assert.deepEqual([timed.computeMs,timed.commands,timed.bankrupt,timed.interrupted],[ms,commands,bankrupt,0]);
    assert.ok(timed.withOutputMs>=timed.computeMs);
    result.timed={n,ms,commands,bankrupt,exactRaw:!!matrix};
}
const folder=join(dir,'studies');
if(studies||existsSync(folder)){
    const inv=file(folder,'inventory.json');
    const extracted=new Map();
    for(const [name,entry] of Object.entries(inv.files)){
        assert.match(name,/^[A-Za-z0-9_-]+\.(?:jsonl|json(?:\.gz)?)$/);
        const stored=bytes(folder,name);
        assert.equal(stored.length,entry.storedBytes,name);
        assert.equal(digest(stored),entry.storedHash,name);
        assert.ok(name===entry.source||name===entry.source+'.gz');
        const data=name===entry.source?stored:gunzipSync(stored);
        assert.equal(data.length,entry.bytes,name);
        assert.equal(digest(data),entry.sha256,name);
        assert.ok(!extracted.has(entry.source));
        extracted.set(entry.source,data);
        if(studies&&!entry.source.endsWith('.json.gz')){
            await compare(['manifest.json','completion.json','journal.jsonl'].includes(name)?studies:report,
                entry.source,entry.sha256);
        }
    }
    const source=JSON.parse(extracted.get('manifest.json')),index=JSON.parse(extracted.get('index.json'));
    assert.equal(source.source,meta.candidate);assert.deepEqual(source.request,meta.request);
    assert.equal(index.source,meta.candidate);assert.equal(index.study,source.study);
    assert.deepEqual(index.request,source.request);
    assert.equal(source.sourceManifest,inventory.files['manifest.json'].sha256);
    assert.equal(source.sourceJournal,inventory.files['journal.jsonl'].sha256);
    assert.equal(index.panel,source.sourceJournal);
    for(const k of ['policyHash','rulesHash','contentHash','scenarioHash','record'])assert.equal(source[k],meta[k],k);
    const log=extracted.get('journal.jsonl');
    assert.equal(index.branches,digest(log));
    assert.equal(index.n,n);assert.equal(index.replayed.length,n);
    assert.equal(JSON.parse(extracted.get('completion.json')).n,n);
    assert.equal(Object.keys(inv.samples).length,n);
    for(const [name,sum] of Object.entries(index.files))assert.equal(digest(extracted.get(name)),sum,name);
    const counts={controls:0,forks:0,swaps:0,unavailable:0};
    for(const [i,row] of ordered(log,first,n).entries()){
        const name=row.seed+'.json.gz';
        assert.equal(row.digest,inv.samples[name]);
        assert.equal(index.replayed[i].seed,row.seed);
        for(const k of Object.keys(counts))counts[k]+=index.replayed[i][k];
        if(studies)await compare(studies,'branches/'+name,row.digest);
        if(extracted.has(name)){
            const raw=extracted.get(name);
            assert.equal(digest(raw),row.digest);
            const trial=JSON.parse(gunzipSync(raw));
            assert.equal(trial.seed,row.seed);assert.equal(trial.full,i<48);
        }
    }
    assert.deepEqual(counts,inv.counts);
    result.branches={inventory:digest(bytes(folder,'inventory.json')),reports:Object.keys(index.files).length,counts};
}
console.log(JSON.stringify(result,null,2));
