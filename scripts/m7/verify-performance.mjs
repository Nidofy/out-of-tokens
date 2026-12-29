// Audit the saved timings and the complete digest sequences. Timings are
// measurements, never snapshot expectations for another machine.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFileSync,writeFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {hash} from '../../packages/oot-persistence/dist/index.js';
import {root,validate,c,round} from './balance-kit.mjs';

// --measure launches three sequential, fresh Node processes. Keep local
// repeats out of the reference archive unless --write is explicitly set.
const measure=process.argv.includes('--measure'),write=process.argv.includes('--write');
assert.ok(process.argv.slice(2).every(flag=>['--measure','--write'].includes(flag)));
const load=name=>JSON.parse(readFileSync(root+name+'.json'));
const readCorpus=name=>JSON.parse(gunzipSync(readFileSync(root+name+'.json.gz')));
function auditTrace(tuned){
    const tag=tuned?'-tuned':'';
    const data=readCorpus('trajectories'+tag);
    const {rows}=data;
    const digest=hash(rows.map(x=>x.hashes));
    const commands=rows.reduce((n,r)=>n+r.commands.length,0);
    const commandHash=hash(rows.map(({name,seed,commands})=>({name,seed,commands})));
    assert.equal(data.content,hash(c));
    assert.equal(rows.length,tuned?1063:1056);
    assert.equal(new Set(rows.map(x=>x.name)).size,rows.length);
    const random=rows.filter(x=>x.name.startsWith('random-'));
    assert.equal(random.length,1024);
    assert.equal(new Set(random.map(x=>x.seed)).size,1024);
    for(const row of rows){
        validate(row.seed);
        assert.equal(row.hashes.length,row.commands.length);
        assert.ok(row.hashes.every(x=>/^[a-f0-9]{64}$/.test(x)));
    }
    for(const implementation of tuned?['reference','candidate','public']:['reference','candidate']){
        const x=load('trace'+tag+'-'+implementation);
        assert.equal(x.implementation,implementation);
        assert.equal(x.reference,data.reference);
        assert.equal(x.content,data.content);
        assert.equal(x.commandHash,commandHash);
        assert.equal(Object.values(x.commandsByType).reduce((n,s)=>n+s,0),commands);
        for(const host of ['node','chromium','webkit']){
            const r=x[host];
            assert.ok(r.version);
            assert.equal(r.trajectories,rows.length);
            assert.equal(r.commands,commands);
            assert.equal(r.digest,digest);
            assert.equal(r.stateHashDiff,0);
        }
    }
    const rejected=rows.filter(x=>x.reject);
    if(tuned){
        assert.deepEqual(rejected.map(x=>x.name),['week']);
        const {reject,hashes}=rejected[0];
        assert.equal(reject.error,'STALE_TENDER');
        assert.equal(hashes[reject.index-1],hashes[reject.index]);
        assert.equal(rows.find(x=>x.name==='wardrobe').hashes.at(-1),load('balance/wardrobe').stateHash);
    }else assert.equal(rejected.length,0);
    const long=load(tuned?'long-final':'long-optimized');
    const seasons=rows.find(x=>x.name==='seasons-20');
    assert.equal(hash(seasons.commands),long.commandHash);
    assert.equal(seasons.hashes.at(-1),long.stateHash);
    return {reference:data.reference,random:random.length,trajectories:rows.length,
        commands,rejections:rejected.length,commandHash,digest,stateHashDiff:0};
}

const sample=(label,folder='')=>{
    const r=load(folder+'throughput-'+label);
    assert.deepEqual([r.threads,r.first,r.last,r.n,r.days,r.policy,r.scenario],[1,721001,722000,1000,60,'cash','natural']);
    assert.equal(r.batchesMs.length,10);
    assert.ok(r.computeMs>0&&r.wallMs>=r.computeMs);
    return r;
};
const sameRules=(a,b)=>{
    for(const key of ['engineVersion','content','commands','slots','bankrupt','crises','endHashDigest'])
        assert.equal(a[key],b[key],key);
};
const cut=(a,b)=>round(100*(1-b/a));
const baseline=sample('baseline'),before=sample('before'),linear=sample('linear'),tuned=sample('tuned');
sameRules(before,linear);
sameRules(before,sample('combined'));
const profile=load('throughput-profile'),optimizedProfile=load('throughput-optimized');
assert.deepEqual([profile.first,profile.last,profile.n],[712001,712016,16]);
assert.deepEqual([optimizedProfile.first,optimizedProfile.last,optimizedProfile.n],[712001,712016,16]);
sameRules(profile,optimizedProfile);
assert.ok(linear.wallMs<45000&&cut(before.wallMs,linear.wallMs)>=30);
const runs=['final','repeat-2','repeat-3'].map(label=>{
    if(measure)execFileSync(process.execPath,['scripts/m7/throughput.mjs',label,...(write?[]:['--scratch'])],{stdio:'inherit'});
    return sample(label,measure&&!write?'artifacts/':'');
});
for(const x of runs)sameRules(tuned,x);
const times=runs.map(r=>r.wallMs),median=times.slice().sort((a,b)=>a-b)[1];
assert.ok(times.every(ms=>ms<45000)&&cut(baseline.wallMs,median)>=30,'Wall times in ms: '+times.join(', '));
const {ms:was,...prior}=load('long-before'),{ms:now,...optimized}=load('long-optimized');
assert.deepEqual(prior,optimized);
const current=load('long-final');
const [endurance]=load('balance/endurance').routes;
assert.equal(endurance.endHash,current.stateHash);
assert.equal(current.commandHash,prior.commandHash);
const pre=auditTrace(false),post=auditTrace(true);
const unchanged=row=>({name:row.name,seed:row.seed,commands:row.commands});
const a=readCorpus('trajectories'),b=readCorpus('trajectories-tuned');
assert.deepEqual(a.rows.map(unchanged),b.rows.slice(0,a.rows.length).map(unchanged));
for(const name of ['work-parity','work-parity-tuned']){
    const checks=load(name);
    assert.equal(checks.length,18);
    assert.equal(new Set(checks.map(x=>x.scenario+'/'+x.policy)).size,18);
}
const report={
    baselineWallMs:baseline.wallMs,
    fixedRules:{beforeWallMs:before.wallMs,afterWallMs:linear.wallMs,reductionPercent:cut(before.wallMs,linear.wallMs),
        commands:linear.commands,endHashDigest:linear.endHashDigest,long:{before:was,after:now},trace:pre},
    tunedRules:{beforeWallMs:tuned.wallMs,measurementsMs:times,medianWallMs:median,maxWallMs:Math.max(...times),
        commands:tuned.commands,slots:tuned.slots,endHashDigest:tuned.endHashDigest,long:current.ms,trace:post}};
if(write)writeFileSync(root+'performance.json',JSON.stringify(report,null,2)+'\n');
else if(!measure)assert.deepEqual(report,load('performance'));
console.log(JSON.stringify(report,null,2));
