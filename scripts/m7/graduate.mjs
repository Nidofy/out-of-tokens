// One fresh public career per seed. The previous season's input logs no
// longer have the same deadlines. Never replace a failed seed or a decision.
import assert from 'node:assert/strict';
import {runIsolated,endingReady} from '../../packages/oot-core/dist/index.js';
import {hash} from '../../packages/oot-persistence/dist/index.js';
import {createWorkDecisions} from '../../packages/oot-platform/dist/index.js';
import {decisionLimit,priorities} from '../../apps/sim-cli/dist/city-work-policy.js';
import {policyFor} from '../../apps/sim-cli/dist/city-market-policy.js';
export function qualifyingRun(c,initial){
    const seed=initial.seed;
    const observe=createWorkDecisions(c),cash=policyFor('cash');
    const prefix=[];
    let at=-1;
    let count=0;
    const state=runIsolated(initial,c,s=>{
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
