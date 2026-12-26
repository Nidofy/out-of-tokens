import {expect,test} from 'vitest';
import {createInitialState,dispatchCommand,enterCity,currentLead,planCity} from 'oot-core';
import {GameSession} from 'oot-platform';
import {loadLivingCityContent,loadNegotiationContent} from 'oot-content';

function setup(){
    const c=loadLivingCityContent();
    c.events=[];
    let s=createInitialState(c,41);
    s.absoluteSlot=128;s.campaign!.chapter=2;s.cash=60000;s.debtPaid=true;
    enterCity(s,c,[]);
    const city=()=>s.campaign!.city!,actor=()=>s.actors.find(a=>a.id==='qwen')!;
    const send=(cmd:unknown,error?:string)=>{
        const old=s,copy=structuredClone(s),r=dispatchCommand(s,cmd,c);
        expect(r.error,JSON.stringify(cmd)).toBe(error??null);
        expect(old).toEqual(copy);
        if(error){expect(r.state).toBe(old);expect(r.events).toEqual([])}
        s=r.state;return r.events.map(e=>e.type);
    };
    const to=(u:number)=>{while(s.absoluteSlot<u)send({type:'advance'})};
    return {c,s:()=>s,city,actor,send,to};
}
const reply=(choice:'keep'|'inspect'|'rest',expectedVersion=1)=>({type:'city',action:'respond-lead',leadId:'lead:city:1:1',choice,expectedVersion} as const);
test.each(['inspect','keep','rest'] as const)('E05 · %s never schedules, pays, advances or consumes a random draw',choice=>{
    const {s,city,to,send,c}=setup();
    to(129);expect(city().lead).toBeUndefined();
    expect(send({type:'advance'})).toContain('LeadShared');
    expect(city().lead).toMatchObject({status:'new',id:'lead:city:1:1',actorVersion:'qwen.2.5',postedAt:130,expiresAt:140});
    const before=structuredClone(s());
    send({...reply(choice),leadId:'__proto__'},'UNKNOWN_LEAD');
    send(reply(choice,0),'STALE_LEAD');
    send(reply(choice));
    expect(city().lead!.status).toBe(({inspect:'inspected',rest:'rested',keep:'kept'})[choice]);
    const after=structuredClone(s());
    before.campaign!.city!.lead=after.campaign!.city!.lead!;
    before.campaign!.city!.history=after.campaign!.city!.history;
    expect(after).toEqual(before);
    send(reply(choice),'STALE_LEAD');
    send(reply(choice,2),'LEAD_CLOSED');
    const t=city().tenders['city:1:1']!;
    expect(planCity(s(),c,'intel',{tenderId:t.id,expectedVersion:t.version,focus:'tech-dd',actorId:'qwen'}).error).toBe('NOT_WORK_SLOT');
    to(132);expect(Object.keys(city().deployments)).toHaveLength(0);
    send({type:'city',action:'scout',tenderId:t.id,expectedVersion:t.version,focus:'tech-dd',actorId:'qwen'});
    expect(Object.keys(city().deployments)).toHaveLength(1);
});
test('E05 · busy and exhausted evenings skip, then at most one notification per opportunity and per week',()=>{
    const {city,actor,send,to}=setup();
    actor().busyUntil=131;to(130);expect(city().lead).toBeUndefined();
    to(134);expect(city().lead?.postedAt).toBe(134);
    to(140);send(reply('inspect'),'LEAD_CLOSED');
    expect(city().history.filter(e=>e.kind==='LeadShared')).toHaveLength(1);
});
test('E05 · no message when depleted or too late to work before closing',()=>{
    const {city,actor,send,to}=setup();
    for(const u of [129,133]){
        to(u);actor().energy=0;send({type:'advance'});
        expect(actor().energy).toBe(15);
        expect(city().lead).toBeUndefined();
    }
    actor().energy=90;to(138);
    expect(city().lead).toBeUndefined();
});
test('E05 · ignoring the message and resting are identical for recovery, cash, market and streams',()=>{
    const a=setup(),b=setup();
    a.to(130);b.to(130);b.send(reply('rest'));a.to(142);b.to(142);
    const left=structuredClone(a.s()),right=structuredClone(b.s());
    for(const s of [left,right]){
        delete s.campaign!.city!.lead;
        s.campaign!.city!.history=s.campaign!.city!.history.filter(e=>e.kind!=='LeadRested');
    }
    expect(left).toEqual(right);
    const disabled=loadNegotiationContent();
    expect(dispatchCommand(createInitialState(disabled,41),reply('keep'),disabled).error).toBe('CITY_LOCKED');
});
test('E05 · disabled lead does not affect a new office',()=>{
    const game=new GameSession(loadLivingCityContent());
    expect(game.getCityView()).toBeNull();
    expect(game.send(reply('keep')).error).toBe('CITY_LOCKED');
});

test('E05 · a deployed actor, an existing inquiry or a started brief cannot be volunteered',()=>{
    const a=setup(),b=setup(),d=setup();
    a.s().campaign!.finale!.expeditions.push({actor:'qwen',world:'test',until:142,claimed:false});
    b.send({type:'city',action:'scout',tenderId:'city:1:1',expectedVersion:b.city().tenders['city:1:1']!.version,
        actorId:'bluewhale',focus:'tech-dd'});
    d.send({type:'city',action:'start-demo',tenderId:'city:1:1',expectedVersion:d.city().tenders['city:1:1']!.version,
        team:[{character:'llama',role:'worker',mode:'local'}],style:'local',tier:'standard'});
    for(const run of [a,b,d]){
        run.to(130);expect(run.city().lead).toBeUndefined();
    }
});
test('E05 · a kept reference goes away on the original closing slot, including after a detached copy',()=>{
    const {city,to,send}=setup();to(130);send(reply('keep'));
    const copy=structuredClone(city());
    expect(currentLead(copy,139)).toMatchObject({version:2,status:'kept'});
    expect(currentLead(copy,140)).toBeUndefined();
    to(140);expect(currentLead(city(),140)).toBeUndefined();
});
