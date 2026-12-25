import {expect,test} from 'vitest';
import {createInitialState,dispatchCommand,enterCity,planCity} from 'oot-core';
import type {DemoStyle,DemoTier,State} from 'oot-core';
import {loadNegotiationContent} from './src/index.js';

const team=[{character:'qwen',role:'worker',mode:'local'}] as const;
const bid=(style:DemoStyle='technical',tier:DemoTier='deep')=>({team,style,tier});
function game(high=true){
    const c=loadNegotiationContent(),r=c.campaign!.city!.rules!;
    c.events=[];
    const org=r.organizations[0]!;
    if(high&&org.kind!=='rival-studio')org.pressure.budget=800;
    let s=createInitialState(c,41);
    s.absoluteSlot=128;s.cash=60000;s.debtPaid=true;s.campaign!.chapter=2;
    enterCity(s,c,[]);
    const t=()=>s.campaign!.city!.tenders['city:1:1']!;
    const send=(cmd:unknown,error?:string)=>{
        const before=JSON.stringify(s),out=dispatchCommand(s,cmd,c);
        expect(out.error,JSON.stringify(cmd)).toBe(error??null);
        expect(JSON.stringify(s)).toBe(before);
        if(error){expect(out.state).toBe(s);expect(out.events).toEqual([])}
        s=out.state;
    };
    const until=(n:number)=>{while(s.absoluteSlot<n)send({type:'advance'})};
    const id=()=>({tenderId:t().id,expectedVersion:t().version});
    const city=(action:string,args:object={},error?:string)=>send({type:'city',...id(),action,...args},error);
    const plan=(kind:'demo'|'defense'|'contract',args:object={})=>{
        const before=JSON.stringify(s),p=planCity(s,c,kind,{...id(),...args});
        expect(JSON.stringify(s)).toBe(before);
        return p;
    };
    const reply=(optionId:string,speakerId='qwen',error?:string)=>city('defend-round',{
        round:t().defense!.round,optionId,...(speakerId?{speakerId}:{})},error);
    function hearing(contract=false){
        if(contract)s.campaign!.software.push('contract');
        city('start-demo',bid());until(137);
        city('submit-bid',{pricePermille:1000});until(140);
    }
    return {s:():State=>s,c,r,t,send,city,until,plan,reply,hearing};
}
for(const style of ['technical','local','experience'] as const){
    test.each([['concept',4,-8],['standard',8,0],['deep',12,5]] as const)(
        'E04 · '+style+' %s, work and score are independent of price', (tier,expected,delta)=>{
            const {city,plan,until,t}=game();
            const draft=bid(style,tier);
            expect(plan('demo',draft).targetWP).toBe(expected);
            city('start-demo',draft);until(137);
            expect(t().demo!.targetWP).toBe(expected*100);
            expect(t().status).toBe('ready');
            const original=t().demo!,sealed=structuredClone(t().sealedRivals);
            for(const x of [790,805,1401])city('submit-bid',{pricePermille:x},'INVALID_CITY_COMMAND');
            city('submit-bid',{pricePermille:1110},'BUDGET_CAP');
            const p=plan('demo',{pricePermille:800});
            expect(p.quote).toEqual({feeCents:132800,advanceCents:39840,penaltyCents:49800,points:[25,75],belowLow:true});
            city('submit-bid',{pricePermille:800});
            const frozen=structuredClone(t().submitted!);
            expect(frozen.quality).toBe(Math.round(original.quality)+delta);
            for(const pricePermille of [830,900,1000,1100]){
                city('revise-bid',{pricePermille});
                expect(t().submitted).toEqual({...frozen,pricePermille});
            }
            expect(t().demo).toEqual(original);
            expect(t().sealedRivals).toEqual(sealed);
        });
}

test.each([
    [false,'raise-advance',400,66400,0,3],
    [false,'trade-buffer',200,33200,1,5],
    [true,'trade-buffer',400,66400,1,5],
    [true,'keep-terms',500,83000,0,5]
] as const)('E04 · contract software %s, %s, one attendance and one advance',(software,option,rate,cents,slots,delta)=>{
    const {s,city,t,plan,reply,hearing}=game();
    hearing(software);
    const actor=()=>s().actors.find(a=>a.id==='qwen')!,energy=actor().energy;
    const demo=structuredClone(t().demo!);
    expect(t().defense).toMatchObject({maxRounds:3,until:144,promptId:'scope-import'});
    reply('show-proof','qwen','INVALID_OPTION');
    reply('accept-scope');
    expect(t().defense).toMatchObject({round:2,promptId:'proof-offline',delta:3});
    reply('retest','qwen','ALREADY_VERIFIED');
    reply('show-proof','bluewhale','ACTOR_BUSY');
    reply('show-proof');
    expect(t().defense).toMatchObject({round:3,promptId:'terms-window',delta:5});
    city('defend-round',{optionId:'written',round:1},'STALE_ROUND');
    if(software)reply('raise-advance','qwen','ADVANCE_LIMIT');
    const p=plan('defense',{round:3,speakerId:'qwen',optionId:option});
    expect(p.error).toBeUndefined();
    expect(p.terms).toMatchObject({totalWPBefore:50,totalWP:50,firstPhaseWP:50,advanceBefore:software?83000:49800,
        advanceAfter:cents,advancePermille:rate,scoreDelta:delta-5});
    expect(p.terms!.slotsAfter!-p.terms!.slotsBefore!).toBe(slots);
    reply(option);
    expect(actor().energy).toBe(energy-5);
    expect(t().status).toBe('offered');
    expect(t().demo).toEqual(demo);
    expect(t().scoreReceipt!.scores.player![5]).toBe(delta);
    expect(t().offer!.terms).toMatchObject({advancePermille:rate,extraWorkSlots:slots});
    expect(plan('contract').terms).toMatchObject({advanceAfter:cents,scoreDelta:null});
    const cash=s().cash;
    city('confirm-contract');
    expect(s().cash-cash).toBeCloseTo(cents/100,2);
    expect(s().jobs.find(j=>j.id===t().jobId)).toMatchObject({advance:cents/100,work:50,team:[]});
    expect(s().ledger.filter(x=>x.reason==='advance:'+t().jobId)).toHaveLength(1);
    city('confirm-contract',{},'OFFER_CLOSED');
});

test('E04 · absent evidence, missing speaker, written skip, auto expiry and revalidation',()=>{
    const g=game();
    g.hearing();
    g.t().defense!.evidenceIds=[];
    g.reply('quote-later');
    g.reply('show-proof','qwen','EVIDENCE_REQUIRED');
    g.reply('retest','','SPEAKER_REQUIRED');
    g.reply('retest');
    expect(g.t().defense!.draftTerms.phases[0]!.committedWP).toBe(4300);
    g.until(144);
    expect(g.t().defense!.answers).toEqual(['quote-later','retest','written']);
    expect(g.t().status).toBe('offered');
    g.s().cash=-1;
    expect(g.plan('contract').terms).toMatchObject({totalWP:43,canSignNow:false,reason:'CRISIS_WP_CAP'});
    g.city('confirm-contract',{},'CRISIS_SMALL_ONLY');
    g.city('decline-contract');
    const h=game();
    h.hearing();h.reply('written','');
    expect(h.t().status).not.toBe('hearing');
    expect(h.t().defense!.answers).toEqual(['written']);
    expect(h.t().defense!.delta).toBe(0);
    expect(h.s().campaign!.city!.attendance??{}).toEqual({});
});

test('E04 · frozen deposit, signed slack, no free attendance on a later slot',()=>{
    const g=game(false);
    g.city('start-demo',bid());g.until(137);g.city('submit-bid',{pricePermille:930});
    g.s().campaign!.software.push('contract');
    expect(g.plan('demo',{pricePermille:1000}).quote!.advanceCents).toBe(49800);
    g.city('revise-bid',{pricePermille:1000});g.until(140);
    expect(g.t().defense!.maxRounds).toBe(2);
    g.s().cash=-1;
    expect(g.plan('defense',{round:1,speakerId:'qwen',optionId:'accept-scope'}).terms)
        .toMatchObject({totalWP:50,canSignNow:false,reason:'CRISIS_WP_CAP'});
    g.reply('accept-scope','qwen','CRISIS_SMALL_ONLY');
    g.reply('quote-later');g.until(141);
    const v=g.plan('defense',{round:2,speakerId:'qwen',optionId:'show-proof'});
    expect(v.energy).toEqual([{actorId:'qwen',amount:5}]);
    g.reply('show-proof');
    expect(g.t().offer!.terms.advancePermille).toBe(300);
    g.city('confirm-contract');
    expect(g.t().status).toBe('signed');
});

test.each([[850,850],[851,900]] as const)('E02 · price contribution and low guard use only soft cap %i',(cap,guard)=>{
    const g=game(false);
    g.t().publicRange=[800,cap];
    g.t().preferences.idealPricePermille=850;
    g.city('start-demo',bid());g.until(137);
    const quote=()=>g.plan('demo',{pricePermille:850}).quote;
    const publicData=quote();
    expect(publicData!.belowLow).toBe(guard>850);
    g.t().preferences.idealPricePermille=800;
    expect(quote()).toEqual(publicData);
    g.city('submit-bid',{pricePermille:850});g.until(140);g.reply('written','');
    const [, ,price,,credibility]=g.t().scoreReceipt!.scores.player!;
    expect(price).toBe(87);
    expect(credibility).toBe(cap===850?100:85);
});

test('E04 · a non-major hearing never grows optional rounds',()=>{
    const g=game();
    g.t().major=false;
    g.hearing();
    expect(g.t().defense!.maxRounds).toBe(1);
    g.reply('accept-scope');
    expect(g.t().status).not.toBe('hearing');
});
