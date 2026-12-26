// Reconcile the X01 journals with the archived B01 route. This never runs a
// policy or opens a queue. Recompute only the included first command trace.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {gunzipSync} from 'node:zlib';
import {createInitialState,dispatchCommand,engineVersion} from '../../../packages/oot-core/dist/index.js';
import {loadCityCandidate} from '../../../packages/oot-content/dist/index.js';
import {hash,hashRules} from '../../../packages/oot-persistence/dist/index.js';
import {trace} from './trace.mjs';
import {intervals} from '../../../apps/sim-cli/dist/city-seeds.js';
import {reconcile} from './replay-route.mjs';

const args=process.argv.slice(2);
assert.ok([2,3].includes(args.length),'replay-audit.mjs <replay> <development|matrix-archive> [raw-node-directory]');
const [path,base,raw]=args;
const bytes=(...parts)=>readFileSync(join(...parts));
const read=(...parts)=>JSON.parse(bytes(...parts));
const sha=data=>createHash('sha256').update(data).digest('hex');
const ref=read(path,'node','manifest.json');
const done=read(path,'node','completion.json');
const {first,last}=ref.request,n=last-first+1;
const journal=dir=>{
    const rows=bytes(dir,'journal.jsonl').toString().trim().split(/\r?\n/).map(x=>JSON.parse(x))
        .sort((a,b)=>a.seed-b.seed);
    assert.equal(rows.length,n,dir);
    rows.forEach((r,i)=>assert.equal(r.seed,first+i,dir));
    return rows;
};
const c=loadCityCandidate();
assert.equal(ref.engineVersion,engineVersion);
assert.equal(ref.content,c.version);
assert.equal(ref.contentHash,hash(c));
assert.equal(ref.rulesHash,hashRules(c));
assert.equal(ref.observer,sha(readFileSync(new URL('./trace.mjs',import.meta.url))));
assert.equal(ref.route,'chapter2-intel or unreached natural-intel');
const input=journal(join(path,'node'));
const source=sha(bytes(path,'node','journal.jsonl'));
const sum=k=>input.reduce((s,r)=>s+r[k],0);
assert.deepEqual([done.n,done.commands,done.windows],[n,sum('commands'),sum('windows')]);
let fallback=0;
if(base==='development'){
    assert.equal(ref.candidate,null);
    assert.deepEqual(ref.request,{first:41,last:41,use:'development'});
}else{
    const m=read(base,'manifest.json'),result=read(base,'completion.json');
    const section=intervals.find(([use])=>use==='formal');
    assert.deepEqual([m.request.use,first,last],section.slice(0,3));
    assert.equal(m.request.scenario,'matrix');
    assert.equal(n,1000);
    assert.deepEqual(ref.request,m.request);
    assert.equal(ref.candidate,m.candidate);
    assert.match(m.candidate,/^[a-f0-9]{40}$/);
    assert.equal(m.contentVersion,ref.content);
    assert.equal(m.contentHash,ref.contentHash);
    assert.equal(m.rulesHash,ref.rulesHash);
    assert.equal(m.runtime.engineVersion,ref.engineVersion);
    assert.deepEqual([result.count,result.failed],[45*n,0]);
    const pinned=read('harness/m6/frozen-candidate.json');
    for(const [key,value] of Object.entries(pinned.subject))assert.deepEqual(m[key],value,key);
    const packs=journal(base),files=read(base,'inventory.json').files;
    const csv=gunzipSync(bytes(base,'runs.csv.gz'));
    assert.equal(sha(csv),files['runs.csv'].sha256);
    assert.equal(sha(bytes(base,'journal.jsonl')),files['journal.jsonl'].sha256);
    fallback=reconcile(input,packs,csv);
}
const browsers={};
let bundle;
for(const [folder,engine] of [['chrome','Chrome'],['webkit','WebKit']]){
    const dir=join(path,folder);
    const {browser,version,pages,compiled,source:origin,...other}=read(dir,'manifest.json');
    assert.deepEqual(other,ref);
    assert.equal(origin,source);
    assert.equal(browser,engine);
    assert.ok(version&&pages>0);
    assert.match(compiled,/^[0-9a-f]{64}$/);
    bundle??=compiled;
    assert.equal(compiled,bundle);
    const d=read(dir,'completion.json');
    assert.deepEqual([d.engine,d.version,d.completed,d.steps,d.windows,d.errors,d.mismatches],
        [engine,version,n,done.commands,done.windows,[],0]);
    journal(dir).forEach(({match,digest,elapsed,...row},i)=>{
        assert.deepEqual(row,input[i],engine+' '+row.seed);
        assert.equal(match,true);
        assert.equal(digest,row.trace);
        assert.ok(Number.isFinite(elapsed)&&elapsed>=0);
    });
    browsers[engine]=version;
}
function unpack(buf,r){
    assert.equal(sha(buf),r.file);
    const {seed,text,expected}=JSON.parse(gunzipSync(buf));
    assert.deepEqual([seed,sha(text),sha(JSON.stringify(expected))],[r.seed,r.commandText,r.trace]);
    const commands=JSON.parse(text);
    assert.deepEqual([commands.length,expected.steps.length,expected.windows.length],[r.commands,r.commands,r.windows]);
    const end=expected.windows.at(-1);
    assert.deepEqual([expected.windows[0][0],end[0],end[2]],[0,r.commands,r.final]);
    // The original R51l development fixture predates per-row origin fields.
    if(base!=='development'||'prefix' in r||'initial' in r){
        assert.match(r.initial,/^[a-f0-9]{64}$/);
        assert.equal(expected.windows.find(w=>w[0]===r.prefix)?.[2],r.initial,'chapter origin');
    }
    return {seed,commands,expected};
}
for(const r of input){
    for(const key of ['source','commandText','final','trace','file'])assert.match(r[key],/^[a-f0-9]{64}$/);
    assert.ok(Number.isInteger(r.commands)&&r.commands>0&&Number.isInteger(r.windows)&&r.windows>=2);
    if(raw)unpack(bytes(raw,'seeds',r.seed+'.json.gz'),r);
}
const {seed,commands,expected}=unpack(bytes(path,'first.json.gz'),input[0]);
const calculated=await trace({c,createInitialState,dispatchCommand,hash},seed,commands);
assert.deepEqual(calculated,expected);
console.log(JSON.stringify({candidate:ref.candidate,first,last,n,source,browsers,bundle,commands:done.commands,
    windows:done.windows,fallback,verifiedPacks:raw?n:1,replayed:seed,final:input[0].final},null,2));
