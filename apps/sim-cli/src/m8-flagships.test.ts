import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {expect,it} from 'vitest';
import {loadCityCandidate,loadFullContent} from 'oot-content';
import {chapterGoal,createInitialState,dispatchCommand,getViewModel,replayCommands,settlement,
    type State,type Command} from 'oot-core';
import {hash,hashRules,restore,save} from 'oot-persistence';

const c=loadCityCandidate();
const records=JSON.parse(gunzipSync(readFileSync(new URL(
    '../../../harness/m7/0210/balance/flagship-routes.json.gz',import.meta.url))).toString()) as
    {seed:number;name:string;commands:Command[];stateHash:string;commandHash:string}[];
const atlas='canal-artisan-atlas',grid='winter-grid',commons='open-eval-commons';
const ids=[atlas,grid,commons];
const start=(id:string,target:string):Command=>({type:'campaign',action:'project-start',id,target});
const next=(id:string):Command=>({type:'campaign',action:'project-next',id});
function refuse(s:State,cmd:Command,error:string){
    const prior=hash(s),result=dispatchCommand(s,cmd,c);
    expect(result.error).toBe(error);
    expect(result.state).toBe(s);expect(hash(s)).toBe(prior);expect(result.events).toEqual([]);
}
it('activates three optional flagships with eighteen exclusive steps and different risk schedules',()=>{
    expect(loadFullContent().campaign!.projects!.map(d=>d.id)).toEqual(['incubator']);
    const set=new Set<string>();
    for(const [index,id] of ids.entries()){
        const d=c.campaign!.projects!.find(d=>d.id===id)!;
        expect(d).toMatchObject({chapter:index+2,requiredForChapter:false});
        expect(d.routes).toHaveLength(2);
        const [early,late]=d.routes.map(r=>{
            expect(r.steps).toHaveLength(3);
            const steps=r.steps.map(step=>{
                const t=c.commissions.find(t=>t.id===step.template)!;
                expect(t).toMatchObject({offerOnly:true,minChapter:d.chapter});
                expect(t.qualityLines![0]).toBe(step.quality);
                expect(!!t.highAssurance).toBe(index>0);
                expect(set.has(t.id)).toBe(false);set.add(t.id);
                return t;
            });
            expect(steps[2]!.qualityLines![0]).toBeGreaterThan(steps[0]!.qualityLines![0]!);
            return {first:steps[0]!.reward,total:steps.reduce((n,t)=>n+t.reward*(t.phases??1),0),
                work:steps.reduce((n,t)=>n+t.workload*(t.phases??1),0),weights:steps[0]!.weights};
        });
        expect(early!.first).toBeGreaterThan(late!.first);
        expect(late!.total).toBeGreaterThan(early!.total);
        expect(late!.work).toBeGreaterThan(early!.work);expect(late!.weights).not.toEqual(early!.weights);
    }
    expect(set.size).toBe(18);
    const changed=structuredClone(c);
    const d=changed.campaign!.projects!.find(x=>x.id===atlas)!;
    d.brief='新译';expect(hashRules(changed)).toBe(hashRules(c));
    d.oldStreetTrust=2;expect(hashRules(changed)).not.toBe(hashRules(c));
});

for(const d of c.campaign!.projects!.filter(d=>ids.includes(d.id)))for(const route of d.routes){
    const name=d.id+'/'+route.id;
    it('replays '+name+' from a fresh campaign and grants each reward exactly once',()=>{
        const {seed,commands,commandHash,stateHash}=records.find(r=>r.name===name)!;
        expect(hash(commands)).toBe(commandHash);
        const before=replayCommands(createInitialState(c,seed),commands.slice(0,-1),c);
        expect(commands.at(-1)).toEqual(next(d.id));
        const row=getViewModel(before,c).projects.find(p=>p.id===d.id)!;
        expect(row).toMatchObject({route:route.id,canAdvance:true,lastStep:true,completed:false});
        const checks=before.campaign!.projects![d.id]!.history.map(id=>before.jobs.find(j=>j.id===id)!);
        expect(checks.map(j=>j.template)).toEqual(route.steps.map(t=>t.template));
        expect(checks.every((j,i)=>j.status==='delivered'&&j.quality>=route.steps[i]!.quality)).toBe(true);
        const after=replayCommands(before,[next(d.id)],c);
        expect(hash(after)).toBe(stateHash);
        expect(after.campaign!.research-before.campaign!.research).toBe(d.research);
        expect(after.reputation-before.reputation).toBe(d.reputation);
        expect(after.peakReputation).toBeGreaterThanOrEqual(after.reputation);
        expect(after.campaign!.career!.gallery.projects.includes(d.id)).toBe(d.id===commons);
        for(const org of c.campaign!.city!.organizations){
            const from=before.campaign!.city!.organizations[org.id];
            if(!from)continue;
            const delta=org.districtId==='old-street'&&d.id===atlas?8:0;
            expect(after.campaign!.city!.organizations[org.id]!.trust).toBe(Math.min(100,from.trust+delta));
        }
        const done=getViewModel(after,c).projects.find(p=>p.id===d.id)!;
        expect(done.feedbackHistory).toEqual(route.steps.map(t=>({text:t.feedback,textEn:t.feedbackEn})));
        expect(done.accounting.retries).toBe(0);
        expect(done.accounting.receipts).toBeGreaterThan(0);
        refuse(after,next(d.id),'PROJECT_COMPLETE');
    });
}
it('charges only the failed attempt, keeps its history and rejects an unfunded retry atomically',()=>{
    const {seed,commands}=records.find(r=>r.name===atlas+'/oral-history-retry')!;
    const retry=commands.findIndex((cmd,i)=>cmd.type==='campaign'&&cmd.action==='project-next'&&cmd.id===atlas&&
        commands.slice(0,i).filter(x=>x.type==='campaign'&&x.action==='project-next'&&x.id===atlas).length===2);
    const s=replayCommands(createInitialState(c,seed),commands.slice(0,retry),c);
    const job=s.campaign!.projects![atlas]!.job;
    expect(s.jobs.find(j=>j.id===job)!.status).toBe('breached');
    const poor=structuredClone(s);poor.cash=139;
    refuse(poor,next(atlas),'INSUFFICIENT_RESOURCES');
    const paid=replayCommands(s,[next(atlas)],c);
    expect(s.cash-paid.cash).toBeCloseTo(140);
    expect(paid.campaign!.projects![atlas]!).toMatchObject({step:2,attempts:2,completed:false});
    expect(paid.campaign!.projects![atlas]!.history).toContain(job);
    refuse(paid,next(atlas),'PROJECT_NOT_READY');
    const end=replayCommands(paid,commands.slice(retry+1),c);
    expect(end.campaign!.projects![atlas]!.completed).toBe(true);
    expect(getViewModel(end,c).projects.find(p=>p.id===atlas)!.accounting.retries).toBe(140);
});
it('rejects chapter skips and route swaps without a board roll',()=>{
    const s=createInitialState(c,730077);
    refuse(s,start(commons,'reproduce'),'PROJECT_LOCKED');
    s.campaign!.chapter=2;
    refuse(s,start(atlas,'reproduce'),'PROJECT_ROUTE');
    const a=replayCommands(s,[start(atlas,'oral-history')],c);
    expect(a.rng).toEqual(s.rng);
    refuse(a,start(atlas,'map'),'PROJECT_ACTIVE');
    refuse(a,next(atlas),'PROJECT_NOT_READY');
});

// Recorded from the public cash career. Stay in chapter 2 until slot 356,
// then take the rehearsal route in a week with no ordinary major posting.
interface Mark {index:number;digest:string}
interface GridCase {
    name:string;seed:number;commands:Command[];offer:string;
    invitation:Mark;partial:Mark;crossed:Mark;final:Mark;
}
const gridCase=(JSON.parse(gunzipSync(readFileSync(new URL(
    '../../../harness/m7/0210/boundaries.json.gz',import.meta.url))).toString()) as GridCase[])
    .find(r=>r.name==='grid/signed')!;

it('counts winter-grid alone, retires a natural offer and honors a fresh signature across chapter 4',()=>{
    const {commands,seed,invitation,offer:id}=gridCase,job='job:'+id;
    const before=replayCommands(createInitialState(c,seed),commands.slice(0,invitation.index),c);
    expect(hash(before)).toBe(invitation.digest);
    expect(getViewModel(before,c).fallbackOffer).toMatchObject({id,issuedAt:384,legal:true});
    expect(chapterGoal(before,c).ready).toBe(false);
    const alone=replayCommands(before,[next(grid)],c);
    expect(chapterGoal(alone,c).ready).toBe(true);
    expect(alone.campaign!.fallback!.offer!.status).toBe('expired');
    const signed=replayCommands(before,[{type:'campaign',action:'accept-fallback',id}],c);
    expect(chapterGoal(signed,c).ready).toBe(false);
    const current=(s:State)=>s.jobs.find(j=>j.id===job)!;
    const entered=replayCommands(signed,[next(grid)],c);
    expect(entered.campaign!.fallback!.offer!.status).toBe('accepted');
    expect(current(entered)).toStrictEqual(current(signed));
    expect(entered.ledger).toEqual(signed.ledger);
    let s=replayCommands(entered,[{type:'campaign',action:'chapter',id:'3'}],c);
    expect(s.campaign!.chapter).toBe(4);
    expect(current(s)).toStrictEqual(current(signed));
    s=replayCommands(s,[{type:'assign',job,team:[{character:'kimi',role:'worker',mode:'local'},
        {character:'qwen',role:'worker',mode:'local'},{character:'bluewhale',role:'reviewer',mode:'local'}]}],c);
    for(let i=0;i<30&&current(s).status!=='delivered';i++){
        const cmd:Command=s.pending?{type:'choose',index:0}:current(s).status==='review'?
            {type:settlement(s,c,current(s)).canRework?'rework':'deliver',job}:{type:'advance'};
        s=replayCommands(s,[cmd],c);
    }
    expect(current(s)).toMatchObject({status:'delivered',phase:2});
    expect(s.ledger.filter(l=>l.reason==='delivery:'+job)).toHaveLength(2);
});

it('restores a paid first phase, crosses on winter-grid and collects the remaining installment once',()=>{
    const {commands,seed,partial,crossed,final,offer}=gridCase;
    const current=(s:State)=>s.jobs.find(j=>j.id==='job:'+offer)!;
    const receipts=(s:State)=>s.ledger.filter(l=>l.reason==='delivery:job:'+offer).map(l=>l.amount);
    const prior=replayCommands(createInitialState(c,seed),commands.slice(0,partial.index),c);
    const s=restore(c,save(c,seed,commands.slice(0,partial.index),prior)).state;
    expect(hash(s)).toBe(partial.digest);
    expect(current(s)).toMatchObject({phase:1,status:'working'});
    expect(receipts(s)).toEqual([705.5]);
    expect(chapterGoal(s,c).requirements.filter(r=>!r.met).map(r=>r.id)).toEqual(['bid']);
    const after=replayCommands(s,commands.slice(partial.index,crossed.index),c);
    expect(hash(after)).toBe(crossed.digest);
    expect(after.campaign!.chapter).toBe(4);
    expect(current(after)).toStrictEqual(current(s));
    expect(after.ledger).toEqual(s.ledger);
    const end=replayCommands(after,commands.slice(crossed.index),c);
    expect(hash(end)).toBe(final.digest);
    expect(current(end)).toMatchObject({phase:2,status:'delivered'});
    expect(receipts(end)).toEqual([705.5,1120.5]);
});
