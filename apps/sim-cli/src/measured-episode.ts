import {runIsolated,replayCommands} from 'oot-core';
import type {Command,Content} from 'oot-core';
import {createWorkDecisions} from 'oot-platform';
import {beforeMeasurement,type meters} from './city-measures.js';
import {decisionLimit,type Policy} from './city-work-policy.js';
import {policyFor} from './city-market-policy.js';
import type {Episode,Start} from './city-episode.js';

// Unlike the public episode audit, the standard meters do not keep snapshots.
// One isolated copy per trial is sufficient. Commands and stopping conditions
// remain identical, including the first rejected command and its prior state.
export function measuredEpisode(c:Content,start:Start,slots:number,policy:Policy|ReturnType<typeof policyFor>,
    measurement:ReturnType<typeof meters>,commands:Command[]=[]):Episode{
    const observe=createWorkDecisions(c),decide=typeof policy==='string'?policyFor(policy):policy;
    let inSlot=start.inSlot,timeout=false;
    const until=start.state.absoluteSlot+slots;
    let before:ReturnType<typeof beforeMeasurement>,board:ReturnType<typeof observe>,command:Command;
    try{
        const state=runIsolated(start.state,c,s=>{
            if(s.absoluteSlot>=until||s.bankrupt)return null;
            if(inSlot>=decisionLimit||commands.length>=slots*decisionLimit){timeout=true;return null;}
            board=observe(s,start.prefix.length+commands.length);
            command=decide(board);
            before=beforeMeasurement(s,command);
            commands.push(command);
            return {input:command};
        },r=>{
            measurement.record(before,command,r,board);
            inSlot=r.state.absoluteSlot===before.absoluteSlot?inSlot+1:0;
        });
        return {state,commands,inSlot,reason:state.bankrupt?'bankrupt':timeout?'timeout':'limit',error:null};
    }catch(error){
        if(!(error instanceof Error)||!error.message.startsWith('REPLAY_COMMAND:'))throw error;
        const state=replayCommands(start.state,commands.slice(0,-1),c);
        return {state,commands,inSlot,reason:'illegal',error:error.message.slice('REPLAY_COMMAND:'.length)};
    }
}
