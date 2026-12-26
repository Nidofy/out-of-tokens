import {dispatchCommand} from 'oot-core';
import type {Command,Content,Result,State} from 'oot-core';
import {observeDecisions} from 'oot-platform';
import {decideWork,decisionLimit} from './city-work-policy.js';
import type {Board} from './city-work-policy.js';

export type Decision=(b:Board)=>Command;
export type RunStop='limit'|'bankrupt'|'illegal'|'timeout'|'reached';
export interface Start {
    state:State;
    prefix:Command[];
    inSlot:number;
}
export interface Episode {
    state:State;
    commands:Command[];
    inSlot:number;
    reason:RunStop;
    error:string|null;
}
export type Audit=(before:State,command:Command,result:Result,observation:Board,index:number)=>void;
export const cash:Decision=b=>decideWork(b,'cash');

// Count attempted commands including pending choices. Stop on the first illegal
// action instead of learning hidden information from repeated rejections.
export function episode(c:Content,start:Start,slots:number,decide:Decision,audit?:Audit,goal?:number):Episode {
    let {state,inSlot}=start;
    const until=state.absoluteSlot+slots;
    const commands:Command[]=[];
    function stop(reason:RunStop,error:string|null=null):Episode{
        return {state,commands,inSlot,reason,error};
    }
    while(state.absoluteSlot<until){
        if(state.bankrupt)return stop('bankrupt');
        if(goal&&state.campaign!.chapter>=goal)return stop('reached');
        if(inSlot>=decisionLimit||commands.length>=slots*decisionLimit)return stop('timeout');
        const index=start.prefix.length+commands.length;
        const board=observeDecisions(state,c,index),command=decide(board);
        const result=dispatchCommand(state,command,c);
        commands.push(command);
        audit?.(state,command,result,board,index);
        if(result.error)return stop('illegal',result.error);
        inSlot=result.state.absoluteSlot===state.absoluteSlot?inSlot+1:0;
        state=result.state;
    }
    return stop(state.bankrupt?'bankrupt':goal&&state.campaign!.chapter>=goal?'reached':'limit');
}
export const root=(state:State):Start=>({state,prefix:[],inSlot:0});

// At most one ordinary cash run per seed, cut immediately after each real transition.
export function chapterStarts(c:Content,initial:State,last=4){
    const starts=new Map<number,Start>(),start=root(initial);
    const prefix:Command[]=[];
    let inSlot=0;
    const run=episode(c,start,480,cash,(s,command,r)=>{
        prefix.push(command);
        inSlot=s.absoluteSlot===r.state.absoluteSlot?inSlot+1:0;
        const chapter=r.state.campaign!.chapter;
        if(chapter!==s.campaign!.chapter&&chapter>=2)
            starts.set(chapter,{state:r.state,prefix:[...prefix],inSlot});
    },last);
    return {starts,run};
}
