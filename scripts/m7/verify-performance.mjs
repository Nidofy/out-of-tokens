// Audit complete digest sequences. --measure uses three fresh Node processes
// with local default scheduling. Regenerate the official Windows series via
// measure-throughput.ps1 -Series default -WriteArchive and then -Series pinned.
// Audit the two raw series, independent process stopwatch and all end hashes.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFileSync,writeFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';
import {hash,hashRules} from '../../packages/oot-persistence/dist/index.js';
import {engineVersion} from '../../packages/oot-core/dist/index.js';
import {auditWorkload} from './verify-workload.mjs';
import {reference,corpusFile,controlModules} from './reference-engine.mjs';
import {root,validate,c,sum} from './balance-kit.mjs';

const measure=process.argv.includes('--measure'),write=process.argv.includes('--write');
assert.ok(process.argv.slice(2).every(flag=>['--measure','--write'].includes(flag)));
const load=name=>JSON.parse(readFileSync(root+name+'.json'));
const raw=file=>JSON.parse(gunzipSync(readFileSync(root+file)));
const content=hash(c),rules=hashRules(c);
function auditTrace(){
    const data=raw(corpusFile),{rows}=data;
    assert.equal(data.content,content);
    assert.equal(data.reference,reference);
    assert.deepEqual(data.controlModules,controlModules);
    assert.equal(rows.length,1114);
    assert.equal(new Set(rows.map(x=>x.name)).size,rows.length);
    const random=rows.filter(x=>x.name.startsWith('random-'));
    assert.equal(random.length,1024);
    assert.equal(new Set(random.map(x=>x.seed)).size,1024);
    for(const row of rows){
        validate(row.seed);
        assert.equal(row.hashes.length,row.commands.length);
        assert.ok(row.hashes.every(x=>/^[a-f0-9]{64}$/.test(x)));
    }
    const digest=hash(rows.map(x=>x.hashes)),commands=sum(rows,r=>r.commands.length);
    const inputs=({name,seed,commands})=>({name,seed,commands});
    const commandHash=hash(rows.map(inputs));
    const byName=new Map(rows.map(r=>[r.name,r]));
    const earlier=raw('../0201/trajectories-tuned.json.gz').rows;
    assert.equal(earlier.length,1064);
    for(const r of earlier){
        const current=byName.get('old-'+r.name)??byName.get(r.name);
        if(r.name==='wardrobe'){
            assert.deepEqual(byName.get('old-wardrobe-seal').commands,r.commands.slice(0,825));
            continue;
        }
        assert.equal(current.seed,r.seed);
        assert.deepEqual(current.commands,r.commands,r.name);
    }
    for(const r of [...raw('balance/flagship-routes.json.gz'),...raw('balance/m8.json.gz').traces]){
        const target=byName.get('m8-'+r.name);
        assert.deepEqual(inputs(target),{...inputs(r),name:'m8-'+r.name});
        assert.equal(target.hashes.at(-1),r.stateHash,r.name);
    }
    const rejected=rows.filter(x=>x.reject);
    assert.deepEqual(rejected.map(r=>r.reject.error),['STALE_TENDER','NOT_READY','REWORK_AVAILABLE','NOT_SEALABLE']);
    for(const {reject,hashes} of rejected)assert.equal(hashes[reject.index-1],hashes[reject.index]);
    const long=load('long-final'),seasons=byName.get('seasons-20');
    assert.equal(long.contentHash,content);
    assert.equal(hash(seasons.commands),long.commandHash);
    assert.equal(seasons.hashes.at(-1),long.stateHash);
    assert.equal(load('balance/endurance').routes[0].endHash,long.stateHash);
    assert.equal(byName.get('wardrobe').hashes.at(-1),load('balance/wardrobe').stateHash);
    assert.equal(byName.get('champions-26').commands.length,12216);
    const implementations=['reference','candidate','public'];
    for(const implementation of implementations){
        const x=load('trace-tuned-'+implementation);
        assert.equal(x.implementation,implementation);
        assert.equal(x.reference,reference);
        assert.deepEqual(x.controlModules,controlModules);
        const testedTree=implementation==='reference'?reference:execFileSync('git',['rev-parse','HEAD:packages'],{encoding:'utf8'}).trim();
        assert.equal(x.testedTree,testedTree);
        assert.equal(x.content,content);
        assert.equal(x.commandHash,commandHash);
        assert.equal(sum(Object.values(x.commandsByType),x=>x),commands);
        assert.deepEqual(x.rejections,rejected.map(r=>({name:r.name,...r.reject})));
        for(const host of ['node','chromium','webkit']){
            const r=x[host];
            assert.ok(r.version);
            assert.equal(r.trajectories,rows.length);
            assert.equal(r.commands,commands);
            assert.equal(r.digest,digest);
            assert.equal(r.stateHashDiff,0);
        }
    }
    return {reference,controlModules,implementations,random:random.length,trajectories:rows.length,
        commands,rejections:rejected.length,commandHash,digest,stateHashDiff:0};
}
function sample(label,folder=''){
    const r=load(folder+'throughput-'+label);
    assert.deepEqual([r.engineVersion,r.content,r.contentHash,r.rulesHash],[engineVersion,c.version,content,rules]);
    assert.deepEqual([r.threads,r.first,r.last,r.n,r.days,r.policy,r.scenario],[1,721001,722000,1000,60,'cash','natural']);
    assert.equal(r.batchesMs.length,10);
    assert.ok(r.computeMs>0&&r.wallMs>=r.computeMs);
    assert.ok(Math.abs(sum(r.batchesMs,x=>x)-r.computeMs)<=6);
    return r;
}
const defaults=['final','repeat-2','repeat-3'],pinned=['pinned-1','pinned-2','pinned-3'];
const diagnostics=['concurrent','optimized',...defaults].map(x=>sample(x));
const runs=pinned.map(label=>{
    if(measure)execFileSync(process.execPath,['scripts/m7/throughput.mjs',label,'--scratch'],{stdio:'inherit'});
    return sample(label,measure?'.scratch/':'');
});
const {commands,slots,bankrupt,crises,endHashDigest}=diagnostics[0];
for(const r of [...diagnostics,...runs])
    assert.deepEqual([r.commands,r.slots,r.bankrupt,r.crises,r.endHashDigest],[commands,slots,bankrupt,crises,endHashDigest]);
// The timing path must equal the full observer on every seed, not only on
// the two smaller nine-policy spot checks. Bind each timed aggregate to the
// digest of the ordered 1,000 individually archived public outcomes.
const workload=auditWorkload();
for(const key of ['commands','slots','bankrupt','crises','endHashDigest'])
    assert.equal(workload[key],diagnostics[0][key],key);
// Profiling is deliberately short, separate from every thousand-game run.
const probe=load('profile-probe'),firstBlock=raw('workload-parity.json.gz').slice(0,100);
const firstDigest=createHash('sha256');
for(const r of firstBlock)firstDigest.update(r.endHash);
assert.equal(probe.key,'probe');
assert.ok(probe.total>0&&probe.selfPercent.length&&probe.inclusivePercent.length);
const sampled=probe.workload;
assert.deepEqual([sampled.contentHash,sampled.rulesHash,sampled.first,sampled.last,sampled.n,sampled.endHashDigest],
    [content,rules,721001,721100,100,firstDigest.digest('hex')]);
for(const k of ['commands','slots','crises','bankrupt'])assert.equal(sampled[k],sum(firstBlock,r=>Number(r[k])));
const times=runs.map(r=>r.wallMs),median=times.slice().sort((a,b)=>a-b)[1];
assert.ok(times.every(ms=>ms<=30000),'Wall times in ms: '+times.join(', '));
function stopwatch(series,labels,records){
    const actual=load('timing-'+series);
    assert.equal(actual.length,3);
    for(const [i,r] of actual.entries()){
        const source=records[i];
        for(const key of ['threads','n','commands','wallMs','endHashDigest'])assert.equal(r[key],source[key]);
        assert.equal(r.label,labels[i]);
        assert.ok(Number.isInteger(r.processMs)&&r.processMs>=source.wallMs);
        if(series==='pinned')assert.deepEqual([r.processorMask,r.priority],[15363,'AboveNormal']);
    }
    return actual.map(x=>x.processMs);
}
const processTimes=measure?undefined:{default:stopwatch('default',defaults,diagnostics.slice(2)),
    pinned:stopwatch('pinned',pinned,runs)};
if(processTimes)assert.ok(processTimes.pinned.every(ms=>ms<=30000),'Process startup + runs: '+processTimes.pinned);
const checks=load('work-parity-tuned');
assert.equal(checks.length,18);
assert.equal(new Set(checks.map(x=>x.scenario+'/'+x.policy)).size,18);
const report={engineVersion,content,rules,diagnosticMs:diagnostics.slice(0,2).map(r=>r.wallMs),
    ...(!measure?{processTimes}:{}),defaultSchedulingMs:diagnostics.slice(2).map(r=>r.wallMs),
    scheduling:measure?'host default':{processorMask:15363,priority:'AboveNormal'},
    measurementsMs:times,medianWallMs:median,maxWallMs:Math.max(...times),
    commands,slots,bankrupt,crises,endHashDigest,workload:workload.rowsHash,profile:hash(probe),parity:checks.length,long:load('long-final').ms,trace:auditTrace()};
if(write&&!measure)writeFileSync(root+'performance.json',JSON.stringify(report,null,2)+'\n');
else if(!measure)assert.deepEqual(report,load('performance'));
console.log(JSON.stringify(report,null,2));
