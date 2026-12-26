import {expect,test} from 'vitest';
import {createInitialState,dispatchCommand} from 'oot-core';
import {loadCityCandidate} from 'oot-content';
import {hash} from 'oot-persistence';
import {cash,chapterStarts,episode,root} from './src/city-episode.js';
import {decisionLimit} from './src/city-work-policy.js';

const c=loadCityCandidate(),initial=createInitialState(c,41);
test('B01 · ordinary campaign reaches three genuine forks, no city bid or borrowing',()=>{
    const {run,starts}=chapterStarts(c,initial);
    expect(run.reason).toBe('reached');
    expect([...starts.keys()]).toEqual([2,3,4]);
    expect(run.commands.some(k=>k.type==='city'||k.type==='loan'||k.type==='restart')).toBe(false);
    let state=initial,count=0;
    for(const command of run.commands){
        const r=dispatchCommand(state,command,c);
        if(r.error)throw Error(r.error);
        state=r.state;count++;
        if(command.type!=='campaign'||command.action!=='chapter'||state.campaign!.chapter<2)continue;
        const start=starts.get(state.campaign!.chapter)!;
        expect(start.inSlot).toBeGreaterThan(0);
        expect(start.prefix).toEqual(run.commands.slice(0,count));
        expect(hash(state)).toBe(hash(start.state));
        const before=hash(start);
        const a=episode(c,start,8,cash),b=episode(c,start,8,cash);
        expect(a.reason).toBe('limit');
        expect(a.commands).toEqual(b.commands);
        expect(hash(a.state)).toBe(hash(b.state));
        expect(hash(start)).toBe(before);
    }
},15000);
test('B01 · terminal cases, failure and decision cap include last command without a retry',()=>{
    const start=root(initial),visit=()=>({type:'campaign',action:'visit',id:'workshop'} as const);
    const bad=episode(c,start,8,()=>({type:'choose',index:0}));
    expect([bad.error,bad.reason,bad.commands.length]).toEqual(['NO_PENDING_CHOICE','illegal',1]);
    expect(bad.state).toBe(initial);
    expect(episode(c,{...start,inSlot:decisionLimit-1},4,visit).commands).toHaveLength(1);
    const timeout=episode(c,start,4,visit);
    expect(timeout.commands).toHaveLength(decisionLimit);
    expect(timeout.reason).toBe('timeout');
    const stopped=chapterStarts(c,{...initial,bankrupt:true});
    expect([stopped.starts.size,stopped.run.reason,stopped.run.commands.length]).toEqual([0,'bankrupt',0]);
});
