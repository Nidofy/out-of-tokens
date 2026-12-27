import {readFileSync} from 'node:fs';
import {test,expect} from 'vitest';
import {GameSession,defaultSaveEncoder} from 'oot-platform';
import {suggestAssignmentsFromSnapshot} from 'oot-platform/worker';
import {loadCityCandidate} from 'oot-content';
import {convertLegacyNode,hash,restore} from 'oot-persistence';
import {restoreBrowser} from 'oot-persistence/browser';
import {activityEffects,dispatchCommand,getViewModel,planCity} from 'oot-core';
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
    expect(coverageFor(c).city['respond-lead']).toBe('lead');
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
        expect(x.orgs.filter(o=>o.role==='rival').map(o=>[o.orgId,o.publicLoad])).toEqual([
            ['boutique','light'],['budget','busy']
        ]);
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
    expect(t().investment).toMatchObject({evidence:'verified',offlineRun:true});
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
    expect(t().hearing).toMatchObject({round:2,maxRounds:2,promptId:'proof-offline',delta:3});
    await roundTrip();
    expect(t().hearing!.options).toEqual(['show-proof','retest','state-limits','written']);
    expect(g.previewDefense({...draft(),round:2,optionId:'show-proof',speakerId:'qwen'}))
        .toMatchObject({legal:true,signability:{totalWP:50,scoreDelta:2},costs:[]});
    expect(view().receipts).toEqual([]);
    city('defend-round',{round:2,optionId:'written'});
    const r=view().receipts[0]!;
    expect(r.advanceCents).toBe(0);
    expect(r.own!.parts.at(-1)).toEqual({key:'D',value:3,max:5});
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
    expect(view().contracts[0]!.phases[0]).not.toHaveProperty('collectedCents');
    expect(view().contracts[0]!.phases[0]).toMatchObject({status:'accepted',committedWP:50,feeCents:166000,reworkWP:10,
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
    expect(view().contracts[0]!.phases[0]!.status).toBe('failed');
    await roundTrip();
},20000);


test('T4 · tech-dd only discloses the archived findings while valid and never shares arrays',async()=>{
    const {g,view,t,city,until}=await setup();
    until(128);
    city('scout',scout);
    expect(view().reports).toEqual([]);
    until(129);
    const report={id:'city:1:1:tech-dd',orgId:'book-house',tenderId:'city:1:1',kind:'tech-dd',sourceActorId:'qwen',
        evidenceId:'dedup',tags:['technical'],constraints:['local-only','max-1100'],riskKeys:['book-offline.risk'],
        observedAtSlot:129,expiresAtSlot:133,confidencePermille:600,expired:false,ranges:[]};
    const row=view().reports[0]!;
    expect(row).toStrictEqual(report);
    const before=hash(g.checkpointSnapshot());
    for(const key of ['tags','constraints','riskKeys'] as const)(row[key] as string[]).push('tamper');
    expect(view().reports).toStrictEqual([report]);
    expect(hash(g.checkpointSnapshot())).toBe(before);
    until(133);
    expect(t().status).toBe('open');
    const expired=view().reports[0]!;
    expect(expired).toMatchObject({expired:true,ranges:[],evidenceId:'dedup',
        constraints:['local-only','max-1100'],riskKeys:['book-offline.risk']});
    expect(expired).not.toHaveProperty('tags');
    until(138);
    const archived=view().reports[0]!;
    expect(archived).toMatchObject({expired:true,ranges:[]});
    for(const key of ['tags','constraints','riskKeys','evidenceId'])expect(archived).not.toHaveProperty(key);
});
test('T4 · public brief and weighted contributions retain the original total and defense bonus',async()=>{
    const {t,city,view,until}=await setup();
    expect(t().deliverableKey).toBe('book-offline.brief');
    until(128);city('scout',scout);
    until(129);city('start-demo',team('qwen'));
    until(134);city('submit-bid',{pricePermille:1000});
    until(140);city('defend-round',answer);
    expect(t().hearing).toMatchObject({round:2,maxRounds:2,promptId:'proof-offline',delta:3});
    expect(view().receipts).toEqual([]);
    city('defend-round',{round:2,optionId:'written'});
    const r=view().receipts[0]!;
    expect(r.own).toEqual({total:78,parts:[
        {key:'Q',value:20.3,max:35},{key:'F',value:22.5,max:25},{key:'P',value:15,max:15},
        {key:'T',value:7.5,max:15},{key:'C',value:10,max:10},{key:'D',value:3,max:5}]});
    expect(r.actionableKeys).toEqual(['improve-Q','improve-T','improve-F','improve-D']);
});
test('T4 · partial demo drafts suggest missing choices without spending or submitting',async()=>{
    const {g,city,draft,until}=await setup();
    until(128);
    const before=hash(g.checkpointSnapshot()),input={...draft(),style:'technical',pricePermille:1000} as const;
    const plan=g.previewDemoBid(input);
    expect(plan).toMatchObject({legal:false,publicRange:[800,1100],error:'DEMO_INCOMPLETE',costs:[]});
    expect(plan.alternatives.map(x=>x.reason)).toEqual(['choose-tier','choose-team']);
    expect(g.previewDemoBid({...input,expectedVersion:0}).error).toBe('STALE_TENDER');
    expect(g.previewDemoBid({...input,team:[]}).error).toBe('INVALID_CITY_COMMAND');
    expect(g.previewDemoBid({...input,pricePermille:1200}).error).toBe('BUDGET_CAP');
    expect(hash(g.checkpointSnapshot())).toBe(before);
    city('start-demo',team('qwen'));
    until(134);
    expect(g.previewDemoBid(draft())).toMatchObject({legal:false,error:'PRICE_REQUIRED',publicRange:[800,1100]});
});

test('R30-T4 · available proof and phase budget are explicit, full answers carry no improvement hint',async()=>{
    const {t,city,view,until}=await setup();
    until(128);city('scout',{...scout,focus:'coffee-chat'});
    until(129);
    expect(view().reports[0]!.ranges[0]).toMatchObject({key:'budget',perPhase:true,unit:'cents'});
    city('start-demo',team('qwen'));
    until(134);city('submit-bid',{pricePermille:1000});
    until(140);city('defend-round',answer);
    expect(t().investment?.offlineRun).toBe(true);
    city('defend-round',{round:2,optionId:'show-proof',speakerId:'qwen'});
    const receipt=view().receipts[0]!;
    expect(receipt.own!.parts.at(-1)).toEqual({key:'D',value:5,max:5});
    expect(receipt.actionableKeys).not.toContain('improve-D');
});

test('B20 · last demo roster requires a completed demo and does not alias saved state',async()=>{
    const {g,view,city,until,roundTrip}=await setup();
    until(128);
    expect(view().previousDemoTeam).toBeUndefined();
    city('start-demo',team('qwen'));
    expect(view().previousDemoTeam).toBeUndefined();
    until(134);
    const v=view().previousDemoTeam!;
    expect(v).toEqual(team('qwen').team);
    Reflect.set(v[0]!,'mode','cloud');Reflect.set(v[0]!,'character','someone');
    expect(view().previousDemoTeam).toEqual(team('qwen').team);
    await roundTrip();
    expect(g.getCityView()!.previousDemoTeam).toEqual(team('qwen').team);
});

test.each([
    ['success',141100,190900,24900],
    ['breach',-99600,-49800,undefined]
] as const)('phase receipt matches actual ledger entries after %s, excluding expenses',async(name,settled,collected,adjustment)=>{
    const g=new GameSession(c,41);
    await g.importSave(readFileSync(new URL('../../harness/m6/scenarios/metro/'+name+'.json',import.meta.url),'utf8'));
    const contract=g.getCityView()!.contracts.find(x=>x.tenderId==='city:1:1')!;
    const phase=contract.phases[0]!;
    const ledger=g.workerSnapshot().state.ledger;
    const payments=ledger.filter(x=>['advance','delivery','breach'].some(reason=>x.reason===reason+':'+contract.jobId));
    expect(payments).toHaveLength(2);
    expect(phase.settledCents).toBe(settled);
    expect(phase.collectedCents).toBe(collected);
    expect(phase.collectedCents).toBe(payments.reduce((sum,x)=>sum+Math.round(100*x.amount),0));
    expect(phase.adjustmentCents).toBe(adjustment);
});

test('0.17.1 · localOnly city suggestions skip cloud teams and activityEffects clarify checks VERSION_MISMATCH',async()=>{
    const g=new GameSession(c,41);
    await g.importSave(readFileSync(new URL('../../harness/m6/scenarios/metro/success.json',import.meta.url),'utf8'));
    const snap=g.workerSnapshot();
    const state=snap.state;
    const cityJob=state.jobs.find(j=>j.cityTerms?.localOnly)!;
    cityJob.status='accepted';cityJob.phase=0;cityJob.progress=0;cityJob.team=[];
    for(const a of state.actors)a.busyUntil=0;
    const res=suggestAssignmentsFromSnapshot(c,snap,cityJob.id,{draftKey:'local-only-check',team:[]});
    expect(res.suggestions.length).toBeGreaterThan(0);
    expect(res.evaluated).toBeLessThan(256);
    for(const s of res.suggestions){
        expect(s.team.every(m=>m.mode==='local')).toBe(true);
    }
    const staleContent={...c,version:'wrong-content'};
    expect(activityEffects(state,staleContent,{type:'clarify',job:state.jobs[0]!.id,character:state.actors[0]!.id}).error)
        .toBe('VERSION_MISMATCH');
});
