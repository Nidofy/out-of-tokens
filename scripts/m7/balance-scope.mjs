import assert from 'node:assert/strict';
import {hash} from '../../packages/oot-persistence/dist/index.js';
import {c,report,seeds,fresh,mapGroups,mean,tally,step,run,splits,quick,args} from './balance-kit.mjs';
import {finishJob,advance} from './work-fork.mjs';

const options=['original','small','phased'];
const crew=(character,role='worker',mode='local')=>({character,role,mode});
const teams=[[crew('bluewhale')],[crew('qwen')],[crew('llama')],[crew('mistral')],
    [crew('bluewhale'),crew('qwen','reviewer')],[crew('bluewhale'),crew('qwen')],
    [crew('bluewhale','worker','cloud')],[crew('bluewhale','worker','cloud'),crew('llama','reviewer')]];
const starts=[],rows=[],missed=[],events=[],counts=new Map();
function clarify(origin,id,initial){
    let s=origin;
    const prefix=initial.slice();
    while(s.absoluteSlot<24){
        const j=s.jobs.find(x=>x.id===id);
        if(j.status!=='posted')return;
        if(!j.hidden&&j.clarifyingUntil<=s.absoluteSlot)return {s,prefix};
        if(s.absoluteSlot%4<2&&j.hidden){
            const actor=s.actors.find(x=>x.id==='qwen'&&x.energy>=15)??s.actors.find(x=>x.energy>=15);
            if(!actor)return;
            const cmd={type:'clarify',job:id,character:actor.id};
            s=step(s,cmd);prefix.push(cmd);
        }
        s=step(s,advance);prefix.push(advance);
    }
}
// At an actual pending choice, replay both choices through the same job's
// last phase. Subsequent choices use the same fixed, cost-free policy.
function forkEvent(split,seed,origin,id,s,commands){
    const event=s.pending.card,card=c.events.find(x=>x.id===event);
    const key=split+'/'+event,n=counts.get(key)??0;
    if(n>=48||card.choices.some(x=>x.cost>Math.max(s.cash,0)))return;
    const before=hash(s);
    const j=s.jobs.find(x=>x.id===id);
    const team=j.team.map(m=>m.character);
    const branches=card.choices.map((x,index)=>{
        const cmd={type:'choose',index},next=step(s,cmd),after=next.jobs.find(x=>x.id===id);
        const {report:r}=finishJob(s,id,[cmd]);
        const mood=t=>t.actors.filter(a=>team.includes(a.id)).reduce((n,a)=>n+a.mood,0);
        return {index,mood:mood(next)-mood(s),cost:x.cost*100,wp:Math.round((after.progress-j.progress)*100),
            defects:after.defects-j.defects,qualityBonus:after.qualityBonus-j.qualityBonus,...r};
    });
    assert.equal(hash(s),before);
    counts.set(key,n+1);
    events.push({event,split,seed,origin,id,slot:s.absoluteSlot,commands:[...commands],startHash:before,branches});
}
for(const split of splits)for(const seed of seeds(split,1801,args.includes('--pilot')?12:80)){
    for(const day of [0,1,2]){
        const initial=Array(day*4).fill(advance);
        const origin=run(fresh(seed),initial);
        for(const j of origin.jobs.filter(j=>j.status==='posted'&&c.commissions.find(t=>t.id===j.template).proposals?.length)){
            const start=clarify(origin,j.id,initial);
            if(!start){missed.push({seed,job:j.id});continue;}
            const {s,prefix}=start,ref=starts.length,before=hash(s);
            starts.push({split,seed,id:j.id,template:j.template,prefix,startHash:before});
            for(const [index,team] of teams.entries()){
                const branches=options.map(option=>{
                    const setup=[{type:'scope',job:j.id,option},{type:'accept',job:j.id},{type:'assign',job:j.id,team}];
                    const {report:r}=finishJob(s,j.id,setup,option==='original'?(x,cmds)=>forkEvent(split,seed,ref,j.id,x,cmds):undefined);
                    return {option,...r};
                });
                const high=Math.max(...branches.map(b=>b.net));
                const best=branches.filter(b=>b.net===high);
                const winner=best.length===1&&best[0].delivered?best[0].option:null;
                rows.push({split,ref,team:index,winner,branches});
            }
            assert.equal(hash(s),before);
        }
    }
    if(seed%20===0)console.log(seed,rows.length,events.length);
}
function describe(group){
    return {n:group.length,options:Object.fromEntries(options.map((option,i)=>{
        const results=group.map(x=>x.branches[i]);
        return [option,{uniqueNetWins:tally(group,x=>x.winner===option),delivered:tally(results,x=>x.delivered),
            meanCents:mean(results,x=>x.net),meanSlots:mean(results,x=>x.elapsed),meanEffort:mean(results,x=>x.work)}];
    }))};
}
const all=describe(rows);
const examples=options.map(option=>{
    const row=rows.find(x=>x.winner===option&&x.branches.every(b=>b.delivered))??rows.find(x=>x.winner===option);
    return row?{winner:option,...starts[row.ref],team:teams[row.team],netCents:row.branches.map(b=>b.net),slots:row.branches.map(b=>b.elapsed)}:null;
});
report('scope',{options,forks:starts.length,missed:missed.length,all,bySplit:mapGroups(rows,x=>x.split,describe),examples},
    {starts,teams,rows,missed});
console.log(JSON.stringify(all));
function eventSummary(group){
    const cost=(r,k)=>r.branches[k],f=(r,metric)=>cost(r,1)[metric]-cost(r,0)[metric];
    return {n:group.length,netHigher:tally(group,r=>f(r,'net')>0),netLower:tally(group,r=>f(r,'net')<0),
        earlier:tally(group,r=>f(r,'elapsed')<0),betterQuality:tally(group,r=>f(r,'quality')>0),
        immediateMoreWork:tally(group,r=>f(r,'wp')>0),lessMood:tally(group,r=>f(r,'mood')<0),
        moreExpense:tally(group,r=>f(r,'eventCosts')>0)};
}
const byCard=mapGroups(events,x=>x.event,eventSummary);
const trade=events.filter(x=>x.branches[1].mood<x.branches[0].mood||x.branches[1].cost>x.branches[0].cost);
const gains=tally(trade,x=>x.branches[1].net>x.branches[0].net);
const losses=tally(trade,x=>x.branches[1].net<x.branches[0].net);
const summary={n:events.length,paidOrMoodCost:trade.length,netWins:gains,netLosses:losses,byCard};
report('events',summary,{starts,events});
console.log('events',events.length,trade.length,gains,losses,JSON.stringify(byCard['rate-limit']));
if(!quick&&!args.includes('--pilot')){
    assert.ok(examples.every(Boolean));
    assert.ok(gains>0&&losses>0);
}
