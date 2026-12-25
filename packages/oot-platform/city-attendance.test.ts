import {expect,test} from 'vitest';
import {advanceSlot, createInitialState, dispatchCommand, previewPeriod} from 'oot-core';
import type {CityState,Content} from 'oot-core';
import {ExperienceProjection, projectCity, rebuildExperience} from './src/experience-projection.js';
import {suggestAssignmentsFromSnapshot} from './src/suggestions.js';

const skills={code:6,write:6,reason:6,create:6,media:6,recall:6};
const c:Content={
    version:'r11-attendance',events:[],
    versions:['a','b'].map(id=>({id,name:id,character:id,skills,context:8,rhythm:[1,1,1,1],
        speed:1,stability:8,modes:['cloud'],price:2})),
    commissions:[{id:'t',title:'t',description:'',workload:10,delivery:'oneshot',workSlots:6,
        weights:{...skills,code:1,write:0,reason:0,create:0,media:0,recall:0},reward:100,clarity:100}],
    campaign:{initial:['a','b'],recruits:[],software:[],maxHardware:1},
};
function initial(){
    const s=createInitialState(c,41);
    s.absoluteSlot=1;
    s.actors[0]!.busyUntil=2;
    s.actors[0]!.energy=40;
    s.actors[1]!.energy=40;
    const stream=()=>({cursor:1,draws:0});
    const city:CityState={
        schemaVersion:1,unlockedAtSlot:0,lastResolvedSlot:1,nextSerial:2,
        market:{week:0,currentTrend:[],nextTrend:[],scheduledOpportunities:[],publicOutcomes:[],posted:0,hearings:0},
        organizations:{},rivals:{},deployments:{},intelligence:{},assets:{},history:[],
        achievements:{legacyWin:false,majorDelivered:false},
        rng:{market:stream(),rival:stream(),client:stream(),intel:stream(),defense:stream(),demo:stream()},
        attendance:{a:{owner:'defense:x',position:0,energyBefore:45,energyAfter:40,until:2}},
        tenders:{t:{id:'t',orgId:'org',templateId:'t',kind:'public',major:false,postedAt:0,closeSlot:12,
            status:'building',version:0,publicTags:[],phaseWP:[1000],hardLines:[],sealedRivals:[],
            preferences:{primary:'',secondary:'',idealPricePermille:1000},
            demo:{id:'demo:t',style:'technical',tier:'standard',team:[{character:'b',role:'worker',mode:'cloud'}],
                targetWP:800,progress:0,weighted:0,defects:0,quality:0,evidenceIds:[],referenceSlot:-1,
                referenceContributors:[],normalizedRefWP:0,contributors:[],actorSlots:0}}},
    };
    s.campaign!.city=city;
    return s;
}

test.each([0,50])('A06 preview, resolve, learning and replay use pre-slot attendance, quota %i',quota=>{
    const s=initial();
    s.quota=quota;
    const p=previewPeriod(s,c), result=advanceSlot(s,c);
    const projection=new ExperienceProjection(),cmd={type:'advance'} as const;
    expect(result.error).toBeNull();
    projection.observe(s,result,cmd,c);
    expect(p.resting.map(x=>x.actorId)).toEqual(quota?[]:['b']);
    expect(result.state.actors.map(a=>a.energy)).toEqual(quota?[40,25]:[40,55]);
    expect(result.state.resources.map(x=>x.character)).toEqual(quota?['b']:[]);
    expect(projection.view(result.state).learning.find(x=>x.node==='rest')!.observed).toBe(!quota);
    expect(rebuildExperience(c,s.seed,[cmd],s).view(result.state)).toEqual(projection.view(result.state));
    expect(previewPeriod(result.state,c).resting.map(x=>x.actorId)).toEqual(['a','b']);
});
test('A06 team suggestions do not reassign a demo owner or a live representative',()=>{
    const s=initial(),before=structuredClone(s);
    const options=suggestAssignmentsFromSnapshot(c,{contract:1,contentVersion:c.version,revision:0,
        lineageId:'fixture',seed:s.seed,state:s},s.jobs[0]!.id,{draftKey:'k',team:[]});
    expect(options.suggestions).toEqual([]);
    expect(options.evaluated).toBe(0);
    expect(s).toEqual(before);
});

test('A07 suggestions and forecast price the actual shortfall after earlier work',()=>{
    const s=initial();
    s.quota=10;
    s.actors[0]!.busyUntil=0;
    s.campaign!.city!.attendance={};
    s.campaign!.city!.tenders={};
    const first=s.jobs[0]!,second=s.jobs[1]!;
    Object.assign(first,{status:'working',team:[{character:'a',role:'worker',mode:'cloud'}],work:2});
    second.status='accepted';
    const options=suggestAssignmentsFromSnapshot(c,{contract:1,contentVersion:c.version,revision:0,
        lineageId:'fixture',seed:s.seed,state:s},second.id,{draftKey:'k',team:[]});
    const suggestion=options.suggestions[0]!;
    expect(suggestion.forecast.stops).toMatchObject([{job:second.id,character:'b',shortage:4.2}]);
    const cash=suggestion.costs.find(f=>f.reason==='immediate-quota-cash')!.amount;
    // 4.2 T requires 5 whole T at 0.5 each. Replay both sides of that boundary.
    expect(cash).toBe(2.5);
    const assigned=dispatchCommand(s,{type:'assign',job:second.id,team:suggestion.team},c);
    expect(assigned.error).toBeNull();
    for(const amount of [4,5]){
        const buy=dispatchCommand(assigned.state,{type:'buy',amount},c);
        expect(buy.error).toBeNull();
        if(amount===5)expect(s.cash-buy.state.cash).toBe(cash);
        const r=advanceSlot(buy.state,c);
        expect(r.error).toBeNull();
        expect(r.state.resources.some(row=>row.job===second.id)).toBe(amount===5);
    }
    expect(s.quota).toBe(10);
});


test('T4 · reports and active trips use ID order independently of map insertion order',()=>{
    const s=initial(),content=structuredClone(c),city=s.campaign!.city!;
    // Empty catalog isolates the two indexes from tender and scoring fixtures.
    city.tenders={};
    Object.assign(content.campaign!,{city:{organizations:[],rules:{}}});
    for(const id of ['z','a']){
        const base={id,tenderId:id};
        city.deployments[id]={...base,actor:'a',focus:'tech-dd',startedAt:1,until:2,status:'active'};
        city.intelligence[id]={...base,orgId:'x',kind:'tech-dd',sourceActorId:'a',evidenceId:'e',
            observedAtSlot:1,expiresAtSlot:4,confidencePermille:600,payload:{tags:[],constraints:[],riskKeys:[]}};
    }
    const v=projectCity(s,content,{contract:1,lineageId:'test',revision:0,contentVersion:content.version})!;
    expect(v.deployments.map(x=>x.id)).toEqual(['a','z']);
    expect(v.reports.map(x=>x.id)).toEqual(['a','z']);
    expect(Object.keys(city.intelligence)).toEqual(['z','a']);
});
