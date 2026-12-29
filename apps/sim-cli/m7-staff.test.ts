import {expect,it} from 'vitest';
import {GameSession} from 'oot-platform';
import {loadCityCandidate} from 'oot-content';
import {createInitialState,dispatchCommand,getViewModel,teacher,dutyLimit,previewPeriod,
    type State,type Member,type Command} from 'oot-core';
import {hash,restore,save} from 'oot-persistence';
import {chapterStarts} from './src/city-episode.js';

const c=loadCityCandidate(),fixture=loadCityCandidate();
fixture.balance!.eventChance=0;
const seed=730041,deep='bluewhale',flash='bluewhale_flash',sol='gpt_sol';
const lesson={mentor:deep,student:flash},read={type:'staff',action:'read',...lesson} as const;
const job='0-0',accept={type:'accept',job} as const;
const m=(character:string,role:Member['role']='worker'):Member=>({character,role,mode:'local'});
const team=[m(deep),m(flash,'reviewer')],assign={type:'assign',job,team} as const;
const recruit=(id:string):Command=>({type:'campaign',action:'recruit',id});
const visit=(id:string):Command=>({type:'campaign',action:'visit',id});
const roster=(front:string[],aides:string[]=[]):Command=>({type:'staff',action:'roster',front,aides});
function act(s:State,...commands:Command[]){
    for(const cmd of commands){
        const r=dispatchCommand(s,cmd,fixture);
        if(r.error)throw Error(JSON.stringify([s.absoluteSlot,cmd,r.error]));
        s=r.state;
    }
    return s;
}
function invalid(s:State,cmd:unknown,why:string){
    const digest=hash(s),r=dispatchCommand(s,cmd,fixture);
    expect(r.error).toBe(why);expect(r.state).toBe(s);expect(hash(s)).toBe(digest);expect(r.events).toEqual([]);
}
const next=(s:State,n=1)=>act(s,...Array.from({length:n},()=>({type:'advance'} as const)));
const staff=(s:State)=>getViewModel(s,fixture).staff!;
function base(...others:string[]){
    const s=createInitialState(fixture,seed);
    s.cash=50000;s.reputation=99;s.quota=100000;s.campaign!.chapter=2;
    return act(s,recruit(flash),...others.map(recruit));
}
const energy=(s:State,id:string)=>s.actors.find(a=>a.id===id)!.energy;
const duty=(s:State)=>s.campaign!.duty!;

it('rejects lossy session commands without contaminating a later export or replay',async()=>{
    const session=new GameSession(c,seed);
    const hidden=(field:string,cmd:Command)=>Object.defineProperty(cmd,field,{enumerable:false});
    const getter=Object.defineProperty({},'type',{get:()=>{throw Error('should not read the getter');},enumerable:true});
    for(const cmd of [hidden('type',{type:'advance'}),Object.create({type:'advance'}),getter]){
        expect(session.send(cmd).error).toBe('INVALID_COMMAND');
    }
    expect(session.checkpointSnapshot().input.commands).toEqual([]);
    expect(session.send(accept).error).toBeNull();
    const badAction=Object.defineProperty({type:'staff'},'action',{enumerable:true,get(){throw Error('probe');}});
    expect(session.send(badAction as Command).error).toBe('INVALID_ROSTER');
    const worker=m('qwen');
    const bad=[Object.defineProperty({...worker},'mode',{enumerable:false}),
        Object.assign(Object.create({mode:'local'}),{character:'qwen',role:'worker'})];
    for(const item of bad)expect(session.send({...assign,team:[item]}).error).toBe('INVALID_MEMBER');
    expect(session.send({...assign,team:[worker]}).error).toBeNull();
    worker.mode='cloud';
    expect(session.send({type:'advance'}).error).toBeNull();
    const raw=await session.exportSave(),restored=new GameSession(c);
    await restored.importSave(raw);
    expect(restored.view).toEqual(session.view);
    expect(restore(c,raw).state).toEqual(session.workerSnapshot().state);
    expect(JSON.parse(raw).commands).toEqual([accept,{...assign,team:[m('qwen')]},{type:'advance'}]);
});
it('keeps capacity, family and invitation identity independent of the active version and desk count',()=>{
    const s=base('gpt',sol,'claude_opus','gemini_neon','claude','minimax','seedance');
    expect([0,1,2,3,4].map(dutyLimit)).toEqual([4,6,9,12,12]);
    expect(duty(s).front).toHaveLength(9);
    const all=staff(s).actors;
    expect(all.filter(a=>a.familyId==='gpt').map(a=>a.id)).toEqual(['gpt',sol]);
    expect(new Set(all.filter(a=>['minimax','seedance','mistral'].includes(a.id)).map(a=>a.familyId)).size).toBe(3);
    expect(staff(s).pairs).toContainEqual(lesson);
    invalid(s,roster(all.map(a=>a.id)),'INVALID_ROSTER');
    invalid(s,roster([deep],[deep]),'INVALID_ROSTER');
    invalid(s,roster([],['gpt']),'INVALID_ROSTER');
    invalid(s,roster([deep],['gpt',sol,flash,'claude']),'INVALID_ROSTER');
    invalid(s,roster(['__proto__']),'INVALID_ROSTER');
    invalid(s,roster([deep,'qwen',deep]),'INVALID_ROSTER');
    const ids=[deep];Object.defineProperty(ids,'hidden',{value:1});
    invalid(s,roster(ids),'INVALID_ROSTER');
    const session=new GameSession(c,seed),before=session.view;
    expect(session.send(roster(ids)).error).toBe('INVALID_ROSTER');
    const scan={type:'deep-scan',job,character:deep,mode:'local'} as const;
    Object.defineProperty(scan,'mode',{enumerable:false});
    expect(session.send(scan).error).toBe('INVALID_HANDOVER');
    const delivery={type:'deliver',job,lesson} as const;
    Object.defineProperty(delivery,'lesson',{enumerable:false});
    expect(session.send(delivery).error).toBe('INVALID_LESSON');
    expect(session.view).toEqual(before);
    const draft=[deep,'qwen'],aides=[flash];
    const changed=act(s,roster(draft,aides));
    draft.pop();aides.pop();
    expect(duty(changed).front).toEqual([deep,'qwen']);
    expect(duty(changed).aides).toEqual([flash]);
    expect(duty(s).aides).toEqual([]);
});
it('rejects a transfer in every contract state and preserves the exact reason and owner',()=>{
    const s=act(base(),accept,assign);
    for(const status of ['working','waiting','review','pre-review','hotspot'] as const){
        s.jobs[0]!.status=status;
        expect(staff(s).actors.find(x=>x.id===deep)!.lock).toEqual({kind:'contract',owner:job});
        invalid(s,roster(['qwen',flash]),'DUTY_LOCKED');
    }
    const free=base();
    free.campaign!.finale!.expeditions.push({actor:deep,until:2,world:'away',claimed:false});
    invalid(free,roster(['qwen']),'DUTY_LOCKED');
    expect(staff(free).actors[0]!.lock?.kind).toBe('expedition');
});
it('prevents passive/work double dip within a week but keeps off-duty social time',()=>{
    let s=base();
    const chance=getViewModel(s,fixture).actors[0]!.clarifyChance;
    s=act(s,roster([deep,'qwen'],[flash]));
    expect(staff(s).actors[0]!.helper).toBe(flash);
    expect(getViewModel(s,fixture).actors[0]!.clarifyChance).toBeCloseTo(chance+.1);
    invalid(act(s,accept),assign,'ACTOR_BUSY');
    const affinity=s.campaign!.relations[flash]!.affinity;
    s=act(s,{type:'campaign',action:'chat',id:flash});
    expect(s.campaign!.relations[flash]!.affinity).toBe(affinity+3);
    s=act(s,{type:'clarify',job:'0-1',character:deep});
    expect(duty(s).helped).toEqual([flash]);expect(duty(s).worked).toEqual([deep]);
    invalid(s,roster(['qwen'],[flash]),'DUTY_LOCKED');
    s=next(s);
    invalid(s,roster([deep,flash]),'WEEK_CONFLICT');
    invalid(s,roster(['qwen'],[deep]),'WEEK_CONFLICT');
    s.absoluteSlot=27;
    s=act(next(s),roster([flash],[deep]));
    expect(duty(s)).toMatchObject({week:1,worked:[],helped:[],aides:[deep]});
});
it('charges a shared library slot, expires exactly at +28 and remembers just one selected permanent lesson',()=>{
    let s=act(base('gpt',sol),visit('library'));
    invalid(s,read,'READ_AT_NIGHT');
    s=next(s,2);
    invalid(s,{...read,mentor:'gpt'},'INVALID_LESSON');
    invalid(s,{...read,student:deep},'INVALID_LESSON');
    const before=[energy(s,deep),energy(s,flash)];
    s=act(s,read);
    expect([energy(s,deep),energy(s,flash)]).toEqual(before.map(n=>n-10));
    expect(getViewModel(s,fixture).actors.filter(a=>[deep,flash].includes(a.id)).every(a=>a.busy&&a.location==='library')).toBe(true);
    expect(duty(s).lessons[flash]).toMatchObject({count:1,teacher:deep,until:30});
    invalid(s,read,'ACTOR_BUSY');
    expect(teacher({...s,absoluteSlot:29},flash)).toBe(deep);
    expect(teacher({...s,absoluteSlot:30},flash)).toBeUndefined();
    invalid(s,{...read,action:'focus'},'INVALID_LESSON');
    s=act(next(s),read);s=act(next(s,3),read);
    expect(duty(s).lessons[flash]).toEqual({count:3,teacher:deep,known:[deep],until:0});
    expect(teacher({...s,absoluteSlot:3100},flash)).toBe(deep);
    invalid(s,{...read,action:'focus',mentor:'gpt'},'INVALID_LESSON');
    const off=act(s,{...read,action:'focus',mentor:''});
    expect(teacher(off,flash)).toBeUndefined();
    expect(teacher(act(off,{...read,action:'focus'}),flash)).toBe(deep);
});
it('pays +3 once on an earned final delivery only, with both members actually working on the same shift',()=>{
    const s=next(act(base(),accept,assign),10);
    const cmd={type:'deliver',job,lesson} as const;
    expect(staff(s).practical).toContainEqual({job,...lesson});
    const noOverlap=structuredClone(s);
    for(const r of noOverlap.resources)if(r.character===deep)r.slot+=80;
    invalid(noOverlap,cmd,'INVALID_LESSON');
    const tired=structuredClone(s);tired.actors[0]!.energy=2;invalid(tired,cmd,'TIRED');
    const withLesson=act(s,cmd),without=act(s,{type:'deliver',job});
    expect(energy(withLesson,deep)).toBe(energy(without,deep)-3);
    expect(energy(withLesson,flash)).toBe(energy(without,flash));
    expect(withLesson.campaign!.relations[flash]!.xp-without.campaign!.relations[flash]!.xp).toBe(6);
    expect(teacher(withLesson,flash)).toBe(deep);
    expect(teacher(without,flash)).toBeUndefined();
    expect(withLesson.ledger).toEqual(without.ledger);
    expect(withLesson.rng).toEqual(without.rng);
    expect(dispatchCommand(withLesson,cmd,fixture).error).toBeTruthy();
});
it('isolates a single 15% reflection roll per contract and never spends it on preview',()=>{
    const a=act(base(),{type:'staff',action:'reflect',enabled:true},accept,
        {...assign,team:[m(flash)]});
    duty(a).lessons[flash]={teacher:deep,count:1,known:[deep],until:28};
    a.campaign!.lessonRng=1;
    const digest=hash(a);
    previewPeriod(a,fixture);
    expect(hash(a)).toBe(digest);
    const b=next(a),d=next(b);
    expect(b.jobs[0]).toMatchObject({flashRolled:true,flashMoment:true,qualityBonus:5});
    expect(d.campaign!.lessonRng).toBe(b.campaign!.lessonRng);
    expect(d.jobs[0]!.qualityBonus).toBe(5);
    const disabled=next(act(a,{type:'staff',action:'reflect',enabled:false}));
    expect(disabled.campaign!.lessonRng).toBe(1);
    expect(disabled.rng).toEqual(b.rng);
});
it('D-2 records the workshop conversation only on the new outfit snapshot',()=>{
    const ep=chapterStarts(c,createInitialState(c,710011),2).starts.get(2)!;
    const before=act(ep.state,recruit(sol),visit('workshop'));
    const snapshot=JSON.stringify(before);
    expect(duty(before).dragonChat).toBeUndefined();
    const result=dispatchCommand(before,{type:'staff',action:'outfit',character:'gpt',outfit:'astra_dragon'},c);
    expect(result.error).toBeNull();
    expect(duty(result.state).dragonChat).toBe(sol);
    expect(result.state.campaign!.wardrobe!.outfits.gpt).toBe('astra_dragon');
    expect(JSON.stringify(before)).toBe(snapshot);
});
it('replays a real save with team changes, a single conversation and both outfits without farming',()=>{
    const start=createInitialState(c,710011),ep=chapterStarts(c,start,2).starts.get(2)!;
    let s=ep.state;
    const all=[...ep.prefix];
    const send=(cmd:Command)=>{
        const r=dispatchCommand(s,cmd,c);expect(r.error).toBeNull();s=r.state;all.push(cmd);
    };
    send(recruit(sol));send(visit('workshop'));
    const before=s;
    for(const enabled of [true,false,true,false])send({type:'staff',action:'appearance',enabled});
    expect(duty(s).dragonChat).toBe(sol);
    expect({...s,campaign:{...s.campaign,duty:duty(before)}}).toEqual(before);
    const text=save(c,710011,all,s);
    expect(hash(restore(c,text).state)).toBe(hash(s));
});
