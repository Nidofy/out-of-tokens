import {readFileSync} from 'node:fs';
import {expect,test} from 'vitest';
import {createInitialState,dispatchCommand,enterCity,chapterGoal,getViewModel} from 'oot-core';
import type {State} from 'oot-core';
import {loadCityCandidate} from 'oot-content';
import {applyMigrationSnapshot,convertLegacyNode,hash,restore,save} from 'oot-persistence';
import {restoreBrowser} from 'oot-persistence/browser';
import {GameSession} from 'oot-platform';
import {parseFullLine} from './src/console.js';

const c=loadCityCandidate();
const legacy=JSON.parse(readFileSync(new URL('../../tools/m6-legacy-export/fixtures.json',import.meta.url),'utf8'))['0.16.4'];
const fixture=(name:string)=>readFileSync(new URL('../../harness/m7/scenarios/metro/'+name+'.json',import.meta.url),'utf8');
const advance={type:'advance'} as const;
test.each(['inspect','keep','rest'] as const)('E05 · CLI lead %s, isolated public snapshot and both restore paths',async choice=>{
    const g=new GameSession(c,41);
    await g.importSave(fixture('start'));
    while(g.view.absoluteSlot<130)expect(g.send(advance).error).toBeNull();
    const a=g.getCityView()!.lead!;
    expect(a).toMatchObject({actorId:'qwen',tenderId:'city:1:1',expiresAt:138,kept:false});
    const checkpoint=await g.exportSave();
    const before=hash(g.checkpointSnapshot().state);
    Object.assign(a,{postedAt:0});
    expect(g.getCityView()!.lead!.postedAt).toBe(130);
    expect(hash(g.checkpointSnapshot().state)).toBe(before);
    const cmd=parseFullLine('respond-lead '+a.leadId+' '+choice,g);
    expect(cmd).toMatchObject({action:'respond-lead',leadId:a.leadId,expectedVersion:1,choice});
    expect(g.send(cmd as Parameters<typeof g.send>[0]).error).toBeNull();
    const save=await g.exportSave();
    expect(hash((await restoreBrowser(c,save)).state)).toBe(hash(restore(c,save).state));
    expect(g.getCityView()!.deployments).toEqual([]);
    if(choice==='keep')expect(g.getCityView()!.lead).toMatchObject({kept:true,leadVersion:2});
    else expect(g.getCityView()!.lead).toBeUndefined();
    await g.importSave(checkpoint);
    expect(g.getCityView()!.lead!.kept).toBe(false);
    expect(hash(g.checkpointSnapshot().state)).toBe(before);
});
function requirePass(s:State){
    expect(chapterGoal(s,c).ready).toBe(true);
    const next=dispatchCommand(s,{type:'campaign',action:'chapter',id:'3'},c);
    expect(next.error).toBeNull();
    expect(next.state.campaign!.chapter).toBe(4);
    expect(next.state.campaign!.fallback).toBeUndefined();
    expect(chapterGoal(next.state,c).requirements.map(r=>r.id)).toEqual(['souvenirs','research','cash']);
}
test('E06 · chapter 3 controlled boundary uses verified legacy win or the final city delivery, never the signature',async()=>{
    for(const name of ['loss','win']){
        const {baseSnapshot}=await convertLegacyNode(c,JSON.stringify(legacy[name]));
        const snap=structuredClone(baseSnapshot);
        snap.campaign!.chapter=3;snap.v2.qualified=false;
        const s=applyMigrationSnapshot(c,snap);
        s.reputation=30;s.campaign!.hardware.network=2;
        if(name==='win')requirePass(s);else expect(chapterGoal(s,c).ready).toBe(false);
    }
    const s=restore(c,fixture('success')).state;
    expect(s.campaign!.city!.achievements).toMatchObject({majorDelivered:true,legacyWin:false});
    s.campaign!.chapter=3;s.campaign!.chapterStarted=s.absoluteSlot;
    s.reputation=30;s.campaign!.hardware.network=2;s.cash=5000;
    requirePass(s);
    const failed=restore(c,fixture('breach')).state;
    expect(failed.campaign!.city!.achievements.majorDelivered).toBe(false);
});

// Isolate chapter 3 finance and prerequisites. No manipulation of quality,
// board draws or job statuses. These are C cases, never balance evidence.
function chapter(disableNatural:boolean){
    const candidate=loadCityCandidate();candidate.events=[];
    let s=createInitialState(candidate,41);
    s.absoluteSlot=128;s.campaign!.chapter=3;s.campaign!.chapterStarted=128;
    s.cash=60000;s.reputation=50;s.debtPaid=true;
    s.campaign!.software.push('search','rag','prompt');s.campaign!.hardware.network=2;
    if(disableNatural)for(const j of candidate.commissions)if(j.delivery!=='oneshot'&&!j.offerOnly)j.offerOnly=true;
    enterCity(s,candidate,[]);
    const log:unknown[]=[];
    const send=(cmd:unknown,error?:string)=>{
        const r=dispatchCommand(s,cmd,candidate);
        expect(r.error,JSON.stringify(cmd)).toBe(error??null);
        if(error){expect(r.state).toBe(s);expect(r.events).toEqual([])}
        else log.push(cmd);
        s=r.state;
    };
    const to=(u:number)=>{while(s.absoluteSlot<u)send(advance)};
    return {s:()=>s,c:candidate,send,to,log,view:()=>getViewModel(s,candidate)};
}
test.each([false,true])('E06 · zero public bids, both phases through the board, emergency window %s',fallback=>{
    const {s,c,send,to,log,view}=chapter(fallback);to(fallback?156:136);
    const id=view().fallbackOffer?.id;
    const job=fallback?'job:'+id:s().jobs.find(j=>j.status==='posted'&&j.template==='alpha-61')!.id;
    if(fallback)expect(id).toBe('fallback:1:128');
    send(fallback?{type:'campaign',action:'accept-fallback',id}:{type:'accept',job});
    if(fallback)send({type:'campaign',action:'accept-fallback',id},'FALLBACK_CLOSED');
    send({type:'assign',job,team:[{character:'qwen',role:'worker',mode:'local'},{character:'bluewhale',role:'reviewer',mode:'local'}]});
    const j=()=>s().jobs.find(j=>j.id===job)!;
    for(let i=0;i<25&&j().status!=='delivered';i++){
        expect(chapterGoal(s(),c).ready).toBe(false);
        if(j().status==='review'){
            const pass=view().jobs.find(x=>x.id===job)!.passQuality;
            send({type:j().quality<pass&&!j().reworked&&s().absoluteSlot<=j().deadline?'rework':'deliver',job});
        }else send(advance);
    }
    expect(j()).toMatchObject({phase:2,status:'delivered'});
    expect(s().absoluteSlot).toBe(fallback?169:149);
    expect(s().campaign!.city!.achievements.majorDelivered).toBe(false);
    expect(log.every(command=>(command as {type:string}).type!=='city')).toBe(true);
    expect(chapterGoal(s(),c).ready).toBe(true);
    send({type:'campaign',action:'chapter',id:'3'});
    expect(s().campaign!.chapter).toBe(4);expect(view().fallbackOffer).toBeNull();
});
test('E06 · +27/+28/+32/+55/+56, no extra board draw and one open offer after the deadline',()=>{
    const a=chapter(true),b=chapter(true);
    a.to(155);expect(a.view().fallbackOffer).toBeNull();
    a.to(156);const first=a.view().fallbackOffer!.id;
    expect(a.s().jobs.filter(j=>j.status==='posted'&&!j.handover)).toHaveLength(5);
    expect(a.view().fallbackOffer).toMatchObject({totalWP:40,phaseCount:2,offerUntil:184});
    b.to(156);b.send({type:'campaign',action:'decline-fallback',id:first});
    for(const slot of [160,183]){
        a.to(slot);b.to(slot);
        expect(a.view().fallbackOffer?.id).toBe(first);
        expect(b.view().fallbackOffer).toBeNull();
        expect(a.s().rng.board).toBe(b.s().rng.board);
    }
    a.to(184);b.to(184);
    for(const run of [a,b]){
        expect(run.view().fallbackOffer).toMatchObject({id:'fallback:1:156',issuedAt:184});
        run.send({type:'campaign',action:'accept-fallback',id:first},'UNKNOWN_FALLBACK');
        expect(run.s().jobs.filter(j=>j.status==='posted'&&!j.handover)).toHaveLength(5);
    }
});

test('E06 · v2 snapshot replays before and after timeout without double-posting or feeding board RNG',async()=>{
    const {baseSnapshot}=await convertLegacyNode(c,JSON.stringify(legacy.loss));
    const snap=structuredClone(baseSnapshot);
    snap.campaign!.chapter=3;snap.v2.qualified=false;
    const controlled=loadCityCandidate();
    controlled.balance!.eventChance=0;
    for(const j of controlled.commissions)if(j.delivery!=='oneshot'&&!j.offerOnly)j.offerOnly=true;
    let state=applyMigrationSnapshot(controlled,snap);
    const log:unknown[]=[];
    for(const k of [27,28,32,55,56]){
        while(log.length<k){
            const r=dispatchCommand(state,advance,controlled);
            expect(r.error).toBeNull();state=r.state;log.push(advance);
        }
        const doc=save(controlled,state.seed,log,state,snap);
        const other=await restoreBrowser(controlled,doc);
        state=restore(controlled,doc).state;
        expect(hash(other.state)).toBe(hash(state));
        const offer=getViewModel(state,controlled).fallbackOffer;
        expect(offer?.id).toBe(k<28?undefined:k<56?'fallback:1:126':'fallback:1:154');
        expect(state.jobs.filter(j=>j.status==='posted'&&!j.handover)).toHaveLength(5);
    }
},20000);
test('E06 · a live multi-phase job suppresses another invitation and the active one cannot be accepted twice',()=>{
    const a=chapter(true);a.to(156);
    const id=a.view().fallbackOffer!.id;
    a.send({type:'campaign',action:'accept-fallback',id});
    const j=a.s().jobs.find(j=>j.id==='job:'+id)!;
    // Controlled long waiting phase at the second check, no fabricated terminal evidence.
    j.status='waiting';j.resumeAt=188;j.deadline=200;
    a.to(184);
    expect(a.view().fallbackOffer).toBeNull();
    expect(a.s().jobs.filter(x=>x.template==='fallback-archive')).toHaveLength(1);
});
