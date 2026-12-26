import {expect,test} from 'vitest';
import {game,team} from './city-living-fixture.js';

test('E05 · a quiet partial week includes rest, no invented highlights, and no income from weekly bills',()=>{
    const {city,to,send}=game();to(139);
    expect(city().lastWeek).toBeUndefined();
    expect(send({type:'advance'})).toContain('CityWeekRecorded');
    expect(city().lastWeek).toEqual({start:128,end:140,restSlots:48,overtimeSlots:0,contributors:[],directions:[],
        clients:0,onTime:0,cityCents:0,ordinaryCents:0,ordinaryPhases:0,cityPhases:0});
    to(168);expect(city().lastWeek!.restSlots).toBe(112);
    expect(city().weekActivity).toBeUndefined();
});
test('ordinary work and time off support warm shops without inventing a city client',()=>{
    const {city,to,send}=game(0,5);
    for(const [i,m] of team.entries()){
        const job='0-'+i;
        send({type:'accept',job});send({type:'assign',job,team:[m]});
    }
    to(134);send({type:'deliver',job:'0-0'});to(140);
    expect(city().lastWeek).toMatchObject({restSlots:39,ordinaryCents:123670,ordinaryPhases:1,cityCents:0,
        contributors:['bluewhale','qwen'],directions:['warm'],clients:0,onTime:0});
});
test('one verified demo can indicate multiple directions, with one story at most',()=>{
    const {city,to,act,draft}=game();
    act('start-demo',{...draft,style:'technical'});to(140);
    expect(city().lastWeek).toMatchObject({restSlots:46,directions:['tech','open'],contributors:['qwen'],
        story:{slot:130,key:'story-open',actorId:'qwen',tenderId:'city:1:1'}});
    to(168);
    expect(city().lastWeek).not.toHaveProperty('story');
    expect(city().lastWeek!.directions).toEqual([]);
    const other=game(1);
    other.act('start-demo',{...other.draft,tier:'standard'});other.to(140);
    expect(other.city().lastWeek).toMatchObject({directions:['service','creative'],story:{key:'story-creative'}});
});
test('a paid job reconciles to cents and records one evidenced on-time acknowledgement',()=>{
    const {city,submit,to,act,t,answer,send,inventory}=game(0,5);
    inventory(1);submit(false,1000);to(140);
    expect(city().lastWeek!.cityCents).toBe(0);
    answer(1,'reuse-scope');answer(2,'show-proof');act('confirm-contract');
    const job=t().jobId!;
    to(141);send({type:'assign',job,team});to(149);send({type:'deliver',job});
    to(168);
    expect(city().lastWeek).toMatchObject({end:168,cityPhases:1,cityCents:166000,clients:1,onTime:1,
        highlight:{kind:'on-time',slot:149,tenderId:'city:1:1'},
        story:{key:'story-return',slot:149,tenderId:'city:1:1'}});
});
test('an auto-breach reports net loss after the refund and earns no thank-you',()=>{
    const {city,submit,to,act,answer,inventory}=game(0,5);
    inventory(1);submit(false,1000);to(140);answer(1,'reuse-scope');answer(2,'show-proof');act('confirm-contract');
    to(168);
    expect(city().lastWeek).toMatchObject({onTime:0,cityCents:-49800,highlight:{kind:'failed'}});
    expect(city().lastWeek).not.toHaveProperty('story');
});

test('E05 · hearing participants and final refusal replace the earlier provisional selection',()=>{
    const {city,submit,to,act,inventory}=game(0,5);
    inventory(1);submit(false,1000);to(140);
    const attendees={speakerId:'qwen',leadId:'bluewhale'};
    act('defend-round',{...attendees,round:1,optionId:'reuse-scope'});
    act('defend-round',{...attendees,round:2,optionId:'show-proof'});
    act('decline-contract');to(168);
    expect(city().lastWeek).toMatchObject({cityCents:0,clients:0,onTime:0,contributors:['bluewhale','qwen'],
        highlight:{kind:'declined',tenderId:'city:1:1',slot:140}});
});

test('E05 · a new crew on the last phase receives its own weekly thanks',()=>{
    const {s,city,submit,to,act,t,answer,send}=game(3,41,false);
    submit(false,1000);to(140);
    answer(1,'accept-scope');answer(2,'show-proof');answer(3,'trade-buffer');
    act('confirm-contract');
    const job=t().jobId!;
    to(141);send({type:'assign',job,team:[...team].reverse()});
    to(145);send({type:'deliver',job});
    to(170);send({type:'rework',job});to(173);send({type:'deliver',job});
    to(196);send({type:'assign',job,team:[team[0]!]});
    expect(s().resources.find(r=>r.job===job)?.character).toBe('bluewhale');
    to(201);send({type:'rework',job});to(205);send({type:'deliver',job});
    to(224);
    expect(city().lastWeek).toMatchObject({start:196,end:224,cityCents:106240,cityPhases:1,onTime:1,
        contributors:['qwen'],story:{actorId:'qwen',slot:205,key:'story-return'}});
});
