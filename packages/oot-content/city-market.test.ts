import {expect,test} from 'vitest';
import {createInitialState,dispatchCommand,enterCity,cityOrder,planCity} from 'oot-core';
import type {State} from 'oot-core';
import {loadMetroContent} from './src/index.js';

const c=loadMetroContent();
c.events=[];
function game(slot=126,chapter=2,seed=41){
    let s=createInitialState(c,seed);
    s.absoluteSlot=slot;
    s.cash=60000;
    s.debtPaid=true;
    s.campaign!.chapter=chapter;
    enterCity(s,c,[]);
    const city=()=>s.campaign!.city!;
    const send=(cmd:unknown,error?:string)=>{
        const before=JSON.stringify(s);
        const out=dispatchCommand(s,cmd,c);
        expect(out.error,JSON.stringify(cmd)).toBe(error??null);
        expect(JSON.stringify(s)).toBe(before);
        if(error){expect(out.state).toBe(s);expect(out.events).toEqual([])}
        s=out.state;
        return out;
    };
    const until=(n:number)=>{while(s.absoluteSlot<n)send({type:'advance'})};
    return {state:():State=>s,send,until,city};
}
test.each([126,139,140])('E03 · 112 slots from %i, public cadence stays independent of maintenance',u=>{
    const g=game(u),m=()=>g.city().market;
    expect(cityOrder(g.state(),c).orgs).toEqual(['book-house','tea-chain','boutique','budget']);
    expect(m().currentTrend).toEqual(['neutral']);
    expect(m().nextTrend).not.toEqual(['neutral']);
    const byWeek=new Set();
    for(let n=u+1;n<=u+112;n++){
        const before=structuredClone(m()),jobs=Object.values(g.city().tenders).map(t=>[t.id,JSON.stringify(t.sealedRivals)] as const);
        g.until(n);
        if(n%28===0){
            expect(m().currentTrend).toEqual(before.nextTrend);
            expect(m().currentTrend).not.toEqual(m().nextTrend);
        }
        for(const [id,r] of jobs)expect(JSON.stringify(g.city().tenders[id]!.sealedRivals)).toBe(r);
        for(const x of Object.values(g.city().rivals)){
            expect(x.cashCents).toBeGreaterThanOrEqual(0);
            // At 139 the 139 and 140 contracts can overlap. Limit each natural week independently.
            const maintenance=x.projects.filter(p=>p.background);
            const weeks=maintenance.map(p=>Math.floor(p.phaseStart/28));
            expect(new Set(weeks).size).toBe(maintenance.length);
            expect(maintenance.map(p=>p.sourceId)).toEqual(weeks.map(w=>'maintenance:'+w+':'+x.id));
        }
        if(n>=u+12)expect(cityOrder(g.state(),c).orgs).toHaveLength(10);
        const offers=Object.values(g.city().tenders).filter(t=>t.postedAt===n&&t.kind!=='public');
        for(const t of offers){
            const week=Math.floor(n/28);
            expect(byWeek.has(week)).toBe(false);byWeek.add(week);
            expect(t.offer?.terms.sourceId).toBeTruthy();
        }
    }
    expect(Object.values(g.city().tenders).filter(t=>t.kind==='public').map(t=>t.postedAt)).toEqual([u,u+28,u+56,u+84,u+112]);
    expect(Object.values(g.city().tenders).filter(t=>t.kind==='public').map(t=>t.sealedRivals.length)).toEqual([2,4,4,4,4]);
    expect(g.city().lastResolvedSlot).toBe(u+112);
});
test('E03 · chapter 3 opens all studios, public pressure and locked preferences stay separate',()=>{
    const g=game(140,3);
    expect(cityOrder(g.state(),c).orgs).toHaveLength(10);
    expect(g.city().tenders['city:1:1']!.sealedRivals).toHaveLength(4);
});
test.each(['coffee-chat','market-research'] as const)('A04/A09 · %s only exposes the promised report, stale duplicate is inert',focus=>{
    const g=game(128);
    const id='city:1:1',current=()=>g.city().tenders[id]!;
    const command=()=>({type:'city',action:'scout',focus,actorId:'qwen',tenderId:id,expectedVersion:current().version});
    const rivals=JSON.stringify(current().sealedRivals),cursor=g.city().rng.rival.cursor;
    g.send(command());g.until(129);
    const report=g.city().intelligence[id+':'+focus]!;
    expect(report.payload.tags).not.toContain(current().preferences.primary);
    expect(!!report.payload.budgetCents).toBe(focus==='coffee-chat');
    expect(report.sourceActorId).toBe('qwen');
    expect(g.city().rng.rival.cursor).toBe(cursor);
    expect(JSON.stringify(current().sealedRivals)).toBe(rivals);
    g.send(command(),'ALREADY_SCOUTED');
});

function delayed(missing:number,relation:number,work=40){
    const g=game(140,3),city=g.city(),id='city:1:1',source=city.tenders[id]!;
    source.marketResolved=true;source.status='expired';source.publicWinner='budget';
    source.phaseWP=[work*100];
    const studio=city.rivals.budget!;
    studio.relation=relation;
    studio.projects=[{sourceId:id,phaseStart:140,dueSlot:141,phaseIndex:0,remainingWork:(missing+8)*100,
        costCents:1200,feeCents:100000,reservedHeads:1,rescueIssued:false}];
    return g;
}
test.each([
    [4,60,40,'subcontract',16600,4980,4980],
    [10,59,40,'rescue',47725,14318,12450],
    [10,59,80,'rescue',23863,7159,6225]
] as const)('E03/A10 · %i WP after a real capacity shortfall, relationship %i, total %i',
    (missing,relation,work,kind,fee,advance,penalty)=>{
    const g=delayed(missing,relation,work);
    g.until(141);
    const city=g.city(),failure=city.history.find(h=>h.kind==='StudioDelayed')!;
    expect(failure).toMatchObject({slot:141,sourceId:'city:1:1',missingWP:missing*100});
    const when=kind==='rescue'?city.market.scheduledOpportunities[0]!.slot:141;
    if(kind==='rescue'){
        expect(when-141).toBeGreaterThanOrEqual(8);
        expect(when-141).toBeLessThanOrEqual(12);
        g.until(when-1);expect(g.city().tenders['city:1:2']).toBeUndefined();
    }
    g.until(when);
    const t=g.city().tenders['city:1:2']!;
    expect(t).toMatchObject({status:'offered',kind,sourceStudio:'budget',sealedRivals:[]});
    expect(t.offer!.terms).toMatchObject({sourceId:'city:1:1',phases:[{shareDen:work*100,shareNum:missing*100,feeCents:fee}]});
    const cmd={type:'city',action:'confirm-contract',tenderId:t.id,expectedVersion:t.version};
    expect(planCity(g.state(),c,'contract',cmd)).toMatchObject({terms:{totalWP:missing,canSignNow:true}});
    const before=g.state().cash;
    g.send(cmd);g.send(cmd,'STALE_TENDER');
    const j=g.state().jobs.find(x=>x.id==='job:city:1:2')!;
    expect(j.work).toBe(missing);expect(j.advance).toBe(advance/100);
    expect(g.state().cash-before).toBeCloseTo(advance/100);
    g.until(j.deadline+12);
    expect(g.city().tenders[t.id]!.status).toBe('failed');
    expect(g.state().ledger.find(x=>x.reason==='breach:'+j.id)?.amount).toBe(-(penalty+advance)/100);
    expect(Object.values(g.city().tenders).filter(x=>x.offer?.terms.sourceId==='city:1:1')).toHaveLength(1);
});
test('E03 · no missing work does not mint a relay and real failure only opens one expiring offer',()=>{
    const g=delayed(0,60);
    g.until(167);
    expect(g.city().market.scheduledOpportunities).toEqual([]);
    expect(Object.keys(g.city().tenders)).toHaveLength(1);
    const h=delayed(4,60);
    h.until(145);
    expect(h.city().tenders['city:1:2']).toMatchObject({status:'expired',marketResolved:true});
    expect(h.state().jobs.some(j=>j.cityTerms)).toBe(false);
});
test('E03 · direct invite requires two actual on-time completions and 65 trust, consumes the source once',()=>{
    const g=game(126);
    const first=g.city().tenders['city:1:1']!,org=g.city().organizations[first.orgId]!;
    first.status='fulfilled';first.marketResolved=true;first.trustDelta=8;
    org.trust=64;org.onTimeCount=2;org.lastSourceId=first.id;
    g.until(140);
    expect(Object.keys(g.city().tenders)).toHaveLength(1);
    g.city().organizations[first.orgId]!.trust=65;
    g.until(168);
    const direct=Object.values(g.city().tenders).find(t=>t.kind==='direct')!;
    expect(direct.offer?.terms).toMatchObject({sourceId:first.id,pricePermille:1000,phases:[{committedWP:4000}]});
    g.send({type:'city',action:'decline-contract',tenderId:direct.id,expectedVersion:1});
    g.until(196);
    expect(Object.values(g.city().tenders).filter(t=>t.kind==='direct')).toHaveLength(1);
    expect(g.city().organizations[first.orgId]!.trust).toBe(65);
});

test('A04 · a relay cannot be signed from a missing source or shifted to a different share',()=>{
    for(const key of ['source','share']){
        const g=delayed(4,60);
        g.until(141);
        const t=g.city().tenders['city:1:2']!;
        if(key==='source')t.offer!.terms.sourceId='ghost';
        else t.phaseWP[0]=1000;
        g.send({type:'city',action:'confirm-contract',tenderId:t.id,expectedVersion:t.version},'INVALID_CONTRACT');
    }
});
test('A09 · the same public announcement seals identically under private differences',()=>{
    const old=structuredClone(c);
    const spec=old.campaign!.city!;
    spec.organizations[0]!.preferences.reverse();
    spec.rules!.tenders[0]!.idealPermille=950;
    const org=spec.rules!.organizations[0]!;
    if(org.kind!=='rival-studio')org.pressure.scope=649;
    function posted(content:typeof c){
        const s=createInitialState(content,41);
        s.absoluteSlot=140;s.campaign!.chapter=3;
        enterCity(s,content,[]);
        const city=s.campaign!.city!;
        return {t:city.tenders['city:1:1']!,rng:city.rng.rival};
    }
    const a=posted(c),b=posted(old);
    expect(a.t.preferences).not.toEqual(b.t.preferences);
    expect(a.t.sealedRivals).toEqual(b.t.sealedRivals);
    expect(a.rng).toEqual(b.rng);
    expect(b.t.publicTags).not.toContain('pressure-scope');
    if(org.kind!=='rival-studio')org.pressure.scope=650;
    expect(posted(old).t.publicTags).toContain('pressure-scope');
});

test('R20-T4-01 · two subcontract deliveries unlock a full direct contract without any public bid',()=>{
    const g=game(140,3),all=()=>Object.values(g.city().tenders);
    const sources=[];
    for(const offset of [140,196]){
        g.until(offset);
        const source=all().find(t=>t.postedAt===offset&&t.kind==='public')!;
        expect(source.templateId).toBe('book-offline');
        source.marketResolved=true;source.status='expired';source.publicWinner='budget';
        const studio=g.city().rivals.budget!;
        studio.relation=60;
        studio.projects=[{sourceId:source.id,phaseStart:offset,dueSlot:offset+1,phaseIndex:0,remainingWork:1200,
            costCents:1200,feeCents:100000,reservedHeads:1,rescueIssued:false}];
        g.until(offset+1);
        const t=all().find(t=>t.postedAt===offset+1&&t.kind==='subcontract')!;
        sources.push(t.id);
        g.send({type:'city',action:'confirm-contract',tenderId:t.id,expectedVersion:t.version});
        const job='job:'+t.id;
        g.send({type:'assign',job,team:[{character:'qwen',role:'worker',mode:'local'},
            {character:'bluewhale',role:'reviewer',mode:'local'}]});
        g.until(offset+2);
        g.send({type:'deliver',job});
        expect(g.city().tenders[t.id]!.status).toBe('fulfilled');
    }
    expect(g.city().organizations['book-house']).toMatchObject({trust:66,onTimeCount:2});
    g.until(224);
    expect(all().some(t=>t.submitted)).toBe(false);
    const invites=all().filter(t=>t.kind==='direct');
    expect(invites).toHaveLength(1);
    const t=invites[0]!;
    expect(t.offer?.terms).toMatchObject({sourceId:sources[1],major:true,
        phases:[{shareNum:4000,shareDen:4000,feeCents:166000}]});
    const cmd={type:'city',action:'confirm-contract',tenderId:t.id,expectedVersion:t.version};
    expect(planCity(g.state(),c,'contract',cmd)).toMatchObject({terms:{slackBefore:null,slackAfter:null}});
    g.send(cmd);
    expect(g.state().jobs.find(j=>j.id==='job:'+t.id)).toMatchObject({work:40,advance:498});
    g.send(cmd,'STALE_TENDER');
});

test('R20-T4-03 · a completed studio order changes that client’s next sealed trust only',()=>{
    const g=game(140,3);
    g.until(196);
    const first=g.city().tenders['city:1:1']!;
    expect(first.publicWinner).toBe('boutique');
    const tenders=Object.values(g.city().tenders).filter(t=>t.kind==='public');
    expect(tenders[2]!.orgId).toBe(first.orgId);
    expect(tenders.map(t=>t.sealedRivals.find(r=>r.orgId==='boutique')?.trust)).toEqual([50,50,58]);
});
test('R20-T4-04 · a cash-exhausting award starts recovery before the next natural week',()=>{
    const g=game();
    g.until(137);
    g.city().rivals.boutique!.cashCents=g.city().tenders['city:1:1']!.sealedRivals.find(r=>r.orgId==='boutique')!.costCents;
    g.until(138);
    expect(g.city().rivals.boutique).toMatchObject({cashCents:0,resting:true});
    g.until(140);
    expect(g.city().rivals.boutique!.cashCents).toBe(30000);
    expect(g.city().history.filter(e=>e.orgId==='boutique'&&e.kind==='MaintenanceIncome')).toHaveLength(1);
});
test('R20-T4-05 · hidden studio names are absent from public domain events',()=>{
    const s=createInitialState(c,41);
    s.absoluteSlot=126;s.campaign!.chapter=2;
    const events:import('oot-core').DomainEvent[]=[];
    enterCity(s,c,events);
    expect(JSON.stringify(events)).not.toMatch(/wrapper|collective/);
});

test('0.17.1 · deferred direct invite survives week-boundary preemption and consumes source only when issued',()=>{
    const g=game(140,3);
    const first=g.city().tenders['city:1:1']!,org=g.city().organizations[first.orgId]!;
    first.status='fulfilled';first.marketResolved=true;first.trustDelta=8;
    org.trust=70;org.onTimeCount=2;org.lastSourceId=first.id;
    // Advance to slot 167 so a second public tender (city:1:2) exists as a distinct rescue source.
    g.until(167);
    const other=Object.values(g.city().tenders).find(t=>t.id!==first.id&&t.kind==='public')??first;
    // Preempt week 6 (slot 168) with a higher-priority rescue opportunity from a separate source at the exact week boundary.
    const rescueSource=other===first?{...structuredClone(first),id:'city:1:99',orgId:'tea-chain',templateId:'tea-window',kind:'public' as const,status:'expired' as const,publicWinner:'budget',relayScheduled:true}:other;
    if(other===first)g.city().tenders[rescueSource.id]=rescueSource;
    else{rescueSource.publicWinner='budget';rescueSource.relayScheduled=true;}
    g.city().market.scheduledOpportunities.push({
        slot:168,expires:172,kind:'rescue',orgId:rescueSource.orgId,templateId:rescueSource.templateId,
        sourceId:rescueSource.id,missingWP:1000,phaseIndex:0,studioId:'budget'
    });
    g.until(168);
    expect(Object.values(g.city().tenders).some(t=>t.kind==='rescue'&&t.postedAt===168)).toBe(true);
    expect(Object.values(g.city().tenders).some(t=>t.kind==='direct')).toBe(false);
    expect(g.city().tenders[first.id]!.directIssued).toBeFalsy();
    // Week 7 (slot 196) has a free extra-opportunity slot: the deferred direct invite issues cleanly and only once.
    g.until(196);
    const invites=Object.values(g.city().tenders).filter(t=>t.kind==='direct');
    expect(invites).toHaveLength(1);
    expect(invites[0]!.postedAt).toBe(196);
    expect(g.city().tenders[first.id]!.directIssued).toBe(true);
    g.until(224);
    expect(Object.values(g.city().tenders).filter(t=>t.kind==='direct')).toHaveLength(1);
});

test('0.17.1 · unowned research software does not add research sample evidence and building preview reports DEMO_CLOSED',()=>{
    const g=game(128,2);
    const t=g.city().tenders['city:1:1']!;
    g.send({type:'city',action:'start-demo',tenderId:t.id,expectedVersion:t.version,style:'technical',tier:'standard',
        team:[{character:'qwen',role:'worker',mode:'local'}]});
    expect(planCity(g.state(),c,'demo',{tenderId:t.id,expectedVersion:g.city().tenders[t.id]!.version})).toEqual({error:'DEMO_CLOSED'});
    g.until(134);
    expect(g.city().tenders[t.id]!.demo!.evidenceIds).not.toContain('retrieval');
});
