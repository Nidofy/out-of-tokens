import {expect,test} from 'vitest';
import {fixture,worker} from './city-fixture.js';
import {dispatchCommand,reserveOffice,settlement} from './src/index.js';
import {effectiveTerms,incidentalWorkDelta,pricePhase,sign} from './src/city/contract.js';
import {scheduleWork} from './src/city/scheduler.js';
import {applyEffects} from './src/events.js';
import {choose,loadPenalty} from './src/city/rival-policy.js';

function partial(wp:number,price:number){
    const f=fixture(),{s,c,tender:t}=f;
    c.balance={...defaults,rewardScale:.83};
    const job=c.commissions.find(j=>j.id===t.templateId)!;
    t.kind=price===1000?'subcontract':'rescue';
    t.status='offered';
    t.offer={offerUntil:4,terms:{termsVersion:1,orgId:t.orgId,templateId:t.templateId,tenderId:t.id,sourceKind:t.kind,
        sourceId:'source',major:true,pricePermille:price,advancePermille:300,localOnly:false,minTeamSize:1,
        extraWorkSlots:0,evidenceIds:[],riskFlags:[],phases:[{workSlots:8,committedWP:wp,frozenWorkWP:wp,
            extraWork:0,reworkBaseWP:wp,...pricePhase(200000,job.reward*100,wp,4000,price,830)}]}};
    s.cash=-1;
    const j=sign(s,c,t,(s,n)=>{s.cash+=n});
    return {...f,j};
}
import {defaults} from './src/economy.js';

test('A10-W1 · repair is proportional to the assigned work and does not compound rework',()=>{
    const {s,c,j}=partial(400,1000);
    const terms=structuredClone(j.cityTerms),deadline=j.deadline;
    j.team=[worker(),{...worker('kimi'),role:'reviewer'}];
    j.status='working';j.defects=1;
    reserveOffice(s,c);
    const rolls=[1,0];
    scheduleWork(s,c,{quality:()=>rolls.shift()??1,events:[],target:undefined,eventJob:undefined,multiplier:1,tokenRate:1});
    expect(j).toMatchObject({work:4.5,progress:4,status:'working',defects:0,advance:49.8,deadline});
    expect(j.cityTerms).toEqual(terms);
    j.status='review';j.quality=0;
    const result=dispatchCommand(s,{type:'rework',job:j.id},c);
    expect(result.state.jobs.at(-1)!.work).toBe(5.3);
    expect(incidentalWorkDelta({...j,cityTerms:{...j.cityTerms!,phases:[{...terms!.phases[0]!,shareNum:4000}]}},5)).toBe(5);
});
test('A10-W2 · exact rescue money, floor at progress, unchanged rework and penalty',()=>{
    const {s,c,j}=partial(1000,1150);
    expect(j).toMatchObject({advance:143.18,work:10});
    expect(settlement(s,c,j)).toMatchObject({contract:477.25,penalty:124.5,net:-267.68});
    const terms=structuredClone(j.cityTerms);
    applyEffects(s,j,[{kind:'work',value:4}]);expect(j.work).toBe(11);
    j.progress=9.6;
    applyEffects(s,j,[{kind:'work',value:-8}]);expect(j.work).toBe(9.6);
    expect(j.cityTerms).toEqual(terms);
    j.status='review';
    expect(dispatchCommand(s,{type:'rework',job:j.id},c).state.jobs.at(-1)!.work).toBe(11.6);
    j.quality=60;
    expect(settlement(s,c,j).net).toBe(334.07);
    j.cityTerms!.phases[0]!.feeCents++;
    expect(()=>effectiveTerms(j,0,c)).toThrow('INVALID_CONTRACT');
});
test('A10 · exact one-round fee and unreduced source price with a different target template',()=>{
    expect(pricePhase(7,9,1000,4000,1150,830)).toMatchObject({feeCents:2,penaltyBaseCents:1});
    expect(pricePhase(200000,50000,1000,4000,1150,830)).toMatchObject({feeCents:47725,factorNum:23,factorDen:20});
    expect(()=>pricePhase(10,10,1001,1000,900,830)).toThrow();
});
test('E02 · production weights use unsigned prefix draws and the unrounded overload test',()=>{
    const choices=[{weight:676},{weight:256},{weight:0}];
    expect([675,676].map(n=>choose(choices,()=>Math.ceil(n*2**32/932)).weight)).toEqual([676,256]);
    expect(choose([choices[0]!],()=>{throw Error('unnecessary draw')})).toBe(choices[0]);
    expect([99000,100000,101000,101490,101500,115000,130000,130001,131000].map(n=>loadPenalty(n,100000)))
        .toEqual([0,0,0,0,1,5,10,null,null]);
});
