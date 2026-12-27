import {expect,test} from 'vitest';
import {gunzipSync} from 'node:zlib';
import {readFileSync} from 'node:fs';
import type {Command} from 'oot-core';
import {createInitialState,dispatchCommand} from 'oot-core';
// Historical B01 commands must keep the office-2-city-v5.1 economy and RNG sequence.
import {loadLivingCityContent} from 'oot-content';
import {accounts,cents} from './src/city-accounts.js';
import {chapterStarts,episode,root} from './src/city-episode.js';
import {policyFor} from './src/city-market-policy.js';
import {meters} from './src/city-measures.js';
const c=loadLivingCityContent(),initial=createInitialState(c,41);

test('B01 · opening balance, FIFO split across batches, residual cost and corrupted inventory',()=>{
    const a=dispatchCommand(initial,{type:'buy',amount:7},c).state;
    const b=dispatchCommand(a,{type:'buy',amount:11},c).state;
    b.resources.push({slot:0,job:'ordinary',character:'qwen',mode:'cloud',units:11.01,
        quota:1,purchased:10.01,electricity:0});
    b.purchased=7.99;
    const x=accounts(a,b);
    expect([x.buys,x.paid,x.inventory]).toEqual([550,1001,799]);
    expect(x.lots.map(l=>l.uses[0]?.amount)).toEqual([700,301]);
    expect(()=>accounts(a,{...b,purchased:8})).toThrow('inventory');
    expect(()=>accounts(a,{...b,cash:b.cash+1})).toThrow('cash');
});

test('B01 · the 28-entry news feed cannot truncate decisions or double charge operating costs',()=>{
    const start=chapterStarts(c,initial,2).starts.get(2)!;
    const m=meters(c,start.state);
    const actual:string[]=[];
    const run=episode(c,start,240,policyFor('intel'),(...args)=>{
        m.audit(...args);
        actual.push(...args[2].events.filter(e=>e.type==='BidEvaluated').map(e=>e.message));
    });
    const summary=m.finish(run),d=summary.details;
    expect(run.reason).toBe('limit');
    expect(d.events.length).toBeGreaterThan(28);
    expect(d.events.filter(e=>e[1]==='BidEvaluated')).toHaveLength(actual.length);
    expect(d.ledger.flow).toBe(cents(run.state.cash-start.state.cash));
    expect(d.ledger.paid+d.ledger.inventory).toBe(cents(start.state.purchased)+d.ledger.buys*2);
    expect(d.ledger.entries.some(e=>e.purchased>0)).toBe(true);
    expect(d.ledger.entries.some(e=>e.power>0)).toBe(true);
    for(const p of d.ledger.entries)
        expect(p.contribution).toBe(p.advance+p.net+p.breach+p.incident+p.event-p.outstanding-p.purchased*.5-p.power);
    for(const x of Object.values(d.roles)){
        expect(x.work+x.report+x.defense+x.recovery).toBeLessThanOrEqual(x.slots);
        expect(x.city).toBeLessThanOrEqual(x.work);
    }
    expect(summary.scouts).toBeGreaterThan(0);
    expect(d.tenders.filter(t=>t.scout)).toHaveLength(summary.scouts);
    expect(d.tenders.filter(t=>t.win)).toHaveLength(summary.wins);
    for(const t of d.tenders){
        const receipt=run.state.campaign!.city!.tenders[t.id]!.scoreReceipt;
        expect(t.noBids).toBe(receipt?Object.keys(receipt.scores).length===0:null);
        expect(t.noWinner).toBe(receipt?!receipt.winnerOrgId:null);
    }
},20000);

test('B01 · first two completed jobs on a fresh campaign include non-city deliveries',()=>{
    const m=meters(c,initial);
    const file=new URL('./fixtures/city-four-wp-41.json.gz',import.meta.url);
    const fixture:{seed:number;commands:Command[]}=JSON.parse(gunzipSync(readFileSync(file)).toString());
    expect(fixture.seed).toBe(41);
    let index=0;
    const run=episode(c,root(initial),16,()=>fixture.commands[index++]!,m.audit);
    expect([run.reason,index]).toEqual(['limit',33]);
    const d=m.finish(run).details;
    expect(d.completed.map(x=>[x.slot,x.kind])).toEqual([[6,'ordinary'],[14,'ordinary']]);
    expect(d.deliveries).toHaveLength(0);
});

test('B01 · the second training policy records both ordinary completions before any tender',()=>{
    const m=meters(c,initial);
    const run=episode(c,root(initial),18,policyFor('cash'),m.audit);
    expect(run.reason).toBe('limit');
    const d=m.finish(run).details;
    expect(d.completed.map(x=>[x.slot,x.kind])).toEqual([[2,'ordinary'],[17,'ordinary']]);
    expect(d.deliveries).toHaveLength(0);
});
