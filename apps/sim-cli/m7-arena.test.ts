import {expect,it} from 'vitest';
import {loadCityCandidate,loadLivingCityContent} from 'oot-content';
import {
    previewPeriod,liquidCash,createInitialState,dispatchCommand,getViewModel,arenaView,availableCompute,activityEffects,
    type ArenaCommand,type State,type Cup,type Move,type Tier,type Command
} from 'oot-core';
import {save,restore,hash,hashRules} from 'oot-persistence';
const c=loadCityCandidate();
const first=730074;
const crew=['bluewhale','qwen'];
const football=['mistral','llama'];
const step={type:'advance'} as const;
function act(s:State,cmd:Command){
    const r=dispatchCommand(s,cmd,c);
    if(r.error)throw Error(JSON.stringify([r.error,cmd,s.absoluteSlot]));
    return r.state;
}
function reject(s:State,cmd:unknown,code:string){
    const before=hash(s),r=dispatchCommand(s,cmd,c);
    expect(r.error).toBe(code);expect(r.events).toEqual([]);
    expect(r.state).toBe(s);expect(hash(s)).toBe(before);
}
const enter=(cup:Cup='bridge',team=crew,tier:Tier='quick'):ArenaCommand=>({type:'arena',action:'enter',cup,team,tier});
const active=(s:State)=>s.campaign!.arena!.active!.match;
const play=(s:State,move:Move):ArenaCommand=>({type:'arena',action:'play',id:active(s).id,move});
function advance(s:State,count:number){
    for(let i=0;i<count;i++)s=act(s,step);
    return s;
}
const opening=(seed=first,slot=50)=>advance(createInitialState(c,seed),slot);
const view=(s:State)=>arenaView(s,c)!;
const last=(s:State)=>s.campaign!.arena!.history.at(-1)!;
const fork=(s:State,m:Move)=>last(act(s,play(s,m)));

it('opens at dusk only in even weeks, preserves the tape on Sunday and schedules a 112-slot season',()=>{
    const s=opening();
    for(const slot of [0,22,26,48,49,51,52,53,55,56,78,82,105,107,109,111,112,163,165,167]){
        const away={...s,absoluteSlot:slot};
        expect(view(away).info.open).toBe(false);
        reject(away,enter(),'ARENA_CLOSED');
    }
    for(const slot of [50,54,106,110,162,166,218,222]){
        expect(view({...s,absoluteSlot:slot}).info).toMatchObject({open:true,
            qualifier:slot%112>=106,season:Math.floor(slot/112)+1});
    }
    const h=act(s,enter()),done=act(h,play(h,'strip'));
    expect(done.absoluteSlot).toBe(50);
    const sunday=advance(done,4);
    expect(view(sunday).info).toMatchObject({open:true,played:true,next:106});
    expect(last(sunday)).toEqual(last(done));
    reject(sunday,enter('soccer',football),'ARENA_PLAYED');
    expect(active(act(advance(s,4),enter())).slot).toBe(54);
});
it('charges exactly once per team, splits cloud balances, reserves local capacity and spends a season ticket only once',()=>{
    const s=opening();s.cash=20000;s.quota=23;s.purchased=240;s.campaign!.chapter=2;
    for(const [tier,units,cash,energy] of [
        ['quick',0,0,8],['standard',60,0,12],['local',60,0,12],['full',180,150,16],['ticket',0,0,16]
    ] as const){
        const h=act(s,enter('soccer',football,tier));
        expect(active(h).bill.id).toBe(tier);
        expect(h.tokensUsed-s.tokensUsed).toBe(units);
        expect(s.cash-h.cash).toBe(cash);
        expect(h.ledger.length-s.ledger.length).toBe(cash?1:0);
        expect(h.resources.length-s.resources.length).toBe(units?1:0);
        expect(availableCompute(s)-availableCompute(h)).toBe(tier==='local'?60:0);
        expect(h.electricity).toBe(tier==='local'?6:0);
        expect(h.quota).toBe(units&&tier!=='local'?0:23);
        expect(h.purchased).toBe(240-(units&&tier!=='local'?units-23:0));
        for(const a of h.actors){
            expect(a.energy).toBe(100-(football.includes(a.id)?energy:0));
            if(football.includes(a.id))expect(a.busyUntil).toBe(51);
        }
        expect(view(h).info.ticket).toBe(tier!=='ticket');
        const done=act(h,play(h,'wing'));
        expect(done.resources).toEqual(h.resources);expect(done.ledger).toEqual(h.ledger);
        expect(done.campaign!.arena!.rng).toBe(h.campaign!.arena!.rng);
        if(tier==='ticket'){
            expect(view({...done,absoluteSlot:106}).info.ticket).toBe(false);
            expect(view({...done,absoluteSlot:162}).info.ticket).toBe(true);
        }
    }
    s.quota=10;s.purchased=49;
    reject(s,enter('bridge',crew,'standard'),'OUT_OF_TOKENS');
    s.localCapacity=59;
    reject(s,enter('bridge',crew,'local'),'OUT_OF_TOKENS');
    s.campaign!.chapter=1;reject(s,enter('bridge',crew,'ticket'),'ARENA_TICKET');
});
it('quotes the two-slot Sunday debt cliff in cents, including electricity, subscription and loan interest',()=>{
    const s=opening(first,54);
    s.electricity=11.47;s.campaign!.subscription=1;s.loan=150;
    s.cash=10588.97;
    // The original cash-only check showed ¥0 here and allowed a ¥150 shortfall.
    expect(view(s).fees.find(f=>f.id==='full')).toMatchObject({monday:-150,blocked:'cash'});
    reject(s,enter('bridge',crew,'full'),'ARENA_CASH');
    s.cash=2300+8000+120+7.5+11.47+150+149.99;
    const quote=view(s);
    expect(quote.cash).toEqual({principal:150,liquid:10588.96,advances:0,slot:56,subscription:120,interest:7.5,debt:8000,weekly:2431.47,net:149.99});
    expect(quote.fees.find(f=>f.id==='full')).toMatchObject({monday:-.01,blocked:'cash'});
    reject(s,enter('bridge',crew,'full'),'ARENA_CASH');
    s.cash=10738.97;
    const h=act(s,enter('bridge',crew,'full'));
    expect(active(h).bill.monday).toBe(0);
    const monday=advance(act(h,play(h,'strip')),2);
    expect(monday.cash).toBe(150);
    expect(liquidCash(monday)).toBe(0);
    expect(monday.crisisSince).toBeNull();
    expect(monday.debtPaid).toBe(true);
    expect(monday.ledger.slice(-3).map(x=>x.amount)).toEqual([-2431.47,-7.5,-8000]);
    const short=opening(first,54);
    expect(view(short).fees.filter(f=>!f.blocked).map(f=>f.id)).toEqual(['quick']);
    expect(active(act(short,enter())).bill.monday).toBe(-7600);
});
it('protects open advances in the projected cash line even after taking out a loan',()=>{
    const s=opening(first,54);
    const j=s.jobs.at(-1)!;
    j.advance=135.25;
    s.cash=10580;
    for(const status of ['working','accepted','review','waiting','pre-review','hotspot'] as const){
        j.status=status;
        expect(view(s).cash).toMatchObject({advances:135.25,liquid:10444.75,net:144.75});
        expect(view(s).fees.find(f=>f.id==='full')).toMatchObject({monday:-5.25,blocked:'cash'});
        reject(s,enter('bridge',crew,'full'),'ARENA_CASH');
    }
    j.status='working';
    const borrowed=act(s,{type:'loan',amount:1000});
    expect(view(borrowed).cash).toMatchObject({net:94.75,principal:1000,advances:135.25});
    reject(borrowed,enter('bridge',crew,'full'),'ARENA_CASH');
    j.status='delivered';
    expect(view(s).cash.advances).toBe(0);
    expect(view(s).fees.find(f=>f.id==='full')).toMatchObject({monday:130,blocked:null});
});
it('blocks collisions and explains who owns the evening in both directions',()=>{
    const s=opening();
    const tea={type:'campaign',action:'tea',id:'all'} as const;
    const day=act(s,tea);
    reject(day,enter(),'ACTOR_BUSY');
    expect(view(day).roster[0]!.owner).toBe('tea');
    const busy=act(s,enter());
    const after=act(busy,play(busy,'strip'));
    const rest=act(after,tea);
    expect(rest.actors[0]!.energy).toBe(after.actors[0]!.energy);
    s.campaign!.software.push('versioncontrol');
    const work=act(s,{type:'campaign',action:'develop',id:'qwen',target:'cat_linter'});
    expect(view(work).roster.find(x=>x.id==='qwen')?.owner).toBe('plugin');
    reject(work,enter(),'ACTOR_BUSY');
    s.campaign!.finale!.expeditions.push({actor:'qwen',world:'paper',until:52,claimed:false});
    reject(s,enter(),'ACTOR_BUSY');
    expect(view(s).roster.find(x=>x.id==='qwen')?.owner).toBe('expedition');
    s.actors[0]!.energy=7;
    reject(s,enter('bridge',['bluewhale']),'TIRED');
});
it('resumes the same halftime with a frozen clock, identical decision stream and no public RNG cursor',()=>{
    const seed=first;
    const pref:Command[]=[...Array<Command>(50).fill(step),enter()];
    const s=opening(),h=act(s,enter());
    const raw=save(c,seed,pref,h);
    const v=getViewModel(h,c);
    expect(v.campaign).not.toHaveProperty('arena');
    expect(JSON.stringify(v.arena)).not.toMatch(/"rng"|"secret"/);
    expect(v.arena!.info.weather).toBe('sun');
    expect(v.arena!.halftime!.board).toMatchObject({weather:'sun'});
    v.arena!.halftime!.team.players[0]!.id='tampered';
    expect(active(h).team.players[0]!.id).toBe('bluewhale');
    for(const cmd of [step,enter(),{type:'loan',amount:20},{type:'campaign',action:'visit',id:'library'},
        {type:'staff',action:'roster',front:crew,aides:[]},{type:'campaign',action:'ending',id:'independent'}])
        reject(h,cmd,'ARENA_HALFTIME');
    expect(previewPeriod(h,c)).toMatchObject({blocked:'arena-halftime',working:[],resting:[],bills:[]});
    expect(activityEffects(h,c,step).error).toBe('ACTIVITY_NOT_SUPPORTED');
    const decision=play(h,'strip');
    for(let pass=0;pass<2;pass++){
        const back=restore(c,raw).state;
        expect(back).toEqual(h);
        expect(back.rng).toEqual(s.rng);
        const result=act(back,decision);
        expect(result).toEqual(act(h,decision));
        expect(result.absoluteSlot).toBe(s.absoluteSlot);
        expect(result.rng).toEqual(s.rng);
        expect(result.campaign!.arena!.entries).toBe(1);
        expect(result.campaign!.arena!.rng).toBe(h.campaign!.arena!.rng);
        expect(last(result)).toMatchObject({won:true,mood:1,prizes:['bridge']});
        expect(restore(c,save(c,seed,[...pref,decision],result)).state).toEqual(result);
        reject(result,decision,'ARENA_EXPIRED');
    }
});
it('rejects malformed entries with lossless command validation, never executing fields or consuming a draw',()=>{
    const s=opening();
    for(const team of [[],['qwen','qwen'],['qwen','llama','mistral'],['constructor'],['absent']])
        reject(s,enter('bridge',team),'ARENA_TEAM');
    reject(s,enter('soccer',['qwen']),'ARENA_TEAM');
    reject(s,{...enter(),cup:'unknown'},'INVALID_ARENA');
    reject(s,{...enter(),tier:'constructor'},'INVALID_ARENA');
    reject(s,{...enter(),score:1},'INVALID_ARENA');
    let touched=false;
    const getter=()=>{touched=true;return 'enter';};
    reject(s,Object.defineProperty(enter(),'action',{get:getter}),'INVALID_ARENA');
    reject(s,enter('bridge',Object.defineProperty([...crew],0,{get:getter})),'INVALID_ARENA');
    reject(s,enter('bridge',Object.defineProperty([...crew],'hidden',{value:1})),'INVALID_ARENA');
    expect(touched).toBe(false);
    const h=act(s,enter());
    reject(h,play(h,'wing'),'INVALID_ARENA');
    reject(h,{...play(h,'strip'),id:'wrong'},'ARENA_EXPIRED');
    const old=loadLivingCityContent(),before=createInitialState(old,first);
    expect(dispatchCommand(before,enter(),old).error).toBe('ARENA_LOCKED');
    const copy=structuredClone(c);copy.campaign!.arena!.fees[0]!.energy++;
    expect(hashRules(copy)).not.toBe(hashRules(c));
});
it('switches the optimal bridge design under the same rival across three forecasts',()=>{
    const plans=[730074,730071,730072].map(seed=>act(opening(seed),enter()));
    const same=plans.map(s=>active(s));
    expect(same.map(m=>m.rival)).toEqual([1,1,1]);
    for(const m of same)expect(m.team).toEqual(same[0]!.team);
    const best=plans.map(h=>(['strip','guard','cable'] as const).map(m=>fork(h,m))
        .sort((a,b)=>b.end.home-a.end.home)[0]!);
    expect(best.map(x=>[x.won,x.end.move])).toEqual([[true,'strip'],[true,'guard'],[true,'cable']]);
    const calm=plans[0]!,wind=plans[1]!;
    expect(fork(calm,'guard').won).toBe(false);
    expect(fork(wind,'strip')).toMatchObject({basin:true,won:false,end:{failed:expect.arrayContaining([7])}});
    const pro=opening(730071);
    const a=pro.actors[0]!;
    pro.campaign!.relations[a.id]!.bonuses[a.version]={reason:10};
    pro.cash=20000;
    const elite=act(pro,enter('bridge',[a.id],'full'));
    expect(active(elite).team.players[0]!.reason).toBe(10);
    expect(fork(elite,'strip')).toMatchObject({won:false,end:{failed:expect.arrayContaining([7])}});
});
it('crosses the soccer result on the same roster with a different opposition line and never gifts a goal to defenders',()=>{
    const press=act(opening(730073),enter('soccer',football));
    const block=act(opening(730108),enter('soccer',football));
    expect(active(press).team).toEqual(active(block).team);
    expect(active(press).rival).toBe(active(block).rival);
    expect(fork(press,'wall')).toMatchObject({won:false,end:{home:0,away:1}});
    expect(fork(press,'wing')).toMatchObject({won:true,end:{home:2,away:1}});
    expect(fork(block,'wall')).toMatchObject({won:true,end:{home:1,away:0}});
    expect(fork(block,'wing')).toMatchObject({won:false,end:{home:1,away:2}});
    const tie=opening(730071),without=act(tie,enter('soccer',football));
    expect(fork(without,'link').won).toBe(false);
    tie.campaign!.duos=['mistral-llama'];
    const pair=act(tie,enter('soccer',football));
    expect(active(pair).team.duo).toBe(true);
    expect(fork(pair,'link').won).toBe(true);
    expect(fork(pair,'wing').won).toBe(false);
});
it('keeps a daytime job and morning roster lock while rejecting real overtime at dusk',()=>{
    const s=opening();
    const job=s.jobs.find(j=>j.status==='posted')!.id;
    const accepted=act(s,{type:'accept',job});
    const task=act(accepted,{type:'assign',job,team:[{character:'qwen',role:'worker',mode:'local'}]});
    const h=act(task,enter('bridge',['qwen']));
    expect(h.jobs).toEqual(task.jobs);
    expect(h.campaign!.office).toEqual(task.campaign!.office);
    const after=act(h,play(h,'strip'));
    reject(after,{type:'overtime',character:'qwen'},'NO_ACTIVE_ACTOR');
    const busy=act(task,{type:'overtime',character:'qwen'});
    expect(view(busy).roster.find(x=>x.id==='qwen')!.owner).toBe('overtime');
    reject(busy,enter('bridge',['qwen']),'ACTOR_BUSY');
});
