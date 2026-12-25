// Reproduce with node after pnpm check at the repository root.
import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
const clean=s=>s.replaceAll('\r','').trim();
const read=p=>clean(readFileSync(p,'utf8'));
const run=(...args)=>clean(execFileSync(process.execPath,args,{encoding:'utf8',maxBuffer:16000000}));
const json=p=>JSON.parse(read(p));
const ref='harness/m6/R12/a3f3ae6/content-01/';
const hash=s=>createHash('sha256').update(s).digest('hex');
const built=JSON.parse(run('--import','tsx','harness/phase2/manifest.mjs')),prev=json(ref+'manifest-5.json');
const root='harness/m6/R16/7b2199c/followup-01/';
const prior=json('harness/m6/R16/36069f2/integration-01/manifest.json');
for(const k of ['engineVersion','economic','full'])assert.deepEqual(built[k],prev[k],k);
assert.deepEqual(built,json(root+'manifest.json'));
const {core,deferred,items}=built.offline;
const legacy=Object.keys(items).filter(x=>x.startsWith('assets/legacy/'));
assert.ok(core.bytes<=8388608);
assert.equal(deferred.bytes,prior.offline.deferred.bytes,'zero new deferred art bytes in R16 followup');
assert.ok(legacy.every(x=>items[x].group==='deferred'));
assert.equal(legacy.length,2);
const budget={core,deferred,deltaCoreFromR16:core.bytes-prior.offline.core.bytes,
    remaining6MB:6000000-core.bytes,remaining8MiB:8388608-core.bytes,legacyCore:0,
    legacyBytes:legacy.reduce((s,p)=>s+items[p].bytes,0)};
console.log(JSON.stringify(budget));
const traces=run(...'node harness/phase2/traces.mjs harness/m07/phase2-a0a123a-24ab4751444a4b988342392a61fe6bfe/w3-check/traces.json'.split(' ').slice(1));
assert.equal(hash(traces),hash(read('harness/m6/R10/df87a9f/traces.json')));
const matrix=run('harness/m6/R11/47c444d/extract-01/compare.mjs').split('\n').map(x=>JSON.parse(x));
assert.equal(matrix.length,75);
assert.deepEqual(matrix,read('harness/m6/R11/47c444d/extract-01/before.log').split('\n').map(x=>JSON.parse(x)));
console.log({core:built.offline.core,trace:hash(traces),matrix:matrix.length});
console.log('PASS');
