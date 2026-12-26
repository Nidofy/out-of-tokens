import {cents} from './city-accounts.js';
import {createInitialState,dispatchCommand,liquidCash} from 'oot-core';
import type {Command,Content} from 'oot-core';
import {hash} from 'oot-persistence';
import {chapterStarts,episode,root} from './city-episode.js';
import type {Start} from './city-episode.js';
import {policyFor} from './city-market-policy.js';
import {meters} from './city-measures.js';
import type {Outcome} from './city-measures.js';
import {decisionLimit,policies} from './city-work-policy.js';
import type {Policy} from './city-work-policy.js';
import type {Scenario} from './city-seeds.js';

export const cases=['natural','chapter2','chapter3','chapter4','stress'] as const;
export type Case=typeof cases[number];
export const matrix=(scenario:Scenario):readonly Case[]=>scenario==='matrix'?cases:[scenario];
export interface Origin {slot:number;prefix:number;hash:string;inSlot:number;begin:number}
export interface Trial {
    scenario:Case;policy:Policy;seed:number;origin:Origin|null;
    error:string|null;reason:string;endHash:string|null;commands:Command[];score:Outcome|null;
}
export interface Pack {seed:number;prefix:Command[];prefixStop:string;prefixError:string|null;trials:Trial[]}
export const keyOf=(x:Pick<Trial,'seed'|'scenario'|'policy'>)=>[x.seed,x.scenario,x.policy].join('-');
export const commandLog=(pack:Pack,x:Trial)=>x.origin?
    pack.prefix.slice(0,x.origin.prefix).concat(x.commands):pack.prefix;
export const chapter=(scenario:Case)=>scenario==='natural'?0:scenario==='chapter3'?3:scenario==='chapter4'?4:2;

function trial(c:Content,seed:number,scenario:Case,policy:Policy,start:Start|undefined,
    origin:Origin|null,stop:string,error:string|null):Trial{
    const commands:Command[]=[];
    const base={scenario,seed,policy,origin,commands,endHash:null,score:null};
    if(!start)return {...base,reason:'unreached-'+stop,error};
    try{
        const measurement=meters(c,start.state);
        const run=episode(c,start,scenario==='stress'?480:240,policyFor(policy),(...args)=>{
            commands.push(args[1]);
            measurement.audit(...args);
        });
        const score=measurement.finish(run);
        return {...base,reason:run.reason,error:run.error,endHash:hash(run.state),score};
    }catch(e){
        return {...base,reason:'exception',error:String(e)};
    }
}
export function timedCash(c:Content,seed:number){
    const initial=createInitialState(c,seed);
    const origin={slot:0,prefix:0,hash:hash(initial),inSlot:0,begin:cents(liquidCash(initial))};
    return trial(c,seed,'natural','cash',root(initial),origin,'none',null);
}
export function simulateSeed(c:Content,seed:number,scenario:Scenario,standard?:Trial):Pack{
    if(standard&&(standard.seed!==seed||standard.policy!=='cash'||standard.scenario!=='natural'||
        (scenario!=='matrix'&&scenario!=='natural')))throw Error('WRONG_SINGLE_RUN');
    const initial=createInitialState(c,seed),scenarios=matrix(scenario);
    const last=Math.max(...scenarios.map(chapter));
    const forks=last?chapterStarts(c,initial,last):null;
    const prefix=forks?.run.commands??[],prefixStop=forks?.run.reason??'none',prefixError=forks?.run.error??null;
    const trials:Trial[]=[];
    for(const name of scenarios){
        const start=name==='natural'?root(initial):forks?.starts.get(chapter(name));
        const origin=start?{slot:start.state.absoluteSlot,prefix:start.prefix.length,
            hash:hash(start.state),inSlot:start.inSlot,begin:cents(liquidCash(start.state))}:null;
        for(const policy of policies)
            trials.push(standard&&name==='natural'&&policy==='cash'?standard:
                trial(c,seed,name,policy,start,origin,prefixStop,prefixError));
        if(start&&origin?.hash!==hash(start.state))throw Error('SHARED_STATE_MUTATED');
    }
    return {seed,prefix,prefixStop,prefixError,trials};
}
export function verifyPack(pack:Pack,seed:number,scenario:Scenario){
    const expected=new Set(matrix(scenario).flatMap(name=>policies.map(p=>[seed,name,p].join('-'))));
    const origins=new Map<number,string>();
    if(pack.seed!==seed)throw Error('SEED_MISMATCH');
    for(const row of pack.trials){
        if(!expected.delete(keyOf(row)))throw Error('EXTRA_RUN');
        const k=chapter(row.scenario),o=row.origin,x=row.score;
        const signature=hash(o);
        if(origins.has(k)&&origins.get(k)!==signature)throw Error('FORK_MISMATCH');
        origins.set(k,signature);
        if(!o){
            if(x||row.commands.length||row.endHash||k===0||!['limit','bankrupt','illegal','timeout'].includes(pack.prefixStop)
                ||row.reason!=='unreached-'+pack.prefixStop||row.error!==pack.prefixError)
                throw Error('FABRICATED_RUN');
            continue;
        }
        if(![o.slot,o.prefix,o.inSlot,o.begin].every(Number.isSafeInteger)||o.slot<0||
            o.prefix<0||o.prefix>pack.prefix.length||o.inSlot<0||o.inSlot>decisionLimit||
            !/^[a-f0-9]{64}$/.test(o.hash))throw Error('INVALID_ORIGIN');
        if(row.reason==='exception'&&row.error&&!x&&!row.endHash)continue;
        if(!x||!row.endHash||!/^[a-f0-9]{64}$/.test(row.endHash)||
            !['limit','bankrupt','illegal','timeout'].includes(row.reason)||row.reason!==x.reason||
            row.error!==x.error||!!row.error!==(row.reason==='illegal')||
            (row.reason==='bankrupt')!==x.bankrupt||row.commands.length!==x.commands||
            x.from!==o.slot||x.to<x.from||x.to-x.from>(row.scenario==='stress'?480:240)||
            row.reason==='limit'&&x.to-x.from!==(row.scenario==='stress'?480:240))
            throw Error('INCOMPLETE_RUN');
        const l=x.details.ledger;
        if(![x.begin,x.finish,x.delta,x.earned,x.contribution*2,x.to].every(Number.isSafeInteger)||
            x.delta!==x.finish-x.begin||x.begin!==o.begin||x.begin!==l.begin||
            x.finish!==l.finish||x.delta!==l.delta||
            (x.earned>0?x.margin!==x.contribution/x.earned:x.margin!==null))throw Error('INCONSISTENT_METRICS');
    }
    if(expected.size)throw Error('MISSING_RUN');
}

// Rebuild each shared starting point from the command log once per seed,
// independently of the policy and measurements used to generate the pack.
export function verifyOrigins(c:Content,pack:Pack){
    const starts=new Map<number,Origin>();
    let s=createInitialState(c,pack.seed),inSlot=0,illegal=false;
    const mark=(prefix:number)=>starts.set(s.campaign!.chapter,{slot:s.absoluteSlot,
        prefix,hash:hash(s),inSlot,begin:cents(liquidCash(s))});
    mark(0);
    for(const [i,cmd] of pack.prefix.entries()){
        if(cmd.type==='city'||cmd.type==='restart'||cmd.type==='loan')throw Error('UNNATURAL_PREFIX');
        const r=dispatchCommand(s,cmd,c);
        if(r.error){
            if(i===pack.prefix.length-1&&pack.prefixStop==='illegal'&&pack.prefixError===r.error){illegal=true;break}
            throw Error('REPLAY_PREFIX:'+r.error);
        }
        const changed=r.state.campaign!.chapter!==s.campaign!.chapter;
        inSlot=r.state.absoluteSlot===s.absoluteSlot?inSlot+1:0;
        s=r.state;
        if(changed)mark(i+1);
    }
    const goal=Math.max(...pack.trials.map(t=>chapter(t.scenario)));
    const stop=goal===0?'none':illegal?'illegal':s.bankrupt?'bankrupt':
        s.campaign!.chapter>=goal?'reached':s.absoluteSlot===480?'limit':
        inSlot===decisionLimit?'timeout':'premature';
    if(stop==='premature'||stop!==pack.prefixStop||(!illegal&&pack.prefixError!==null)||
        (!goal&&pack.prefix.length>0)||s.absoluteSlot>480||
        stop==='reached'&&starts.get(goal)?.prefix!==pack.prefix.length)
        throw Error('FALSE_PREFIX_STOP');
    for(const t of pack.trials){
        if(hash(starts.get(chapter(t.scenario))??null)!==hash(t.origin))throw Error('REPLAY_ORIGIN:'+keyOf(t));
    }
}
