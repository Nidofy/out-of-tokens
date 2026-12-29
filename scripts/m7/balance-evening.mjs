// Complement the 60-day value policy with actual decisions rather than a
// capacity estimate. Use its very same M7 seeds, all writing offers in the first five days.
// Test exactly one optional evening on the posting day, charging the normal mood cost.
import assert from 'node:assert/strict';
import {runIsolated} from '../../packages/oot-core/dist/index.js';
import {hash} from '../../packages/oot-persistence/dist/index.js';
import {c,fresh,step,run,report,seeds,splits,quick,mapGroups,mean,tally} from './balance-kit.mjs';
import {advance,defaultChoice,finishCommand,projectResult} from './work-fork.mjs';

const cases=[],starts=[];
function play(start,job,character,mode,evening){
    const commands=[{type:'accept',job},{type:'assign',job,team:[{character,role:'worker',mode}]}];
    let moodCost=0,setup=0,opportunity;
    const state=runIsolated(start,c,s=>{
        const j=s.jobs.find(x=>x.id===job);
        if(['breached','delivered'].includes(j.status))return null;
        assert.ok(!s.bankrupt&&commands.length<150);
        if(setup<2)return {input:commands[setup++]};
        let input;
        if(s.pending)input=defaultChoice(s);
        else if(j.status==='review')input=finishCommand(s,j);
        else if(s.absoluteSlot===start.absoluteSlot+2&&j.status==='working'&&!opportunity){
            const a=s.actors.find(x=>x.id===character);
            opportunity={progress:j.progress,mood:a.mood,energy:a.energy,stateHash:hash(s)};
            if(evening&&a.energy>=10){
                input={type:'overtime',character};
                const after=step(s,input);
                moodCost=a.mood-after.actors.find(x=>x.id===character).mood;
                assert.equal(moodCost,Math.min(a.mood,10));
            }
        }
        commands.push(input??advance);
        return {input:commands.at(-1)};
    });
    const {delivered,status,net,quality,elapsed,work,commandHash}=projectResult(start,state,job,commands);
    const paid=state.ledger.slice(start.ledger.length).some(r=>r.reason==='delivery:'+job&&r.amount>0);
    return {evening,...(opportunity?{opportunity}:{}),scheduled:commands.some(x=>x.type==='overtime'),
        moodCost,delivered,status,paid,net,quality,elapsed,work,commandHash};
}
for(const split of splits)for(const seed of seeds(split,7001,500)){
    let s=step(fresh(seed),{type:'buy',amount:1000});
    const boards=[];
    for(let day=0;day<5;day++){
        if(day)s=run(s,Array(4).fill(advance));
        const board=s.jobs.filter(x=>x.status==='posted'&&x.posted===s.absoluteSlot&&['translation','newsletter'].includes(x.template));
        const startHash=hash(s);
        boards.push({day,startHash,posted:board.length});
        for(const {id:job,template} of board)for(const character of ['llama','mistral'])for(const mode of ['cloud','local']){
            const dayArm=play(s,job,character,mode,false),dusk=play(s,job,character,mode,true);
            assert.deepEqual(dayArm.opportunity,dusk.opportunity);
            if(!dusk.scheduled)assert.equal(dayArm.commandHash,dusk.commandHash);
            cases.push({split,seed,at:s.absoluteSlot,job,template,character,mode,day:dayArm,dusk});
        }
        assert.equal(hash(s),startHash);
    }
    starts.push({split,seed,boards,posted:boards.reduce((n,b)=>n+b.posted,0)});
}
function describe(rows){
    const success=a=>a.paid&&a.delivered;
    return {n:rows.length,day:tally(rows,r=>success(r.day)),dusk:tally(rows,r=>success(r.dusk)),
        scheduled:tally(rows,r=>r.dusk.scheduled),moodPaid:tally(rows,r=>r.dusk.moodCost>0),
        saved:tally(rows,r=>!success(r.day)&&success(r.dusk)),
        lost:tally(rows,r=>success(r.day)&&!success(r.dusk)),
        improved:tally(rows,r=>r.dusk.net>r.day.net),worse:tally(rows,r=>r.dusk.net<r.day.net),
        faster:tally(rows,r=>r.dusk.elapsed<r.day.elapsed),
        meanDifferenceCents:mean(rows,r=>r.dusk.net-r.day.net)};
}
const byActor=mapGroups(cases,r=>r.character,describe);
const matched=[];
for(let i=0;i<cases.length;i+=4)for(const offset of [0,1]){
    const a=cases[i+offset],b=cases[i+offset+2];
    assert.equal(a.character,'llama');
    assert.equal(b.character,'mistral');
    for(const k of ['seed','job','mode','template'])assert.equal(a[k],b[k]);
    for(const arm of ['day','dusk'])matched.push({arm,llama:a[arm],mistral:b[arm]});
}
const both=matched.filter(x=>x.llama.paid&&x.llama.delivered&&x.mistral.paid&&x.mistral.delivered);
const summary={days:5,games:starts.length,withWork:tally(starts,x=>x.posted),posted:cases.length/4,
    pairs:cases.length,byActor,bothDelivered:mapGroups(both,x=>x.arm,rows=>({n:rows.length,
        llamaWins:tally(rows,x=>x.llama.net>x.mistral.net),mistralWins:tally(rows,x=>x.llama.net<x.mistral.net),
        ties:tally(rows,x=>x.llama.net===x.mistral.net)})),
    bySplit:mapGroups(cases,r=>r.character+'/'+r.split,describe),
    byJob:mapGroups(cases,r=>[r.character,r.template,r.mode].join('/'),describe)};
console.log(JSON.stringify(byActor));
if(!quick){
    assert.equal(summary.games,1000);
    assert.ok(byActor.llama.dusk&&byActor.mistral.day);
}
report('evening',summary,{starts,cases});
