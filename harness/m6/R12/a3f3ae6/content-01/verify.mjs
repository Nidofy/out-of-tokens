// Run from the repository root after pnpm check. UTF-8 input is read directly by Node.
import {execFileSync} from 'node:child_process';
import {readFileSync,readdirSync,statSync} from 'node:fs';
import {resolve,dirname} from 'node:path';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';

const root='harness/m6/R12/a3f3ae6/content-01';
const extract='harness/m6/R11/47c444d/extract-01';
const normalized=s=>s.replaceAll('\r','').trim();
const read=file=>normalized(readFileSync(file,'utf8'));
const run=(cmd,...args)=>normalized(execFileSync(cmd,args,{encoding:'utf8',maxBuffer:8*1024*1024}));
const node=(...args)=>run(process.execPath,...args);
const digest=s=>createHash('sha256').update(s).digest('hex');
const git=(...args)=>run('git',...args);
const target='a3f3ae6';
const scope=['apps','packages','content','art','scripts','package.json','pnpm-lock.yaml'];
const paths=[git('diff','--name-only',target,'--',...scope),git('ls-files','--others','--exclude-standard','--',...scope)]
    .flatMap(x=>x.split('\n')).filter(Boolean);
assert.deepEqual(paths.sort(),[
    "apps/web/city-displays.fixture.ts",
    "apps/web/city-displays.test.ts",
    "content/campaign/city-i18n-v1.json",
    "content/campaign/city-v1.json",
    "content/campaign/commissions-city-v1.json",
    "packages/oot-content/city-slice.test.ts",
    "packages/oot-content/city-vectors.test.ts",
    "packages/oot-content/src/browser.ts",
    "packages/oot-content/src/index.ts"
]);
git('diff','--check',target);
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
for(const text of [read(extract+'/after.log'),matrix]){
    const rows=text.split('\n');
    assert.equal(rows.length,before.length);
    for(const [i,row] of rows.entries())assert.deepEqual(JSON.parse(row),JSON.parse(before[i]),'matrix row '+i);
}
const manifest=JSON.parse(read(root+'/manifest-5.json'));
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


const fixed=JSON.parse(read('harness/m6/R11/12fddfe/followup-01/manifest.json'));
for(const k of ['full','economic','engineVersion','offline','dsh','sources','verifiedAgainst'])
    assert.deepEqual(fresh[k],fixed[k],k);
const differences=Object.keys(fixed.sourceGroups).filter(k=>fixed.sourceGroups[k]!==fresh.sourceGroups[k]);
assert.deepEqual(differences.sort(),['content/','packages/oot-content/src/']);
const inventory=node('--import','tsx',root+'/inventory.mjs');
assert.equal(inventory,read(root+'/inventory-final.json'));
assert.equal(node('--import','tsx',root+'/inventory.mjs','--cards'),read(root+'/cards-final.md'));
const {staged,rulesHash,textHash}=JSON.parse(inventory);
console.log({templates:staged.templates.length,texts:staged.texts,rulesHash,textHash});

const baseline='harness/m6/R10/df87a9f/';
const first=JSON.parse(read(baseline+'precomputed.json')).probe;
const source=read(baseline+'base-planning.log').split(/(?:BASELINE|BALANCE_PROTOCOL) actual\n/).slice(1).map(x=>x.split('\n\n')[0]);
const probes=['BASELINE','BALANCE_PROTOCOL'].flatMap(k=>Array.from(read('docs/M6_'+k+'.md').matchAll(/^\x60{3}js\n([\s\S]*?)^\x60{3}/gm),m=>m[1]));
assert.equal(probes.length,4);
for(const [i,input] of probes.entries()){
    const result=normalized(execFileSync(process.execPath,['--input-type=module'],{cwd:'apps/sim-cli',input,encoding:'utf8'}));
    let expected=source[i].trimEnd();
    // Same allowances as R10 verify-input.txt. All four examples remain unedited.
    if(i===0)expected=expected.replace('181 5941975','181 '+manifest.offline.core.bytes)
        .replace('357 16808117','357 '+manifest.offline.total.bytes)
        .replace('0.16.4 office-2',manifest.engineVersion+' office-2')
        .replace('5d9e6be131034ed1e48e171e366bc54c24bc2298917cbe51079ec83015c7196d',first);
    if(i===1)expected=expected.replace('aliases true true true','aliases false false false');
    assert.equal(result,expected,'A01 probe '+(i+1));
    console.log('A01 probe',i+1,result.split('\n').length,digest(result));
}

const docs=readdirSync('docs').filter(f=>/^M6_.*\.md$/.test(f)).map(f=>'docs/'+f);
assert.equal(docs.length,10);
const cards=Array.from(read('docs/M6_CODEX_IMPLEMENTATION_TASKS.md').matchAll(/^### (R\d\d)[　 ]/gm),m=>m[1]);
assert.equal(cards.length,18);
assert.equal(new Set(cards).size,18);
assert.deepEqual(new Set(cards),new Set(read('docs/M6_ROADMAP.md').match(/R\d\d/g)));
let links=0;
for(const path of [...docs,root+'/summary.md',root+'/cards-final.md','harness/reviews/m6-r11-a3f3ae6-packet.md']){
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
