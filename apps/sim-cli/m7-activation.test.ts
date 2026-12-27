import {readFileSync} from 'node:fs';
import {expect,it} from 'vitest';
import {affinityStage,availableCompute,createInitialState,dispatchCommand,getViewModel} from 'oot-core';
import type {Command,State} from 'oot-core';
import {loadCityCandidate} from 'oot-content';
import {convertLegacyNode,hash,restore,save} from 'oot-persistence';
import {restoreBrowser} from 'oot-persistence/browser';

const c=loadCityCandidate();
const fresh=()=>createInitialState(c,730006);
function send(s:State,cmd:Command){
    const before=hash(s),r=dispatchCommand(s,cmd,c);
    expect(hash(s)).toBe(before);
    expect(r.error,JSON.stringify(cmd)).toBeNull();
    return r.state;
}
function denied(s:State,cmd:unknown,reason:string){
    const before=hash(s),r=dispatchCommand(s,cmd,c);
    expect(r.error).toBe(reason);
    expect(r.state).toBe(s);
    expect(hash(s)).toBe(before);
    expect(r.events).toEqual([]);
}
const advance=(s:State)=>send(s,{type:'advance'});

it('verifies the original city game in its own worker, including seats, RNG and unpaid advances',async()=>{
    const text=readFileSync(new URL('../../harness/m7/source-0.17.1.json',import.meta.url),'utf8');
    expect(()=>restore(c,text)).toThrow('INCOMPATIBLE_SAVE');
    const a=await convertLegacyNode(c,text),b=await convertLegacyNode(c,text);
    const old=a.baseSnapshot.v2!.fullState!;
    expect(old.jobs[0]!.status).toBe('working');
    expect(a.state.campaign!.researchedVersions).toEqual([]);
    expect(a.state.rng).toEqual(old.rng);
    expect(a.state.cash).toBe(old.cash);
    expect(a.state.jobs).toEqual([
        {...old.jobs[0],acceptedOrder:0,credits:['qwen']},...old.jobs.slice(1)
    ]);
    expect(a.state.campaign!.office!.reservations).toEqual(old.campaign!.office!.reservations);
    expect(a.converted).toBe(b.converted);
    const command={type:'advance'} as const;
    const next=send(a.state,command);
    const out=save(c,next.seed,[command],next,a.baseSnapshot);
    expect((await restoreBrowser(c,out)).state).toEqual(next);
    const forged=JSON.parse(text);
    forged.commands[0].job='no-such-job';
    await expect(convertLegacyNode(c,JSON.stringify(forged))).rejects.toThrow('HASH_MISMATCH');
    const fake=JSON.parse(out);
    fake.baseSnapshot.v2.fullState.cash++;
    fake.baseSnapshotHash=hash(fake.baseSnapshot);
    expect(()=>restore(c,JSON.stringify(fake))).toThrow('HASH_MISMATCH');
});

it('supper follows the actual scene, paid meal, attendance and study exclude it',()=>{
    const s=fresh();s.absoluteSlot=2;
    const p=s.campaign!;
    for(const r of Object.values(p.relations)){r.hunger=83;r.stress=24;r.affinity=20;}
    const natural=advance(s);
    expect(natural.campaign!.relations.bluewhale!.hunger).toBe(68);
    expect(natural.campaign!.relations.qwen!.hunger).toBe(71);
    p.scene='library';s.actors[1]!.energy=42;
    const meal={type:'campaign',action:'meal',id:'qwen'} as const;
    const fed=send(s,meal);
    expect(fed.cash).toBe(4970);
    expect(fed.actors[1]).toMatchObject({energy:67,mood:80});
    expect(fed.campaign!.relations.qwen).toMatchObject({stress:16,hunger:23});
    denied(fed,meal,'ACTOR_BUSY');
    denied(fed,{...meal,action:'study'},'ACTOR_BUSY');
    const after=advance(fed);
    expect(after.campaign!.relations.qwen!.hunger).toBe(23);
    expect(after.campaign!.relations.qwen!.remembered).toEqual([{kind:'meal',morning:4}]);
    const studied=send(s,{...meal,action:'study'});
    expect(advance(studied).campaign!.relations.qwen!.hunger).toBe(86);
    denied(studied,meal,'ACTOR_BUSY');
    const worked=send(send(s,{type:'accept',job:'0-0'}),{type:'assign',job:'0-0',team:[{character:'qwen',role:'worker',mode:'cloud'}]});
    denied(send(worked,{type:'overtime',character:'qwen'}),meal,'ACTOR_BUSY');
    denied(send(worked,meal),{type:'overtime',character:'qwen'},'NO_ACTIVE_ACTOR');
});

it('affinity stages, individual story gates, recall discount and a single Monday note',()=>{
    expect([0,19,20,39,40,64,65,84,85,100].map(affinityStage)).toEqual([1,1,2,2,3,3,4,4,5,5]);
    expect(c.campaign!.stories!.filter(s=>s.character==='qwen').slice(0,3).map(s=>s.affinity)).toEqual([20,40,65]);
    const s=fresh(),p=s.campaign!;p.software.push('remote');s.absoluteSlot=2;
    const recall={type:'campaign',action:'recall',id:'qwen'} as const;
    expect(send(s,recall).actors[1]!.mood).toBe(65);
    p.relations.qwen!.affinity=40;
    expect(send(s,recall).actors[1]!.mood).toBe(68);
    p.relations.qwen!.affinity=85;s.actors[1]!.mood=80;s.absoluteSlot=27;
    const morning=advance(s);
    expect(morning.campaign!.relations.qwen!.inspirationAt).toBe(28);
    expect(morning.campaign!.research).toBe(1);
    expect(send(morning,{type:'campaign',action:'visit',id:'library'}).campaign!.research).toBe(1);
});

function incident(high=true){
    const s=fresh();
    s.campaign!.incidents.push({job:'0-0',hazardId:'fault',severity:high?'high-severity':'ordinary',at:0,deadline:2,resolved:false});
    s.actors[0]!.version='bluewhale.r1';s.reputation=20;
    return s;
}
const respond={type:'respond',job:'0-0',hazardId:'fault',character:'bluewhale',method:'root'} as const;
it('single-use RP, exactly 25 units, fail atomically or outsource, never pay twice',()=>{
    const s=incident();s.quota=10;s.purchased=15;
    const fixed=send(s,respond);
    expect([fixed.quota,fixed.purchased,fixed.actors[0]!.energy,fixed.campaign!.research]).toEqual([0,0,80,1]);
    expect(fixed.rng).toEqual(s.rng);
    denied(fixed,respond,'NO_INCIDENT');
    const prepaid=incident();prepaid.campaign!.rewardedHazards=[JSON.stringify(['0-0','fault'])];
    const local=send(prepaid,{...respond,mode:'local'});
    expect(availableCompute(local)).toBe(95);
    expect(local.campaign!.research).toBe(0);
    expect(local.electricity).toBe(2.5);
    s.purchased--;
    denied(s,respond,'OUT_OF_TOKENS');
    denied(s,{...respond,character:'mistral'},'SLA_SKILL');
    denied(s,{...respond,method:'anything'},'INVALID_RESPONSE');
    for(const a of s.actors)a.energy=0;
    denied(s,respond,'ACTOR_BUSY');
    const vendor=send(s,{...respond,method:'vendor'});
    expect(vendor.cash).toBe(4760);expect(vendor.campaign!.research).toBe(0);
    denied(vendor,respond,'NO_INCIDENT');
    expect(advance(advance(advance(vendor))).reputation).toBe(20);
});
it('hotfix recurs at most once and never advances quality or board RNG',()=>{
    const s=incident();s.campaign!.incidentRng=1;
    const hot={...respond,method:'hotfix'} as const;
    const a=send(s,hot);
    expect(a.campaign!.incidents[0]).toMatchObject({recurred:true,resolved:false,at:28});
    expect(a.rng).toEqual(s.rng);
    denied(a,hot,'NO_INCIDENT');
    a.absoluteSlot=28;a.campaign!.incidentRng=1;
    const b=send(a,hot);
    expect(b.campaign!.incidents).toHaveLength(1);
    expect(b.campaign!.incidents[0]!.resolved).toBe(true);
    expect(b.campaign!.incidentRng).toBe(1);
});
it.each([true,false])('three-slot response window, high=%s',high=>{
    const s=advance(advance(incident(high)));
    expect(s.cash).toBe(5000);
    const missed=advance(s);
    expect(missed.cash).toBe(high?4700:4850);
    expect(missed.reputation).toBe(high?14:17);
    expect(advance(missed).cash).toBe(missed.cash);
});
it('optional night-shift project follows real production, paid rebooking and exactly one archive',()=>{
    let s=fresh();s.campaign!.chapter=2;s.purchased=5000;
    const id='night-shift',cmd={type:'campaign',action:'project-next',id} as const;
    s=send(s,{...cmd,action:'project-start',target:'accessible'});
    s=send(s,{type:'reject',job:s.campaign!.projects![id]!.job});
    s=send(s,cmd);
    expect(s.cash).toBe(4915);
    const team=[{character:'bluewhale',role:'worker',mode:'cloud'},{character:'qwen',role:'worker',mode:'cloud'},{character:'mistral',role:'reviewer',mode:'cloud'}];
    for(let stage=0;stage<3;stage++){
        const job=s.campaign!.projects![id]!.job;
        s=send(s,{type:'accept',job});
        s=send(s,{type:'assign',job,team} as Command);
        for(let k=0;s.jobs.find(x=>x.id===job)!.status==='working'&&k<40;k++)
            s=s.pending?send(s,{type:'choose',index:c.events.find(e=>e.id===s.pending!.card)!.choices.findIndex(x=>x.cost===0)}):advance(s);
        s=send(s,{type:'deliver',job});
        const research=s.campaign!.research;
        s=send(s,cmd);
        if(stage===2)expect(s.campaign!.research-research).toBe(6);
    }
    const v=getViewModel(s,c).projects.find(p=>p.id===id)!;
    expect(v.completed).toBe(true);
    expect(v.feedbackHistory).toHaveLength(3);
    denied(s,cmd,'PROJECT_COMPLETE');
});
