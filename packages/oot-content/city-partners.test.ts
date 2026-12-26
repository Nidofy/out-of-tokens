import {expect,test} from 'vitest';
import {getViewModel,planCity} from 'oot-core';
import {game,team} from './city-living-fixture.js';

const duo='bluewhale-qwen';
const both={speakerId:'qwen',leadId:'bluewhale'};
function setup(tier='deep',unlocked=true){
    const run=game(0,5),{s,t,act,to}=run;
    if(unlocked)s().campaign!.duos=[duo];
    act('start-demo',{tier,style:'technical',team:[team[1]!,team[0]!]});
    to(137);act('submit-bid',{pricePermille:1000});
    to(140);
    expect(t().defense?.delta).toBe(0);
    return run;
}

test('E05 · only two actual contributors can explain their joint proof, once, capped at six',()=>{
    const {s,t,c,act,key,city}=setup();
    const d=t().demo!,a=s().actors.map(a=>a.energy),initial=structuredClone(s());
    expect(d.partners).toMatchObject({id:duo,key:'duo-retrieval',actors:[
        {actorId:'bluewhale',version:'bluewhale.v3'},{actorId:'qwen',version:'qwen.2.5'}]});
    const first={round:1,optionId:'accept-scope',...both};
    const expected={round:1,key:'duo-retrieval',actorId:'bluewhale',version:'bluewhale.v3'};
    for(let i=0;i<2;i++)expect(planCity(s(),c,'defense',{...key(),...first}).terms)
        .toMatchObject({duo:expected,scoreDelta:4,totalWP:50});
    expect(s()).toEqual(initial);
    expect(act('defend-round',first)).toContain('PartnerEvidence');
    expect(t().defense!.duoReply).toEqual({...expected,slot:140});
    expect(s().actors.map(x=>x.energy)).toEqual(a.map((n,i)=>n-(i<2?5:0)));
    const proof={round:2,optionId:'show-proof',...both};
    expect(planCity(s(),c,'defense',{...key(),...proof}).terms).not.toHaveProperty('duo');
    act('defend-round',proof);
    expect(t().scoreReceipt!.scores.player![5]).toBe(6);
    expect(t().defense!.attendeeSlots).toBe(2);
    expect(city().history.filter(e=>e.kind==='PartnerEvidence')).toHaveLength(1);
    expect(t().demo).toEqual(d);
    expect(s().campaign!.relations).toEqual(initial.campaign!.relations);
    expect(s().campaign!.duos).toEqual([duo]);
    expect(getViewModel(s(),c).living?.duos.find(x=>x.id===duo)?.sharedDeliveries).toBe(0);
});
test.each([['concept',true],['deep',false]] as const)('E05 · no shortcut on %s, unlocked %s',(tier,unlocked)=>{
    const {t,act,s}=setup(tier,unlocked);
    expect(t().demo!.contributors).toHaveLength(unlocked?1:2);
    expect(t().demo).not.toHaveProperty('partners');
    s().campaign!.duos=[duo];
    act('defend-round',{...both,round:1,optionId:'accept-scope'});
    expect(t().defense?.delta).toBe(3);
    expect(t().defense).not.toHaveProperty('duoReply');
});
test('E05 · one presenter, unrelated partner, and free written response never summon a duo',()=>{
    for(const ids of [{speakerId:'qwen'},{speakerId:'qwen',leadId:'llama'}]){
        const {act,t}=setup();
        act('defend-round',{...ids,round:1,optionId:'accept-scope'});
        expect(t().defense?.delta).toBe(3);
        act('defend-round',{round:2,optionId:'written'});
        expect(t().defense).not.toHaveProperty('duoReply');
    }
});
