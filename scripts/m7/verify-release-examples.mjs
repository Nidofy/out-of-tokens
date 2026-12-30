// Reproduce the same commands with the pre-optimization 0.21.0 tree. Check every
// intermediate state, including the new Monday bid and the six halftime plays.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {loadCityCandidate} from '../../packages/oot-content/dist/index.js';
import {createInitialState,dispatchCommand,getViewModel} from '../../packages/oot-core/dist/index.js';
import {gunzipSync} from 'node:zlib';
import {hash,applyMigrationSnapshot} from '../../packages/oot-persistence/dist/index.js';
import {loadReference,reference,controlModules} from './reference-engine.mjs';
import {moves,releaseExamples} from './release-examples.mjs';
import {verifyPackage} from './verify-package.mjs';

const {engine}=await loadReference(reference);
const args=process.argv.slice(2),write=args.includes('--write');
const [folder,...extra]=args.filter(x=>x!=='--write');
assert.ok(!extra.length&&!(folder&&write)&&!folder?.startsWith('--'));
const c=loadCityCandidate();
const cents=n=>Math.round(n*100);
const check=folder?verifyPackage(folder):null;
const rows=[],steps=[];
const cases=JSON.parse(gunzipSync(readFileSync('harness/m7/0210/balance/classics.json.gz')));
const examples=await releaseExamples(c,(file,generated)=>{
    const text=check?readFileSync(join(folder,check.name,file),'utf8'):generated;
    assert.equal(text,generated,file);
    rows.push({file,save:JSON.parse(text)});
});
for(const [i,{file,save}] of rows.entries()){
    const {seed,commands,stateHash}=save;
    const base=save.baseSnapshot;
    let state=base?applyMigrationSnapshot(c,base):createInitialState(c,seed);
    let prior=base?engine.applyMigrationSnapshot(c,base):engine.createInitialState(c,seed);
    assert.equal(hash(state),await engine.hashBrowser(prior),file+' initial');
    const hashes=[];
    async function apply(cmd){
        const next=dispatchCommand(state,cmd,c),expected=engine.dispatchCommand(prior,cmd,c);
        assert.equal(next.error,null,file);
        assert.equal(expected.error,null,file);
        assert.deepEqual(next.events,expected.events,file+' events at '+hashes.length);
        state=next.state;
        prior=expected.state;
        const actual=hash(state);
        assert.equal(actual,await engine.hashBrowser(prior),file+' at '+hashes.length);
        hashes.push(actual);
    }
    for(const cmd of commands)await apply(cmd);
    assert.equal(hash(state),stateHash,file);
    const branches=[];
    const from=state,control=prior;
    for(const arm of cases.filter(r=>file==='examples/'+r.key+'.json')){
        state=from;prior=control;
        if(base)assert.equal(arm.startHash,stateHash);
        const last=arm.commands.at(-1);
        assert.equal(last.type,'deliver');
        for(const cmd of arm.commands.slice(0,-1))await apply(cmd);
        const job=getViewModel(state,c).jobs.find(j=>j.id===last.job);
        assert.equal(job.status,'review');
        const cash=state.cash,paid=state.ledger.length;
        const quote=cents(job.settlement.net);
        await apply(last);
        assert.equal(state.jobs.find(j=>j.id===last.job).status,'delivered');
        const actual=cents(state.cash-cash);
        assert.equal(quote,actual,file+' '+arm.route);
        const award=cents(state.ledger.slice(paid).filter(r=>r.reason.startsWith('hazard:'+last.job+':'))
            .reduce((total,r)=>total+r.amount,0));
        assert.equal(award,cents(job.settlement.rescueBounty??0));
        if(base)assert.equal(arm.endHash,hash(state));
        branches.push({route:arm.route,commands:arm.commands.length,quote,actual,award,endHash:hash(state)});
    }
    const move=moves[file.slice('examples/'.length,-'.json'.length)];
    if(move)await apply({type:'arena',action:'play',id:state.campaign.arena.active.match.id,move});
    assert.equal(examples[i].file,file);
    steps.push({file,...(base?{source:examples[i].source}:{}),commands:commands.length,stateHash,...(branches.length?{branches}:{}),...(move?{move,settled:hashes.at(-1)}:{}),digest:hash(hashes)});
}
assert.equal(steps.length,15);
assert.equal(steps.flatMap(r=>r.branches??[]).length,8);
assert.equal(steps.filter(r=>r.move).length,6);
const report={reference,controlModules,content:hash(c),...(check?{zipSHA256:check.zipSHA256}:{}),examples:steps.length,unit:'CNY cents',
    steps:steps.reduce((n,s)=>n+s.commands+(s.move?1:0)+(s.branches??[]).reduce((m,b)=>m+b.commands,0),0),stateHashDiff:0,eventDiff:0,results:steps};
const path='harness/m7/0210/playable-examples.json';
if(write)writeFileSync(path,JSON.stringify(report,null,2)+'\n');
else if(!folder)assert.deepEqual(report,JSON.parse(readFileSync(path)));
console.log(JSON.stringify(report,null,2));
