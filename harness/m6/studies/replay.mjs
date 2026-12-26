import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {resolve} from 'node:path';
import {hash} from '../../../packages/oot-persistence/dist/index.js';
import {branch,startOf} from './shared.mjs';
import {staticEngine} from './ablation.mjs';

import {c,value,notice,preview,result,checkpoint} from './shared.mjs';
import {verifyShape} from './coverage.mjs';
import {information} from './triptych.mjs';
import {sensitivity} from './sensitivity.mjs';
import {available,byId} from '../../../apps/sim-cli/dist/city-work-policy.js';

function originOf(start,location){
    assert.ok(Number.isInteger(location.continued)&&location.continued>=0);
    const g=branch(start);
    for(const cmd of start.trial.commands.slice(0,location.continued))g.send(cmd);
    assert.deepEqual(checkpoint(start,g),location);
    return {state:g.state,index:g.index,inSlot:g.inSlot};
}
function checkControl(start,arm,engine){
    const game=branch(start,engine);
    for(const cmd of arm.commands)game.send(cmd);
    const s=game.state;
    const tenders=Object.values(s.campaign.city.tenders).filter(t=>t.submitted);
    assert.ok(s.bankrupt||s.absoluteSlot===start.state.absoluteSlot+240,'INCOMPLETE_CONTROL');
    assert.deepEqual(arm,{commands:game.commands,hash:hash(s),slot:s.absoluteSlot,bankrupt:s.bankrupt,
        bids:tenders.length,wins:tenders.filter(t=>t.scoreReceipt?.winnerOrgId==='player').length,
        delta:value(s)-value(start.state)},'CONTROL_OBSERVATIONS');
}
function checkInformation(start,origin,sample,arm){
    const {id}=sample,game=branch(origin);
    const first=origin.state.absoluteSlot,t=origin.state.campaign.city.tenders[id];
    const horizons=[t.closeSlot+c.campaign.city.rules.cadence.hearingSlots,first+28,start.state.absoluteSlot+240];
    const next=()=>arm.commands[game.commands.length];
    const consume=until=>{
        while(!game.state.bankrupt&&game.state.absoluteSlot<until){
            assert.ok(next(),'INCOMPLETE_FORK');game.send(next());
        }
    };
    assert.equal(sample.begin,value(origin.state));
    if(arm.name==='delay')assert.equal(next().type,'advance');
    else{
        assert.equal(next().tenderId,id);
        assert.equal(next().action,arm.name==='immediate'?'start-demo':'scout');
        if(arm.name==='informed')assert.equal(next().focus,sample.focus);
    }
    consume(first+1);
    const skipped=arm.name!=='immediate'&&!game.state.bankrupt&&
        !(next()?.action==='start-demo'&&next()?.tenderId===id);
    assert.equal(arm.skipped,skipped);
    for(const [i,until] of horizons.entries()){
        consume(until);
        assert.deepEqual(arm.boundaries[i],{...result(game,id),until,delta:value(game.state)-sample.begin},
            'FORK_BOUNDARY '+arm.name+' '+i);
    }
    assert.equal(game.commands.length,arm.commands.length,'EXTRA_FORK_COMMANDS');
    assert.equal(hash(game.state),arm.hash);
}
function rejection(g,id,plan,speaker,submitted){
    if(g.state.bankrupt)return 'BANKRUPT';
    const board=g.board,t=notice(board,id);
    if(!g.commands.length){
        const {team,tier,style}=plan;
        const pre=board.preview('demo',{...preview(t),team,tier,style});
        if(!pre.legal)return pre.error;
        if(pre.constraints.some(x=>x.reason==='DEMO_TOO_LATE'))return 'INSUFFICIENT_TIME';
    }else if(!submitted){
        assert.equal(g.state.absoluteSlot,t.lastSubmitSlot);
        if(!t.actions.includes('submit-bid'))return 'NOT_READY';
        const pre=board.preview('demo',{...preview(t),pricePermille:plan.pricePermille});
        if(!pre.legal)return pre.error;
    }else{
        assert.ok(g.state.absoluteSlot>=t.closeSlot);
        if(!t.hearing||!t.actions.includes('defend-round'))return 'WRITTEN_ONLY';
        const who=available(board.view,5).sort(byId).find(a=>!speaker||a.id===speaker);
        if(!who)return 'NO_SPEAKER';
        const answer=board.preview('defense',{...preview(t),optionId:plan.optionId,speakerId:who.id,round:1});
        if(!answer.legal)return answer.error;
    }
    throw Error('UNSUPPORTED_REJECTION');
}
function checkSwap(origin,id,arm,plan,speaker){
    assert.deepEqual(arm.plan,plan);
    const g=branch(origin);
    for(const cmd of arm.commands)g.send(cmd);
    assert.equal(hash(g.state),arm.hash);
    const actions=g.commands.filter(cmd=>cmd.type==='city');
    assert.ok(actions.every(x=>x.tenderId===id));
    const [demo,offer,answer]=actions;
    if(demo){
        assert.equal(demo.action,'start-demo');
        for(const key of ['style','tier','team'])assert.deepEqual(demo[key],plan[key]);
    }
    if(offer){
        assert.equal(offer.action,'submit-bid');assert.equal(offer.pricePermille,plan.pricePermille);
    }
    if(!arm.legal){
        assert.equal(arm.legal,false);assert.equal(answer,undefined);
        assert.equal(arm.reason,rejection(g,id,plan,speaker,!!offer));
        return;
    }
    assert.equal(answer.action,'defend-round');assert.equal(answer.optionId,plan.optionId);
    if(speaker)assert.equal(answer.speakerId,speaker);
    const ledger=g.state.resources.slice(origin.state.resources.length).filter(r=>r.job==='demo:'+id);
    const cost=ledger.reduce((sum,r)=>sum+Math.round(r.electricity*100)+Math.round(r.purchased*100)*.5,0);
    const units=ledger.reduce((sum,r)=>sum+Math.round(r.units*100),0);
    assert.deepEqual(arm,{legal:true,plan,speaker:answer.speakerId,cost,units,actorSlots:ledger.length,
        commands:g.commands,...result(g,id),hash:arm.hash},'SWAP_OBSERVATIONS');
}

// Re-scan eligibility on the recorded cash prefix. These selectors return only
// public opportunities and plans. Dispatch strictly the commands in the log.
export function verifyStudy(pack,study,staticDispatch,full=study.full){
    verifyShape(pack,study,full);
    const b2=startOf(pack,'chapter2'),b4=startOf(pack,'chapter4');
    const proof={seed:pack.seed,controls:0,forks:0,swaps:0,unavailable:0};
    for(const [name,x] of Object.entries(study.controls??{})){
        checkControl(b2,x,name==='staticRivals'?staticDispatch:undefined);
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
    const [matrix,out,seed]=process.argv.slice(2);
    const input=name=>JSON.parse(gunzipSync(readFileSync(resolve(name,seed+'.json.gz'))));
    const pack=input(resolve(matrix,'seeds')),report=input(resolve(out,'branches'));
    const {stamp}=JSON.parse(readFileSync(resolve(out,'manifest.json'),'utf8'));
    const engine=await staticEngine(resolve(out),stamp);
    console.log(await verifyStudy(pack,report,engine));
}
