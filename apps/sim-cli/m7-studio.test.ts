import {expect,it} from 'vitest';
import {loadCityCandidate} from 'oot-content';
import {createInitialState,dispatchCommand,forecastAssignment,weekConflict,compareOffice,
    gridFor,levelOf,migrateStudio,syncGrid,planOffice,seating,stationDetail,combos,officeCommand,
    availableCompute,repairCost,kitFactors,teamFactors,rewardProject,starsOf,closeStudioWeek,
    type State,type Command,type Member} from 'oot-core';

const c=loadCityCandidate();
c.balance!.eventChance=0;
const fresh=()=>createInitialState(c,730020);
const life=(action:Extract<Command,{type:'campaign'}>['action'],id:string,target?:string):Command=>
    ({type:'campaign',action,id,...(target?{target}:{})});
const worker=(character:string,role:Member['role']='worker',mode:Member['mode']='local'):Member=>({character,role,mode});
function go(s:State,...cmds:Command[]){
    for(const cmd of cmds){
        const r=dispatchCommand(s,cmd,c);
        if(r.error)throw Error(JSON.stringify([cmd,s.absoluteSlot,r.error]));
        s=r.state;
    }
    return s;
}
function fail(s:State,cmd:Command,code:string){
    const before=structuredClone(s),r=dispatchCommand(s,cmd,c);
    expect(r.error).toBe(code);expect(r.state).toBe(s);expect(s).toEqual(before);
}
const run=(s:State,n=1)=>go(s,...Array.from({length:n},()=>({type:'advance'} as const)));
function job(s:State,n:number,...team:Member[]){
    const id='0-'+n;
    return go(s,{type:'accept',job:id},{type:'assign',job:id,team});
}
function add(s:State,...pairs:[string,string|null][]){
    const o=s.campaign!.office!;
    return go(s,officeCommand([...o.items,...pairs.map(([kind,slot],i)=>({kind,slot,id:'new:'+i}))],o.revision));
}
function studio(){
    const s=fresh();
    s.cash=80000;s.reputation=30;
    const p=s.campaign!;
    p.chapter=3;p.research=200;p.software=c.campaign!.software.map(x=>x.id);
    return s;
}
function installed(s:State){return s.campaign!.office!.items.filter(i=>i.slot?.startsWith('server-'))}

for(const [n,old] of [120,200,800,3000,10000,24000].entries())it('physical migration Lv.'+n+' on both sides of the garage',()=>{
    for(const chapter of [0,1,2,4])for(const start of ['empty','installed','stored']){
        const s=job(fresh(),0,worker('qwen'));
        const p=s.campaign!,o=p.office!;
        if(start!=='empty'){
            o.items.push({id:'f6',kind:'server',slot:start==='stored'?null:'server-2'},
                {id:'f7',kind:'server',slot:null});
            o.nextId=8;
        }
        delete p.studio;p.hardware.compute=n;p.chapter=chapter;s.localCapacity=old;
        const ledger=structuredClone(s.ledger),reserved=structuredClone(o.reservations);
        migrateStudio(s);
        const expectCaps=[120,1800,1560,3000,10000,24000];
        expect(s.localCapacity).toBe(chapter===0&&n?Math.max(600,old!):expectCaps[n]);
        expect(s.localCapacity).toBeGreaterThanOrEqual(old!);
        if(!chapter)expect(installed(s).every(x=>['server','mini-node'].includes(x.kind))).toBe(true);
        if(start!=='empty')expect(o.nextId).toBe(8);
        expect(o.reservations).toEqual(reserved);
        expect(o.items.length).toBe(new Set(o.items.map(x=>x.id)).size);
        expect(s.ledger).toEqual(ledger);
        const same=structuredClone(s);migrateStudio(s);expect(s).toEqual(same);
        expect(run(s).jobs[0]!.progress).toBeGreaterThan(0);
        if(!chapter){p.chapter=1;syncGrid(s);expect(s.localCapacity).toBeGreaterThanOrEqual(old!);}
    }
});

it('charges hardware differences once, never doubles capacity and keeps lounge upgrades',()=>{
    let s=add(fresh(),['server','server-1']);
    const upgrade=(kind:string)=>{
        const o=s.campaign!.office!;
        return officeCommand(o.items.map(i=>i.slot==='server-1'?{...i,kind}:i),o.revision);
    };
    s=go(s,upgrade('mini-node'));expect(s.cash).toBe(4400);expect(s.localCapacity).toBe(360);
    fail(s,upgrade('gpu-rack'),'FACILITY_CHAPTER');
    s.campaign!.chapter=3;s.cash=50000;
    s=go(s,upgrade('gpu-rack'));expect(s.cash).toBe(47800);expect(s.localCapacity).toBe(1560);
    s=go(s,upgrade('liquid-rack'));expect(s.cash).toBe(43400);
    s=go(s,upgrade('quantum-cluster'));expect(s.cash).toBe(34100);
    s=add(s,['quantum-cluster','server-2']);expect(s.localCapacity).toBe(24000);
    expect(gridFor(installed(s)).saving).toBe(.15);
    const items=[{id:'1',slot:'lounge-1',kind:'espresso-bar'},{id:'2',slot:'lounge-2',kind:'nap-pod'},
        {id:'3',slot:'meeting-1',kind:'arch-board'}];
    expect(combos(items,1)).toMatchObject({tea:true,brainstorm:true});
    expect(combos(items,0).brainstorm).toBe(false);
});

it('preserves locked jobs, honors work-only preferences and reports empty and occupied fallbacks',()=>{
    let s=go(fresh(),life('pin','llama','work-3'),life('pin','mistral','work-3'),life('pin','qwen','work-4'));
    s=job(s,0,worker('llama'),worker('mistral','reviewer'));
    const seat=(id:string)=>seating(s).find(x=>x.id===id)!;
    expect(seat('llama').slot).toBe('work-3');expect(seat('mistral')).toMatchObject({slot:'meeting-1',fallback:null});
    s=go(s,life('pin','bluewhale','work-3'),life('pin','llama','work-2'));
    s=job(s,1,worker('qwen'),worker('bluewhale'));
    expect(seat('llama').slot).toBe('work-3');expect(seat('bluewhale').fallback).toBe('reserved');
    expect(seat('qwen').fallback).toBe('empty');
    const assigned=structuredClone(s.campaign!.office!.reservations);
    s.campaign!.office!.items.reverse();expect(planOffice(s,c)).toEqual(assigned);
});

it('fan and heat obey room rows, opt-in, focus shield and the exact GLM trait',()=>{
    const spec=studio();spec.campaign!.chapter=4;
    let s=add(spec,['standard','work-4'],['standard','work-8'],['standard','work-12'],
        ['standard','work-16'],['gpu-rack','server-1'],['liquid-rack','server-2']);
    const at=(slot:number,id:string)=>{
        const o=s.campaign!.office!,desk=o.items.find(i=>i.slot==='work-'+slot)!;
        o.reservations={[id]:{job:'0-1',item:desk.id,seat:0,zone:'work'}};
        return stationDetail(s,c,id,'0-1','worker');
    };
    for(const slot of [4,8]){
        expect(at(slot,'qwen').stress).toBe(3);
        expect(at(slot,'glm')).toMatchObject({stress:0,efficiency:.15,source:'server-1'});
    }
    expect(at(12,'glm').efficiency).toBe(.1);
    s=go(s,life('fan',installed(s)[1]!.id,'on'));
    for(const n of [12,16])expect(at(n,'glm')).toMatchObject({stress:0,efficiency:.15,source:'server-2'});
    expect(at(16,'qwen').stress).toBe(0);
    s.campaign!.office!.items.find(i=>i.slot==='work-4')!.kind='focus-pod';
    expect(at(4,'qwen')).toMatchObject({source:null,stress:0,efficiency:.24});
});
it('moving occupied pairs projects real completion and costs without drawing randomness',()=>{
    const base=add(studio(),['mini-node','server-1']);
    const o=base.campaign!.office!;
    o.items[0]!.kind=o.items[2]!.kind='dual-coder';
    let s=go(base,life('pin','qwen','work-1'),life('pin','llama','work-3'));
    s=job(s,0,worker('llama'),worker('qwen'));
    const old=s.campaign!.office!;
    const next=go(s,officeCommand(old.items.map(i=>({...i,slot:i.slot==='work-3'?'work-2':i.slot==='work-2'?'work-3':i.slot})),old.revision));
    const seen=new Set<boolean>();
    for(let w=18;w<=60;w++){
        for(const a of [s,next]){a.jobs[0]!.work=w;a.jobs[0]!.deadline=40;}
        const before=structuredClone(next);
        const change=compareOffice(s,next,c)[0]!;
        expect(next).toEqual(before);
        const f=forecastAssignment(next,c,next.jobs[0]!);
        expect(f.studio!.desks.every(d=>d.pair&&d.active)).toBe(true);
        if(change.toWP===change.fromWP){expect(change.toWP).toBe(w);expect(change.improved).toBe(false);continue;}
        expect(change.toWP).toBeGreaterThan(change.fromWP);
        let actual=next;
        while(actual.jobs[0]!.status==='working')actual=run(actual);
        expect(actual.absoluteSlot).toBe(change.after);expect(actual.electricity).toBeCloseTo(f.electricity,2);
        expect(change.improved).toBe(change.after!<change.before!);
        seen.add(change.improved);
        if(seen.size===2)break;
    }
    expect(seen.size).toBe(2);
    next.actors.find(a=>a.id==='qwen')!.energy=0;
    const alone=forecastAssignment(next,c,next.jobs[0]!);
    expect(alone.firstSlot.members[0]!.efficiency).toBe(.18);
    expect(weekConflict(next,c)).toBeNull();
    next.jobs[0]!.deadline=1;
    expect(weekConflict(next,c)?.id).toBe('0-0');
});
it('uses a single 3.5 WP batch by acceptance order, never granting attendance, or charging idle nights',()=>{
    const initial=go(fresh(),life('policy','night','on'));
    initial.absoluteSlot=3;
    const idle=run(initial);expect(idle.electricity).toBe(0);expect(availableCompute(idle)).toBe(120);
    let s=job(job(initial,1,worker('llama')),0,worker('qwen'));
    s.jobs[1]!.work=1;
    const before=structuredClone(s);s=run(s);
    expect(s.jobs[1]!.status).toBe('review');expect(s.jobs[0]!.progress).toBe(2.5);
    const rows=s.resources.filter(r=>r.automatic);
    expect(rows.map(r=>r.job)).toEqual(['0-1','0-0']);
    expect(s.electricity).toBeCloseTo(rows.reduce((a,b)=>a+Math.round(b.units*5)/100,0));
    expect(s.campaign!.relations.qwen!.xp).toBe(0);expect(s.jobs[0]!.weighted).toBeGreaterThan(0);
    expect(availableCompute(s)).toBe(102);
    expect(availableCompute(run(s))).toBe(120);
    expect(before.jobs[0]!.progress).toBe(0);
});

it('Monday rolls over without a prompt, Sat daytime works and Sunday cannot buy the bonus retroactively',()=>{
    const s=studio();s.absoluteSlot=20;
    const on=go(s,life('policy','weekend','on'));
    expect(run(job(on,0,worker('qwen'))).jobs[0]!.progress).toBeGreaterThan(0);
    const later=job(run(on,2),1,worker('llama'));
    fail(later,{type:'overtime',character:'llama'},'WEEKEND_REST');
    const sunday=run(on,7);
    fail(sunday,life('policy','weekend','off'),'POLICY_LOCKED');
    const exploit=run(s,7);
    fail(exploit,life('policy','weekend','on'),'POLICY_LOCKED');
    for(const x of [sunday,exploit]){
        x.actors[0]!.mood=40;x.campaign!.relations.bluewhale!.stress=60;
    }
    const yes=run(sunday),no=run(exploit);
    expect(yes.actors[0]!.mood-no.actors[0]!.mood).toBe(12);
    expect(no.campaign!.relations.bluewhale!.stress-yes.campaign!.relations.bluewhale!.stress).toBe(15);
    expect(yes.campaign!.studio).toMatchObject({policies:['weekend'],restMonday:28});
    expect(run(yes).absoluteSlot).toBe(29);
});

it('all six gear pieces have business routes, 120% copies, sockets and an enforced weekly lock',()=>{
    const base=studio();base.campaign!.completedProjectIds=['incubator'];
    rewardProject(base);rewardProject(base);
    expect(base.campaign!.studio!.kits).toHaveLength(1);
    let s=base;
    for(const d of c.campaign!.studio!.harnesses){
        if(d.id!=='qoder')s=go(s,life('craft',d.id));
        const cash=s.cash;
        s=go(s,life('craft',d.id));
        expect(cash-s.cash).toBe(Math.round(d.cost*1.2));
        fail(s,life('craft',d.id),'KIT_LIMIT');
    }
    expect(s.campaign!.studio!.kits).toHaveLength(12);
    fail(s,life('equip','qwen','dsh-1'),'KIT_LEVEL');
    expect([0,27,28,79,80].map(levelOf)).toEqual([1,1,2,2,3]);
    s.campaign!.relations.qwen!.xp=80;
    s=go(s,life('expertise','qwen','builder'),life('equip','qwen','dsh-1'));
    fail(s,life('expertise','qwen','editor'),'EXPERTISE_LOCKED');
    s=run(s);
    fail(s,life('equip','qwen','dsh-2'),'KIT_LOCKED');
    fail(s,life('equip','qwen','none'),'KIT_LOCKED');
    s.campaign!.relations.llama!.xp=28;
    s=go(s,life('equip','llama','opencode-1'));
    s.absoluteSlot=28;
    s=go(s,life('equip','qwen','codex-1'),life('policy','shared','on'));
    const m=worker('qwen');
    const j={...s.jobs[0]!,phase:1,team:[m],previousCrew:['qwen'],changedCrew:['qwen']};
    const warm=kitFactors(s,j,m);
    expect(warm.price).toBeCloseTo(.75*1.1);
    expect(warm.output).toBeCloseTo(1.2*1.05);
    j.previousCrew=[];
    expect(kitFactors(s,j,m).price).toBeCloseTo(.8*1.1);
    expect(kitFactors(s,{...j,phase:0},worker('llama')).output).toBe(1.18);
    expect(kitFactors(s,{...j,phase:0},worker('llama','worker','cloud')).output).toBe(1);
});

it('policy pairs are exclusive, repair stops at one and Management converts Qoder support',()=>{
    const s=go(studio(),life('policy','night','on'),life('policy','shared','on'),life('policy','strict','on'));
    expect(s.campaign!.studio!.policies).toEqual(['shared','strict']);
    expect(repairCost(true,true,true)).toBe(1);
    const base=s.jobs[0]!.work;
    const x=job(s,0,worker('qwen'));
    expect(x.jobs[0]!.work).toBeCloseTo(base*1.08);
    expect(forecastAssignment(x,c,x.jobs[0]!).studio!.gateWP).toBeCloseTo(base*.08);
    s.campaign!.completedProjectIds=['incubator'];rewardProject(s);
    s.campaign!.relations.mistral!.xp=28;
    const y=go(s,life('equip','mistral','qoder-1'));
    const j={...s.jobs[0]!,team:s.actors.map(a=>worker(a.id,a.id==='mistral'?'planner':'worker'))};
    expect(teamFactors(y,j,'mistral').help).toBe(1.04);
    y.campaign!.software=[];
    expect(teamFactors(y,j,'mistral').team).toBe(1);
    expect(teamFactors(y,j).team).toBe(.975);
});

it('eight repositories all grow, only the featured seasonal one earns tips, Stars unlock OpenCode',()=>{
    let s=studio();const plugins=c.campaign!.studio!.plugins;
    s.campaign!.software=['versioncontrol'];
    const id=plugins[0]!.id;
    fail(s,life('develop','qwen',id),'PLUGIN_WEEKEND');
    s.absoluteSlot=22;
    s=go(s,life('develop','qwen',id));
    fail(s,life('develop','qwen',id),'ACTOR_BUSY');
    for(const a of ['bluewhale','mistral','llama']){
        if(s.campaign!.studio!.plugins[id]!.progress===15)break;
        s=go(s,life('develop',a,id));
    }
    expect(s.campaign!.studio!.plugins[id]!.quality).toBeGreaterThan(0);
    for(const x of plugins.slice(1))s.campaign!.studio!.plugins[x.id]={stars:0,quality:80,progress:15,weighted:1200,by:['qwen']};
    s=go(s,...plugins.map(x=>life('feature',x.id)),life('feature',id));
    s.absoluteSlot=27;s=run(s);
    expect(s.ledger.filter(r=>r.reason.startsWith('plugin:')).map(r=>r.amount)).toEqual([240]);
    expect(s.campaign!.studio!.plugins[plugins[1]!.id]!.stars).toBe(29);
    expect(starsOf(s.campaign!.studio!)).toBeGreaterThanOrEqual(100);
    const free=go(s,life('craft','opencode'));expect(free.cash).toBe(s.cash);
    s.absoluteSlot=140;
    const tips:number[]=[];closeStudioWeek(s,c,(_,n)=>tips.push(n));expect(tips).toEqual([120]);
});
