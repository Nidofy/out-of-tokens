import {describe,expect,it} from 'vitest';
import {createInitialState,dispatchCommand,liquidCash,chapterGoal,getViewModel} from 'oot-core';
import type {Command,Content,State} from 'oot-core';
import {loadCityCandidate} from 'oot-content';
import {restore,save,hash} from 'oot-persistence';
import {readFileSync} from 'node:fs';

const base=loadCityCandidate();
const queues=(path:string)=>JSON.parse(readFileSync(new URL(path,import.meta.url),'utf8')).queues as {first:number;last:number}[];
it('M7 cohorts do not overlap any legacy or new cohort',()=>{
    const old=queues('../../harness/m6/seed-registry.json'),current=queues('../../harness/m7/seed-registry.json');
    for(const q of current) {
        expect(q.first).toBeLessThanOrEqual(q.last);
        for(const other of old.concat(current))if(other!==q)
            expect(q.first>other.last||q.last<other.first).toBe(true);
    }
});

function play(c:Content,seed:number,option:string){
    let s=createInitialState(c,seed);
    const log:Command[]=[],job='0-0';
    const send=(cmd:Command)=>{
        const r=dispatchCommand(s,cmd,c);
        if(r.error)throw Error(JSON.stringify([cmd,r.error,s.absoluteSlot]));
        log.push(cmd);s=r.state;
    };
    const first=()=>s.jobs[0]!;
    for(let i=0;first().hidden>0&&i<16;i++){
        if(s.absoluteSlot%4<2)send({type:'clarify',job,character:'llama'});
        send({type:'advance'});
    }
    const previous=getViewModel(s,c).jobs[0]!.revealedRequirements;
    const rng=s.campaign!.clarifyRng;
    send({type:'scope',job,option});
    expect(s.campaign!.clarifyRng).toBe(rng);
    expect(first().hidden).toBe(0);
    expect(getViewModel(s,c).jobs[0]!.revealedRequirements).toEqual(previous);
    expect(dispatchCommand(s,{type:'clarify',job,character:'llama'},c).state).toBe(s);
    const before=s.absoluteSlot;
    send({type:'accept',job});
    send({type:'assign',job,team:[{character:'bluewhale',role:'worker',mode:'local'},
        {character:'qwen',role:'worker',mode:'local'},{character:'mistral',role:'reviewer',mode:'cloud'}]});
    const receipts:number[][]=[];
    for(let i=0;i<40&&!['delivered','breached'].includes(first().status);i++){
        if(first().status==='review'){
            send({type:'deliver',job});
            receipts.push([s.absoluteSlot-before,liquidCash(s)-5000]);
        }else send({type:'advance'});
    }
    expect(hash(restore(c,save(c,seed,log,s)).state)).toBe(hash(s));
    return {option,first:receipts[0]?.[0]??99,early:receipts[0]?.[1]??0,
        done:s.absoluteSlot-before,cash:liquidCash(s)-5000,status:first().status};
}

describe('three strategy prototypes • same team, real dispatch and cash after advances',()=>{
    for(const [i,id] of ['website','story','survey'].entries())it(id,()=>{
        const c=structuredClone(base);
        c.campaign!.openingJobs![0]=id;
        c.balance!.eventChance=0;
        const results=['original','small','phased'].map(option=>play(c,710001+i,option));
        console.log(id,JSON.stringify(results));
        const [full,trim,split]=results;
        expect(results.every(r=>r.status==='delivered')).toBe(true);
        expect(full!.cash).toBeGreaterThan(Math.max(trim!.cash,split!.cash));
        expect(trim!.done).toBeLessThan(Math.min(full!.done,split!.done));
        expect(split!.first).toBeLessThan(full!.first);
        expect(split!.early).toBeGreaterThan(0);
        expect(split!.cash).toBeGreaterThan(trim!.cash);
    });
});

it('four additional flagship rights survive downgrade and a larger global catalog',()=>{
    let s=createInitialState(base,730001);
    s.campaign!.chapter=2;
    const count=(state:State,c=base)=>chapterGoal(state,c).requirements.find(r=>r.id==='versions')!.current;
    const large=structuredClone(base);
    for(let i=0;i<14;i++)large.versions.push({...base.versions[0]!,id:'later.'+i,character:'later'+i});
    expect(count(s,large)).toBe(0);
    // A migrated original roster retains these four recruitment rights.
    s.campaign!.runRosterIds=Object.keys(base.campaign!.families!.familyId).filter(id=>base.campaign!.families!.familyId[id]===id);
    s.reputation=99;s.cash=30000;s.campaign!.research=80;
    const act=(action:'unlock'|'switch'|'recruit',id:string,target?:string)=>{
        const r=dispatchCommand(s,{type:'campaign',action,id,target},base);
        expect(r.error).toBeNull();s=r.state;
    };
    let n=0;
    for(const id of ['grok.3','glm.plus','minimax.01','seedance.pro']){
        s.campaign!.chapter=3;
        const character=id.split('.')[0]!;
        act('recruit',character);act('unlock',id);act('switch',character,id);
        act('switch',character,character+'.base');
        const before=hash(s);
        expect(dispatchCommand(s,{type:'campaign',action:'unlock',id},base).state).toBe(s);
        expect(hash(s)).toBe(before);
        s.campaign!.chapter=2;
        expect(count(s,large)).toBe(++n);
        expect(getViewModel(s,base).campaign!.researchedVersions).toHaveLength(n);
    }
});

it('16 distinct, reachable parents each expose three one-way, fully clarified terms',()=>{
    const parents=base.commissions.filter(t=>t.proposals);
    expect(parents).toHaveLength(16);
    for(const t of parents){
        expect(t.offerOnly).toBeFalsy();
        expect(t.proposals!.map(p=>p.id)).toEqual(['original','small','phased']);
        const s=createInitialState(base,730002),j=s.jobs[0]!;
        j.template=t.id;j.hidden=1;
        for(const {id:option,template} of t.proposals!){
            const cmd={type:'scope',option,job:j.id};
            expect(dispatchCommand(s,cmd,base).state).toBe(s);
            j.hidden=0;
            const result=dispatchCommand(s,cmd,base);
            expect(result.state.jobs[0]).toMatchObject({hidden:0,scope:option,template,originalTemplate:t.id});
            expect(dispatchCommand(result.state,cmd,base).state).toBe(result.state);
            j.hidden=1;
        }
    }
});
