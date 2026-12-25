import {expect,test} from 'vitest';
import {activityEffects,advanceSlot,dispatchCommand,explainCapacity,forecastAssignment,getViewModel,previewPeriod,reserveOffice} from './src/index.js';
import type {State} from './src/index.js';
import {defaults} from './src/economy.js';
import {eligibleHeads} from './src/city/availability.js';
import {demo,fixture,formal,worker} from './city-fixture.js';

const current=(s:State)=>s.campaign!.city!.tenders.t!;
function prepared(slot=0,team=[worker()],targetWP=800){
    const f=fixture(slot);
    f.tender.status='building';
    f.tender.demo=demo(team,targetWP);
    reserveOffice(f.s,f.c);
    return f;
}
test.each([
    ['qwen','qwen.2.5','tea',0,60,7.13,653],
    ['qwen','qwen.2.5','tea',1,60,5.94,653],
    ['kimi','kimi.1.5','book',0,59,4.93,653],
    ['kimi','kimi.1.5','book',0,60,5.80,653],
    ['kimi','kimi.k2','book',0,60,5.98,673],
    ['qwen','qwen.2.5','book',0,100,8,762],
] as const)('A07 %s %s %s slot %i energy %i actual %f and ref %i', (id,version,template,slot,energy,progress,normalizedRefWP)=>{
    const {s,c,actor,tender}=prepared(slot,[worker(id,'local')]);
    actor(id).energy=energy;
    actor(id).version=version;
    tender.templateId=template;
    const before=structuredClone(s);
    expect(previewPeriod(s,c).working[0]).toMatchObject({actorId:id,jobId:'demo:t'});
    expect(explainCapacity(s,c,id).stations[0]?.jobId).toBe('demo:t');
    const r=advanceSlot(s,c);
    expect(s).toEqual(before);
    expect(r.error).toBeNull();
    expect(current(r.state).demo).toMatchObject({progress,normalizedRefWP,referenceSlot:slot,referenceContributors:[id],actorSlots:1});
    expect(r.state.resources).toHaveLength(1);
    expect(r.state.resources[0]).toMatchObject({character:id,role:'worker',mode:'local',job:'demo:t',
        units:Math.round(progress*c.versions.find(v=>v.id===version)!.price*100)/100});
    expect(r.state.rng).toEqual(s.rng);
    expect(r.state.campaign!.city!.rng.demo.draws).toBe(progress===8?2:1);
    expect(r.state.campaign!.relations[id]!.xp).toBe(1);
    expect(r.state.actors.find(a=>a.id===id)!.energy).toBe(energy-17);
    expect(r.events.some(e=>e.type==='Ready')).toBe(false);
    expect(r.state.ledger).toEqual([]);
    expect(r.state.jobs).toEqual(s.jobs);
    expect(advanceSlot(s,c)).toEqual(r);
});

test.each(['cloud','local'] as const)('A07 formal first, %s exact minimum and one cent short',mode=>{
    for(const enough of [false,true]){
        const {s,c,actor}=prepared(0,[worker('qwen',mode)],100);
        const j=formal(s,c,[worker('bluewhale',mode)],1);
        actor().energy=60;
        s.quota=6;s.purchased=enough?7:6.99;s.localCapacity=enough?13:12.99;
        const before=structuredClone(s);
        const vm=getViewModel(s,c),period=previewPeriod(s,c);
        expect(vm.possibleStops).toEqual(enough?[]:['qwen']);
        expect(period.resting.some(x=>x.actorId==='qwen')).toBe(!enough);
        if(!enough){
            // Slot 11 is night. The last daylight t with t+1 < 12 is 9.
            expect(period.stops).toMatchObject([{actorId:'qwen',jobId:'demo:t',amount:.01,until:9}]);
            expect(forecastAssignment(s,c,j).stops).toMatchObject([{character:'qwen',shortage:.01}]);
            expect(activityEffects(s,c,{type:'loan',amount:1}).stops).toMatchObject([{character:'qwen',shortage:.01}]);
        }
        expect(s).toEqual(before);
        const {state:n,error}=advanceSlot(s,c);
        expect(error).toBeNull();
        expect(n.resources.map(x=>x.job)).toEqual(enough?[j.id,'demo:t']:[j.id]);
        expect(n.actors[1]!.energy).toBe(enough?43:75);
        expect(current(n).demo!.progress).toBe(enough?1:0);
        expect(n.tokensUsed).toBe(enough?13:6);
        expect(n.campaign!.city!.rng.demo.draws).toBe(enough?2:0);
        expect(n.electricity).toBe(mode==='local'?(enough?1.3:.6):0);
        expect(n.quota).toBe(mode==='cloud'?0:6);
        expect(n.purchased).toBe(mode==='cloud'&&enough?0:s.purchased);
        console.log(JSON.stringify({mode,enough,stops:period.stops,resources:n.resources,energy:n.actors[1]!.energy,electricity:n.electricity}));
    }
});

test('A07 [0,8] first positive completion, reference capped by the shadow pool',()=>{
    for(const [capacity,ref] of [[48,800],[72,1200]] as const){
        const {s,c}=prepared(0,[worker('bluewhale','local')]);
        const v=c.versions[0]!;
        v.speed=1.2;v.rhythm=[1,1,1,1];
        c.commissions[0]!.weights={code:1,write:0,reason:0,create:0,media:0,recall:0};
        v.skills.code=10;
        s.localCapacity=0;
        const stalled=advanceSlot(s,c).state;
        expect(current(stalled).demo!.referenceSlot).toBe(-1);
        stalled.localCapacity=capacity;
        const done=advanceSlot(stalled,c).state;
        expect(current(done).demo).toMatchObject({progress:8,normalizedRefWP:ref,referenceSlot:1});
        expect(done.tokensUsed).toBe(48);
        expect(done.electricity).toBe(4.8);
        expect(current(done).status).toBe('ready');
        expect(current(done).demo!.evidenceIds).toHaveLength(1);
        expect(done.campaign!.office!.reservations.bluewhale).toBeUndefined();
        expect(advanceSlot(done,c).state.resources).toEqual(done.resources);
    }
});
test('A07 [5,0,2.9,0.1] retains the third working slot and recalculates from its inputs',()=>{
    const {s,c}=prepared();
    const v=c.versions[1]!;
    c.commissions[0]!.weights={code:1,write:0,reason:0,create:0,media:0,recall:0};
    v.skills.code=5;v.speed=1;v.rhythm=[1,1,1,1];
    let state=s;
    for(const [slot,speed,quota,expected] of [[0,1,90,5],[1,1,0,5],[4,.58,90,7.9],[5,1,90,8]] as const){
        while(state.absoluteSlot<slot)state=advanceSlot(state,c).state;
        v.speed=speed;state.quota=quota;
        state.actors[1]!.energy=100;
        if(slot===4){v.rhythm=[1,1.2,1,1];}
        state=advanceSlot(state,c).state;
        expect(current(state).demo!.progress).toBe(expected);
    }
    expect(current(state).demo).toMatchObject({referenceSlot:4,normalizedRefWP:319,actorSlots:3});
});

test('A07 only actual contributors become evidence, distinct from eligible delivery heads',()=>{
    for(const target of [600,100]){
        const {s,c}=prepared(1,[worker(),worker('bluewhale')],target);
        const r=advanceSlot(s,c),n=r.state;
        expect(n.resources.map(x=>x.character)).toEqual(target===600?['bluewhale','qwen']:['bluewhale']);
        expect(current(n).demo!.normalizedRefWP).toBe(target===600?1027:374);
        expect(current(n).demo!.contributors).toEqual(n.resources.map(x=>x.character));
        expect(eligibleHeads(n,c,'cloud')).toBe(3);
        expect(n.campaign!.relations.qwen!.xp).toBe(target===600?1:0);
    }
});
test('A07 stable ID order, no overtime for a demo and no duplicate weekly electricity',()=>{
    const {s,c,p,tender,actor}=prepared(25,[worker('qwen','local')],100);
    p.city!.tenders.a={...tender,id:'a',demo:demo([worker('bluewhale','local')],100,'a')};
    reserveOffice(s,c);
    s.localCapacity=6;
    const r=advanceSlot(s,c);
    expect(r.state.resources.map(x=>x.job)).toEqual(['demo:a']);
    expect(getViewModel(s,c).possibleStops).toEqual(['qwen']);
    expect(dispatchCommand(r.state,{type:'overtime',character:actor().id},c).error).toBe('NO_ACTIVE_ACTOR');
    r.state.actors[1]!.energy=35;
    expect(previewPeriod(r.state,c).resting.map(x=>x.actorId)).toContain('qwen');
    const evening=advanceSlot(r.state,c).state;
    expect(evening.actors[1]!.energy).toBe(50);
    const morning=advanceSlot(evening,c).state;
    expect(morning.actors[1]!.energy).toBe(100);
    expect(morning.resources).toEqual(r.state.resources);
    expect(morning.ledger.filter(x=>x.reason==='weekly').map(x=>x.amount)).toEqual([-2300.6]);
    expect(morning.electricity).toBe(0);
});

test('A04/A05 pending, invalid choice and late failure preserve allocation and both quality streams',()=>{
    const {s,c,tender}=prepared(1,[worker()],100);
    tender.closeSlot=2;
    formal(s,c);
    c.balance={...defaults,eventChance:1};
    c.events=[{id:'pause',title:'pause',trigger:'working',choices:[{label:'delay',cost:0,multiplier:0}]}];
    const pending=advanceSlot(s,c).state, before=structuredClone(pending);
    expect(pending.pending?.slot).toBe(1);
    expect(pending.resources).toEqual([]);
    const bad=dispatchCommand(pending,{type:'choose',index:1},c);
    expect(bad.state).toBe(pending);
    expect(bad.events).toEqual([]);
    const restored=structuredClone(pending);
    const choice={type:'choose',index:0} as const;
    const r=dispatchCommand(restored,choice,c);
    expect(r.error).toBeNull();
    expect(r.state.absoluteSlot).toBe(2);
    expect(r.state.eventHistory).toHaveLength(1);
    expect(r.state.resources.map(x=>x.job)).toEqual(['demo:t']);
    expect(r.state.rng.quality).toBe(s.rng.quality);
    expect(current(r.state).status).toBe('expired');
    expect(r.state.campaign!.office!.reservations.qwen).toBeUndefined();
    expect(dispatchCommand(r.state,choice,c).state).toBe(r.state);
    expect(pending).toEqual(before);
    for(const i of restored.campaign!.office!.items)i.slot=null;
    const snapshot=structuredClone(restored),failed=dispatchCommand(restored,choice,c);
    expect(failed.error).toBe('NO_WORKSTATION');
    expect(failed.state).toBe(restored);
    expect(failed.events).toEqual([]);
    expect(restored).toEqual(snapshot);
});

test('A07 two positive balances at the exact 0.07 minimum do not create a zero-shortage stop',()=>{
    const {s,c}=prepared(0,[worker()],1);
    s.quota=.01;s.purchased=.06;
    expect(previewPeriod(s,c).stops).toEqual([]);
    expect(getViewModel(s,c).possibleStops).toEqual([]);
    const n=advanceSlot(s,c).state;
    expect(n.resources).toMatchObject([{quota:.01,purchased:.06,units:.07}]);
    expect([n.quota,n.purchased]).toEqual([0,0]);
});

test('A07 declared decimal speed and skill use one final positive half-up round',()=>{
    const {s,c}=prepared();
    c.commissions[0]!.weights={code:1,write:0,reason:0,create:0,media:0,recall:0};
    c.versions[1]!.speed=.945;
    c.versions[1]!.rhythm=[1,1,1,1];
    const n=advanceSlot(s,c).state;
    expect(current(n).demo).toMatchObject({normalizedRefWP:662,progress:6.62});
    expect(n.resources[0]!.units).toBe(46.34);
});

test('A07 prompt and low energy affect attendance only, actual expense and station remain authoritative',()=>{
    const f=prepared(0,[worker()],2000);
    f.p.software=['prompt'];
    f.actor().energy=59;
    f.c.campaign!.office!.catalog[0]!.efficiency=.1;
    const r=advanceSlot(f.s,f.c);
    expect(current(r.state).demo).toMatchObject({progress:8,normalizedRefWP:719});
    expect(r.state.resources[0]!.units).toBe(56);
    expect(current(r.state).demo!.evidenceIds).toEqual([]);
});

test('A05 weekly return, deadline and rolling the day are single transitions',()=>{
    const {s,c,p,tender}=prepared(27);
    tender.closeSlot=28;
    p.finale!.expeditions.push({actor:'kimi',world:'slime',until:28,claimed:false});
    s.actors[2]!.busyUntil=28;
    s.actors[2]!.energy=20;
    const next=advanceSlot(s,c).state;
    expect(current(next).status).toBe('expired');
    expect(next.actors[2]!.energy).toBe(20);
    expect(next.campaign!.office!.reservations.qwen).toBeUndefined();
    expect(next.ledger.filter(x=>x.reason==='weekly')).toHaveLength(1);
    expect(next.campaign!.research).toBe(p.research+3);
    expect(advanceSlot(next,c).state.campaign!.research).toBe(next.campaign!.research);
});

test('review: invalid station, two-language demo work and committed history',()=>{
    const f=prepared();
    const {c,s,p}=f;
    Object.assign(c.commissions[0]!,{title:'短片',titleEn:'Short film'});
    const station=p.office!.reservations.qwen!;
    const original={...station};
    Object.assign(station,{job:'defense:t',zone:'meeting',item:'f4'});
    expect(explainCapacity(s,c,'qwen').stations).toMatchObject([{stationId:null,efficiency:0}]);
    Object.assign(station,original);
    expect(explainCapacity(s,c,'qwen').stations[0]!.stationId).toBe(original.item);
    const labels={title:'短片',titleEn:'Short film',templateId:'tea'};
    expect(previewPeriod(s,c).working[0]).toMatchObject(labels);
    s.quota=0;
    expect(previewPeriod(s,c).stops[0]).toMatchObject(labels);
    s.quota=100;
    const n=advanceSlot(s,c).state;
    delete n.campaign!.city!.tenders.t;
    expect(getViewModel(n,c).resources[0]).toMatchObject(labels);
});
