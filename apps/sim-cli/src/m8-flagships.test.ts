import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {expect,it} from 'vitest';
import {loadCityCandidate,loadFullContent} from 'oot-content';
import {chapterGoal,createInitialState,dispatchCommand,getViewModel,replayCommands,settlement,
    type State,type Command} from 'oot-core';
import {hash,hashRules} from 'oot-persistence';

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

it('counts winter-grid alone, retires an open fallback and honors a signed one across chapter 4',()=>{
    const {commands,seed}=records.find(r=>r.name===grid+'/rehearsal')!;
    const before=replayCommands(createInitialState(c,seed),commands.slice(0,-1),c);
    // Isolate the fallback guard. The three completed project contracts and
    // all subsequent fallback work and settlement are real commands.
    const p=before.campaign!,id='fallback:1:198',job='job:'+id;
    p.city!.achievements={legacyWin:false,majorDelivered:false};p.finale!.bids=[];
    p.hardware.network=2;
    p.fallback={anchor:before.absoluteSlot,windowHadNatural:false,offer:{id,templateId:c.campaign!.city!.rules!.fallbackTemplateId,
        issuedAt:before.absoluteSlot,offerUntil:before.absoluteSlot+28,status:'open'}};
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
