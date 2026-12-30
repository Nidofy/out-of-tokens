import {expect,it} from 'vitest';
import {loadCityCandidate} from 'oot-content';
import {createInitialState,dispatchCommand,getViewModel,previewPeriod,settlement,
    type State,type Command,type Member,type Job} from 'oot-core';
import {hash,save,restore} from 'oot-persistence';
import {chapterStarts} from './src/city-episode.js';

const c=loadCityCandidate();
// This fixture seed opens the chapter-2 cycle with both classic contracts.
const seed=730011,job='handover:0';
const fixture=loadCityCandidate();
fixture.balance!.eventChance=0;
const worker=(character:string,role:Member['role']='worker'):Member=>({character,role,mode:'local'});
const assign=(route?:'audit'|'rewrite',team=[worker('qwen')]):Command=>({type:'assign',job,team,...(route?{route}:{})});
const accept={type:'accept',job} as const,seal={type:'seal',job} as const,reset={type:'reset-audit',job} as const;
const scan={type:'deep-scan',job,mode:'local',character:'bluewhale'} as const;
function act(s:State,...cmds:Command[]){
    for(const cmd of cmds){
        const r=dispatchCommand(s,cmd,fixture);
        if(r.error)throw Error(JSON.stringify([s.absoluteSlot,cmd,r.error]));
        s=r.state;
    }
    return s;
}
function invalid(s:State,cmd:unknown,error:string){
    const before=structuredClone(s),r=dispatchCommand(s,cmd,fixture);
    expect(r.error).toBe(error);expect(r.state).toBe(s);expect(s).toEqual(before);expect(r.events).toEqual([]);
}
const run=(s:State,n=1)=>act(s,...Array.from({length:n},()=>({type:'advance'} as const)));
function start(n=1){
    const s=createInitialState(fixture,seed);
    s.campaign!.chapter=2;s.cash=50000;
    s.actors.find(a=>a.id==='bluewhale')!.version='bluewhale.r1';
    return run(s,n);
}
const book=(s:State)=>s.jobs.find(j=>j.id===job)!;
const card=(s:State)=>{
    const h=getViewModel(s,fixture).jobs.find(j=>j.id===job)!.handover;
    if(h?.kind!=='legacy')throw Error('missing book');return h;
};
const audit=()=>act(start(),accept,assign('audit'));
function gate(){
    let s=audit();const j=book(s);
    // Controlled last fraction, always stop in the evening.
    j.progress=51;j.weighted=41;j.deadline=2;
    s=run(s);expect(book(s).status).toBe('pre-review');return s;
}

it('C01 · an extra job never replaces an ordinary roll or opens an earlier chapter',()=>{
    const base=createInitialState(fixture,seed);
    const a=run(base,4),b=start(4);
    expect(a.jobs.some(j=>j.handover)).toBe(false);
    expect(b.jobs.filter(j=>!j.handover&&j.status==='posted')).toHaveLength(5);
    expect(a.rng.board).toBe(b.rng.board);
    expect(book(b).template).toBe('m7-book');
    expect(card(b)).toMatchObject({baseline:74,bountyPool:440,bounty:0,route:null,warning:null,details:null});
    const no=act(b,{type:'reject',job});
    expect(getViewModel(no,fixture).jobs.some(j=>j.id===job)).toBe(false);
    expect(no.campaign!.incidents).toEqual([]);
    const later=run(no,21);
    expect(later.jobs.find(j=>j.id==='handover:2')?.handover).toMatchObject({legacyQualityBaseline:52});
});
it('C02 · first dispatch locks route and legacy quality. Restart is paid and clears inherited progress',()=>{
    const s=act(start(),accept);
    invalid(s,assign(),'CHOOSE_ROUTE');
    invalid(s,{...assign(),route:'auto'},'INVALID_ROUTE');
    const a=act(s,assign('audit'));
    expect(book(a)).toMatchObject({work:52,progress:33.8,weighted:25.01,defects:0});
    expect(card(a)).toMatchObject({warning:null,details:null});
    invalid(a,assign('rewrite'),'ROUTE_LOCKED');
    invalid(a,assign('audit',[worker('llama')]),'ROUTE_LOCKED');
    const b=act(a,reset);
    expect(b.cash).toBeCloseTo(a.cash-240);
    expect(book(b)).toMatchObject({progress:0,weighted:0,handover:{route:'rewrite'}});
    invalid(b,reset,'ROUTE_LOCKED');
    invalid(b,scan,'NO_SCAN');
    expect(book(act(s,assign('rewrite')))).toMatchObject({progress:0,weighted:0});
});
it('C03 · reviewers reveal line items but an unassisted crew gets a warning before the quality draw',()=>{
    const a=act(start(),accept,assign('audit',[worker('qwen'),worker('bluewhale','reviewer')]));
    const first=card(a);
    expect(first.details?.hazards).toHaveLength(2);
    first.details!.hazards[0]!.name='mutated';
    expect(card(a).details?.hazards[0]?.name).not.toBe('mutated');
    const s=gate(),before=hash(s);
    const h=card(s);
    expect(h.details).toBeNull();expect(h.warning).toBe(true);
    expect(h.now?.base.total).toBeGreaterThan(0);
    expect(book(s).quality).toBe(0);expect(hash(s)).toBe(before);
    invalid(s,reset,'ROUTE_LOCKED');invalid(s,assign('rewrite'),'NOT_ASSIGNABLE');
    invalid(s,{...seal,extra:true},'INVALID_HANDOVER');
    invalid(s,{type:'deliver',job},'NOT_READY');
    const firstSeal=act(s,seal);
    expect(firstSeal.rng.quality).not.toBe(s.rng.quality);
    expect(hash(act(structuredClone(s),seal))).toBe(hash(firstSeal));
    invalid(firstSeal,seal,'NOT_SEALABLE');
    const result=act(firstSeal,{type:'deliver',job});
    const critical=result.campaign!.incidents.filter(i=>i.severity==='high-severity');
    expect(new Set(critical.map(i=>i.hazardId)).size).toBe(2);
    for(const i of critical)expect(i.at-s.absoluteSlot).toBeGreaterThanOrEqual(28);
    expect(result.campaign!.libraryStamp).toBeUndefined();
});
it('C04 · an evening booking holds the actor until morning and bills three natural slots late',()=>{
    const s=gate(),h=card(s);
    const quote=h.choices.find(r=>r.character==='bluewhale'&&r.mode==='local')!;
    expect(quote.bill).toMatchObject({finish:5,late:3,discount:30,unpaid:440,residual:false});
    expect(quote.slot).toBe(4);
    const a=act(s,scan);
    expect(a.rng.quality).toBe(s.rng.quality);expect(a.resources).toEqual(s.resources);
    expect(a.campaign!.office!.reservations.bluewhale?.job).toBe(job);
    invalid(a,scan,'NO_SCAN');invalid(a,seal,'NOT_SEALABLE');
    invalid(a,{type:'campaign',action:'switch',id:'bluewhale',target:'bluewhale.v3'},'ACTOR_BUSY');
    const b=run(a,2);
    expect(b.resources).toEqual(s.resources);
    const before=hash(b);
    expect(previewPeriod(b,fixture).working).toContainEqual(expect.objectContaining({actorId:'bluewhale',reason:'deep-scan'}));
    expect(hash(b)).toBe(before);
    const end=run(b),entry=end.resources.at(-1)!;
    expect(entry).toMatchObject({scan:true,character:'bluewhale',slot:4,job,units:quote.units,role:'reviewer'});
    expect(book(end).status).toBe('review');
    expect(end.campaign!.research).toBe(b.campaign!.research+2);
    expect(end.cash).toBeCloseTo(b.cash+440);
    expect(end.campaign!.office!.reservations.bluewhale).toBeUndefined();
    expect(end.campaign!.relations.bluewhale!.xp-b.campaign!.relations.bluewhale!.xp).toBe(10);
    const delivery=act(end,{type:'deliver',job});
    expect(delivery.campaign!.libraryStamp?.remedy).toBe(false);
    expect(delivery.campaign!.incidents.filter(i=>i.severity==='high-severity')).toHaveLength(0);
    expect(delivery.resources.filter(r=>r.scan)).toHaveLength(1);
    expect(settlement(run(delivery),fixture,book(delivery)).late).toBe(3);
});
it('C05 · blockers are atomic, no overbooking of local, cloud or energy, breach guard uses finish',()=>{
    const s=gate();
    const tired=structuredClone(s);tired.actors[0]!.energy=10;invalid(tired,scan,'TIRED');
    const low=structuredClone(s);low.localCapacity=1;invalid(low,scan,'OUT_OF_TOKENS');
    const short=structuredClone(s);book(short).duration=4;
    expect(card(short).choices.find(r=>r.character==='bluewhale')!.error).toBe('SCAN_TOO_LATE');
    invalid(short,scan,'SCAN_TOO_LATE');
    const d=run(s,2);d.quota=0;d.purchased=0;
    invalid(d,{...scan,mode:'cloud'},'OUT_OF_TOKENS');
    const occupied=structuredClone(d);occupied.actors[0]!.busyUntil=6;invalid(occupied,scan,'ACTOR_BUSY');
    const another=structuredClone(book(d));another.id='other';another.team=[worker('llama')];d.jobs.push(another);
    const first=card(d).choices.find(r=>r.character==='bluewhale'&&r.mode==='local')!;
    d.localCapacity=first.units!;
    const held=act(d,scan);
    invalid(held,{...scan,job:'other',character:'llama'},'OUT_OF_TOKENS');
    expect(run(held).resources.filter(r=>r.scan)).toHaveLength(1);
});
it('C06 · a regular reviewer clears one at a time, declared overtime counts once',()=>{
    const s=act(gate(),{type:'overtime',character:'qwen'});
    const a=act(s,{...scan,character:'qwen'});
    expect(card(a).pending?.slot).toBe(2);
    const cursor=a.rng.quality;
    const b=run(a);
    expect(b.rng.quality).toBe(cursor);expect(b.cash).toBeCloseTo(a.cash+220);
    expect(card(b).warning).toBe(true);expect(card(b).bounty).toBe(220);
    expect(book(b).status).toBe('pre-review');
    const end=run(act(b,{...scan,character:'qwen'}),2);
    expect(book(end).status).toBe('review');
    expect(end.resources.filter(r=>r.scan).map(r=>r.slot)).toEqual([2,4]);
    expect(end.campaign!.rewardedHazards).toHaveLength(2);
    expect(end.cash).toBeCloseTo(s.cash+440);
});
it('C07 · saved gate and pending scan are replayable from the same natural chapter log',()=>{
    const id=710011,prefix=chapterStarts(c,createInitialState(c,id),2).starts.get(2)!.prefix;
    const log:Command[]=[];let s=createInitialState(c,id);
    const send=(cmd:Command)=>{const r=dispatchCommand(s,cmd,c);expect(r.error).toBeNull();s=r.state;log.push(cmd);};
    const checkpoint=()=>{const saved=save(c,id,log,s);const next=restore(c,saved).state;expect(hash(next)).toBe(hash(s));return next;};
    prefix.forEach(send);
    send(accept);send(assign('audit',[worker('bluewhale'),worker('qwen'),worker('kimi','reviewer')]));
    while(s.absoluteSlot<77)send(s.pending?{type:'choose',index:0}:{type:'advance'});
    expect(book(s)).toMatchObject({status:'pre-review',quality:0,handover:{cleared:1}});
    const q=checkpoint().rng.quality;
    send(scan);expect(checkpoint().rng.quality).toBe(q);send({type:'advance'});
    expect(book(checkpoint()).status).toBe('review');
    send({type:'deliver',job});expect(book(checkpoint()).status).toBe('delivered');
});
it('C08 · only the first quarter can trigger a diagnostic stop, no loss of accumulated work',()=>{
    const s=start(13),id='handover:1';
    const find=(state:State)=>state.jobs.find(j=>j.id===id)!;
    expect(find(s).template).toBe('m7-rescue');
    const team=[worker('llama'),worker('qwen'),worker('bluewhale','reviewer')];
    const request={type:'assign',job:id,team} as const;
    let a=act(s,{type:'accept',job:id},request);
    expect(getViewModel(a,fixture).jobs.find(j=>j.id===id)!.handover).toMatchObject({hotspot:null});
    a.localCapacity=500;
    while(find(a).status==='working')a=run(a);
    expect(find(a)).toMatchObject({status:'hotspot',handover:{hotspot:'loop',passed:true}});
    const {progress,weighted}=find(a);expect(progress).toBeGreaterThan(18);
    const b=act(a,{...request,team:[worker('mistral'),...team.slice(1)]});
    expect(find(b)).toMatchObject({progress,weighted});
    invalid(b,request,'ROUTE_LOCKED');
    const later=run(b,4);
    expect(find(later).status).not.toBe('hotspot');
    expect(find(later).credits).toEqual(expect.arrayContaining(['mistral','llama']));
});
it('C09 · speed threshold, one rework, additive tiers and first contributor credits',()=>{
    const s=start(13),j=s.jobs.find(j=>j.id==='handover:1')!;
    j.status='review';j.quality=95;j.deadline=19;
    const verdict=(speedup:number,job:Job=j)=>{
        if(job.handover?.kind!=='rescue')throw Error('missing rescue');
        job.handover.speedup=speedup;return settlement(s,fixture,job);
    };
    for(const [speed,multiplier] of [[1.8,1.35],[2.99,1.35],[3,1.55],[4.49,1.55],[4.5,1.75]] as const)
        expect(verdict(speed).multiplier).toBe(multiplier);
    j.credits=['qwen','llama'];
    const success=act(s,{type:'deliver',job:j.id});
    expect(success.campaign!.research).toBe(s.campaign!.research+2);
    expect(success.campaign!.relations.llama!.xp).toBe(s.campaign!.relations.llama!.xp+7);
    expect(verdict(1.79)).toMatchObject({tier:'fail',canRework:true});
    invalid(s,{type:'deliver',job:j.id},'REWORK_AVAILABLE');
    const next=act(s,{type:'rework',job:j.id});
    const retried=next.jobs.find(x=>x.id===j.id)!;retried.status='review';
    expect(verdict(1.79,retried)).toMatchObject({tier:'fail',canRework:false});
    expect(act(next,{type:'deliver',job:j.id}).jobs.find(x=>x.id===j.id)!.status).toBe('breached');
});
it('C10 · unprofiled and one-shift projects cannot earn a diagnostic swap or a speed premium',()=>{
    for(const one of [false,true]){
        const s=start(13),id='handover:1',find=(x:State)=>x.jobs.find(j=>j.id===id)!;
        const team=[worker('qwen'),worker('llama')];
        if(one){find(s).work=1;team.push(worker('bluewhale','reviewer'));}
        let a=act(s,{type:'accept',job:id},{type:'assign',job:id,team});
        while(find(a).status==='working')a=run(a);
        const h=find(a).handover!;
        expect(find(a).status).toBe('review');
        expect(h.kind==='rescue'&&!h.diagnosed&&h.speedup<=2.2).toBe(true);
        expect(settlement(a,fixture,find(a)).extra).toBe(0);
    }
});

it('quotes the evening opportunity before declaring overtime, including a too-late morning',()=>{
    const s=gate(),j=book(s);
    j.deadline=2;j.duration=2;
    const before=structuredClone(s);
    const q=card(s).choices.find(x=>x.character==='qwen'&&x.mode==='local')!;
    expect(q.bill).toBeNull();expect(q.overtime?.bill.finish).toBe(3);
    expect(q.overtime?.mood).toBe(10);
    expect(s).toEqual(before);
    const committed=act(s,{type:'overtime',character:'qwen'});
    const p=card(committed).choices.find(x=>x.character==='qwen'&&x.mode==='local')!;
    expect(p.bill).toEqual(q.overtime?.bill);
    expect(p.overtime).toBeNull();
    expect(p.bill&&p.units).toBe(q.overtime?.units);
});
it('does not charge a lone scanner for a parked dual-screen colleague',()=>{
    const s=gate(),o=s.campaign!.office!;
    o.items[0]!.kind='dual-coder';o.items[1]!.kind='dual-coder';
    o.reservations.qwen={job,zone:'work',seat:0,item:o.items[0]!.id};
    o.reservations.bluewhale={job,zone:'work',seat:0,item:o.items[1]!.id};
    const quote=()=>card(s).choices.find(x=>x.character==='qwen'&&x.mode==='local')!;
    const parked=quote();
    delete o.reservations.bluewhale;
    expect(parked.bill).toBeTruthy();expect(parked).toEqual(quote());
});
