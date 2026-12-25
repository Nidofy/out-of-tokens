// Run from the repository root after pnpm check. UTF-8 input is read directly by Node.
import {execFileSync} from 'node:child_process';
import {readFileSync,readdirSync,statSync} from 'node:fs';
import {resolve,dirname} from 'node:path';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';

const root='harness/m6/R11/b95eed3/owners-03';
const extract='harness/m6/R11/47c444d/extract-01';
const normalized=s=>s.replaceAll('\r','').trim();
const read=file=>normalized(readFileSync(file,'utf8'));
const run=(cmd,...args)=>normalized(execFileSync(cmd,args,{encoding:'utf8',maxBuffer:8*1024*1024}));
const node=(...args)=>run(process.execPath,...args);
const digest=s=>createHash('sha256').update(s).digest('hex');
const git=(...args)=>run('git',...args);
const paths=git('diff','--name-only','47c444d','--','apps','packages','content','art','scripts','package.json','pnpm-lock.yaml').split('\n');
assert.deepEqual(paths.sort(),[
    "packages/oot-core/city-fixture.ts",
    "packages/oot-core/city-owners.test.ts",
    "packages/oot-core/city-scheduler.test.ts",
    "packages/oot-core/src/activity-preview.ts",
    "packages/oot-core/src/campaign.ts",
    "packages/oot-core/src/city/availability.ts",
    "packages/oot-core/src/city/model.ts",
    "packages/oot-core/src/city/scheduler.ts",
    "packages/oot-core/src/events.ts",
    "packages/oot-core/src/experience-rules.ts",
    "packages/oot-core/src/finale.ts",
    "packages/oot-core/src/index.ts",
    "packages/oot-core/src/model.ts",
    "packages/oot-core/src/office.ts",
    "packages/oot-core/src/period-preview.ts",
    "packages/oot-core/src/preview.ts",
    "packages/oot-core/src/simulation.ts",
    "packages/oot-platform/city-attendance.test.ts",
    "packages/oot-platform/src/experience-contract.ts",
    "packages/oot-platform/src/experience-projection.ts",
    "packages/oot-platform/src/suggestions.ts"
]);
git('diff','--check','47c444d');
const trace=node('harness/phase2/traces.mjs','harness/m07/phase2-a0a123a-24ab4751444a4b988342392a61fe6bfe/w3-check/traces.json');
const base=read('harness/m6/R10/df87a9f/traces.json');
assert.equal(digest(trace),digest(base));
const traces=JSON.parse(trace);
assert.deepEqual(traces.differences,[]);
const steps=Object.values(traces.traces).reduce((n,t)=>n+t.steps.length,0);
assert.equal(steps,1033);

const before=read(extract+'/before.log').split('\n');
assert.equal(before.length,75);
const matrix=node(extract+'/compare.mjs');
for(const text of [read(extract+'/after.log'),read(root+'/after.log'),matrix]){
    const rows=text.split('\n');
    assert.equal(rows.length,before.length);
    for(const [i,row] of rows.entries())assert.deepEqual(JSON.parse(row),JSON.parse(before[i]),'matrix row '+i);
}
const manifest=JSON.parse(read(root+'/manifest.json'));
const fresh=JSON.parse(node('--import','tsx','harness/phase2/manifest.mjs'));
assert.deepEqual(fresh,manifest);
const old=JSON.parse(read('harness/m6/R10/df87a9f/manifest.json'));
for(const k of ['engineVersion','full','economic'])assert.deepEqual(manifest[k],old[k]);
for(const group of ['core','deferred']){
    const items=Object.values(manifest.offline.items).filter(x=>x.group===group);
    assert.equal(items.length,manifest.offline[group].count);
    assert.equal(items.reduce((n,x)=>n+x.bytes,0),manifest.offline[group].bytes);
}
assert.ok(manifest.offline.core.bytes<=8*1024*1024);

const docs=readdirSync('docs').filter(f=>/^M6_.*\.md$/.test(f)).map(f=>'docs/'+f);
assert.equal(docs.length,10);
const cards=Array.from(read('docs/M6_CODEX_IMPLEMENTATION_TASKS.md').matchAll(/^### (R\d\d)[　 ]/gm),m=>m[1]);
assert.equal(cards.length,18);
assert.equal(new Set(cards).size,18);
assert.deepEqual(new Set(cards),new Set(read('docs/M6_ROADMAP.md').match(/R\d\d/g)));
let links=0;
for(const path of [...docs,extract+'/summary.md',root+'/summary.md','harness/reviews/m6-r10-47c444d-packet.md','harness/reviews/m6-r11-b95eed3-packet.md']){
    let width=0;
    for(const line of read(path).split('\n')){
        if(!line.startsWith('|'))width=0;
        else {width ||= line.split('|').length;assert.equal(line.split('|').length,width,line);}
    }
    for(const [,link] of read(path).matchAll(/\]\(([^)]+)\)/g)){
        assert.ok(statSync(resolve(dirname(path),link.split('#')[0])).isFile(),link);
        links++;
    }
}
console.log({paths:paths.length,steps,trace:digest(trace),matrix:before.length,core:manifest.offline.core,
    deferred:manifest.offline.deferred,cards:cards.length,links});
console.log('PASS');
