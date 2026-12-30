// Recompute release metrics from the raw matched windows and policy runs.
// Neither rounded metadata nor a small test subset can qualify a release.
import {readFileSync,writeFileSync,readdirSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {execFileSync} from 'node:child_process';
import assert from 'node:assert/strict';
import {hash,hashRules} from '../../packages/oot-persistence/dist/index.js';
import {engineVersion} from '../../packages/oot-core/dist/index.js';
import {root,by,c,tally,sum,write} from './balance-kit.mjs';
import {reference,controlModules} from './reference-engine.mjs';
import {policies} from '../../apps/sim-cli/dist/city-work-policy.js';
import {archive,old,prior} from './balance-archive.mjs';
import {verifyLegacyWeek} from './verify-legacy-week.mjs';
import {verifyResumes} from './verify-resumes.mjs';
import {panelReport} from './verify-built-panels.mjs';
import {referralReport} from './verify-referrals.mjs';
import {verifyRehearsal} from './sisters-archive.mjs';
import './verify-economy.mjs';
import './verify-performance.mjs';

const load=path=>JSON.parse(readFileSync(path));
const zipped=path=>JSON.parse(gunzipSync(readFileSync(path)));
const content=hash(c),rules=hashRules(c),archives={};
const vectors=load(root+'vectors-'+engineVersion+'.json');
assert.deepEqual([vectors.engineVersion,vectors.contentVersion,vectors.contentHash,vectors.rulesHash],
    [engineVersion,c.version,content,rules]);
function read(name,dir=root){
    const {path:file,raw,meta}=archive(name,dir);
    if(name==='historical-0191'){
        assert.equal(meta.observer,'0.19.1/observeDecisions');
        assert.equal(meta.reference,'1d919b65953204723a4a5f702e2af20a50be69d2');
        assert.equal(new Set(raw.rows.slice(0,9).map(x=>x.commandHash)).size,9);
    }
    archives[file]=meta.rowsHash;
    return raw;
}
function metrics(rows){
    const delivered=sum(rows,r=>r.rivalDelivered),failed=sum(rows,r=>r.rivalFailed);
    const windows=rows.length,exposures=sum(rows,r=>r.count),zero=tally(rows,r=>!r.count);
    return {windows,exposures,zero,delivered,failed,defaultRate:failed/(delivered+failed),
        noBid:sum(rows,r=>r.noBid),exposureMean:exposures/windows,zeroRate:zero/windows};
}
function city(rows,guard=false){
    const three=rows.filter(x=>['cash','trust','warm'].includes(x.policy));
    const keys=rows.map(r=>[r.seed,r.chapter,r.policy].join('/'));
    assert.equal(rows.length,1728);
    assert.equal(new Set(keys).size,1728);
    assert.ok(rows.every(r=>r.to-r.from===112&&[2,3,4].includes(r.chapter)&&policies.includes(r.policy)));
    assert.equal(three.length,576);
    const measure=rs=>({...metrics(rs),chapter2:metrics(rs.filter(x=>x.chapter===2))});
    const result={three:measure(three),nine:measure(rows)};
    if(guard){
        for(const x of Object.values(result)){
            assert.ok(x.exposureMean>=1.8&&x.exposureMean<=3&&x.zeroRate<=.15);
            assert.ok(x.defaultRate<=.22&&x.chapter2.defaultRate<=.25);
        }
        assert.ok(result.nine.noBid<=220);
        assert.deepEqual(three,read('city-after').rows);
    }
    return result;
}
function warm(rows,n){
    const groups=Object.values(by(rows,x=>x.key));
    assert.equal(groups.length,n);
    let first=0,tied=0,win=0,loss=0;
    for(const group of groups){
        assert.deepEqual(group.map(r=>r.policy),policies);
        const score=id=>group.find(r=>r.policy===id).delta;
        const diff=score('warm')-score('cash'),others=group.filter(r=>r.policy!=='warm').map(r=>r.delta);
        first+=Number(score('warm')>Math.max(...others));
        tied+=Number(score('warm')===Math.max(...others));
        win+=Number(diff>0);loss+=Number(diff<0);
    }
    return {n,first,tied,win,loss,draw:n-win-loss};
}
const past=read('historical-0191',prior),current=read('city-panel-after').rows;
const history={
    '0.19.1':{...city(past.rows),fixed:warm(past.operating,20)},
    '0.20.0':{...city(read('city-panel-after',old).rows),fixed:warm(read('origins-after',old).rows,20),
        rotation:warm(read('rotation',old).operating,320)},
    '0.20.1':{...city(read('city-panel-after',prior).rows),fixed:warm(read('origins-after',prior).rows,20),
        rotation:warm(read('rotation-business',prior).operating,320)},
    '0.21.0':{...city(current,true),fixed:warm(read('origins-after').rows,20),rotation:warm(read('rotation-business').operating,320)}
};
assert.equal(history['0.20.0'].nine.noBid,442);
const cast=load(root+'balance/cast.json');
read('cast');
assert.equal(cast.coverage.length,26);
assert.equal(new Set(cast.coverage.map(x=>x.id)).size,26);
for(const row of cast.coverage)assert.ok(row.sameBoardAndMode&&row.win.both&&row.loss.both&&row.win.template!==row.loss.template);
const solo=read('solo');
function writing(arm){
    const days=solo.filter(r=>r.forecast===arm);
    assert.equal(days.length,1000);
    const paid=days.flatMap(r=>r.solo).filter(r=>r.delivered&&r.paidCents>0);
    const mistral=tally(paid,x=>x.actor==='mistral'),llama=tally(paid,x=>x.actor==='llama');
    assert.ok(llama&&mistral&&llama+mistral===paid.length);
    return {paid:paid.length,mistral,llama};
}
const daylight=writing('daylight'),local=writing('local');
const writingArms=read('writing').rows;
assert.ok(writingArms.some(r=>r.template==='newsletter'&&r.arms.every(a=>a.fullyPaid)&&r.arms[0].net>r.arms[1].net));
const routes=read('flagship-routes'),mechanics=read('m8');
assert.equal(new Set(routes.slice(7).map(r=>r.steps[0].template)).size,12);
assert.equal(routes.slice(0,6).flatMap(r=>r.steps).filter(x=>x.delivered).length,18);
assert.equal(mechanics.aides[1].xp-mechanics.aides[0].xp,1);
assert.ok(history[engineVersion].rotation.win>=45);
const wardrobe=read('wardrobe'),style=read('styles');
assert.ok(style.rows.some(x=>x.flipped));
const corpus=zipped(root+'trajectories-tuned.json.gz'),trace=load(root+'trace-tuned-candidate.json');
const {rows}=corpus;
const candidate=execFileSync('git',['rev-parse','HEAD:packages'],{encoding:'utf8'}).trim();
assert.equal(reference,'76a86f225c85d7b79701a8526abc4b2531cb6b29');
assert.equal(candidate,'76a86f225c85d7b79701a8526abc4b2531cb6b29');
execFileSync('git',['diff','--exit-code','HEAD','--','packages']);
assert.equal(corpus.reference,reference);
assert.deepEqual(corpus.controlModules,controlModules);
assert.deepEqual(Object.values(controlModules),Array(2).fill('e923dbe3402b8484916f04fe5d485c1ddadec68c'));
assert.equal(corpus.content,content);
assert.equal(rows.length,1114);
assert.deepEqual(rows.find(x=>x.name==='wardrobe').commands,wardrobe.commands);
assert.ok(rows.every(r=>r.commands.length===r.hashes.length&&r.hashes.every(x=>/^[a-f0-9]{64}$/.test(x))));
assert.equal(trace.commandHash,hash(rows.map(({name,seed,commands})=>({name,seed,commands}))));
const digest=hash(rows.map(r=>r.hashes)),commands=sum(rows,r=>r.commands.length);
const inheritance=load(root+'inheritance.json'),continued=load(root+'continuations.json');
assert.equal(continued.count,81);
assert.equal(inheritance.engineVersion,engineVersion);
assert.deepEqual(inheritance.target,{engineVersion,contentVersion:c.version,contentHash:content,rulesHash:rules});
assert.equal(inheritance.count,81);
assert.equal(hash(inheritance.results.map(({name,source,sourceHash,mapping,...proof})=>proof)),inheritance.digest);
const lineage=by(inheritance.results,x=>x.source);
const counts=Object.fromEntries(Object.entries(lineage).map(([key,rows])=>[key,rows.length]));
assert.deepEqual(counts,{'0.16.0':5,'0.16.4':5,'0.17.1':2,'0.17.5':2,'0.18.0':5,'0.18.5':2,
    '0.19.0':22,'0.19.1':22,'0.20.0':4,'0.20.1':12});
assert.equal(inheritance.results.length,81);
assert.deepEqual(inheritance.node,{matched:81,autoUnchanged:81,occupiedRejected:81});
for(const x of inheritance.results){
    const continuation=continued.results[x.name];
    assert.equal(continuation.sourceHash,x.sourceHash);
    assert.equal(continuation.priorReceipts,x.receipts);
    assert.ok(continuation.commands.length&&continuation.receipts>=x.receipts);
    assert.equal(x.mapping,x.source.startsWith('0.16.')?2:/^0\.1[78]\./.test(x.source)?3:4);
    assert.ok(x.bytes<=8000000&&continued.results[x.name].bytes<=8000000);
    if(x.name.endsWith('champions-26'))assert.equal(x.receipts,1664);
}
assert.equal(hash(Object.entries(continued.results)),continued.digest);
assert.deepEqual(Object.keys(continued.results).sort(),inheritance.results.map(x=>x.name).sort());
assert.deepEqual([...new Set(inheritance.results.map(x=>x.source))].sort(),
    ['0.16.0','0.16.4','0.17.1','0.17.5','0.18.0','0.18.5','0.19.0','0.19.1','0.20.0','0.20.1']);
for(const name of ['node','chromium','webkit']){
    assert.deepEqual([trace[name].trajectories,trace[name].commands,trace[name].digest,trace[name].stateHashDiff],
        [rows.length,commands,digest,0]);
    if(name==='node')continue;
    const b=inheritance.browsers[name];
    assert.deepEqual([b.matched,b.autoUnchanged,b.occupiedRejected,b.digest],[81,81,81,inheritance.digest]);
}
const timing=load(root+'inheritance-timing.json');
assert.equal(timing.timings.length,162);
assert.ok(timing.timings.every(x=>x.prepareMs<x.timeoutMs));
for(const host of ['chromium','webkit']){
    assert.deepEqual(timing.timings.filter(x=>x.engine===host).map(x=>x.name),inheritance.results.map(x=>x.name));
}
const launcher=load(root+'launcher.json');
assert.deepEqual([launcher.engineVersion,launcher.legacy,launcher.rejections,launcher.status,launcher.nosniff,launcher.headersOnly],
    [engineVersion,10,8,200,true,true]);
assert.ok(launcher.coreBytes<=6200000&&launcher.largestWarm<=4500000);
assert.deepEqual(launcher.methods,['GET','HEAD']);
assert.deepEqual(launcher.formats,[['headers.opus','audio/ogg; codecs=opus'],['headers.ogg','audio/ogg']]);
const boundaries=load(root+'boundaries.json'),cases=zipped(root+'boundaries.json.gz');
assert.deepEqual([boundaries.engineVersion,boundaries.contentHash,boundaries.rowsHash],[engineVersion,content,hash(cases)]);
assert.deepEqual(boundaries.results,cases.map(({commands,...row})=>row));
assert.equal(boundaries.steps,sum(cases,x=>x.commands.length));
assert.ok(cases.every(r=>r.final.index===r.commands.length&&r.commandHash===hash(r.commands)));
assert.equal(boundaries.cases,cases.length);
assert.equal(cases.length,24);
const rooted=cases.filter(r=>r.name.endsWith('/root'));
assert.equal(new Set(rooted.map(x=>x.template)).size,6);
assert.equal(boundaries.incidents,sum(rooted,x=>x.incidents.length));
assert.equal(boundaries.penalty,-300*boundaries.incidents);
assert.equal(boundaries.electricity,2.5*boundaries.incidents);
assert.equal(boundaries.tokens,25*boundaries.incidents);
assert.ok(rooted.every(x=>x.stamp===(x.template==='m7-book')));
const continuing=cases.find(r=>r.name==='grid/signed');
assert.deepEqual(continuing.invitation,cases.find(r=>r.name==='grid/open').invitation);
assert.ok(continuing.invitation.index<continuing.partial.index&&continuing.partial.index<continuing.crossed.index);
assert.equal(continuing.receipts.filter(x=>x.reason.startsWith('delivery:')&&x.amount>0).length,2);
for(const name of ['node','chromium','webkit']){
    const {version,digest}=boundaries.hosts[name];
    assert.ok(version&&digest===boundaries.hosts.node.digest&&/^[a-f0-9]{64}$/.test(digest));
}
// These checks read the committed data only, even when refreshing closure.
execFileSync(process.execPath,['scripts/m7/verify-built-imports.mjs'],{stdio:'inherit'});
execFileSync(process.execPath,['scripts/m7/referral-examples.mjs','--archived'],{stdio:'inherit'});
const imports=load(root+'built-imports.json');
const rehearsal=verifyRehearsal({rows,cases,content,rules,inheritance,continued});
const budget=load(root+'sisters-budget.json');
assert.equal(budget.key,launcher.cacheKey);
assert.equal(budget.fileHash,rehearsal.pack);
assert.deepEqual(budget.standalone,load(root+'sisters-compatibility.json').standalone);
assert.deepEqual(budget.withPack,{content,rules});
assert.equal(budget.delta,budget.after.bytes-budget.before.bytes);
assert.equal(budget.coreBytes,launcher.coreBytes);
assert.equal(budget.fullBytes,launcher.fullBytes);
assert.equal(budget.largestWarm,launcher.largestWarm);
assert.equal(budget.headroom,6200000-budget.coreBytes);
assert.ok(budget.delta>0&&budget.headroom>=0);
const careers=load(root+'flagship-careers.json'),spans=zipped(root+'flagship-careers.json.gz');
assert.deepEqual([careers.engineVersion,careers.contentHash,careers.rowsHash,careers.cases],
    [engineVersion,content,hash(spans),8]);
assert.deepEqual(careers.careers,spans.map(({commands,hashes,...r})=>({...r,count:commands.length})));
assert.equal(careers.steps,sum(spans,r=>r.commands.length));
assert.equal(careers.checkpoints,40);
assert.equal(new Set(spans.map(r=>r.name)).size,8);
const jobs=['canal-artisan-atlas','winter-grid','open-eval-commons'];
const careerDigest=hash(spans.map(r=>r.hashes));
for(const h of ['node','chromium','webkit'])assert.equal(careers.hosts[h].digest,careerDigest);
for(const row of spans){
    assert.equal(row.commands.length,row.hashes.length);
    assert.equal(row.commandHash,hash(row.commands));
    assert.equal(row.name,row.projects.map(p=>p.route).join('/'));
    assert.deepEqual(row.marks.map(m=>m.label),[...jobs,'independent','graduation']);
    assert.deepEqual(row.marks.map(m=>m.chapter),[2,3,4,4,0]);
    for(const m of row.marks)assert.equal(m.digest,row.hashes[m.index-1]);
    assert.deepEqual(row.honors.slice().sort(),jobs.slice().sort());
    assert.deepEqual(row.projects.map(p=>p.id),jobs);
    const first=routes.find(x=>x.name===jobs[0]+'/'+row.projects[0].route);
    assert.deepEqual(row.commands.slice(0,row.marks[0].index),first.commands);
    assert.equal(row.marks[0].digest,first.stateHash);
    for(const p of row.projects){
        const route=c.campaign.projects.find(k=>k.id===p.id).routes.find(k=>k.id===p.route);
        assert.deepEqual(p.attempts.map(a=>a.template),route.steps.map(t=>t.template));
        for(const [i,t] of route.steps.entries()){
            const job=p.attempts[i],brief=c.commissions.find(b=>b.id===t.template);
            assert.ok(job.status==='delivered'&&job.quality>=t.quality);
            assert.equal(job.paidAt.length,brief.phases??1);
            assert.ok(job.paidAt.every(slot=>Number.isInteger(slot)&&slot<=row.marks[jobs.indexOf(p.id)].slot));
        }
    }
}
const examples=load(root+'playable-examples.json');
assert.deepEqual([examples.content,examples.reference,examples.controlModules,examples.examples,examples.stateHashDiff,examples.eventDiff],
    [content,reference,controlModules,15,0,0]);
const stamps=examples.results.flatMap(x=>x.branches??[]);
assert.equal(stamps.length,8);
assert.ok(stamps.every(r=>r.actual===r.quote)&&stamps.some(r=>r.award>0));
assert.equal(examples.results.filter(x=>x.move).length,6);
const files=readdirSync(root+'balance').sort();
const reports=files.filter(x=>x.endsWith('.json'));
assert.equal(reports.length,25);
assert.deepEqual(files,reports.flatMap(f=>[f,f+'.gz']).sort());
for(const f of reports)if(!archives[root+'balance/'+f])read(f.slice(0,-5));
const performance=load(root+'performance.json');
const throughput={times:performance.measurementsMs,max:performance.maxWallMs,commands:performance.commands,
    slots:performance.slots,digest:performance.endHashDigest};
assert.equal(throughput.times.length,3);
assert.ok(throughput.max<=30000);
const closure={engineVersion,contentVersion:c.version,content,rules,reference,controlModules,candidate,archives,
    launcher,examples:{total:examples.examples,steps:examples.steps,stamps:stamps.length,digest:hash(examples)},
    boundaries:{cases:cases.length,commands:boundaries.steps,incidents:boundaries.incidents,digest:boundaries.hosts.node.digest},
    careers:{cases:careers.cases,steps:careers.steps,digest:careerDigest},
    legacyWeek:verifyLegacyWeek(),resumes:verifyResumes(),panels:panelReport(),rehearsal,budget,referralControl:referralReport().controlHash,
    referralCases:load(root+'referral-examples.json').rowsHash,
    webImports:{digest:hash(imports),channels:Object.values(imports.channels).map(c=>c.summary)},
    history,daylight,local,cast:cast.coverage.length,
    replication:warm(read('rotation-replication').operating,load(root+'strategy-reversals.json').replication.scenarios),
    reversals:load(root+'strategy-reversals.json').fresh.reversals,trace:{trajectories:rows.length,commands,digest},
    inheritance:{count:inheritance.count,counts,digest:inheritance.digest,continued:continued.digest,slowest:timing.slowest},
    throughput};
const path=root+'closure.json';
if(write)writeFileSync(path,JSON.stringify(closure,null,2)+'\n');
else assert.deepEqual(load(path),closure);
console.log(JSON.stringify(closure,null,2));
