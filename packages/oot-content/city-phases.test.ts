import {expect,test} from 'vitest';
import {createInitialState,dispatchCommand,enterCity,planCity} from 'oot-core';
import {loadNegotiationContent} from './src/index.js';

function setup(infra=true,seed=41,laterLaunch=false){
    // Isolate the chosen template at the first public slot. All bids, jobs and payments use commands.
    const c=loadNegotiationContent(),r=c.campaign!.city!.rules!;
    c.events=[];
    if(laterLaunch)[r.tenders[3],r.tenders[5]]=[r.tenders[5]!,r.tenders[3]!];
    else r.tenders.unshift(r.tenders.splice(infra?3:5,1)[0]!);
    let s=createInitialState(c,seed);
    s.absoluteSlot=laterLaunch?139:128;s.cash=60000;s.debtPaid=true;s.campaign!.chapter=2;
    enterCity(s,c,[]);
    const market=()=>s.campaign!.city!,t=()=>market().tenders[laterLaunch?'city:1:4':'city:1:1']!;
    const job=()=>s.jobs.find(j=>j.id===t().jobId)!;
    const send=(cmd:unknown,error?:string)=>{
        const previous=JSON.stringify(s),out=dispatchCommand(s,cmd,c);
        expect(out.error,JSON.stringify(cmd)).toBe(error??null);
        expect(JSON.stringify(s)).toBe(previous);
        if(error){expect(out.state).toBe(s);expect(out.events).toEqual([])}
        s=out.state;
    };
    const until=(slot:number)=>{while(s.absoluteSlot<slot)send({type:'advance'})};
    const city=(action:string,args:object={},error?:string)=>send({
        type:'city',tenderId:t().id,expectedVersion:t().version,action,...args},error);
    const win=()=>{
        city('start-demo',{style:infra?'local':'experience',tier:'deep',team:[{character:'qwen',role:'worker',mode:'local'}]});
        until(137);city('submit-bid',{pricePermille:infra?1000:900});until(140);
        expect(t().defense?.prompts).toEqual([infra?'scope-infra':'scope-launch',infra?'proof-offline':'proof-source','terms-window']);
        for(const [i,optionId] of ['accept-scope','show-proof',infra?'trade-buffer':'keep-terms'].entries())
            city('defend-round',{round:i+1,optionId,speakerId:'qwen'});
        expect(t().status).toBe('offered');
    };
    return {s:()=>s,c,market,t,job,send,until,city,win};
}
test('A10/E04 · three real retainer deliveries, phase two rework, no duplicate advances or trust',()=>{
    const {s,c,market,t,job,send,until,city,win}=setup();
    const sealed=structuredClone(t().sealedRivals);
    expect(t().phaseWP).toEqual([2000,2000,2000]);
    for(const b of sealed){
        expect(b.schedule.map(p=>p.phaseStart)).toEqual([140,168,196]);
        expect(b.costCents).toBe(b.orgId==='budget'?120000:192000);
        expect(b.schedule.reduce((n,p)=>n+p.costCents,0)).toBe(b.costCents);
        expect(b.schedule.reduce((n,p)=>n+p.feeCents,0)).toBe(3*Math.round(1280*83*b.pricePermille/1000));
    }
    win();
    expect(t().sealedRivals).toEqual(sealed);
    expect(t().defense?.attendeeSlots).toBe(1);
    const preview=planCity(s(),c,'contract',{tenderId:t().id,expectedVersion:t().version});
    expect(preview.terms).toMatchObject({totalWP:65,firstPhaseWP:25,slotsAfter:7,advanceAfter:21248});
    city('confirm-contract');
    expect(job()).toMatchObject({phase:0,work:25,deadline:153,duration:14,advance:212.48,team:[]});
    const id=job().id;
    until(141);
    send({type:'assign',job:id,team:['qwen','bluewhale'].map(character=>({character,role:'worker',mode:'local'}))});
    until(145);send({type:'deliver',job:id});
    expect(job()).toMatchObject({status:'waiting',phase:1,work:20,deadline:178,duration:12,resumeAt:168,advance:0,progress:0});
    expect(market().organizations.infra!.trust).toBe(50);
    until(170);send({type:'rework',job:id});
    expect(job().work).toBe(24);
    until(173);send({type:'deliver',job:id});
    expect(job()).toMatchObject({phase:2,work:20,deadline:206,resumeAt:196,advance:0,reworked:false});
    expect(t().status).toBe('signed');
    until(198);send({type:'deliver',job:id});
    expect(t().status).toBe('fulfilled');
    expect(market().organizations.infra!.trust).toBe(58);
    expect(s().ledger.filter(x=>x.reason.endsWith(':'+id)).map(x=>[x.slot,x.amount])).toEqual([
        [140,212.48],[145,849.92],[173,1062.4],[198,1062.4]]);
    expect(market().receiptIndex!.filter(x=>x.kind==='CityDeliveryRecorded'&&x.tenderId===t().id)).toHaveLength(1);
});
test('E04 · two-phase quote, late crisis and manual breach use only outstanding amounts',()=>{
    const {s,job,city,win,t,send,until}=setup(false);
    win();
    expect(t().offer?.terms.phases.map(x=>[x.committedWP,x.feeCents])).toEqual([[2500,91134],[2000,91134]]);
    s().cash=-1;city('confirm-contract',{},'CRISIS_SMALL_ONLY');s().cash=60000;
    city('confirm-contract');
    expect(job().advance).toBe(273.4);
    // Controlled review boundary. Keep the ledger and actual accepted terms intact.
    Object.assign(job(),{status:'review',progress:25,quality:62});
    const id=job().id;
    send({type:'deliver',job:id});
    expect(job()).toMatchObject({status:'waiting',phase:1,resumeAt:141,work:20,advance:0,progress:0});
    until(141);Object.assign(job(),{status:'review',progress:20,reworked:true,quality:0});
    send({type:'deliver',job:id});
    expect(t().status).toBe('failed');
    expect(s().ledger.filter(x=>x.reason.endsWith(':'+id)).map(x=>x.amount)).toEqual([273.4,637.94,-303.78]);
});
test('E02 · award once, pay successful phases, only terminal trust change',()=>{
    const {market,t,until}=setup();
    until(140);const id=t().publicWinner!;
    const studio=()=>market().rivals[id]!,rows=()=>studio().projects.filter(q=>q.sourceId===t().id);
    expect(rows()).toHaveLength(3);
    until(149);
    expect(rows()).toHaveLength(2);
    expect(studio().trustByClient?.infra).toBeUndefined();
    expect(market().market.publicOutcomes.find(x=>x.tenderId===t().id)?.delivery).toBeUndefined();
    until(207);
    expect(rows()).toHaveLength(0);
    expect(studio().trustByClient?.infra).toBe(58);
    expect(market().market.publicOutcomes.find(x=>x.tenderId===t().id)?.delivery).toBe('on-time');
});
test('E03 · one exact failed phase is handed off to a one-shot relay',()=>{
    const {market,t,until,send,s}=setup();
    until(140);
    const id=t().publicWinner!,studio=market().rivals[id]!;
    const second=studio.projects.find(x=>x.sourceId===t().id&&x.phaseIndex===1)!;
    second.phaseStart=140;second.remainingWork=studio.capacity+400;second.dueSlot=141;
    studio.relation=60;
    until(141);
    const offer=Object.values(market().tenders).find(q=>q.kind==='subcontract')!;
    expect(offer).toMatchObject({templateId:'infra-module',phaseWP:[400],major:false});
    expect(offer.offer!.terms).toMatchObject({sourcePhase:1,phases:[{shareNum:400,shareDen:2000,feeCents:21248}]});
    expect(market().rivals[id]!.projects.filter(p=>p.sourceId===t().id)).toHaveLength(0);
    send({type:'city',tenderId:offer.id,expectedVersion:offer.version,action:'confirm-contract'});
    expect(s().jobs.at(-1)).toMatchObject({work:4,advance:63.74,template:'infra-module'});
});

test('R30-T4-01 · choosing a local bid binds all phases and reassignment even on a flexible brief',()=>{
    const {s,t,job,send,until,city}=setup(false,41,true);
    until(223);
    expect(t()).toMatchObject({templateId:'launch-brief',trustAtPost:50});
    expect(t().hardLines).toContain('cloud-or-local');
    const crew=(mode:string)=>[{character:'qwen',role:'worker',mode}];
    city('start-demo',{style:'local',tier:'deep',team:crew('local')});
    until(233);city('submit-bid',{pricePermille:900});until(236);
    expect(t().defense?.prompts).toContain('proof-offline');
    for(const [i,optionId] of ['accept-scope','show-proof','keep-terms'].entries())
        city('defend-round',{round:i+1,optionId,speakerId:'qwen'});
    expect(t().offer?.terms.localOnly).toBe(true);
    city('confirm-contract');until(237);
    const assign=(mode:string,error?:string)=>send({type:'assign',job:job().id,team:crew(mode)},error);
    assign('cloud','HARD_CONSTRAINT');
    assign('local');until(238);
    expect(job().progress).toBeGreaterThan(0);
    assign('cloud','HARD_CONSTRAINT');
    expect(job().team).toEqual(crew('local'));
    expect(s().resources.filter(x=>x.job===job().id).map(x=>x.mode)).toEqual(['local']);
    Object.assign(job(),{status:'review',progress:25,quality:100});
    send({type:'deliver',job:job().id});
    until(job().resumeAt);
    expect(job().phase).toBe(1);
    assign('cloud','HARD_CONSTRAINT');
});
