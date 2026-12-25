import {readFileSync} from 'node:fs';
import {test,expect} from 'vitest';
import {GameSession,defaultSaveEncoder} from 'oot-platform';
import {loadCityCandidate} from 'oot-content';
import {convertLegacyNode,hash,restore} from 'oot-persistence';
import {restoreBrowser} from 'oot-persistence/browser';
import {dispatchCommand,getViewModel,planCity} from 'oot-core';
import type {Command} from 'oot-core';
import {coverageFor} from './src/experience-command-coverage.js';

const c=loadCityCandidate();
const docs=JSON.parse(readFileSync(new URL('../../tools/m6-legacy-export/fixtures.json',import.meta.url),'utf8'));
const original=JSON.stringify(docs['0.16.4'].loss);
const scout={actorId:'qwen',focus:'tech-dd'} as const;
const team=(character:string)=>({style:'technical',tier:'standard',team:[{character,mode:'local',role:'worker'}]} as const);
const answer={round:1,optionId:'accept-scope',speakerId:'qwen'};

async function setup(){
    const {converted}=await convertLegacyNode(c,original);
    const g=new GameSession(c,41);
    expect(g.getCityView()).toBeNull();
    await g.importSave(converted);
    const view=()=>g.getCityView()!,t=()=>view().tenders.find(x=>x.tenderId==='city:1:1')!;
    const key=()=>({tenderId:t().tenderId,expectedVersion:t().tenderVersion});
    const draft=()=>({...key(),draftKey:'plan-a'});
    const send=(cmd:Command)=>expect(g.send(cmd).error,JSON.stringify(cmd)).toBeNull();
    const city=(action:string,extra:object={})=>send({type:'city',...key(),action,...extra} as Command);
    const until=(slot:number)=>{
        for(let i=0;view().slot<slot&&i<100;i++)send(g.view.pending?{type:'choose',index:0}:{type:'advance'});
        expect(view().slot).toBe(slot);
    };
    const roundTrip=async()=>{
        const snapshot=g.checkpointSnapshot(),text=await defaultSaveEncoder.encode(snapshot.input);
        expect(hash(restore(c,text).state)).toBe(hash(snapshot.state));
        expect(hash((await restoreBrowser(c,text)).state)).toBe(hash(snapshot.state));
        const twin=new GameSession(c,12);
        await twin.importSave(text);
        const publicState=(x:GameSession)=>({...x.getCityView(),lineageId:null,revision:0});
        expect(publicState(twin)).toEqual(publicState(g));
        const experience=(x:GameSession)=>({...x.getExperienceView(),lineageId:null,revision:0});
        expect(experience(twin)).toEqual(experience(g));
        expect(twin.getCityView()!.revision).toBe(twin.workerSnapshot().revision);
        expect(twin.getCityView()!.lineageId).toBe(twin.lineageId);
    };
    return {g,t,view,key,draft,send,city,until,roundTrip};
}
test('A04/A05/A09 · 100 independent plans, late windows, no private score, RNG or write through',async()=>{
    const {g,draft,view,until}=await setup();
    expect(coverageFor(c).city.scout).toBe('attendance');
    expect(coverageFor(c).city['respond-lead']).toBe('disabled');
    until(128);
    const input={...draft(),...scout,...team('qwen')};
    const baseline=hash(g.checkpointSnapshot());
    const first=g.previewIntelAction(input);
    expect(first).toMatchObject({legal:true,scoutTiming:{reportAt:129,lastSubmitSlot:137,remainingWorkSlots:4,earliestReadySlot:133}});
    expect(g.previewIntelAction({...draft(),...scout}).scoutTiming?.risk).toBe('DEMO_NOT_CONFIGURED');
    for(let i=0;i<100;i++){
        const p=g.previewIntelAction(input);
        expect(p).toEqual(first);
        Object.assign(p.costs[0]!,{amount:9999});
        const x=view();
        expect(JSON.stringify([p,x,g.view.campaign,g.view.jobs])).not.toMatch(/"([a-zA-Z]*Rng|cursor|draws|sealedRivals|preferences|idealPricePermille|scoreReceipt|cityTerms|windowHadNatural|pressure|pressures|factorNum|factorDen|cashCents)"/);
        expect(x.tenders[0]!.phaseWP).toEqual([40]);
        (x.tenders[0]!.phaseWP as number[])[0]=123;
        expect(x.receipts).toEqual([]);
        expect(x.orgs.every(o=>o.role==='client'||o.publicLoad==='unpublished')).toBe(true);
    }
    expect(hash(g.checkpointSnapshot())).toBe(baseline);
    const stale=g.previewDefense({...draft(),...answer,expectedVersion:0});
    expect(stale.error).toBe('STALE_TENDER');expect(stale.signability).toBeUndefined();
    until(136);
    expect(g.previewIntelAction(input).scoutTiming).toMatchObject({remainingWorkSlots:0,risk:'NO_SUBMIT_WINDOW'});
    until(137);
    expect(g.previewIntelAction(input)).toMatchObject({legal:false,error:'INTEL_TOO_LATE'});
});

test.each(['qwen','kimi'])('A07–A11 · %s, natural offer, proof, hearing, contract and prefix identity',async actor=>{
    const {g,view,t,draft,city,until,roundTrip}=await setup();
    until(128);
    const demo=team(actor),arrival=g.previewIntelAction({...draft(),...scout,...demo}).scoutTiming!.earliestReadySlot!;
    const v0=draft();
    city('scout',scout);
    expect(g.previewDemoBid({...v0,...demo}).error).toBe('STALE_TENDER');
    expect(g.previewDemoBid({...draft(),...demo}).error).toBe('ACTOR_BUSY');
    expect(view().deployments[0]!.until).toBe(129);
    await roundTrip();
    until(129);
    expect(view().reports[0]!.expired).toBe(false);
    expect(g.previewDemoBid({...draft(),...demo})).toMatchObject({legal:true,opportunity:{actorSlots:2}});
    city('start-demo',demo);
    await roundTrip();
    until(arrival);
    expect(t().status).toBe('ready');
    expect(t().investment?.evidence).toBe('verified');
    await roundTrip();
    until(134);
    expect(g.previewDemoBid({...draft(),pricePermille:1000}).legal).toBe(true);
    city('submit-bid',{pricePermille:1000});
    await roundTrip();
    until(138);
    expect(t().hearing).toMatchObject({round:1,autoWrittenAt:142});
    expect(view().receipts).toEqual([]);
    await roundTrip();
    until(140);
    const plan=g.previewDefense({...draft(),...answer});
    expect(plan.signability).toMatchObject({totalWPBefore:40,totalWP:50,firstPhaseWP:50,scoreDelta:3,crisisCapWP:null});
    const state=g.workerSnapshot().state;
    state.cash=-10;
    const why=planCity(state,c,'defense',{...draft(),...answer});
    expect(why).toMatchObject({error:'CRISIS_SMALL_ONLY',terms:{canSignNow:false,reason:'CRISIS_WP_CAP',crisisCapWP:40}});
    expect(planCity(state,c,'defense',{...draft(),...answer,optionId:'quote-later'}).terms)
        .toMatchObject({totalWP:40,firstPhaseWP:40,scoreDelta:1,canSignNow:true});
    const cash=g.view.cash;
    city('defend-round',answer);
    const r=view().receipts[0]!;
    expect(r.advanceCents).toBe(0);
    expect(r.own!.parts.at(-1)).toEqual({key:'D',value:3,max:3});
    expect(Object.keys(r.winner!).sort()).toEqual(['orgId','total']);
    expect(g.view.cash).toBe(cash);
    await roundTrip();
    if(actor==='qwen'){
        expect(r.outcome).toBe('not-selected');
        expect(view().contracts).toEqual([]);
        return;
    }
    expect(r.outcome).toBe('selected');
    expect(g.previewContract(draft()).signability).toMatchObject({totalWP:50,scoreDelta:null});
    const length=g.checkpointSnapshot().input.commands.length;
    city('confirm-contract');
    expect(view().receipts.map(r=>[r.outcome,r.advanceCents])).toEqual([['selected',0],['signed',49800]]);
    expect(view().contracts[0]!.phases[0]).toMatchObject({committedWP:50,feeCents:166000,reworkWP:10,
        advanceCents:49800,normalFinalCents:116200,breachPenaltyCents:49800,breachRefundCents:49800});
    expect(g.view.cash).toBeCloseTo(cash+498);
    const checkpoint=g.checkpointSnapshot();
    const prefix=await defaultSaveEncoder.encode({...checkpoint.input,throughCommand:length});
    expect(restore(c,prefix).state.cash).toBe(cash);
    const again=dispatchCommand(checkpoint.state,{type:'city',action:'confirm-contract',
        tenderId:t().tenderId,expectedVersion:t().tenderVersion},c);
    expect(again.error).toBe('OFFER_CLOSED');expect(again.events).toEqual([]);expect(again.state).toBe(checkpoint.state);
    const job=getViewModel(checkpoint.state,c).jobs.find(x=>x.id==='job:'+t().tenderId)!;
    expect(job).toMatchObject({work:50,advance:498});
    expect(job).not.toHaveProperty('cityTerms');
    await roundTrip();
    until(163);
    expect(view().receipts.at(-1)).toMatchObject({outcome:'failed',advanceCents:0});
    expect(view().contracts[0]!.status).toBe('failed');
    await roundTrip();
},20000);
