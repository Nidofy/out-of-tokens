// Early local replacement experiment, independent of bot selection. Use the
// same seed panel as value. Take the first posting of each type by slot 12.
// Clarify a hidden brief once before forking and retain unsuccessful rolls.
import assert from 'node:assert/strict';
import {hash} from '../../packages/oot-persistence/dist/index.js';
import {c,splits,seeds,fresh,step,report,mapGroups,tally,sum,quick} from './balance-kit.mjs';
import {advance,finishJob} from './work-fork.mjs';

const templates=['newsletter','translation'];
const rows=[],missing=[];
for(const split of splits)for(const seed of seeds(split,7001,500)){
    let s=fresh(seed);
    const prefix=[],seen=new Set();
    while(s.absoluteSlot<=12&&seen.size<templates.length){
        for(const j of s.jobs){
            if(!templates.includes(j.template)||seen.has(j.template)||j.status!=='posted')continue;
            seen.add(j.template);
            const job=j.id,template=j.template,commands=prefix.slice();
            let start=s;
            if(j.hidden){
                const ask={type:'clarify',job,character:'qwen'};
                commands.push(ask,advance);
                start=step(step(s,ask),advance);
            }
            const before=start.jobs.find(x=>x.id===job);
            assert.equal(before.status,'posted');
            const startHash=hash(start);
            const arms=['llama','mistral'].map(actor=>{
                const team=[{character:actor,mode:'local',role:'worker'}];
                const {state,report:r}=finishJob(start,job,[{type:'accept',job},{type:'assign',job,team}]);
                const attended=state.resources.filter(x=>x.job===job);
                assert.ok(attended.length>0&&attended.every(x=>x.character===actor&&x.mode==='local'));
                const paid=state.ledger.filter(x=>x.reason==='delivery:'+job&&x.amount>0);
                const phases=c.commissions.find(t=>t.id===template).phases??1;
                if(r.delivered)assert.equal(r.phases,phases);
                return {actor,...r,fullyPaid:r.delivered&&paid.length===phases,paidCents:sum(paid,x=>Math.round(x.amount*100)),
                    endHash:hash(state)};
            });
            assert.equal(hash(start),startHash);
            rows.push({split,seed,template,job,slot:start.absoluteSlot,hidden:before.hidden,prefix:commands,startHash,arms});
        }
        if(s.absoluteSlot<12){s=step(s,advance);prefix.push(advance);}else break;
    }
    for(const template of templates)if(!seen.has(template))missing.push({split,seed,template});
}
function describe(g){
    const wins=(a,b)=>tally(g,({arms:r})=>r[a].fullyPaid&&r[a].net>r[b].net);
    const both=g.filter(x=>x.arms.every(a=>a.fullyPaid));
    return {n:g.length,fullyPaidBoth:both.length,neither:tally(g,x=>x.arms.every(a=>!a.fullyPaid)),
        llamaOnly:tally(g,({arms:[a,b]})=>a.fullyPaid&&!b.fullyPaid),
        mistralOnly:tally(g,({arms:[a,b]})=>!a.fullyPaid&&b.fullyPaid),
        llamaPaidWins:wins(0,1),mistralPaidWins:wins(1,0),
        bothLlamaHigher:tally(both,({arms:[a,b]})=>a.net>b.net),
        bothMistralHigher:tally(both,({arms:[a,b]})=>a.net<b.net),
        bothTied:tally(both,({arms:[a,b]})=>a.net===b.net)};
}
const summary={missed:missing.length,all:mapGroups(rows,r=>r.template,describe),
    bySplit:mapGroups(rows,r=>r.split+'/'+r.template,describe)};
if(!quick){
    assert.equal(rows.length+missing.length,2000);
    assert.ok(summary.all.newsletter.llamaPaidWins>0&&summary.all.translation.mistralPaidWins>0);
}
report('writing',summary,{rows,missing});
console.log(summary);
