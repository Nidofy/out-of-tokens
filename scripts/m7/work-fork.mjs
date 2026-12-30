import assert from 'node:assert/strict';
import {runIsolated,settlement} from '../../packages/oot-core/dist/index.js';
import {hash} from '../../packages/oot-persistence/dist/index.js';
import {c,sum} from './balance-kit.mjs';

export const advance={type:'advance'};
export function defaultChoice(s){
    const card=c.events.find(t=>t.id===s.pending.card);
    const index=card.choices.findIndex(x=>x.cost===0);
    assert.ok(index>=0,card.id);
    return {type:'choose',index};
}
export const finishCommand=(s,j)=>({type:settlement(s,c,j).canRework?'rework':'deliver',job:j.id});
export function projectResult(start,state,id,commands){
    const j=state.jobs.find(j=>j.id===id);
    const entries=state.ledger.slice(start.ledger.length);
    const ledger=entries.filter(x=>x.reason.endsWith(':'+id));
    // A hazard entry ends in its cause ID, never in the job ID. Count it
    // independently so a fork that starts after an award cannot claim it again.
    const bountyCents=j.handover?sum(entries.filter(x=>x.reason.startsWith('hazard:'+id+':')),
        x=>Math.round(x.amount*100)):0;
    const work=state.resources.slice(start.resources.length).filter(x=>x.job===id);
    const money=sum(ledger,x=>Math.round(x.amount*100));
    const electricity=sum(work,x=>Math.round(x.electricity*100));
    const purchased=Math.round(sum(work,x=>Math.round(x.purchased*100))/2);
    const payments=ledger.filter(x=>x.reason==='delivery:'+id).map(x=>x.slot);
    const eventCosts=-sum(ledger.filter(x=>x.reason.startsWith('event:')||x.reason.startsWith('event-loss:')),x=>Math.round(x.amount*100));
    const net=money-electricity-purchased;
    return {template:j.template,from:start.absoluteSlot,to:state.absoluteSlot,deadline:j.deadline,
        elapsed:state.absoluteSlot-start.absoluteSlot,late:Math.max(0,(j.closedSlot??state.absoluteSlot)-j.deadline),
        status:j.status,delivered:j.status==='delivered',phases:j.phase,quality:j.quality,
        paidAt:payments,money,electricity,purchased,eventCosts,net,
        ...(j.handover?{bountyCents,netWithBounty:net+bountyCents}:{}),
        work:work.length,units:Math.round(sum(work,x=>x.units)*100),reworks:commands.filter(x=>x.type==='rework').length,
        commands,commandHash:hash(commands)};
}

// One production queue, one explicit event choice policy. Never infer the result
// from an estimated team score. Stay through review, mandatory rework or default.
export function finishJob(start,id,initial=[],onEvent){
    const commands=[];
    let i=0,stops=0;
    const state=runIsolated(start,c,s=>{
        const j=s.jobs.find(x=>x.id===id);
        if(['breached','delivered'].includes(j.status)||s.bankrupt)return null;
        assert.ok(commands.length<150,[s.seed,id,s.absoluteSlot,j.status].join('/'));
        let cmd;
        if(i<initial.length)cmd=initial[i++];
        else if(s.pending){
            if(onEvent&&s.pending.job===id)onEvent(s,commands);
            cmd=defaultChoice(s);
        }else if(j.status==='review')cmd=finishCommand(s,j);
        else cmd=advance;
        commands.push(cmd);
        return {input:cmd};
    },r=>{stops+=r.events.filter(e=>e.type==='OutOfTokens').length;});
    assert.equal(initial.length,i);
    const report={...projectResult(start,state,id,commands),stops};
    assert.ok(['delivered','breached'].includes(report.status),id+' '+report.status);
    return {report,state};
}
