import {readFileSync} from 'node:fs';
import {expect,it} from 'vitest';
import {loadCityCandidate,loadLivingCityContent} from 'oot-content';
import {withExpansion} from 'oot-content/browser';
import {createInitialState,dispatchCommand,getViewModel,forecastAssignment,replayCommands,settlement,
    type State,type Command,type Member,type Content} from 'oot-core';
import {hash,hashRules} from 'oot-persistence';

const c=loadCityCandidate();
c.balance!.eventChance=0;
const audit='handover:0',rescue='handover:1';
const step={type:'advance'} as const;
function setup(seed:number,slots=1,chapter=4,catalog:Content=c){
    const s=createInitialState(catalog,seed);
    s.campaign!.chapter=chapter;
    s.cash=50000;s.debtPaid=true;s.localCapacity=500;
    s.actors[0]!.version='bluewhale.r1';
    return replayCommands(s,Array(slots).fill(step),catalog);
}
const find=(s:State,id=audit)=>s.jobs.find(j=>j.id===id)!;
const info=(s:State,id=audit)=>getViewModel(s,c).jobs.find(j=>j.id===id)!.handover!;
const member=(character:string,role:Member['role']='worker'):Member=>({character,role,mode:'local'});
const send=(s:State,...cmds:Command[])=>replayCommands(s,cmds,c);
const sum=(items:{bounty:number}[])=>items.reduce((n,h)=>n+h.bounty,0);

it.each([[2,3],[3,5],[4,6]] as const)('chapter %i draws the entire eligible deck without replacement and preserves board dice', (chapter,size)=>{
    const slots=size*48;
    const base=structuredClone(c);delete base.campaign!.handover;
    const s=setup(730001,slots,chapter),other=setup(730001,slots,chapter,base);
    expect(s.rng).toEqual(other.rng);
    expect(s.jobs.filter(j=>!j.handover)).toEqual(other.jobs);
    expect(s.jobs).toEqual(setup(730001,slots,chapter).jobs);
    for(const kind of ['legacy','rescue'] as const){
        const deck=c.commissions.filter(t=>t.kind===kind&&(t.minChapter??0)<=chapter).map(t=>t.id);
        expect(deck).toHaveLength(size);
        const series=s.jobs.filter(j=>j.handover?.kind===kind);
        expect(series).toHaveLength(2*size);
        for(let i=0;i<=size;i++)expect(new Set(series.slice(i,i+size).map(j=>j.template))).toEqual(new Set(deck));
        for(const id of deck){
            const sides=series.filter(j=>j.template===id).map(j=>j.handover?.kind==='legacy'?
                j.handover.legacyQualityBaseline:j.handover?.hotspot);
            expect(new Set(sides)).toEqual(new Set<string|number>(kind==='legacy'?[74,52]:['loop','retry']));
        }
    }
});
it('uses seed-dependent first picks and distinct six-skill briefs',()=>{
    const jobs=Array.from({length:8},(_,i)=>setup(730000+i,13)).flatMap(s=>s.jobs.filter(j=>j.handover));
    const templates=c.commissions.filter(t=>t.kind);
    expect(new Set(jobs.map(j=>j.template))).toEqual(new Set(templates.map(t=>t.id)));
    expect(new Set(templates.map(t=>JSON.stringify(t.weights))).size).toBe(12);
    expect(new Set(templates.flatMap(t=>Object.entries(t.weights).filter(([,v])=>v>0).map(([k])=>k))))
        .toEqual(new Set(['code','write','reason','create','media','recall']));
});
function gate(seed:number){
    const s=send(setup(seed),{type:'accept',job:audit},{type:'assign',job:audit,route:'audit',team:[member('qwen')]});
    const j=find(s);
    // Force the last fraction only. All scan bookings, noise and money use real commands.
    j.progress=j.work-1;j.weighted=j.progress*.96;
    const ready=send(s,step);
    expect(find(ready).status).toBe('pre-review');
    return ready;
}
const deliver={type:'deliver',job:audit} as const;
const scan=(character:string):Command=>({type:'deep-scan',job:audit,character,mode:'local'});
it.each([730000,730002,730003,730004,730006,730007])('quotes, seals and pays exactly the hazards on seed %i',seed=>{
    const s=gate(seed),t=c.commissions.find(t=>t.id===find(s).template)!;
    const rows=t.hazards??c.campaign!.handover!.hazards;
    const card=info(s);
    if(card.kind!=='legacy')throw Error('audit');
    expect(card.bountyPool).toBe(sum(rows));
    const quote=card.choices.find(q=>q.character==='bluewhale'&&q.mode==='local')!;
    expect(quote.bill).toMatchObject({bounty:sum(rows),unpaid:sum(rows),residual:false});
    const done=send(s,scan('bluewhale'),step,step,step);
    expect(find(done).status).toBe('review');
    expect(done.ledger.filter(l=>l.reason.startsWith('hazard:')).map(l=>[l.reason,l.amount]))
        .toEqual(rows.map(r=>['hazard:'+audit+':'+r.id,r.bounty]));
    expect(dispatchCommand(done,scan('qwen'),c).error).toBe('NO_SCAN');
    const end=send(done,deliver);
    expect(end.campaign!.incidents.filter(i=>i.job===audit&&i.severity==='high-severity')).toEqual([]);
    expect(end.campaign!.libraryStamp?.job).toBe(t.id==='m7-book'?audit:undefined);
    const partial=send(s,scan('qwen'),step,step,step);
    expect(find(partial).status).toBe('pre-review');
    expect(info(partial)).toMatchObject({bounty:rows[0]!.bounty,warning:true});
    const early=send(partial,{type:'seal',job:audit},deliver);
    const before=hash(early);
    const incidents=getViewModel(early,c).campaign!.incidents.filter(i=>i.job===audit&&i.severity==='high-severity');
    expect(incidents.map(i=>[i.hazardId,i.hazardName,i.hazardNameEn]))
        .toEqual(rows.slice(1).map(r=>[r.id,r.name,r.nameEn]));
    expect(hash(early)).toBe(before);
    expect(early.campaign!.rewardedHazards).toHaveLength(1);
    // Project the final unresolved incident into the current response window.
    const response=structuredClone(early);
    const waiting=response.campaign!.incidents.filter(i=>i.job===audit&&i.severity==='high-severity');
    for(const other of waiting.slice(1))Object.assign(other,{resolved:true,remedy:'root'});
    const incident=waiting[0]!;
    incident.at=response.absoluteSlot;incident.deadline=response.absoluteSlot+2;
    const repaired=send(response,{type:'respond',job:audit,hazardId:incident.hazardId!,
        character:'bluewhale',method:'root',mode:'local'});
    expect(repaired.campaign!.incidents.find(i=>i.hazardId===incident.hazardId)).toMatchObject({resolved:true,remedy:'root'});
    expect(repaired.campaign!.libraryStamp?.remedy).toBe(t.id==='m7-book'?true:undefined);
});
it('keeps the cause private until diagnosis, pays only the measured side once and never invents old cash',()=>{
    for(const seed of [730000,730002,730003,730004,730005,730006]){
        const s=setup(seed,13),j=find(s,rescue);
        expect(info(s,rescue)).toMatchObject({cause:null,bounty:0,hotspot:null});
        if(j.handover?.kind!=='rescue')throw Error('rescue');
        j.status='review';j.deadline=20;j.quality=97;
        const cause=c.commissions.find(t=>t.id===j.template)!.hazards![j.handover.hotspot==='loop'?0:1]!;
        const finish={type:'deliver',job:rescue} as const;
        j.handover.speedup=2.99;j.handover.diagnosed=true;
        expect(info(s,rescue)).toMatchObject({cause,bounty:0});
        const paid=(state:State)=>state.ledger.filter(l=>l.reason.startsWith('hazard:'));
        expect(paid(send(s,finish))).toEqual([]);
        j.handover.speedup=3;
        const quote=getViewModel(s,c).jobs.find(x=>x.id===rescue)!.settlement;
        expect(quote).toMatchObject({rescueBounty:cause.bounty});
        expect(quote).toEqual(settlement(s,c,j));
        const result=send(s,finish);
        expect(result.cash-s.cash).toBeCloseTo(quote.net,2);
        expect(settlement(result,c,find(result,rescue)).net).toBe(quote.net);
        expect(paid(result)).toEqual([{reason:'hazard:'+rescue+':'+cause.id,amount:cause.bounty,slot:s.absoluteSlot}]);
        expect(dispatchCommand(result,finish,c).state).toBe(result);
        const old=structuredClone(result);old.ledger=old.ledger.filter(l=>!l.reason.startsWith('hazard:'));
        expect(paid(old)).toEqual([]);
        expect(settlement(old,c,find(old,rescue)).net).toBeCloseTo(quote.net-cause.bounty,2);
        expect(old.campaign!.rewardedHazards).toHaveLength(1);
    }
});
it('uses the default table for both kinds when a brief omits hazards',()=>{
    const catalog=structuredClone(c);
    for(const t of catalog.commissions)if(t.kind)delete t.hazards;
    const table=catalog.campaign!.handover!.hazards;
    const seed=730003;
    expect(getViewModel(setup(seed,1,4,catalog),catalog).jobs.find(j=>j.id===audit)!.handover)
        .toMatchObject({bountyPool:sum(table)});
    for(const [index,hotspot] of (['loop','retry'] as const).entries()){
        const s=setup(seed,13,4,catalog),j=find(s,rescue);
        if(j.handover?.kind!=='rescue')throw Error('rescue');
        j.status='review';j.deadline=20;j.quality=97;
        Object.assign(j.handover,{hotspot,speedup:3,diagnosed:true});
        const cause=table[index]!,vm=getViewModel(s,catalog).jobs.find(x=>x.id===rescue)!;
        expect(vm.handover).toMatchObject({cause});
        expect(vm.settlement).toMatchObject({rescueBounty:cause.bounty});
        const end=replayCommands(s,[{type:'deliver',job:rescue}],catalog);
        expect(end.ledger.filter(row=>row.reason.startsWith('hazard:'))).toEqual([
            {reason:'hazard:'+rescue+':'+cause.id,amount:cause.bounty,slot:s.absoluteSlot}
        ]);
    }
});
it('uses actual R1 and QwQ coverage for detection, forecast and the frozen noise floor',()=>{
    for(const [id,flagship,base] of [['bluewhale','bluewhale.r1','bluewhale.v3'],['qwen','qwen.qwq','qwen.2.5']] as const){
        const play=(version:string)=>{
            const initial=setup(730003);initial.actors.find(a=>a.id===id)!.version=version;
            const s=send(initial,{type:'accept',job:audit},{type:'assign',job:audit,route:'audit',
                team:[member('llama'),member(id,'reviewer')]});
            const before=hash(s),projection=forecastAssignment(s,c,find(s));
            expect(hash(s)).toBe(before);
            const shifted=send(s,step),h=find(shifted).handover!;
            if(h.kind!=='legacy')throw Error('audit');
            let end=shifted;
            for(let i=0;i<24&&find(end).status==='working';i++)end=send(end,step);
            const j=find(end);
            if(j.handover?.kind!=='legacy'||!j.handover.frozen)throw Error('gate');
            return {points:h.detection+100*h.cleared,coverage:j.assurance??0,
                lower:projection.quality![0]!,floor:j.handover.frozen.floor};
        };
        const a=play(flagship),b=play(base);
        expect(a.points).toBeGreaterThan(b.points);
        expect(a.lower).toBeGreaterThan(b.lower);
        expect(a.floor).toBeCloseTo(0,1);expect(b.floor).toBe(-5);
        expect(a.coverage).toBeGreaterThan(99);expect(b.coverage).toBe(0);
    }
});
it('rejects duplicate hazards and swapped kinds, hashes only the mechanical part of hazard data',()=>{
    const source=(id:string)=>JSON.parse(readFileSync(new URL('../../../content/campaign/m7-'+id+'.json',import.meta.url),'utf8'));
    const data=source('handover'),a=data.briefs[1],h=a.hazards[0];
    const load=()=>withExpansion(loadLivingCityContent(),source('activation'),source('studio'),data,
        source('families'),source('origins'),source('arena'),undefined);
    const rules=hashRules(load());
    h.name='重译';expect(hashRules(load())).toBe(rules);
    h.bounty--;expect(hashRules(load())).not.toBe(rules);
    a.hazards.push(h);expect(load).toThrow();a.hazards.pop();
    a.kind='rescue';expect(load).toThrow();
});
