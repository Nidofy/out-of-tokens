// node harness/m6/studies/check.mjs <development.mjs output directory>
// Only the published development fixture 41 is accepted here.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {join,resolve} from 'node:path';
import {mkdtempSync,mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {gunzipSync,gzipSync} from 'node:zlib';
import {recorder,recordDecision} from './metrics.mjs';
import {verifyStudy} from './replay.mjs';
import {position} from './inputs.mjs';
import {verifyAll} from './verify-all.mjs';
import {verifyShape} from './coverage.mjs';
import {staticEngine} from './ablation.mjs';
import {fingerprint} from '../../../apps/sim-cli/dist/city-worker.js';

const root=resolve(process.argv[2]);
const get=key=>JSON.parse(gunzipSync(readFileSync(join(root,key+'.json.gz'))));
const pack=get('pack'),trial=get('result');
assert.equal(pack.seed,41);
const {stamp,verified}=JSON.parse(readFileSync(join(root,'verified.json'),'utf8'));
const dispatch=await staticEngine(root,stamp);
const change=edit=>{const t=structuredClone(trial);edit(t);return t};
const bad=edit=>assert.throws(()=>verifyShape(pack,change(edit),true));

test('new-hire availability is not inferred from eventual absence in a demo',()=>{
    const report=recorder();
    report.compare(pack,trial);
    const data=report.summary().noMember;
    const glm=data['natural/cash/glm'],first=data['natural/cash/bluewhale'];
    assert.equal(glm.absentFromDemo.assessed,5);
    assert.equal(glm['decision/notRecruited'].assessed,2);
    assert.equal(glm['decision/onRoster'].assessed,3);
    assert.equal(first['decision/onRoster'].assessed,5);
    for(const row of Object.values(data)){
        for(const kind of ['posting','decision','demo']){
            const groups=Object.keys(row).filter(k=>k.startsWith(kind+'/'));
            assert.equal(groups.reduce((n,k)=>n+row[k].assessed,0),row.all.assessed);
        }
    }
});
test('a missing control family, re-based reference, altered blind yield or erased arm cannot enter a report',()=>{
    bad(t=>{t.controls=null});
    bad(t=>t.refs.blind++);
    bad(t=>t.controls.noIntel.delta+=1000000);
    bad(t=>{t.forks.wide=null});
    bad(t=>{t.swaps.primary=null});
    bad(t=>{t.full=false});
    bad(t=>t.forks.narrow.arms.pop());
    bad(t=>t.swaps.local.roster.pop());
});
test('semantic replay detects a changed counterfactual amount, boundary, missing opportunity or cost',()=>{
    const reject=(edit,message)=>assert.throws(()=>verifyStudy(pack,change(edit),dispatch,true),message);
    reject(t=>t.controls.noReuse.delta++,/CONTROL_OBSERVATIONS/);
    reject(t=>t.forks.wide.arms[0].boundaries[1].delta++,/FORK_BOUNDARY/);
    reject(t=>{t.swaps.primary=null;t.coverage.primary='no-eligible-notice'},/MISSING_SWAP/);
    reject(t=>t.swaps.primary.trials.reference.cost++,/SWAP_OBSERVATIONS/);
});
test('the independent report reader rejects a re-hashed amount change even with a matching journal',async()=>{
    const dir=mkdtempSync(join(tmpdir(),'oot-replay-'));
    for(const folder of ['seeds','branches'])mkdirSync(join(dir,folder));
    const store=(folder,data)=>{
        const bytes=gzipSync(JSON.stringify(data));
        writeFileSync(join(dir,folder,'41.json.gz'),bytes);
        return {seed:41,digest:fingerprint(bytes)};
    };
    const panel=[store('seeds',pack)];
    const check=data=>verifyAll(dir,dir,dir,{stamp},panel,[store('branches',data)],1);
    const original=readFileSync(join(root,stamp.path));
    assert.equal(fingerprint(original),stamp.after);
    const {cpSync}=await import('node:fs');
    cpSync(join(root,'static-core'),join(dir,'static-core'),{recursive:true});
    assert.deepEqual(await check(trial),[verified]);
    await assert.rejects(check(change(t=>t.controls.noReuse.delta++)),/CONTROL_OBSERVATIONS/);
});

test('a blind control with reused assets cannot stand in for the no-reuse control',()=>{
    const reused=trial.controls.noIntel.commands.filter(x=>x.assetId||x.optionId==='reuse-scope');
    assert.ok(reused.length>0);
    assert.throws(()=>verifyShape(pack,change(t=>{t.controls.noReuse=t.controls.noIntel}),true),
        /REUSE_IN_DISABLED_ARM/);
    assert.throws(()=>verifyShape(pack,change(t=>{
        t.controls.noReuse.commands.push({type:'city',action:'defend-round',optionId:'reuse-scope'});
    }),true),/REUSE_IN_DISABLED_ARM/);
});

test('same proposal submitted one slot early fails before the outcome check',async()=>{
    const {branch,startOf,notice}=await import('./shared.mjs');
    const {hash}=await import('../../../packages/oot-persistence/dist/index.js');
    const altered=change(t=>{
        const arm=t.swaps.primary.trials.price,q=arm.commands;
        const i=q.findIndex(x=>x.action==='submit-bid');
        assert.equal(q[i-1].type,'advance');
        [q[i-1],q[i]]=[q[i],q[i-1]];
    });
    const {id,trials,location}=altered.swaps.primary,arm=trials.price;
    const start=startOf(pack,'chapter4'),game=branch(start);
    for(const cmd of start.trial.commands.slice(0,location.continued))game.send(cmd);
    const expected=notice(game.board,id).lastSubmitSlot;
    for(const cmd of arm.commands){
        if(cmd.action==='submit-bid')assert.equal(game.state.absoluteSlot,expected-1);
        game.send(cmd);
    }
    arm.hash=hash(game.state);
    assert.throws(()=>verifyStudy(pack,altered,dispatch,true),/SWAP_PROTOCOL/);
});

test('a delayed fork with an immediate start cannot borrow another legal ending',()=>{
    assert.throws(()=>verifyStudy(pack,change(t=>{
        const a=t.forks.narrow.arms;
        a[2]={...a[0],name:'delay'};
    }),dispatch,true),/FORK_PROTOCOL/);
});

test('a different legal input tier cannot replace the preselected immediate demo',()=>{
    const altered=change(t=>{
        const first=t.forks.wide.arms[0].commands[0];
        assert.equal(first.tier,'standard');
        first.tier='deep';
    });
    assert.throws(()=>verifyStudy(pack,altered,dispatch,true),/FORK_PROTOCOL step 0/);
});

test('one-seed diagnostics require the independent cohort and the recorded seed position',()=>{
    const request={first:41,last:120};
    for(const raw of ['40','121','041','41.0','../41','4e1',undefined])
        assert.throws(()=>position(raw,request),/SEED_OUTSIDE_STUDY/);
    assert.equal(position('88',request),47);
    assert.equal(position('89',request),48);
    const reduced=change(t=>{
        t.full=false;
        t.swaps.local=null;t.swaps.flexible=null;t.swaps.primary.roster=[];
        t.coverage.local='outside-roster-sample';t.coverage.flexible='outside-roster-sample';
    });
    verifyShape(pack,reduced,false);
    assert.throws(()=>verifyStudy(pack,reduced,dispatch),/MISSING_ROSTER_EXPECTATION/);
    const i=position(String(pack.seed),request);
    assert.throws(()=>verifyStudy(pack,reduced,dispatch,i<48),assert.AssertionError);
});

test('an interrupted arm without a decision is not an observed refusal',()=>{
    const declined={price:null,style:'local',assessed:true,empty:false,participated:false};
    const pending={...declined,assessed:false};
    const bid={...declined,price:1000,participated:true};
    const target={};
    recordDecision(target,pending,bid,bid);
    assert.equal(target.informed_unresolved,1);
    assert.equal(target.participatedKnown,undefined);
    assert.equal(target.informed_participated,undefined);
    assert.equal(target.priceKnown,undefined);
    assert.equal(target.styleKnown,1);
    recordDecision(target,declined,bid,bid);
    recordDecision(target,bid,bid,pending);
    assert.equal(target.participatedKnown,1);
    assert.equal(target.participatedChanged,1);
    assert.equal(target.informed_assessed,2);
    assert.equal(target.informed_participated,1);
    assert.equal(target.delay_unresolved,1);
});
