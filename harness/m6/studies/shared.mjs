import assert from 'node:assert/strict';
import {dispatchCommand,liquidCash} from '../../../packages/oot-core/dist/index.js';
import {loadCityCandidate} from '../../../packages/oot-content/dist/index.js';
import {hash,replay} from '../../../packages/oot-persistence/dist/index.js';
import {observeDecisions} from '../../../packages/oot-platform/dist/index.js';
import {priorities,decisionLimit} from '../../../apps/sim-cli/dist/city-work-policy.js';

export const c=loadCityCandidate();
export const value=s=>Math.round(liquidCash(s)*100);
export const observe=(s,n)=>observeDecisions(s,c,n);
export const decision=(s,n)=>s.pending?priorities(observe(s,n).view):{type:'advance'};
export const notice=(b,id)=>b.city.tenders.find(t=>t.tenderId===id);
export const fields=t=>({tenderId:t.tenderId,expectedVersion:t.tenderVersion});
export const base=t=>({type:'city',...fields(t)});
export const preview=t=>({...fields(t),draftKey:'paired'});
export function startOf(pack,scenario){
    const trial=pack.trials.find(x=>x.scenario===scenario&&x.policy==='cash');
    if(!trial?.origin)return null;
    const {prefix,inSlot,hash:initial}=trial.origin;
    const state=replay(c,pack.seed,pack.prefix.slice(0,prefix));
    assert.equal(hash(state),initial);
    return {state,inSlot,index:prefix,initial,trial};
}
export function branch(start,run=dispatchCommand,recording=null){
    let {state,inSlot,index}=start;
    const commands=[];
    const send=required=>{
        // A verifier has no permission to dispatch an inferred command. Require
        // the exact recorded one, including fields, position and slot advances.
        const cmd=recording?recording.commands[commands.length]:required;
        if(recording)assert.deepEqual(cmd,required,recording.family+'_PROTOCOL step '+commands.length);
        assert.ok(inSlot<decisionLimit,'PAIR_TIMEOUT');
        const r=run(state,cmd,c);
        assert.equal(r.error,null,'PAIR_COMMAND:'+JSON.stringify(cmd)+' '+r.error);
        commands.push(cmd);
        inSlot=r.state.absoluteSlot===state.absoluteSlot?inSlot+1:0;
        state=r.state;
        index++;
    };
    const until=(slot,action=decision)=>{
        while(state.absoluteSlot<slot&&!state.bankrupt)send(action(state,index));
    };
    return {send,until,commands,get state(){return state},get index(){return index},get inSlot(){return inSlot},
        get board(){return observe(state,index)}};
}
export function onCash(start,visit){
    const game=branch(start);
    for(const cmd of start.trial.commands){
        if(cmd.type==='advance'&&game.state.absoluteSlot%4<2){
            const b=game.board;
            if(b.city&&b.city.tenders.some(t=>t.actions.includes('start-demo'))&&visit(b,game))return;
        }
        game.send(cmd);
    }
    assert.equal(hash(game.state),start.trial.endHash);
}
export const checkpoint=(start,game)=>({prefix:start.index,continued:game.commands.length,
    slot:game.state.absoluteSlot,inSlot:game.inSlot,hash:hash(game.state)});
export const result=(g,id)=>{
    // Read the receipt only after decisions have stopped. No sealed bid or latent preference.
    const t=g.state.campaign.city.tenders[id],receipt=t.scoreReceipt,score=receipt?.scores.player;
    return {id,slot:g.state.absoluteSlot,liquid:value(g.state),bankrupt:g.state.bankrupt,
        status:t.status,assessed:!!receipt,participated:!!score,won:receipt?.winnerOrgId==='player',
        empty:receipt?Object.keys(receipt.scores).length===0:null,unawarded:receipt?!receipt.winnerOrgId:null,
        score:score?.[6]??null,quality:score?.[0]??null,
        crew:t.demo?.contributors??[],style:t.demo?.style??null,price:t.submitted?.pricePermille??null};
};
