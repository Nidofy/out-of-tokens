import {test,expect} from 'vitest';
import {loadCitySlice,loadFullContent} from './src/index.js';
import {createInitialState,dispatchCommand,getViewModel,chapterGoal,liquidCash} from 'oot-core';

function fixture(slot=0){
    const c=loadFullContent(),slice=loadCitySlice();
    c.campaign!.city={...slice.city,rules:slice.rules};
    c.commissions.push(...slice.commissions);
    c.events=[];
    const s=createInitialState(c,41),p=s.campaign!;
    s.absoluteSlot=slot;s.cash=30000;s.reputation=20;s.debtPaid=true;
    p.chapter=1;p.chapterZero='passed';p.completed=[0];
    Object.assign(s.jobs[0]!,{template:'guide',quality:80,status:'delivered',phase:2});
    const route=c.campaign!.projects![0]!.routes[0]!;
    p.projects!.incubator={route:route.id,step:route.steps.length-1,job:s.jobs[0]!.id,attempts:1,history:[],completed:true};
    expect(chapterGoal(s,c).ready).toBe(true);
    return {c,s};
}
function game(slot=0){
    const f=fixture(slot),c=f.c;
    let s=f.s;
    const send=(cmd:unknown,error?:string)=>{
        const before=JSON.stringify(s);
        const out=dispatchCommand(s,cmd,c);
        expect(out.error,JSON.stringify(cmd)).toBe(error??null);
        expect(JSON.stringify(s)).toBe(before);
        if(error){expect(out.state).toBe(s);expect(out.events).toEqual([])}
        s=out.state;
        return out;
    };
    send({type:'campaign',action:'chapter',id:'1'});
    const city=()=>s.campaign!.city!;
    const tender=()=>city().tenders['city:1:1']!;
    const cmd=(action:string,extra:object={},error?:string)=>send({type:'city',tenderId:tender().id,
        expectedVersion:tender().version,action,...extra},error);
    const until=(n:number)=>{while(s.absoluteSlot<n)send({type:'advance'})};
    return {s:()=>s,c,send,city,tender,cmd,until};
}
const worker={character:'qwen',role:'worker',mode:'local'} as const;
const demo={style:'technical',tier:'standard',team:[worker]};
test('A05 · entry posts once and a natural week does not move the next issue',()=>{
    const g=game(126);
    expect(g.tender()).toMatchObject({postedAt:126,closeSlot:138,templateId:'book-offline'});
    expect(g.city().lastResolvedSlot).toBe(126);
    expect(g.tender().sealedRivals.map(r=>r.orgId)).toEqual(['boutique','budget']);
    g.until(140);
    expect(Object.keys(g.city().tenders)).toHaveLength(1);
    expect(g.tender().status).toBe('expired');
    g.until(154);
    expect(g.city().tenders['city:1:2']?.templateId).toBe('tea-window');
    expect(g.s().jobs.filter(j=>j.status==='posted')).toHaveLength(5);
});
test('A04,A07,A08 · atomic scout, one-person proof, revision, withdrawal and no extra cost',()=>{
    const g=game();
    g.cmd('scout',{actorId:'qwen',focus:'tech-dd'});
    g.cmd('start-demo',demo,'ACTOR_BUSY');
    g.until(1);
    expect(Object.values(g.city().intelligence)).toHaveLength(1);
    expect(g.s().actors.find(a=>a.id==='qwen')!.energy).toBe(90);
    g.cmd('scout',{actorId:'qwen',focus:'tech-dd'},'ALREADY_SCOUTED');
    g.cmd('start-demo',{...demo,team:[{...worker,mode:'cloud'}]},'HARD_CONSTRAINT');
    g.cmd('start-demo',demo);
    g.until(5);
    expect(g.tender().status).toBe('ready');
    expect(g.tender().demo!.evidenceIds).toContain('dedup');
    const cash=g.s().cash;
    g.cmd('submit-bid',{pricePermille:1000});
    const frozen=structuredClone(g.tender().sealedRivals);
    g.cmd('revise-bid',{pricePermille:1100});
    g.cmd('revise-bid',{pricePermille:1200},'BUDGET_CAP');
    expect(g.s().cash).toBe(cash);
    g.cmd('withdraw-bid');
    g.cmd('submit-bid',{pricePermille:1000},'DEMO_INCOMPLETE');
    g.until(13);
    expect(g.tender().status).toBe('withdrawn');
    expect(g.tender().sealedRivals).toEqual(frozen);
    expect(g.tender().marketResolved).toBe(true);
    expect(g.city().market.publicOutcomes).toHaveLength(1);
});


function hearing(wins=true){
    const g=game();
    g.cmd('start-demo',demo);
    g.until(1);
    expect(g.tender().status).toBe('ready');
    // Hold the score band fixed to exercise both sides of the award decision.
    g.tender().demo!.quality=wins?100:0;
    g.cmd('submit-bid',{pricePermille:1000});
    g.s().campaign!.software.push('contract');
    g.until(11);
    g.cmd('revise-bid',{pricePermille:1000});
    g.until(12);
    expect(g.tender().status).toBe('hearing');
    return g;
}
const written={round:1,optionId:'written'};
test('A03,A04,A10 · selected is unpaid, scope cap, stable advance, delivery and no repeated trust',()=>{
    const g=hearing();
    g.s().cash=-1;
    g.cmd('defend-round',{round:1,optionId:'accept-scope',speakerId:'qwen'},'CRISIS_SMALL_ONLY');
    g.cmd('defend-round',{round:1,optionId:'quote-later',speakerId:'qwen'});
    expect(g.tender()).toMatchObject({status:'offered',followUp:'quote-later'});
    expect(g.s().jobs.some(j=>j.cityTerms)).toBe(false);
    expect(g.s().cash).toBe(-1);
    const before=liquidCash(g.s()),version=g.tender().version;
    g.cmd('confirm-contract');
    const job='job:'+g.tender().id;
    expect(liquidCash(g.s())).toBe(before);
    expect(g.s().jobs.at(-1)).toMatchObject({id:job,advance:498,status:'accepted',work:40});
    expect(g.s().ledger.filter(x=>x.reason==='advance:'+job)).toHaveLength(1);
    expect(g.city().achievements.majorDelivered).toBe(false);
    g.cmd('confirm-contract',{expectedVersion:version},'STALE_TENDER');
    g.cmd('confirm-contract',{},'OFFER_CLOSED');
    g.until(13);
    g.send({type:'assign',job,team:[{...worker,mode:'cloud'}]},'HARD_CONSTRAINT');
    g.send({type:'assign',job,team:[worker]});
    const vm=getViewModel(g.s(),g.c);
    expect(vm.jobs.at(-1)).not.toHaveProperty('cityTerms');
    expect(vm.campaign).not.toHaveProperty('city');
    expect(vm.catalog).not.toHaveProperty('city');
    const current=()=>g.s().jobs.find(x=>x.id===job)!;
    while(current().status==='working')g.send({type:'advance'});
    expect(current().status).toBe('review');
    current().quality=60;
    g.send({type:'deliver',job});
    expect(g.s().ledger.at(-1)).toMatchObject({amount:1162});
    expect(g.tender().status).toBe('fulfilled');
    expect(g.city().achievements.majorDelivered).toBe(true);
    g.send({type:'deliver',job},'NOT_READY');
    g.until(26);
    expect(g.city().organizations['book-house']!.trust).toBe(58);
});
test('A08 · abandoned and expired bids still settle once, even if all rivals pass',()=>{
    const g=game();
    g.cmd('start-demo',demo);
    g.cmd('abandon-demo');
    g.cmd('start-demo',demo,'DEMO_CLOSED');
    g.tender().sealedRivals=[];
    g.until(14);
    expect(g.tender()).toMatchObject({marketResolved:true,status:'abandoned',scoreReceipt:{winnerOrgId:''}});
    expect(g.city().history.filter(x=>x.kind==='BidEvaluated')).toHaveLength(1);
});
test('A04,A08 · free written answer, lost bid, decline and automatic succession',()=>{
    const lost=hearing(false);
    lost.cmd('defend-round',written);
    expect(lost.tender().status).toBe('lost');
    lost.cmd('defend-round',written,'STALE_ROUND');
    const g=hearing();
    g.until(16);
    expect(g.tender()).toMatchObject({status:'offered',offer:{offerUntil:20}});
    const draws=g.city().rng.rival.draws;
    g.cmd('decline-contract');
    expect(g.city().market.publicOutcomes).toHaveLength(1);
    g.until(21);
    expect(g.tender().status).toBe('declined');
    expect(g.city().rng.rival.draws).toBe(draws);
    expect(g.s().jobs.some(j=>j.cityTerms)).toBe(false);
    const timeout=hearing();
    timeout.until(20);
    expect(timeout.tender()).toMatchObject({marketResolved:true,status:'expired'});
    expect(timeout.city().market.publicOutcomes).toHaveLength(1);
});
test('A10 · confirmation rechecks liquidity, scope growth, no double penalty on timeout',()=>{
    const g=hearing();
    g.cmd('defend-round',{round:1,optionId:'accept-scope',speakerId:'qwen'});
    g.s().cash=-1;
    g.cmd('confirm-contract',{},'CRISIS_SMALL_ONLY');
    g.s().cash=20000;
    g.cmd('confirm-contract');
    const j=g.s().jobs.at(-1)!;
    expect(j.work).toBe(50);
    g.until(j.deadline+Math.floor(j.duration/2)+2);
    expect(g.s().ledger.filter(x=>x.reason==='breach:'+j.id).map(x=>x.amount)).toEqual([-996]);
    expect(g.city().organizations['book-house']!.trust).toBe(38);
});
test('A09 · private preference and budget mutations cannot change a sealed rival or its cursor',()=>{
    const {c,s}=fixture(),a=dispatchCommand(s,{type:'campaign',action:'chapter',id:'1'},c);
    s.cash=20000;
    c.campaign!.city!.organizations[0]!.preferences.reverse();
    c.campaign!.city!.rules!.tenders[0]!.idealPermille=901;
    const b=dispatchCommand(s,{type:'campaign',action:'chapter',id:'1'},c);
    const x=a.state.campaign!.city!,y=b.state.campaign!.city!;
    expect(x.tenders['city:1:1']!.preferences).not.toEqual(y.tenders['city:1:1']!.preferences);
    expect(x.tenders['city:1:1']!.sealedRivals).toEqual(y.tenders['city:1:1']!.sealedRivals);
    expect(x.rng).toEqual(y.rng);
    expect(x.rng.defense.draws).toBe(0);
});
function chapter3(){
    const g=game();
    const p=g.s().campaign!;
    Object.assign(g.s().jobs[1]!,{template:g.c.commissions.find(t=>t.delivery==='retainer'&&t.phases===3)!.id,
        status:'delivered',phase:3,quality:80});
    p.unlocked=g.c.versions.map(x=>x.id);
    p.hardware.network=2;
    g.c.commissions=g.c.commissions.filter(t=>t.offerOnly||t.delivery==='oneshot'||g.s().jobs.some(j=>j.template===t.id));
    for(const t of g.c.commissions)if(t.delivery!=='oneshot'&&!t.offerOnly)t.offerOnly=true;
    g.send({type:'campaign',action:'chapter',id:'2'});
    return g;
}
test('E06 · no natural offer, decline, next window and single 20+20 emergency job',()=>{
    const g=chapter3();
    g.until(27);expect(getViewModel(g.s(),g.c).fallbackOffer).toBeNull();
    g.until(28);
    const id='fallback:1:0';
    expect(getViewModel(g.s(),g.c).fallbackOffer).toMatchObject({id,phaseCount:2,totalWP:40});
    g.send({type:'campaign',action:'decline-fallback',id});
    g.send({type:'campaign',action:'accept-fallback',id},'FALLBACK_CLOSED');
    g.until(56);
    g.send({type:'campaign',action:'accept-fallback',id},'UNKNOWN_FALLBACK');
    g.s().cash=-2;
    g.send({type:'campaign',action:'accept-fallback',id:'fallback:1:28'});
    const job=g.s().jobs.at(-1)!;
    expect(job).toMatchObject({template:'fallback-archive',work:20,status:'accepted'});
    expect(job.cityTerms).toBeUndefined();
    expect(g.s().jobs.filter(j=>j.status==='posted')).toHaveLength(5);
});


test('A05 · pending advance is not a boundary, only successful choose closes the tender',()=>{
    const g=game(1);
    g.until(12);
    const j=g.s().jobs.at(-1)!;
    Object.assign(j,{status:'working',work:100,deadline:44,duration:40,team:[worker]});
    g.c.balance!.eventChance=1;
    g.c.events=[{id:'test',trigger:'working',title:'choice',choices:[{label:'continue',multiplier:1,cost:0}]}];
    g.send({type:'advance'});
    expect(g.s().pending?.card).toBe('test');
    expect(g.city().lastResolvedSlot).toBe(12);
    g.cmd('start-demo',demo,'PENDING_CHOICE');
    g.send({type:'choose',index:2},'INVALID_CHOICE');
    const result=g.send({type:'choose',index:0});
    expect(result.events.filter(e=>e.type==='BidEvaluated')).toHaveLength(1);
    expect(g.city().lastResolvedSlot).toBe(13);
    expect(g.tender().marketResolved).toBe(true);
});
test('E06 · natural eligibility latches even after rejection, later empty windows can issue again',()=>{
    const g=chapter3();
    const guide=g.c.commissions.find(t=>t.id==='guide')!;
    guide.offerOnly=false;
    const j=g.s().jobs[3]!;
    j.template=guide.id;
    g.send({type:'campaign',action:'visit',id:'workshop'});
    expect(g.s().campaign!.fallback!.windowHadNatural).toBe(true);
    g.send({type:'reject',job:j.id});
    guide.offerOnly=true;
    g.until(28);
    expect(getViewModel(g.s(),g.c).fallbackOffer).toBeNull();
    g.until(56);
    expect(getViewModel(g.s(),g.c).fallbackOffer?.id).toBe('fallback:1:28');
});
test('A08 · close-slot completion expires and cannot be submitted retrospectively',()=>{
    const g=game(1);
    g.until(12);
    g.cmd('scout',{actorId:'qwen',focus:'tech-dd'},'INTEL_TOO_LATE');
    g.cmd('start-demo',demo);
    g.until(13);
    expect(g.tender().status).toBe('expired');
    expect(g.tender().demo!.evidenceIds).not.toContain('dedup');
    g.cmd('submit-bid',{pricePermille:900},'DEMO_INCOMPLETE');
});
test('T4-R01-06 · city opt-in disables a paid legacy bid atomically',()=>{
    const g=game();
    g.send({type:'campaign',action:'bid',id:g.s().jobs.at(-1)!.id,target:'budget'},'LEGACY_BID_DISABLED');
});


test('T4 · hide expired fallback at the boundary and suppress both fields once qualified',()=>{
    const g=chapter3();
    g.until(28);
    const s=g.s(),offer=s.campaign!.fallback!.offer!;
    expect(getViewModel(s,g.c).fallbackOffer?.id).toBe(offer.id);
    s.campaign!.city!.achievements.legacyWin=true;
    expect(getViewModel(s,g.c)).toMatchObject({fallbackOffer:null,nextFallbackCheckSlot:null});
    s.campaign!.city!.achievements.legacyWin=false;
    s.absoluteSlot=offer.offerUntil;
    expect(getViewModel(s,g.c)).toMatchObject({fallbackOffer:null,nextFallbackCheckSlot:56});
});
test.each(['waiting','delivered','two-finals'] as const)('T4 · count only distinct terminal jobs in ledger order (%s)',step=>{
    const g=game();
    g.cmd('start-demo',demo);g.until(1);
    const s=g.s(),example=s.jobs[0]!;
    s.jobs.push({...example,id:'job:C',status:'delivered'},
        {...example,id:'job:B',phase:step==='waiting'?2:3,status:step==='waiting'?'waiting':'delivered'},
        {...example,id:'job:A',status:'breached'});
    const rows=['breach:job:A','delivery:job:B','delivery:job:B','delivery:unknown'];
    if(step!=='waiting')rows.push('delivery:job:B');
    if(step==='two-finals')rows.push('delivery:job:C');
    for(const reason of rows)s.ledger.push({slot:1,reason,amount:0});
    g.cmd('submit-bid',{pricePermille:1000});
    expect(g.tender().submitted!.recentBreach).toBe(step!=='two-finals');
});
