import {expect,it} from 'vitest';
import {createInitialState,dispatchCommand,enterCity,forecastAssignment,getViewModel,
    previewPeriod,replayCommands,settlement,type Command,type State} from 'oot-core';
import {loadCityCandidate} from 'oot-content';
import {hash} from 'oot-persistence';
import {runBot} from './policy.js';

const c=loadCityCandidate(),fixture=loadCityCandidate();
fixture.balance!.eventChance=0;
const advance={type:'advance'} as const,job='0-0';
const actor='bluewhale',aide='bluewhale_flash',other='qwen';
const send=(s:State,...commands:Command[])=>replayCommands(s,commands,fixture);
const until=(s:State,at:number)=>send(s,...Array(at-s.absoluteSlot).fill(advance));
const work=(s:State)=>s.jobs.find(j=>j.id===job)!;
function base(){
    const s=createInitialState(fixture,730041);
    s.cash=60000;s.reputation=99;s.debtPaid=true;s.campaign!.chapter=2;
    enterCity(s,fixture,[]);
    return s;
}
const tea={type:'campaign',action:'tea',id:'all'} as const;
function regular(onTime=true,mood=95){
    const s=base();
    for(const a of s.actors)a.mood=mood;
    const w=work(s);w.status='review';w.quality=96;w.duration=8;w.deadline=onTime?8:0;
    const waiting=send(s,tea,advance);
    const amount=settlement(waiting,fixture,work(waiting)).gross;
    const paid=send(waiting,{type:'deliver',job});
    return {s:paid,amount};
}
it('settles rested referrals at the weekly bell with matching preview and ledger, never per click',()=>{
    const {s,amount}=regular();
    const ready=until(s,27),before=hash(ready);
    const quote=previewPeriod(ready,fixture).referrals!;
    expect(hash(ready)).toBe(before);
    expect(getViewModel(ready,fixture).referrals).toMatchObject({periods:27,amount:0,ordinary:1});
    expect(quote).toMatchObject({week:0,periods:28,ordinary:1,city:0,tea:true,
        lateNight:false,eligible:true,rested:true,base:amount,amount:Math.round(amount*30)/100});
    const next=send(ready,advance);
    expect(next.campaign!.studio!.lastReferrals).toEqual(quote);
    expect(getViewModel(next,fixture).referrals).toMatchObject({week:1,periods:0,eligible:false,tea:false});
    const r=until(next,56).ledger.filter(l=>l.reason.startsWith('referrals:'));
    expect(r).toEqual([{reason:'referrals:0',amount:quote.amount,slot:28}]);
});
it('excludes idle, late, low mood, partial and overdrawn weeks, and caps the qualified amount',()=>{
    const {s}=regular();
    const gate=until(s,27);
    const check=(a:State)=>send(a,advance).campaign!.studio!.lastReferrals!;
    expect(check(until(send(base(),tea),27))).toMatchObject({eligible:false,amount:0,ordinary:0});
    expect(check(until(regular(false).s,27))).toMatchObject({eligible:false,amount:0,ordinary:0});
    expect(check(until(regular(true,20).s,27))).toMatchObject({eligible:false,amount:0,rested:false});
    const missing=structuredClone(gate);
    delete missing.campaign!.studio!.referrals;
    expect(check(missing)).toMatchObject({eligible:false,periods:1,amount:0});
    const tired=structuredClone(gate);
    tired.campaign!.studio!.referrals!.energy=0;
    expect(check(tired)).toMatchObject({eligible:false,amount:0,rested:false});
    const capped=structuredClone(gate);
    capped.campaign!.studio!.referrals!.onTimeCents=9_999_999;
    expect(check(capped).amount).toBe(4200);
    const late=structuredClone(gate);
    const id=late.jobs.find(j=>j.status==='posted'&&!j.handover)!.id;
    const overtime=send(late,{type:'accept',job:id},{type:'assign',job:id,team:[
        {character:actor,role:'worker',mode:'local'}]},{type:'overtime',character:actor});
    expect(previewPeriod(overtime,fixture).referrals).toMatchObject({lateNight:true,amount:0});
    expect(check(overtime)).toMatchObject({lateNight:true,amount:0,eligible:false});
});

function assigned(withAide=true,worker=actor){
    let s=send(base(),{type:'campaign',action:'recruit',id:aide},
        {type:'staff',action:'roster',front:[actor,other],aides:withAide?[aide]:[]});
    s=send(s,{type:'accept',job},{type:'assign',job,team:[{character:worker,role:'worker',mode:'local'}]});
    work(s).work=80;work(s).deadline=25;
    return s;
}
it('coaches a paid front-line relative on a non-clarification day once, without charging an extra seat or draw',()=>{
    const s=assigned(),prior=hash(s);
    const quote=previewPeriod(s,fixture);
    expect(quote.working).toContainEqual(expect.objectContaining({actorId:actor,aideId:aide,aideXP:1}));
    expect(getViewModel(s,fixture).staff!.actors.find(a=>a.id===actor)!.coach).toBe(aide);
    forecastAssignment(s,fixture,work(s));expect(hash(s)).toBe(prior);
    const helped=send(s,advance),control=send(assigned(false),advance);
    expect(helped.campaign!.relations[actor]!.xp).toBe(control.campaign!.relations[actor]!.xp+1);
    expect(helped.campaign!.duty!.helped).toEqual([aide]);
    expect(helped.rng).toEqual(control.rng);
    expect(helped.cash).toBe(control.cash);
    expect(helped.resources).toHaveLength(1);
    expect(helped.resources[0]).toMatchObject({...control.resources[0],aide,aideXP:1});
    expect(previewPeriod(helped,fixture).working[0]).not.toHaveProperty('aideId');
    const invalid=dispatchCommand(helped,{type:'staff',action:'roster',front:[actor,aide],aides:[]},fixture);
    expect(invalid.error).toBe('WEEK_CONFLICT');expect(invalid.state).toBe(helped);
    const later=until(helped,6);
    expect(later.ledger.filter(l=>l.reason.startsWith('aide:'))).toEqual([0,4].map(slot=>
        ({slot,amount:0,reason:'aide:'+aide+':'+actor})));
});
it('never coaches an unrelated, idle or resource-blocked worker',()=>{
    const noBudget=assigned();noBudget.localCapacity=0;
    for(const s of [noBudget,assigned(true,other),base()]){
        expect(previewPeriod(s,fixture).working.some(r=>r.aideId)).toBe(false);
        const next=send(s,advance);
        expect(next.ledger.some(l=>l.reason.startsWith('aide:'))).toBe(false);
        expect(next.campaign!.duty!.helped).toEqual([]);
    }
});

it.each(['cloud','local'] as const)('delivers paid solo writing in both niches using %s only',mode=>{
    const {state:s,commands}=runBot(c,717001,'value',60,'daylight',mode);
    expect(hash(replayCommands(createInitialState(c,717001),commands,c))).toBe(hash(s));
    for(const [id,template,phases] of [['mistral','translation',1],['llama','newsletter',3]] as const){
        const j=s.jobs.find(j=>j.template===template&&j.team.length===1&&j.team[0]!.character===id&&
            j.status==='delivered'&&j.phase===phases&&s.ledger.some(r=>r.reason==='delivery:'+j.id&&r.amount>0))!;
        expect(j).toBeDefined();
        const actual=s.resources.filter(r=>r.job===j.id);
        expect(actual.length).toBeGreaterThan(0);
        expect(actual.every(r=>r.mode===mode&&r.character===id&&!r.automatic)).toBe(true);
        expect(s.ledger.filter(r=>r.reason==='delivery:'+j.id)).toHaveLength(phases);
    }
});
