import assert from 'node:assert/strict';
import {isAccessoryUnlocked} from '../../packages/oot-core/dist/index.js';
import {hash} from '../../packages/oot-persistence/dist/index.js';
import {c,step,splits,seeds,report,mapGroups,tally,quick,fresh,args} from './balance-kit.mjs';
import {finishJob} from './work-fork.mjs';

// Cloud teams have the same starting capacity. No rerolls, forced incidents
// or manual deadlines. Count every initial job, including breaches and cases
// that never reach a rate limit. Hold all later event choices fixed.
const worker=character=>({character,role:'worker',mode:'cloud'});
const teams=[[worker('bluewhale')],[worker('qwen')],[worker('mistral')],
    [worker('bluewhale'),{...worker('llama'),role:'reviewer'}]];
const cases=[],exposure=[];
const topUp={type:'buy',amount:1000};
for(const split of splits)for(const seed of seeds(split,8001,args.includes('--pilot')?50:400)){
    const start=step(fresh(seed),topUp);
    const board=start.jobs.filter(j=>j.status==='posted');
    assert.equal(board.length,5);
    for(const [ix,team] of teams.entries())for(const j of board){
        const job=j.id,ref=exposure.length;
        const commands=[{type:'accept',job},{type:'assign',job,team}];
        let hits=0;
        const result=finishJob(start,job,commands,(s,prefix)=>{
            if(s.pending.card!=='rate-limit')return;
            const before=hash(s);
            const arms=[0,1].map(index=>{
                const cmd={type:'choose',index};
                const next=step(s,cmd);
                const wp=x=>Math.round(x.jobs.find(y=>y.id===job).progress*100);
                const {report:r}=finishJob(s,job,[cmd]);
                const unlocked=isAccessoryUnlocked(next,c,'acc_cooling_patch');
                const bill=next.ledger.slice(s.ledger.length).find(l=>l.reason==='event:rate-limit:'+job);
                assert.equal(Math.abs(bill.amount),index?100:0);
                const resumed=next.resources.slice(s.resources.length).some(r=>r.job===job&&r.units>0&&!r.automatic);
                assert.equal(unlocked,resumed||isAccessoryUnlocked(s,c,'acc_cooling_patch'));
                return {unlocked,index,wp:wp(next)-wp(s),...r};
            });
            assert.equal(hash(s),before);
            cases.push({ref,split,seed,job,team:ix,template:j.template,slot:s.absoluteSlot,
                prefix:[topUp,...prefix],startHash:before,arms});
            hits++;
        });
        exposure.push({seed,split,job,team:ix,hits,hash:result.report.commandHash,status:result.report.status});
    }
    if(seed%100===0)console.log('429',seed,exposure.length,cases.length);
}
function describe(group){
    const wins=tally(group,x=>x.arms[1].net>x.arms[0].net);
    const losses=tally(group,x=>x.arms[1].net<x.arms[0].net);
    return {n:group.length,wins,losses,ties:group.length-wins-losses,
        faster:tally(group,x=>x.arms[1].elapsed<x.arms[0].elapsed),
        saved:tally(group,x=>x.arms[1].delivered&&!x.arms[0].delivered),
        extraWP:tally(group,x=>x.arms[1].wp>x.arms[0].wp),
        waitUnlocked:tally(group,x=>x.arms[0].unlocked),paidUnlocked:tally(group,x=>x.arms[1].unlocked)};
}
const all=describe(cases);
const examples=[1,-1].map(sign=>cases.findIndex(x=>
    x.arms[1].delivered&&Math.sign(x.arms[1].net-x.arms[0].net)===sign));
report('rate-limit',{exposure:exposure.length,triggered:tally(exposure,r=>r.hits>0),all,examples,
    bySplit:mapGroups(cases,x=>x.split,describe)},{teams,exposure,cases});
console.log(all,examples);
if(!quick&&!args.includes('--pilot'))assert.ok(examples.every(x=>x>=0));
