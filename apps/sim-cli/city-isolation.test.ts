import { expect, test } from 'vitest';
import { createInitialState, dispatchCommand, getViewModel } from 'oot-core';
import type { CityState, ContractTerms } from 'oot-core';
import { loadFullContent } from 'oot-content';
import { GameSession } from 'oot-platform';
import { hash } from 'oot-persistence';

const hidden='__private_sentinel__';
const c=loadFullContent();
const terms:ContractTerms={
    termsVersion:1, tenderId:'city:1:0', orgId:'book', templateId:c.commissions[0]!.id,
    sourceKind:'public', major:false, pricePermille:1000, advancePermille:300, extraWorkSlots:0,
    localOnly:true, minTeamSize:1, evidenceIds:['proof'], riskFlags:[hidden],
    phases:[{workSlots:8, frozenWorkWP:4000, extraWork:0, committedWP:4000, reworkBaseWP:4000,
        penaltyBaseCents:166000, feeCents:166000, factorNum:1, factorDen:1, shareNum:4000, shareDen:4000}],
};
function nested() {
    const s=createInitialState(c,41);
    const p=s.campaign!;
    p.chapter=3;
    const rng=Object.fromEntries(['market','rival','client','intel','defense','demo'].map((k,i)=>[k,{cursor:i+1,draws:0}])) as CityState['rng'];
    p.city={
        schemaVersion:1, unlockedAtSlot:0, lastResolvedSlot:0, nextSerial:1, rng,
        market:{week:0,currentTrend:[],nextTrend:[],scheduledOpportunities:[],publicOutcomes:[],posted:0,hearings:0},
        organizations:{book:{orgId:'book',trust:50,maturity:0,priceSensitivity:0,
            pressures:{scope:1,deadline:0,budget:0,compliance:0},familiarityByActor:{qwen:1},
            recentOutcomes:[],nextInviteSlot:28}},
        rivals:{},deployments:{}, intelligence:{}, assets:{},achievements:{legacyWin:false,majorDelivered:false},
        history:[],tenders:{'city:1:0':{
            id:'city:1:0',orgId:'book',kind:'public',templateId:terms.templateId,major:false,postedAt:0,
            closeSlot:12,status:'open',version:0,publicTags:[],phaseWP:[4000],hardLines:[],
            preferences:{primary:hidden,secondary:'test',idealPricePermille:999}, sealedRivals:[],
        }},
    };
    p.fallback={anchor:0,windowHadNatural:false,offer:{id:'fallback:0:0',templateId:hidden,
        issuedAt:0,offerUntil:28,status:'open'}};
    const job=s.jobs[0]!;
    job.cityTerms=structuredClone(terms);
    s.resources.push({slot:0,job:job.id,character:'qwen',mode:'local',units:1,quota:0,purchased:0,electricity:1});
    s.eventHistory.push({slot:0,card:'old',job:job.id});
    return s;
}

function references(x:unknown, set=new Set<object>()) {
    if(x && typeof x==='object' && !set.has(x)){
        set.add(x);
        for(const v of Object.values(x)) references(v,set);
    }
    return set;
}
function disjoint(source:unknown,copy:unknown) {
    const original=references(source);
    for(const obj of references(copy)) if(original.has(obj)) throw Error('shared object: '+JSON.stringify(obj).slice(0,80));
}
function publicOnly(x:unknown) {
    expect(JSON.stringify(x)).not.toContain(hidden);
    for(const obj of references(x)) {
        for(const key of Object.keys(obj)) if(/^(city|fallback|cityTerms|windowHadNatural|cursor|draws|pressure|pressures|sealedRivals|riskFlags|penaltyBaseCents|frozenWorkWP|extraWork|reworkBaseWP|cashCents|scoreReceipt|factorNum|factorDen|shareNum|shareDen)$|Rng$|^idealPrice|^preference/.test(key)) throw Error('private '+key);
    }
}

test('A09 campaign, catalog and jobs expose only public data, even with private configuration',()=>{
    const content=structuredClone(c), s=nested();
    Object.assign(content.campaign!,{city:{organizations:[{id:hidden}]},privateConfig:hidden});
    Object.assign(s.campaign!,{privateConfig:hidden});
    Object.assign(s.jobs[0]!,{privateConfig:hidden});
    const before=hash(s), first=getViewModel(s,content);
    publicOnly(first);
    expect(first.fallbackOffer).toBeNull();
    expect(first.nextFallbackCheckSlot).toBeNull();
    disjoint([s,content],first);
    s.campaign!.city!.tenders['city:1:0']!.preferences.idealPricePermille=777;
    expect(getViewModel(s,content)).toEqual(first);
    expect(hash(s)).not.toBe(before);
});

test('A09 mutable public arrays cannot change the next view or source content',()=>{
    const s=createInitialState(c,1), content=structuredClone(c);
    content.campaign!.openingJobs=['opening']; content.campaign!.starterJobs=['starter'];
    const view=getViewModel(s,content), expected=structuredClone(view);
    expect(view.campaign).not.toHaveProperty('clarifyRng');
    disjoint([s,content],view);
    view.catalog!.openingJobs!.push('changed');
    view.catalog!.starterJobs![0]='changed';
    view.campaign!.completed.push(3);
    view.catalog!.living!.duos[0]!.actors[0]='changed';
    expect(getViewModel(s,content)).toEqual(expected);
});

test('A04 detached successful command including nested terms, history, fallback and six streams',()=>{
    const s=nested(), before=hash(s);
    const result=dispatchCommand(s,{type:'loan',amount:1},c);
    expect(result.error).toBeNull();
    const next=result.state;
    expect(next.campaign!.city).toEqual(s.campaign!.city);
    expect(next.campaign!.fallback).toEqual(s.campaign!.fallback);
    expect(next.jobs[0]!.cityTerms).toEqual(s.jobs[0]!.cityTerms);
    disjoint(s,next);
    next.resources[0]!.units++;
    next.eventHistory[0]!.slot++;
    next.jobs[0]!.cityTerms!.phases[0]!.feeCents++;
    next.campaign!.fallback!.offer!.status='expired';
    next.campaign!.city!.rng.rival.draws++;
    next.campaign!.city!.tenders['city:1:0']!.hardLines.push('changed');
    expect(hash(s)).toBe(before);
    for(const obj of references(s)) Object.freeze(obj);
    const fail=dispatchCommand(s,{type:'city',action:'confirm-contract',tenderId:'city:1:0',expectedVersion:0},c);
    expect(fail.error).toBe('CITY_LOCKED');
    expect(fail.state).toBe(s);
    expect(fail.events).toEqual([]);
    expect(hash(s)).toBe(before);
});

test('A09 closed previews, activity, failed sends and trusted saves stay independent',async()=>{
    const session=new GameSession(c,41);
    session.send({type:'advance'});
    const original=session.checkpointSnapshot(), save=await session.exportSave();
    const experience=session.getExperienceView(), view=session.view;
    expect(session.cityContract).toBe(1);
    expect(session.getCityView()).toBeNull();
    const identity={contract:1,contentVersion:c.version,revision:1,lineageId:session.lineageId,cityContract:1};
    for(let i=0;i<100;i++){
        const draft={tenderId:'t'+i,expectedVersion:i,draftKey:'draft'+i};
        const cmd={type:'city',action:'confirm-contract',tenderId:draft.tenderId,expectedVersion:i} as const;
        const previews=[
            session.previewContract(draft),
            session.previewDefense({...draft,round:1,optionId:'written'}),
            session.previewDemoBid({...draft,style:'local'}),
            session.previewIntelAction({...draft,actorId:'qwen',focus:'tech-dd'}),
        ];
        for(const preview of previews){
            expect(preview).toEqual({...identity,tenderId:draft.tenderId,tenderVersion:i,draftKey:draft.draftKey,
                legal:false,error:'CITY_LOCKED',costs:[],constraints:[],alternatives:[]});
            Reflect.set(preview.costs,0,hidden);
        }
        expect(session.previewActivity(cmd).error).toBe('CITY_LOCKED');
        expect(session.send(cmd)).toEqual({error:'CITY_LOCKED',events:[]});
    }
    publicOnly([experience,view,session.previewNextPeriod()]);
    expect(session.checkpointSnapshot()).toEqual(original);
    expect(session.getExperienceView()).toEqual(experience);
    expect(session.view).toEqual(view);
    expect(await session.exportSave()).toBe(save);
    expect(original.state.campaign).toHaveProperty('clarifyRng');
    const other=new GameSession(c);
    await other.importSave(save);
    expect(other.workerSnapshot().state).toEqual(original.state);
});

test('A04 late workstation failure discards charges and preserves all nested state',()=>{
    const s=nested();
    const actor=s.actors[0]!, job=s.jobs[0]!;
    job.team=[{character:actor.id,role:'worker',mode:'cloud'}];
    job.status='accepted';
    for(const item of s.campaign!.office!.items) item.slot=null;
    const before=hash(s);
    for(const command of [{type:'buy',amount:2},{type:'loan',amount:1}]) {
        const result=dispatchCommand(s,command,c);
        expect(result.error).toBe('NO_WORKSTATION');
        expect(result.state).toBe(s);
        expect(result.events).toEqual([]);
        expect(hash(s)).toBe(before);
    }
});

test('A09 hidden data is independent of copy, draft fields and preview ordering',()=>{
    const localized=structuredClone(c);
    localized.commissions[0]!.title='Localized text';
    Object.assign(localized.campaign!,{city:{organizations:[{id:hidden}]}});
    const a=new GameSession(c,41), b=new GameSession(localized,41);
    const draft={tenderId:'t',expectedVersion:0,draftKey:'k',preferences:hidden,language:'en'};
    const x=a.previewDemoBid({...draft,style:'technical'});
    const y=b.previewDemoBid({...{...draft,language:'zh'},style:'experience'});
    const before=a.workerSnapshot(), original=a.view;
    for(const probe of [a,b]){
        const p=probe.previewContract(draft);
        expect(p).not.toHaveProperty('preferences');
        publicOnly([probe.view,probe.getExperienceView(),p]);
        const bad=Object.defineProperty({type:'city',action:'decline-contract',tenderId:'t',expectedVersion:0} as const,hidden,{value:0});
        expect(probe.send(bad)).toEqual({events:[],error:'INVALID_CITY_COMMAND'});
        expect(probe.checkpointSnapshot().input.commands).toEqual([]);
    }
    expect({...x,lineageId:b.lineageId}).toEqual(y);
    expect(a.workerSnapshot()).toEqual(before);
    expect(a.view).toEqual(original);
    expect(a.send({type:'advance'})).toEqual(b.send({type:'advance'}));
    expect(a.workerSnapshot().state).toEqual(b.workerSnapshot().state);
});

test('A09 invalid draft identities fail all four closed previews without side effects',()=>{
    const session=new GameSession(c,41), before=session.checkpointSnapshot();
    const valid={tenderId:'t',draftKey:'k',expectedVersion:0};
    const invalid=[{tenderId:''},{tenderId:'　'},{draftKey:''},{draftKey:' '},
        ...[-1,0.5,NaN,Infinity,Number.MAX_SAFE_INTEGER+1].map(expectedVersion=>({expectedVersion}))];
    for(const fields of invalid){
        const d={...valid,...fields};
        for(const preview of [session.previewContract(d),session.previewDefense({...d,round:1,optionId:'written'}),
            session.previewDemoBid({...d,style:'local'}),session.previewIntelAction({...d,actorId:'qwen',focus:'tech-dd'})]){
            expect(preview).toMatchObject({error:'INVALID_CITY_COMMAND',legal:false,tenderId:d.tenderId,
                draftKey:d.draftKey,tenderVersion:'expectedVersion' in fields ? -1 : 0,costs:[],constraints:[],alternatives:[]});
        }
    }
    const input=Object.assign(Object.create({speakerId:'x',leadId:'x'}) as object,
        {type:'city',action:'defend-round',expectedVersion:0,tenderId:'t',round:1,optionId:'written'} as const);
    expect(session.send(input)).toEqual({events:[],error:'CITY_LOCKED'});
    expect(session.checkpointSnapshot()).toEqual(before);
});

test('A09 raw phase accounting and rival cash are rejected even under a public container',()=>{
    for(const key of ['penaltyBaseCents','frozenWorkWP','extraWork','reworkBaseWP','cashCents']){
        expect(()=>publicOnly({summary:[{[key]:0}]})).toThrow('private '+key);
    }
});
