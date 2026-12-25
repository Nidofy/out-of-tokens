import {expect,test} from 'vitest';
import {activityEffects,advanceSlot,dispatchCommand,getViewModel,officeCommand,previewPeriod,reserveOffice} from './src/index.js';
import type {Command} from './src/index.js';
import {availability, reserveDemo, reserveAttendance, eligibleHeads, scoutWindow, lastProductionSlot} from './src/city/availability.js';
import {fixture,worker,formal,demo,start} from './city-fixture.js';

type Fixture=ReturnType<typeof fixture>;
function blocked(f:Fixture,cmd:Command,error:string){
    const {s,c}=f,original=structuredClone(s);
    expect(activityEffects(s,c,cmd).error).toBe(error);
    const r=dispatchCommand(s,cmd,c);
    expect(r.state).toBe(s);
    expect(r.events).toEqual([]);
    expect(r.error).toBe(error);
    expect(s).toStrictEqual(original);
}
const campaign=(action:Extract<Command,{type:'campaign'}>['action'],id='qwen',target?:string):Command=>
    ({type:'campaign',action,id,...(target?{target}:{})});
const tea=campaign('tea','all');
const owners=['scout','defense','demo'] as const;
function take(f:Fixture,kind:typeof owners[number]){
    if(kind==='demo')start(f);
    else reserveAttendance(f.s,f.c,kind,'t',['qwen']);
}
function rejectOwners(f:Fixture){
    for(const kind of owners){
        const before=structuredClone(f.s);
        expect(()=>take(f,kind)).toThrow();
        expect(f.s).toStrictEqual(before);
    }
}

test.each(owners)('A06 %s excludes formal work, SLA, clarification, training, version, travel, story, life and duo',kind=>{
    const f=fixture(),{s,c,p,actor}=f;
    const job=s.jobs[0]!,posted=s.jobs[1]!;
    job.status='accepted';
    for(const j of s.jobs.slice(2,4)){j.status='delivered';j.team=[worker(),worker('bluewhale')];}
    p.incidents.push({job:job.id,at:0,deadline:1,resolved:false});
    take(f,kind);
    expect(getViewModel(s,c).actors.find(a=>a.id==='qwen')!.busy).toBe(true);
    expect(availability(s,c,actor(),'assign',job.id)).toMatchObject({legal:false,owner:kind+':t'});
    expect(availability(s,c,actor(),'assign',kind+':t').legal).toBe(false);
    for(const cmd of [
        {type:'assign',job:job.id,team:[worker()]},{type:'respond',job:job.id,character:'qwen'},
        {type:'clarify',job:posted.id,character:'qwen'},campaign('switch','qwen','qwen.2.5'),
        campaign('expedition','qwen','slime'),campaign('chat'),campaign('duo','pair'),
    ] as Command[])blocked(f,cmd,'ACTOR_BUSY');
    blocked(f,campaign('train','qwen','code'),kind==='demo'?'TRAINING_LOCKED':'ACTOR_BUSY');
    blocked(f,campaign('story','story','0'),'STORY_LOCKED');
    expect(eligibleHeads(s,c,'cloud')).toBe(2);
    for(const other of owners)if(other!==kind)expect(()=>take(f,other)).toThrow();
});

test.each(['accepted','working','review','waiting'] as const)('A06 %s reserves workers even without output',status=>{
    const f=fixture(),{s,c,actor}=f,j=formal(s,c,[worker()]);
    j.status=status;
    rejectOwners(f);
    expect(availability(s,c,actor(),'assign',j.id).legal).toBe(['working','accepted'].includes(status));
    expect(availability(s,c,actor(),'scout',j.id).legal).toBe(false);
});

test('A06 personal locks also block the opposite dispatch order',()=>{
    for(const action of ['clarify','respond','expedition','train','story','chat'] as const){
        const f=fixture(),job=f.s.jobs[0]!.id;
        f.p.incidents.push({job,at:0,deadline:1,resolved:false});
        const result=dispatchCommand(f.s,action==='clarify'||action==='respond'?{type:action,job,character:'qwen'}:
            action==='story'?campaign(action,'story','0'):campaign(action,'qwen',action==='expedition'?'slime':'code'),f.c);
        expect(result.error,action).toBeNull();
        rejectOwners({...f,s:result.state,tender:result.state.campaign!.city!.tenders.t!});
    }
});

test.each(['scout','defense'] as const)('A06 %s debits energy once, never creates work, and releases only at s+1',kind=>{
    const f=fixture(),{s,c,p,actor,tender}=f;
    actor().energy=60;
    const ids=kind==='defense'?['qwen','kimi']:['qwen'];
    reserveAttendance(s,c,kind,'t',ids);
    const after=structuredClone(s);
    if(kind==='defense'){
        reserveAttendance(s,c,kind,'t',ids);
        expect(()=>reserveAttendance(s,c,kind,'t',['bluewhale'])).toThrow();
        tender.status='offered'; // early finish must retain this slot's attendance
        reserveOffice(s,c);
        expect(p.office!.reservations.qwen?.zone).toBe('meeting');
    }else{
        expect(()=>take(f,kind)).toThrow();
        expect(p.office!.reservations.qwen).toBeUndefined();
    }
    expect(s.actors).toEqual(after.actors);
    expect(actor().energy).toBe(kind==='defense'?55:50);
    expect(previewPeriod(s,c).resting.map(x=>x.actorId)).not.toContain('qwen');
    const r=advanceSlot(s,c);
    expect(r.error).toBeNull();
    expect(r.state.actors.find(a=>a.id==='qwen')).toMatchObject({energy:actor().energy,load:0});
    expect(r.state.campaign!.relations.qwen!.xp).toBe(0);
    expect(r.state.resources).toEqual([]);
    expect(r.state.campaign!.office!.reservations.qwen).toBeUndefined();
    expect(availability(r.state,c,r.state.actors[1]!,'assign').legal).toBe(true);
    if(kind==='defense'){
        reserveAttendance(r.state,c,kind,'t',ids);
        expect(r.state.actors[1]!.energy).toBe(50);
    }
});

test.each(owners)('A06 %s cannot host tea alone, but benefits when someone else hosts',kind=>{
    const f=fixture(),{s,c,p,actor}=f;
    actor().energy=55;
    p.relations.qwen!.stress=20;
    take(f,kind);
    actor('bluewhale').busyUntil=1;
    actor('kimi').busyUntil=8;
    p.finale!.expeditions.push({actor:'kimi',world:'slime',until:8,claimed:false});
    expect(getViewModel(s,c).living.teaReady).toBe(false);
    blocked(f,tea,'ACTOR_BUSY');
    actor('bluewhale').busyUntil=0;
    const r=dispatchCommand(s,tea,c);
    expect(r.error).toBeNull();
    expect(r.state.actors[1]).toMatchObject({energy:actor().energy+12,mood:78});
    expect(r.state.campaign!.relations.qwen!.stress).toBe(12);
    expect(r.state.actors[2]).toEqual(actor('kimi'));
    expect(dispatchCommand(r.state,tea,c).error).toBe('TEA_COOLDOWN');
});

test('A06 meeting and work seats are exclusive and a late failure is atomic',()=>{
    const f=fixture(),{s,c,p,actor,tender}=f;
    reserveAttendance(s,c,'defense','t',['qwen','kimi']);
    expect(()=>reserveAttendance(s,c,'defense','other',['bluewhale'])).toThrow('NO_MEETING_SEAT');
    expect(actor('bluewhale').energy).toBe(100);
    expect(availability(s,c,actor('bluewhale'),'defense')).toMatchObject({legal:false,facility:'meeting'});
    const o=p.office!,remove=(item:string)=>officeCommand(o.items.map(x=>x.id===item?{...x,slot:null}:x),o.revision);
    blocked(f,remove('f4'),'FURNITURE_IN_USE');
    start(f,[worker('bluewhale')]);
    blocked(f,remove(o.reservations.bluewhale!.item),'FURNITURE_IN_USE');
    for(const status of ['abandoned','withdrawn','expired'] as const){
        tender.status=status;
        reserveOffice(s,c);
        expect(o.reservations.bluewhale).toBeUndefined();
        expect(o.reservations.qwen).toBeDefined();
        tender.status='building';reserveOffice(s,c);
    }
    const g=fixture();
    for(const i of g.p.office!.items)if(i.id!=='f1')i.slot=null;
    const before=structuredClone(g.s);
    expect(()=>start(g,[worker(),worker('kimi')])).toThrow('NO_WORKSTATION');
    expect(g.s).toEqual(before);
    expect(()=>reserveDemo(g.s,g.c,g.tender,demo([worker(),worker()]))).toThrow();
});

test('A06 day-only attendance, written fallback, challenge, energy and mode constraints',()=>{
    const f=fixture(2);
    for(const kind of ['scout','defense'] as const)expect(()=>take(f,kind)).toThrow('NOT_WORK_SLOT');
    const before=structuredClone(f.s);
    reserveAttendance(f.s,f.c,'defense','t',[]);
    expect(f.s).toEqual(before);
    const g=fixture(28);
    g.p.finale!.endless=true;
    expect(()=>start(g)).toThrow('CHALLENGE_TEAM');
    expect(eligibleHeads(g.s,g.c,'cloud')).toBe(0);
    g.c.versions[1]!.modes=['cloud'];
    expect(()=>start(g,[worker('qwen','local')])).toThrow('UNSUPPORTED_DEPLOYMENT');
    g.actor().energy=4;
    rejectOwners(g);
    g.actor().energy=10;
    g.s.overtime.push('qwen');
    rejectOwners(g);
});

test('A05 daylight windows separate a late report from insufficient production time',()=>{
    const f=fixture(8);
    f.tender.closeSlot=12;
    expect(scoutWindow(0,12)).toMatchObject({reportAt:1,remainingWorkSlots:5,lastProductionSlot:9});
    expect(scoutWindow(8,12)).toMatchObject({reportAt:9,remainingWorkSlots:1,lastProductionSlot:9});
    expect(scoutWindow(9,12)).toMatchObject({reportAt:10,remainingWorkSlots:0,tooLate:false});
    expect(scoutWindow(9,10)).toMatchObject({reportAt:10,remainingWorkSlots:0,tooLate:true});
    reserveAttendance(f.s,f.c,'scout','t',['qwen']);
    expect(()=>start(f,[worker('bluewhale')])).toThrow();
    const next=advanceSlot(f.s,f.c).state;
    reserveDemo(next,f.c,next.campaign!.city!.tenders.t!,demo());
    const late=fixture(9);
    late.tender.closeSlot=10;
    const before=structuredClone(late.s);
    expect(()=>take(late,'scout')).toThrow('INTEL_TOO_LATE');
    expect(late.s).toEqual(before);
});

test('A06 a demo is a day lock, an off-duty story neither assigns overtime nor takes sleep',()=>{
    const f=fixture(3);
    start(f);
    f.p.scene='library';
    f.actor().energy=30;
    const r=dispatchCommand(f.s,campaign('story','story','0'),f.c);
    expect(r.error).toBeNull();
    expect(r.state.actors[1]!.busyUntil).toBe(0);
    expect(r.state.overtime).toEqual([]);
    expect(advanceSlot(r.state,f.c).state.actors[1]!.energy).toBe(90);
});

test('review: a closing time without any valid production slot has no negative deadline',()=>{
    for(let close=0;close<=40;close++){
        const slots=Array.from({length:close},(_,i)=>i).filter(i=>i%4<2&&i+1<close);
        expect(lastProductionSlot(close)).toBe(slots.at(-1)??null);
    }
});
