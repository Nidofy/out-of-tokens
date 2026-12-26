// node --test harness/m6/qualification/trace-check.mjs
import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readFileSync} from 'node:fs';
import {loadCityCandidate} from '../../../packages/oot-content/dist/index.js';
import {dispatchCommand,createInitialState} from '../../../packages/oot-core/dist/index.js';
import {replay,hash} from '../../../packages/oot-persistence/dist/index.js';
import {trace} from './trace.mjs';
import {firstDifference} from './first-difference.mjs';

const c=loadCityCandidate(),file=new URL('../scenarios/metro/decline.json',import.meta.url);
const {seed,commands,baseSnapshot,stateHash}=JSON.parse(readFileSync(file,'utf8'));
const api={c,hash,dispatchCommand,createInitialState:()=>replay(c,seed,[],baseSnapshot)};
const index=commands.length,after={type:'advance'};
const original=await trace(api,seed,[...commands,after]);
const row=(s,n)=>[n,s.absoluteSlot,hash(s),hash(s.ledger),hash(s.resources)];

test('explicit offer decline hashes the command itself, even if play continues at once',()=>{
    const s=replay(c,seed,commands,baseSnapshot);
    assert.equal(hash(s),stateHash);
    assert.ok(JSON.parse(original.steps[index-1]).at(-2).some(([type])=>type==='OfferDeclined'));
    assert.deepEqual(original.windows.find(([i])=>i===index),row(s,index));
    assert.ok(original.steps.every(x=>JSON.parse(x)[0]===null));
});

test('an unanswered offer expires naturally and hashes the exact expiry window',async()=>{
    const prefix=commands.slice(0,-1);
    let s=replay(c,seed,prefix,baseSnapshot),end;
    for(let i=0;i<16;i++){
        const cmd=s.pending?{type:'choose',index:0}:after;
        const r=dispatchCommand(s,cmd,c);
        assert.equal(r.error,null);
        prefix.push(cmd);s=r.state;
        if(r.events.some(x=>x.type==='OfferExpired')){
            end=row(s,prefix.length);
            break;
        }
    }
    assert.ok(end);
    const result=await trace(api,seed,[...prefix,s.pending?{type:'choose',index:0}:after]);
    assert.deepEqual(result.windows.find(([i])=>i===end[0]),end);
});

test('earliest divergence wins across initial state, windows, steps and missing or extra rows',()=>{
    const actual=structuredClone(original);
    actual.steps[index-1]='later';
    assert.equal(firstDifference(original,actual).prefix,index);
    actual.windows[1][2]='earlier';
    const issue=firstDifference(original,actual);
    assert.deepEqual([issue.kind,issue.prefix],['window',original.windows[1][0]]);
    actual.windows.shift();
    assert.equal(firstDifference(original,actual).prefix,0);
    assert.equal(firstDifference(actual,original).prefix,0);
    const shorter=structuredClone(original);
    shorter.windows.pop();
    assert.equal(firstDifference(original,shorter).actual,null);
    assert.equal(firstDifference(shorter,original).expected,null);
    const missing=structuredClone(original);
    missing.steps.pop();
    assert.deepEqual(firstDifference(original,missing),{kind:'step',prefix:index+1,
        expected:original.steps.at(-1),actual:null});
});

test('a pending event on a different job diverges before choose, even with matching event titles',async()=>{
    const probe=job=>trace({...api,createInitialState,dispatchCommand:(s,cmd)=>{
        const pending=cmd.type==='advance'?{slot:s.absoluteSlot,job,card:c.events[0].id}:null;
        const state={...s,pending,absoluteSlot:s.absoluteSlot+(pending?0:1)};
        return {state,error:null,events:pending?[{type:'PendingChoice',message:c.events[0].title}]:[]};
    }},41,[{type:'advance'},{type:'choose',index:0}]);
    const a=await probe('job:a'),b=await probe('job:b');
    assert.deepEqual(JSON.parse(a.steps[0])[5],[c.events[0].id,0,'job:a']);
    assert.equal(JSON.parse(a.steps[1])[5],null);
    assert.deepEqual(a.windows.map(x=>x[0]),[0,1,2]);
    assert.deepEqual(a.windows.at(-1),b.windows.at(-1));
    const first=firstDifference(a,b);
    assert.deepEqual([first.kind,first.prefix],['step',1]);
});
