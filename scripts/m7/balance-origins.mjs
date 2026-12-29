import assert from 'node:assert/strict';
import {hash} from '../../packages/oot-persistence/dist/index.js';
import {meters} from '../../apps/sim-cli/dist/city-measures.js';
import {measuredEpisode} from '../../apps/sim-cli/dist/measured-episode.js';
import {policies} from '../../apps/sim-cli/dist/city-work-policy.js';
import {c,graduation,step,by,splits,quick,lane,report,mean,mapGroups,tally} from './balance-kit.mjs';

const rows=[],starts=[],days=60;
const targets=quick?['cash','intel','warm']:policies;
for(const split of splits){
    const end=graduation(split);
    for(const {id:origin} of c.campaign.origins)for(const iron of [false,true]){
        const command={type:'career',action:'graduate',origin,iron};
        const state=step(end.state,command);
        assert.equal(state.campaign.career.origin,origin);
        assert.equal(state.campaign.career.iron,iron);
        const prefix=[...end.prefix,command],start={state,prefix,inSlot:0};
        const startHash=hash(state),key=[split,origin,iron?'iron':'normal'].join('/');
        starts.push({key,seed:state.seed,prefixHash:hash(prefix),startHash});
        for(const policy of targets){
            const meter=meters(c,state),run=measuredEpisode(c,start,days*4,policy,meter);
            assert.equal(run.error,null,key+' '+policy+' at '+run.state.absoluteSlot+' '+JSON.stringify(run.commands.at(-1)));
            assert.ok(['bankrupt','limit'].includes(run.reason));
            assert.equal(hash(state),startHash);
            const score=meter.finish(run);
            const {details,...stats}=score;
            const relays=details.tenders.filter(t=>t.relay);
            assert.ok(relays.every(t=>t.relay.duplicates===0));
            const chapter=details.chapters;
            rows.push({key,split,origin,iron,policy,...stats,chapterStart:chapter,relays:relays.length,
                delivered:details.completed.length,actors:run.state.actors.map(a=>a.id),
                endHash:hash(run.state),commandHash:hash(run.commands)});
        }
        console.log(key,targets.length);
    }
}
const scenarios=Object.values(by(rows,x=>x.key));
const metrics=['delta','rest','chapter','survival'];
// Pair every policy within each fork. Strict losses are direct counterexamples.
// Keep ties, insolvency and unpromoted chapters in the denominators.
const pairs=[];
for(const left of targets)for(const right of targets){
    if(left===right)continue;
    const compared=scenarios.map(group=>{
        const a=group.find(x=>x.policy===left),b=group.find(x=>x.policy===right);
        const dx={delta:a.delta-b.delta,rest:a.rest-b.rest,chapter:a.chapter-b.chapter,
            survival:Number(b.bankrupt)-Number(a.bankrupt)};
        return {key:a.key,...dx};
    });
    const outcomes=Object.fromEntries(metrics.map(k=>[k,{wins:tally(compared,r=>r[k]>0),losses:tally(compared,r=>r[k]<0),
        ties:tally(compared,r=>r[k]===0)}]));
    pairs.push({left,right,outcomes,loss:compared.find(r=>metrics.some(k=>r[k]<0))??null});
}
const universal=targets.filter(p=>pairs.every(pair=>pair.left!==p||!pair.loss));
assert.deepEqual(universal,[]);
const describe=group=>({n:group.length,bankrupt:tally(group,r=>r.bankrupt),chapter4:tally(group,r=>r.chapter===4),
    meanLiquidDeltaCents:mean(group,r=>r.delta),meanRest:mean(group,r=>r.rest),meanCrises:mean(group,r=>r.crises),
    meanSigned:mean(group,r=>r.signs),meanFulfilled:mean(group,r=>r.fulfilled),meanRelays:mean(group,r=>r.relays)});
const summary={days,scenarios:scenarios.length,trials:rows.length,policies:targets,metrics,universal,
    byPolicy:mapGroups(rows,x=>x.policy,describe),byOrigin:mapGroups(rows,x=>x.origin,describe),
    byMode:mapGroups(rows,x=>x.iron?'iron':'normal',describe),
    counterexamples:targets.map(policy=>pairs.find(pair=>pair.left===policy&&pair.loss))};
report('origins-'+lane,summary,{starts,rows,pairs});
console.table(summary.byPolicy);
