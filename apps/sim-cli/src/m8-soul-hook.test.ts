import {readFileSync,existsSync} from 'node:fs';
import {expect,it} from 'vitest';
import {loadCityCandidate,loadLivingCityContent,applySistersSoulPack} from 'oot-content';
import {withExpansion,sistersSoulPackSchema} from 'oot-content/browser';
import {hash,hashRules} from 'oot-persistence';
import {createInitialState,dispatchCommand,forecastAssignment,getViewModel,
    type Command,type Content,type State,type DuoBonus} from 'oot-core';

const path=(id:string)=>new URL('../../../content/campaign/m7-'+id+'.json',import.meta.url);
const source=(id:string):unknown=>JSON.parse(readFileSync(path(id),'utf8'));
const expand=(soul?:unknown)=>withExpansion(loadLivingCityContent(),source('activation'),source('studio'),
    source('handover'),source('families'),source('origins'),source('arena'),soul);
const original=expand(),p=original.campaign!,family=p.families!.familyId;
const sisters=Object.keys(family).filter(a=>family[a]!==a);
const first='bluewhale_flash',other='bluewhale',pair=other+'-'+first;
const text=(id:string)=>({speaker:id,zh:'早上好，'+id,en:'Morning, '+id});
function fixture(bonus:DuoBonus={kind:'efficiency',value:.09}){
    const barks=Object.fromEntries(sisters.map(id=>{
        const set=structuredClone(p.living!.barks[id]!);
        set.stage.tired[0]=['我在听，'+id,'Still listening, '+id];
        return [id,set];
    }));
    const extraStories=sisters.flatMap(character=>[42,65,85].map((affinity,i)=>({
        id:character+'-bond-'+(i+2),character,affinity,text:'一枚邮票',textEn:'A stamp',
        choices:[{label:'寄出',labelEn:'Send',mood:2,affinity:3,research:2},
            {label:'收藏',labelEn:'Keep',mood:4,affinity:5,research:0}]
    })));
    const duos=sisters.map(id=>{
        const partner=family[id]!,actors=[partner,id].sort();
        return {actors,id:actors.join('-'),title:'拍档',titleEn:'Team',desc:'同桌',descEn:'Deskmates',
            bonus:{...bonus},minDeliveries:2,banter:actors.map(text)};
    });
    const threads=Array.from({length:16},(_,i)=>{
        const actor=sisters[i%sisters.length]!,mate=family[actor]!;
        return {id:'welcome-'+i,title:'早安',titleEn:'Morning',trigger:{kind:'recruit',value:actor},
            messages:[text(actor),text(mate),text(actor)],replies:[actor,mate].map(targetActor=>({
                label:'挥手',labelEn:'Wave',targetActor,responseZh:'收到',responseEn:'Thanks'
            }))};
    });
    return {barks,extraStories,duos,threads};
}
it('keeps absent content optional, shares the browser schema and detaches the merged additions',()=>{
    const disk=new URL('../../../content/campaign/m8-sisters-soul.json',import.meta.url);
    const actual=loadCityCandidate();
    expect(hash(actual)).toBe(hash(existsSync(disk)?expand(JSON.parse(readFileSync(disk,'utf8'))):original));
    const base=structuredClone(original),data=fixture(),before=hash(data);
    expect(sistersSoulPackSchema.safeParse(data).success).toBe(true);
    expect(applySistersSoulPack(base,data)).toBe(base);
    expect(hash(data)).toBe(before);
    expect(hash(base)).toBe(hash(expand(data)));
    const normalized=fixture();
    for(const row of normalized.extraStories)if(row.affinity===42)row.affinity=40;
    expect(hash(expand(normalized))).toBe(hash(base));
    const merged=base.campaign!,l=merged.living!;
    expect(merged.stories).toHaveLength(p.stories!.length+42);
    expect(l.duos).toHaveLength(26);expect(l.threads).toHaveLength(36);
    for(const id of sisters){
        expect(merged.stories!.filter(x=>x.character===id).map(x=>x.affinity)).toEqual([20,40,65,85]);
        expect(l.barks[id]).toEqual(data.barks[id]);
    }
    expect(l.barks.qwen).toEqual(p.living!.barks.qwen);
    data.barks[first]!.stage.tired[0]![0]='edited';
    expect(l.barks[first]!.stage.tired[0]![0]).not.toBe('edited');
    const rules=hashRules(base);
    l.threads[0]!.title='edited';l.duos.at(-1)!.banter[0]!.en='edited';
    expect(hashRules(base)).toBe(rules);
    l.duos.at(-1)!.bonus.value=.08;
    expect(hashRules(base)).not.toBe(rules);
    expect(()=>applySistersSoulPack(base,fixture())).toThrow('DUPLICATE_SOUL_ID');
});

it('rejects incomplete packs, out-of-range values, wrong tiers, cross-references and collisions atomically',()=>{
    const c=structuredClone(original),before=hash(c);
    for(const damage of [
        (x:ReturnType<typeof fixture>)=>Object.assign(x,{unexpected:1}),
        x=>x.extraStories.pop(), x=>x.extraStories[0]!.affinity=41,
        x=>x.extraStories[0]!.character=other, x=>x.extraStories[0]!.choices[0]!.mood=9,
        x=>delete x.barks[first],x=>x.barks[first]!.stage.tired.pop(),
        x=>x.barks[first]!.social.chat[1][0]=' ',x=>Object.assign(x.barks[first]!.work,{extra:['a','b']}),
        x=>x.duos[0]!.actors.reverse(),x=>x.duos[0]!.minDeliveries=1,
        x=>x.duos[0]!.bonus.value=.7,x=>x.duos[0]!.banter[0]!.speaker='llama',
        x=>x.threads[0]!.trigger.value='missing', x=>x.threads[0]!.messages[0]!.speaker='missing',
        x=>x.threads[0]!.replies[0]!.targetActor='missing',x=>x.threads[0]!.id=p.living!.duos[0]!.id
    ] as ((x:ReturnType<typeof fixture>)=>unknown)[]){
        const data=fixture();damage(data);
        expect(()=>applySistersSoulPack(c,data)).toThrow();
        expect(hash(c)).toBe(before);
    }
    expect(()=>expand(null)).toThrow();
});

function setup(bonus:DuoBonus){
    const c=applySistersSoulPack(structuredClone(original),fixture(bonus));
    c.balance!.eventChance=0;
    const s=createInitialState(c,730010);
    s.actors.push({...s.actors[0]!,id:first,version:'flash.v1'});
    const p=s.campaign!;
    p.relations[first]=structuredClone(p.relations[other]!);
    p.duty!.front.push(first);
    const team=[first,other].map(character=>({character,role:'worker',mode:'cloud'} as const));
    for(const i of [0,1])s.jobs.push({...s.jobs[0]!,team,id:'past-'+i,status:'delivered'});
    return {s,c,team};
}
function send(s:State,c:Content,cmd:Command){
    const r=dispatchCommand(s,cmd,c);
    expect(r.error,JSON.stringify(cmd)).toBeNull();return r.state;
}
const unlock={type:'campaign',action:'duo',id:pair} as const;
it('unlocks the authored thread and story at the real trigger, including the 39/40 boundary',()=>{
    const {c,s}=setup({kind:'quality',value:4});
    const id='welcome-'+sisters.indexOf(first),r=s.campaign!.relations[first]!;
    expect(getViewModel(s,c).living.threads.some(t=>t.id===id)).toBe(true);
    r.affinity=39;
    const story={type:'campaign',action:'story',id:first+'-bond-2',target:'0'} as const;
    expect(dispatchCommand(s,story,c).error).toBe('STORY_LOCKED');
    r.affinity=40;
    expect(send(s,c,story).campaign!.relations[first]!.stories).toContain(story.id);
    const reply={type:'campaign',action:'chat-reply',id,target:'0'} as const;
    const next=send(s,c,reply);
    expect(next.campaign!.relations[first]!.affinity).toBe(42);
    expect(dispatchCommand(next,reply,c).error).toBe('THREAD_LOCKED');
});
it.each(['efficiency','quality','energySave','defectGuard'] as const)('applies %s through the live scheduler and forecast',kind=>{
    const {s,c,team}=setup({kind,value:{efficiency:.09,quality:4,energySave:2,defectGuard:1}[kind]});
    // Same crew and rolls. A zero first word exercises the first defect and its guard.
    s.rng.quality=1;
    const job='0-0';
    const run=(start:State)=>{
        const accepted=send(start,c,{type:'accept',job});
        const assigned=send(accepted,c,{type:'assign',job,team});
        const before=hash(assigned);
        const forecast=forecastAssignment(assigned,c,assigned.jobs[0]!);
        expect(hash(assigned)).toBe(before);
        let state=send(assigned,c,{type:'advance'});
        const firstJob=state.jobs[0]!,energy=state.actors[0]!.energy;
        for(let i=0;i<20&&state.jobs[0]!.status==='working';i++)state=send(state,c,{type:'advance'});
        expect(state.jobs[0]!.status).toBe('review');
        return {firstJob,energy,forecast,quality:state.jobs[0]!.quality};
    };
    const on=run(send(s,c,unlock)),off=run(s);
    if(kind==='efficiency'){
        expect(on.forecast.studio!.firstWP).toBe(on.firstJob.progress);
        expect(on.firstJob.progress).toBeGreaterThan(off.firstJob.progress);
    }else if(kind==='quality'){
        expect(on.forecast.quality![0]!-off.forecast.quality![0]!).toBeCloseTo(4);
        expect(on.quality-off.quality).toBeCloseTo(4);
    }else if(kind==='energySave'){
        expect(on.energy-off.energy).toBe(2);
        // The basic desk itself costs 2 energy above the 15-point shift.
        expect(on.forecast.firstSlot.members[0]!.energyCost).toBe(100-on.energy);
        expect(off.forecast.firstSlot.members[0]!.energyCost-on.forecast.firstSlot.members[0]!.energyCost).toBe(2);
    }else expect(on.firstJob.defects).toBeLessThan(off.firstJob.defects);
});
it('applies a category-specific clarification pair only to eligible jobs in the same scene',()=>{
    const {s,c}=setup({kind:'clarify',value:.12,category:'code'});
    const next=send(s,c,unlock),view=getViewModel(next,c);
    const job=view.jobs.find(j=>j.template==='bugs')!,chance=view.actors.find(a=>a.id===other)!.clarifyChance;
    expect(job.clarifyByActor![other]).toBeCloseTo(chance+.12);
    const cmd={type:'clarify',job:job.id,character:other} as const;
    // Pick an identical roll inside the 12-point interval, without changing game rules.
    let cursor=0;
    for(let i=1;i<65536;i++){
        let x=i;x^=x<<13;x^=x>>>17;x^=x<<5;
        const roll=(x>>>0)/4294967296;
        if(roll>=chance&&roll<chance+.12){cursor=i;break;}
    }
    expect(cursor).toBeGreaterThan(0);
    s.campaign!.clarifyRng=next.campaign!.clarifyRng=cursor;
    const hidden=(state:State)=>state.jobs.find(j=>j.id===job.id)!.hidden;
    expect(hidden(send(s,c,cmd))).toBe(job.hidden);
    expect(hidden(send(next,c,cmd))).toBe(job.hidden-1);
    const actor=next.campaign!.relations[first]!;
    actor.location='canteen';actor.locationUntil=1;
    expect(getViewModel(next,c).jobs.find(j=>j.id===job.id)!.clarifyByActor![other]).toBe(chance);
});
