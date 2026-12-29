import {expect,it} from 'vitest';
import {loadCityCandidate} from 'oot-content';
import {createInitialState,dispatchCommand,getViewModel,liquidCash,replayCommands,type State} from 'oot-core';
import {hash} from 'oot-persistence';
import {root} from './city-episode.js';
import {meters} from './city-measures.js';
import {measuredEpisode} from './measured-episode.js';
import {runBot} from './policy.js';

const c=loadCityCandidate();
const fresh=()=>createInitialState(c,730133);
const wait=(s:State,n:number)=>replayCommands(s,Array(n).fill({type:'advance'}),c);
const loan=(amount:number)=>({type:'loan',amount});
const next=(s:State,cmd:unknown)=>replayCommands(s,[cmd],c);

it('gives normal M7 openings one extra day per continuous liquidity strike, with the same absolute floor',()=>{
    const s=wait(fresh(),56);
    expect(s.crises).toEqual([56]);
    expect(s.cash).toBe(-7600);
    expect(getViewModel(s,c).crisisLength).toBe(16);
    expect(wait(s,15).crises).toEqual([56]);
    expect(wait(s,16).crises).toEqual([56,72]);
    const failed=wait(s,32);
    expect(failed.crises).toEqual([56,72,88]);
    expect(failed.bankrupt).toBe(true);
    expect(dispatchCommand(failed,loan(1),c).state).toBe(failed);
    const chapter=structuredClone(s);
    chapter.campaign!.chapter=1;
    expect(getViewModel(chapter,c).crisisLength).toBe(16);
    chapter.campaign!.chapter=2;
    expect(getViewModel(chapter,c).crisisLength).toBe(12);
    expect(next(chapter,loan(5000)).loanGraceUntil).toBe(68);
    const iron=structuredClone(s);
    iron.campaign!.career!.iron=true;
    expect(getViewModel(iron,c).crisisLength).toBe(12);
    expect(dispatchCommand(iron,loan(1),c).error).toBe('LOAN_LIMIT');
    const below=structuredClone(s);
    below.cash=c.balance!.bankruptcyFloor-.01;
    expect(wait(below,1).bankrupt).toBe(true);
});

it('compares shortfalls in cents, cannot count principal as recovery, extend twice, or keep grace after repayment',()=>{
    const s=fresh();
    s.cash=-300;
    s.crises=[0];s.crisisSince=0;
    const before=hash(s);
    for(const [amount,grace] of [[99,12],[100,16],[199,16],[200,20],[299,20],[300,24],[5000,24]] as const){
        const after=next(s,loan(amount));
        expect(liquidCash(after)).toBe(-300);
        expect(after.loanGraceUntil).toBe(grace);
        expect(after.crises).toEqual([0]);
    }
    const penny=structuredClone(s);
    penny.cash=-300.01;
    expect(next(penny,loan(100)).loanGraceUntil).toBe(12);
    expect(next(penny,loan(300)).loanGraceUntil).toBe(20);
    const facility=next(s,loan(400));
    expect(next(facility,loan(4600)).loanGraceUntil).toBe(24);
    const r=dispatchCommand(facility,loan(4601),c);
    expect(r.error).toBe('LOAN_LIMIT');
    expect(r.state).toBe(facility);
    const reduced=next(facility,{type:'repay',amount:1});
    expect(reduced.loanGraceUntil).toBe(0);
    expect(next(reduced,loan(1)).loanGraceUntil).toBe(0);
    expect(wait(facility,23).crises).toEqual([0]);
    expect(wait(facility,24).crises).toEqual([0,24]);
    expect(wait(facility,28).ledger.at(-1)).toMatchObject({reason:'loan-interest',amount:-20});
    expect(hash(s)).toBe(before);
});

it('issues unique real phase remainders with no overlapping public bid windows, reproducible through replay',()=>{
    const start=root(fresh()),meter=meters(c,start.state);
    const run=measuredEpisode(c,start,240,'cash',meter);
    expect(run.error).toBeNull();
    const city=run.state.campaign!.city!;
    const d=meter.finish(run).details.tenders;
    const calls=d.filter(t=>t.kind==='public').sort((a,b)=>a.posted-b.posted);
    expect(calls.length).toBeGreaterThan(5);
    for(const [i,t] of calls.entries())if(i)expect(t.posted).toBe(calls[i-1]!.closes);
    const relays=d.filter(t=>t.relay);
    expect(relays.length).toBeGreaterThan(0);
    expect(new Set(relays.map(t=>t.relay!.source)).size).toBe(relays.length);
    for(const t of relays){
        const x=t.relay!,terms=city.tenders[t.id]!.offer!.terms;
        expect(x.duplicates).toBe(0);
        expect(city.tenders[x.source!]!.publicWinner).toBe(x.studio);
        expect(x.missing).toBeGreaterThan(0);
        expect(terms.phases.map(p=>p.committedWP)).toEqual([x.missing]);
        expect(t.posted-x.slot).toBeGreaterThanOrEqual(t.kind==='rescue'?4:0);
    }
    expect(hash(replayCommands(start.state,run.commands,c))).toBe(hash(run.state));
});

it('recognizes the actual writing rhythm and counts a paid single-member shift',()=>{
    for(const f of ['flat','daylight'] as const){
        const {state:s,commands}=runBot(c,717001,'value',60,f);
        const jobs=s.jobs.filter(j=>j.team.length===1&&j.team[0]!.character==='mistral'&&
            ['translation','newsletter'].includes(j.template)&&j.status==='delivered'&&
            s.resources.some(r=>r.job===j.id&&r.character==='mistral')&&
            s.ledger.some(r=>r.reason==='delivery:'+j.id&&r.amount>0));
        expect(jobs.length>0).toBe(f==='daylight');
        expect(hash(replayCommands(createInitialState(c,717001),commands,c))).toBe(hash(s));
    }
});
