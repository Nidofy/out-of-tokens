// Collect an already completed matrix. Read-only on originals, creates a
// single new directory. Never starts a simulation or touches queue status.
import {replicationCoverage} from './replication-coverage.mjs';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createReadStream,mkdirSync,readFileSync,readdirSync,writeFileSync} from 'node:fs';
import {join,dirname} from 'node:path';
import {gzipSync} from 'node:zlib';
import {loadCityCandidate} from '../../../packages/oot-content/dist/index.js';
import {hash as stateHash,hashRules} from '../../../packages/oot-persistence/dist/index.js';
import {failures,failureCommands,bankruptcySave} from './bankruptcy.mjs';

const args=process.argv.slice(2);
assert.ok([3,5].includes(args.length),'archive.mjs <new storage> <matrix> <audit> [<branches> <reports>]');
const [dir,root,audit,branch,report]=args;
const bytes=(folder,name)=>readFileSync(join(folder,name));
const read=(folder,name)=>JSON.parse(bytes(folder,name+'.json'));
const journal=folder=>bytes(folder,'journal.jsonl').toString().trim().split(/\r?\n/).map(x=>JSON.parse(x));
const hash=data=>createHash('sha256').update(data).digest('hex');
const put=(name,b)=>writeFileSync(join(dir,name),b,{flag:'wx'});
const save=(name,x)=>put(name+'.json',JSON.stringify(x,null,2)+'\n');
const zip=b=>gzipSync(b,{level:9});
const slash=d=>d.replace(/[\\/]+$/,'')+'/';
const input=read(root,'manifest'),done=read(root,'completion'),proof=read(audit,'verified');
const {first,last,scenario,use}=input.request;
const n=last-first+1;
assert.equal(scenario,'matrix');
assert.equal(done.count,n*45);
assert.equal(done.failed,0);
assert.equal(proof.candidate,input.candidate);
assert.deepEqual(proof.range,[first,last]);
assert.equal(proof.rows,done.count);
assert.equal(proof.missing,done.missing);
assert.equal(proof.holmRejected,done.holm);
assert.equal(proof.pairs,108);
const inventory={rawDirectory:slash(root),files:{},archives:{},replays:{}};
mkdirSync(dirname(dir),{recursive:true});
mkdirSync(dir);
for(const name of ['manifest.json','completion.json','summary.json','journal.jsonl','verified.json','pairs.csv','runs.csv']){
    const data=bytes(root,name),sha256=hash(data);
    if(Object.hasOwn(proof.hashes,name))assert.equal(proof.hashes[name],sha256,name);
    inventory.files[name]={bytes:data.length,sha256};
    if(name==='runs.csv')put(name+'.gz',zip(data));
    else put(name,data);
}
const events=createHash('sha256');
let size=0;
for await(const chunk of createReadStream(join(root,'event-trace.jsonl'))){events.update(chunk);size+=chunk.length}
inventory.files['event-trace.jsonl']={bytes:size,sha256:events.digest('hex')};
for(const row of journal(root)){
    const f='seeds/'+row.seed+'.json.gz';
    assert.ok(Number.isInteger(row.seed)&&row.seed>=first&&row.seed<=last&&!inventory.archives[f]);
    assert.equal(hash(bytes(root,f)),row.digest,f);
    inventory.archives[f]=row.digest;
}
assert.equal(Object.keys(inventory.archives).length,n);
for(const f of readdirSync(join(root,'replays')))inventory.replays[f]=hash(bytes(root,'replays/'+f));
const reps=read(root,'verified');
const picks=new Set([reps[0]?.key,...['natural-cash','chapter2-intel','chapter4-warm','stress-risk'].map(
    id=>reps.find(x=>x.key.endsWith('-'+id))?.key)]);
const c=loadCityCandidate();
assert.equal(input.contentHash,stateHash(c));
assert.equal(input.rulesHash,hashRules(c));
const commands=failureCommands(c,root,inventory.archives);
const recorded=new Set(reps.map(r=>r.key));
const bankrupt=failures(bytes(root,'runs.csv'));
for(const key of bankrupt.keys())picks.add(key);
inventory.derivedBankruptcies={};
for(const key of picks)if(key){
    assert.match(key,/^\d+-[a-z0-9]+-[a-z]+$/);
    let raw;
    if(recorded.has(key)){
        // Missing or damaged representative files must never be substituted.
        raw=bytes(root,'replays/'+key+'.json');
        assert.equal(hash(raw),inventory.replays[key+'.json'],key);
    }else{
        const row=bankrupt.get(key);
        assert.ok(row&&!inventory.replays[key+'.json'],key);
        raw=bankruptcySave(c,row,commands(row));
        inventory.derivedBankruptcies[key]={source:inventory.archives['seeds/'+row.seed+'.json.gz'],sha256:hash(raw)};
    }
    put(key+'.json.gz',gzipSync(raw));
}
console.log('Bankruptcies',bankrupt.size,'rebuilt from raw packs',Object.keys(inventory.derivedBankruptcies).length);
if(use==='formal'||use==='replication'){
    inventory.single={};
    for(const file of ['journal.jsonl','completion.json']){
        const data=bytes(root,'single/'+file);
        put('single-'+file,data);
        inventory.single[file]=hash(data);
    }
}
save('inventory',inventory);
save('audit',proof);
if(use==='replication')save('coverage',replicationCoverage(dir));
console.log({candidate:input.candidate,rows:done.count,missing:done.missing,recordedReplays:reps.length});

if(branch){
    const meta=read(branch,'manifest'),info=read(report,'index');
    assert.equal(meta.source,input.candidate);
    assert.equal(info.source,meta.source);
    assert.equal(info.study,meta.study);
    assert.equal(info.n,n);assert.equal(read(branch,'completion').n,n);
    assert.equal(info.replayed.length,n);
    assert.equal(meta.sourceManifest,inventory.files['manifest.json'].sha256);
    assert.equal(meta.sourceJournal,inventory.files['journal.jsonl'].sha256);
    assert.equal(info.branches,hash(bytes(branch,'journal.jsonl')));
    assert.equal(info.panel,meta.sourceJournal);
    mkdirSync(join(dir,'studies'));
    const counts={controls:0,forks:0,swaps:0,unavailable:0};
    const record={branch:slash(branch),report:slash(report),files:{},samples:{},counts};
    function add(base,name,expected){
        assert.match(name,/^[a-zA-Z0-9_-]+\.(?:jsonl|json(?:\.gz)?)$/);
        const data=bytes(base,name),sha256=hash(data);
        if(expected!==undefined)assert.equal(sha256,expected,name);
        const compress=data.length>=102400&&name.endsWith('.json');
        const stored=compress?zip(data):data,key=compress?name+'.gz':name;
        put('studies/'+key,stored);
        record.files[key]={source:name,bytes:data.length,sha256,storedBytes:stored.length,storedHash:hash(stored)};
    }
    for(const name of ['manifest.json','completion.json','journal.jsonl'])add(branch,name);
    add(report,'index.json');
    for(const [name,sum] of Object.entries(info.files))add(report,name,sum);
    const pick=new Set([first,first+Math.floor(n/2),last]);
    const examples=read(report,'counterExamples');
    for(const key of ['style/better','price/worse','answer/better','team/worse','wide/end/informed','narrow/end/immediate'])
        if(examples[key])pick.add(examples[key].seed);
    const rows=journal(branch).sort((a,b)=>a.seed-b.seed);
    assert.equal(rows.length,n);
    for(const [i,row] of rows.entries()){
        const measured=info.replayed[i];
        assert.equal(row.seed,first+i);assert.equal(measured.seed,row.seed);
        for(const k of Object.keys(counts))counts[k]+=measured[k];
        const name=row.seed+'.json.gz',base=join(branch,'branches');
        assert.equal(hash(bytes(base,name)),row.digest);
        if(pick.has(row.seed))add(base,name,row.digest);
        record.samples[name]=row.digest;
    }
    save('studies/inventory',record);
    console.log({seeds:n,counts,reports:Object.keys(info.files).length});
}
