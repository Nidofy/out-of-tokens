import assert from 'node:assert/strict';
import {inputs,position,readStudy} from './inputs.mjs';
import {readPack} from '../../../apps/sim-cli/dist/city-worker.js';
import {resolve} from 'node:path';
import {hash} from '../../../packages/oot-persistence/dist/index.js';
import {branch,startOf} from './shared.mjs';
import {staticEngine} from './ablation.mjs';

import {value,notice,checkpoint} from './shared.mjs';
import {verifyShape} from './coverage.mjs';
import {information,plan as scoutPlan,variant} from './triptych.mjs';
import {sensitivity,simulate} from './sensitivity.mjs';
import {policyFor} from '../../../apps/sim-cli/dist/city-market-policy.js';

function originOf(start,location){
    assert.ok(Number.isInteger(location.continued)&&location.continued>=0);
    const g=branch(start);
    for(const cmd of start.trial.commands.slice(0,location.continued))g.send(cmd);
    assert.deepEqual(checkpoint(start,g),location);
    return {state:g.state,index:g.index,inSlot:g.inSlot};
}
function checkControl(start,arm,name,engine){
    const game=branch(start,engine);
    // noIntel and noTrust must already equal the complete B2 blind log.
    const policy=['noReuse','staticRivals'].includes(name)?policyFor('blind',{noReuse:name==='noReuse'}):null;
    const end=start.state.absoluteSlot+240;
    for(const cmd of arm.commands){
        assert.ok(game.state.absoluteSlot<end&&!game.state.bankrupt,'EXTRA_CONTROL_COMMAND');
        if(policy)assert.deepEqual(cmd,policy(game.board),'CONTROL_PROTOCOL '+name+' '+game.index);
        game.send(cmd);
    }
    const s=game.state;
    const tenders=Object.values(s.campaign.city.tenders).filter(t=>t.submitted);
    assert.ok(s.bankrupt||s.absoluteSlot===start.state.absoluteSlot+240,'INCOMPLETE_CONTROL');
    assert.deepEqual(arm,{commands:game.commands,hash:hash(s),slot:s.absoluteSlot,bankrupt:s.bankrupt,
        bids:tenders.length,wins:tenders.filter(t=>t.scoreReceipt?.winnerOrgId==='player').length,
        delta:value(s)-value(start.state)},'CONTROL_OBSERVATIONS');
}
function checkInformation(start,origin,sample,arm){
    const board=branch(origin).board,t=notice(board,sample.id);
    const recording={family:'FORK',commands:arm.commands};
    const proof=variant(origin,t,scoutPlan(board,t),arm.name,start.state.absoluteSlot+240,recording);
    for(const [i,observation] of proof.boundaries.entries())
        assert.deepEqual(arm.boundaries[i],observation,'FORK_BOUNDARY '+arm.name+' '+i);
    assert.deepEqual(arm,proof,'FORK_OBSERVATIONS');
}
function checkSwap(origin,id,arm,plan,speaker){
    assert.deepEqual(arm.plan,plan);
    const t=notice(branch(origin).board,id);
    const recording={family:'SWAP',commands:arm.commands};
    const proof=simulate(origin,t,plan,speaker,recording);
    // The same public plan must account for the whole recorded prefix, including
    // no-op slots and legal rejections. Verify both raw inputs and all results.
    assert.deepEqual(arm,proof,'SWAP_OBSERVATIONS');
}

// Re-scan eligibility on the recorded cash prefix. These selectors return only
// public opportunities and plans. Dispatch strictly the commands in the log.
export function verifyStudy(pack,study,staticDispatch,full){
    assert.equal(typeof full,'boolean','MISSING_ROSTER_EXPECTATION');
    verifyShape(pack,study,full);
    const b2=startOf(pack,'chapter2'),b4=startOf(pack,'chapter4');
    const proof={seed:pack.seed,controls:0,forks:0,swaps:0,unavailable:0};
    for(const [name,x] of Object.entries(study.controls??{})){
        checkControl(b2,x,name,name==='staticRivals'?staticDispatch:undefined);
        proof.controls++;
    }
    const opportunities=information(b2,false);
    for(const [band,x] of Object.entries(study.forks)){
        assert.deepEqual(x&&{...x,arms:[]},opportunities[band],'FORK_OPPORTUNITY '+band);
        if(!x)continue;
        const origin=originOf(b2,x.location);
        for(const arm of x.arms){
            checkInformation(b2,origin,x,arm);
            proof.forks++;
        }
    }
    const availableSwaps=sensitivity(b4,full,false);
    for(const [kind,x] of Object.entries(study.swaps)){
        const cohort=availableSwaps[kind];
        if(!x){assert.equal(cohort,null,'MISSING_SWAP '+kind);continue}
        const {variations,rosterPlans,...header}=cohort,{trials,roster,...actual}=x;
        assert.deepEqual(actual,header,'SWAP_OPPORTUNITY '+kind);
        const origin=originOf(b4,x.location);
        const verify=(arm,plan,fixedSpeaker)=>{
            checkSwap(origin,x.id,arm,plan,fixedSpeaker);
            if(arm.legal)proof.swaps++;
            else proof.unavailable++;
        };
        for(const [key,arm] of Object.entries(trials))
            verify(arm,variations[key],key==='reference'?undefined:trials.reference.speaker);
        roster.forEach((arm,i)=>verify(arm,rosterPlans[i],trials.reference.speaker));
    }
    return proof;
}
if(import.meta.main){
    const [matrix,out,raw]=process.argv.slice(2);
    const {study,panel,branches}=inputs(matrix,out);
    const i=position(raw,study.request);
    const {seed,digest}=panel.rows[i];
    const pack=readPack(matrix,seed,'matrix',digest);
    const report=readStudy(out,branches.rows[i]);
    const engine=await staticEngine(resolve(out),study.stamp);
    console.log(verifyStudy(pack,report,engine,i<48));
}
