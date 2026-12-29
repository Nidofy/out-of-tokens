// Frozen-rule validation. Independent graduation attempts, then a balanced
// rotation through the roster published for each origin, including iron mode.
import assert from 'node:assert/strict';
import {runIsolated,endingReady} from '../../packages/oot-core/dist/index.js';
import {hash} from '../../packages/oot-persistence/dist/index.js';
import {createWorkDecisions} from '../../packages/oot-platform/dist/index.js';
import {decisionLimit,priorities} from '../../apps/sim-cli/dist/city-work-policy.js';
import {policyFor} from '../../apps/sim-cli/dist/city-market-policy.js';
import {c,fresh,quick,seeds,by,mean,tally,mapGroups} from './balance-kit.mjs';

export const rotationSplit=quick?'train':'validation';
export const rotationIds=seeds(rotationSplit,quick?6801:3101,32);
export function qualify(seed){
    const observe=createWorkDecisions(c),cash=policyFor('cash');
    const prefix=[];
    let at=-1;
    let count=0;
    const state=runIsolated(fresh(seed),c,s=>{
        if(s.bankrupt||s.campaign.finale.ending||s.absoluteSlot>=480)return null;
        if(s.absoluteSlot!==at){at=s.absoluteSlot;count=0;}
        assert.ok(++count<=decisionLimit);
        const board=observe(s,prefix.length),v=board.view;
        let input=priorities(v);
        // Same visible route as the historical origins probe. Keep actual
        // expeditions and costs, and choose the independent ending once ready.
        if(!input&&s.campaign.chapter===4){
            const world=['paper','slime'].find(id=>!s.campaign.finale.expeditions.some(x=>x.world===id));
            const actor=v.actors.slice().reverse().find(a=>!a.busy&&a.energy>=30);
            if(world&&actor&&v.cash>=500)input={type:'campaign',action:'expedition',id:actor.id,target:world};
            else if(s.campaign.completed.includes(4)&&endingReady(s,c,'independent'))
                input={type:'campaign',action:'ending',id:'independent'};
            else if(v.chapterGoal.ready&&!s.campaign.completed.includes(4)&&v.liquidCash>=26500&&v.reputation>=36)
                input={type:'campaign',action:'chapter',id:'next'};
        }
        input??=cash(board);
        prefix.push(input);
        return {input};
    });
    return {state,prefix,record:{seed,ending:state.campaign.finale.ending,slot:state.absoluteSlot,
        bankrupt:state.bankrupt,commandHash:hash(prefix),stateHash:hash(state),prefix}};
}

export function business(rows){
    const describe=v=>({n:v.length,bankrupt:tally(v,x=>x.bankrupt),chapter4:tally(v,x=>x.chapter===4),
        meanDeltaCents:mean(v,x=>x.delta),meanRest:mean(v,x=>x.rest),meanFulfilled:mean(v,x=>x.fulfilled),
        meanRelays:mean(v,x=>x.relays)});
    const scenarios=Object.values(by(rows,x=>x.key));
    const byPolicy=mapGroups(rows,x=>x.policy,describe);
    const policies=Object.keys(byPolicy);
    const pairs=[];
    for(const left of policies)for(const right of policies){
        if(left===right)continue;
        let higher=0,lower=0,ties=0,loss;
        for(const group of scenarios){
            const a=group.find(x=>x.policy===left),b=group.find(x=>x.policy===right);
            assert.equal(a.startHash,b.startHash);
            const delta=a.delta-b.delta;
            if(delta>0)higher++;
            else if(delta<0)lower++;
            else ties++;
            if(!loss&&(delta<0||a.rest<b.rest||a.chapter<b.chapter||a.bankrupt&&!b.bankrupt))
                loss={key:a.key,delta,rest:a.rest-b.rest,chapter:a.chapter-b.chapter,
                    survival:Number(b.bankrupt)-Number(a.bankrupt)};
        }
        pairs.push({left,right,higher,lower,ties,loss:loss??null});
    }
    return {scenarios:scenarios.length,byPolicy,pairs,
        neverLowerCash:policies.filter(p=>!pairs.some(x=>x.left===p&&x.lower>0)),
        universal:policies.filter(p=>!pairs.some(x=>x.left===p&&x.loss))};
}
