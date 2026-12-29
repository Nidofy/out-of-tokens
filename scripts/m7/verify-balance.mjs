// Full M7-only balance gate. Without flags, replay every post-tuning arm
// from public commands, including failures. Never update an expected record.
import {spawnSync} from 'node:child_process';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {hash} from '../../packages/oot-persistence/dist/index.js';
import {engineVersion} from '../../packages/oot-core/dist/index.js';
import {args,root,c,tally,validate} from './balance-kit.mjs';

assert.ok(args.length===0||args.length===1&&args[0]==='--archived');
const experiments=['city','city --panel','credit','credit --panel','credit --follow','origins','solo','evening','styles','classics','cast',
    'scope','rate-limit','arena','endurance','wardrobe-cases','witnesses','combined','combined --rotation'];
if(!args.length)for(const item of experiments){
    const [task,...flags]=item.split(' ');
    console.log('Replaying',item);
    const file='scripts/m7/'+(task==='wardrobe-cases'?task:'balance-'+task)+'.mjs';
    const run=spawnSync(process.execPath,[file,...flags],{stdio:'inherit'});
    if(run.error)throw run.error;
    assert.equal(run.status,0,item+' failed');
}

const digests={};
const read=(name,suffix)=>readFileSync(root+'balance/'+name+'.json'+suffix);
function inspect(name,check){
    const m=JSON.parse(read(name,'')),raw=JSON.parse(gunzipSync(read(name,'.gz')));
    assert.equal(m.engineVersion,engineVersion);
    assert.equal(m.contentHash,hash(c));
    assert.equal(hash(raw),m.rowsHash,name);
    digests[name]=m.rowsHash;
    check?.(m,raw);
    return raw;
}
const cityKey=r=>[r.split,r.seed,r.chapter,r.policy];
const a=inspect('city-before'),b=inspect('city-after');
assert.deepEqual(a.rows.map(cityKey),b.rows.map(cityKey));
assert.equal(b.rows.length,576);
assert.equal(b.origins.length,192);
assert.deepEqual(a.origins.map(({startHash,...r})=>r),b.origins.map(({startHash,...r})=>r));
assert.deepEqual(a.origins.filter(r=>r.chapter===2),b.origins.filter(r=>r.chapter===2));
// The historical three-policy diagnostic and the broader panel have
// different denominators. Report every out-of-band cell in both of them.
const panel=inspect('city-panel-after',({all,unreached})=>{
    assert.deepEqual(unreached,[]);
    assert.equal(all.n,1728);
    assert.equal(all.complete,all.n);
    assert.ok(all.mean>=2&&all.mean<=4);
});
assert.deepEqual(panel.origins,b.origins);
assert.deepEqual(panel.rows.filter(x=>['cash','trust','warm'].includes(x.policy)),b.rows);
for(const r of panel.rows){
    validate(r.seed,r.split);
    assert.ok(r.complete&&r.to-r.from===112);
    assert.equal(r.count,r.rescue+r.subcontract);
    assert.equal(r.count,new Set(r.offers.map(t=>t.source)).size);
    assert.ok(r.offers.every(t=>t.missing>0&&!t.duplicates&&t.posted>=r.from&&t.posted<r.to));
}
const key=x=>[x.seed,x.split,x.policy,x.idle,x.base.first];
const credit0=inspect('credit-before'),credit=inspect('credit-after');
assert.deepEqual(credit.map(key),credit0.map(key));
assert.equal(credit.length,3072);
assert.ok(tally(credit,x=>x.base.bankrupt)<tally(credit0,x=>x.base.bankrupt));
const stress=inspect('credit-panel-after',m=>{
    assert.equal(m.all.n,4096);
    assert.ok(m.all.rescued>m.all.harmed&&m.all.harmed>0&&m.all.lowerNet>0);
});
for(const r of [...credit0,...credit,...stress]){
    validate(r.seed,r.split);
    if(r.withLoan)assert.deepEqual(r.withLoan.first,r.base.first);
    else assert.ok(!r.base.first);
}
inspect('credit-follow',(m,rows)=>{
    const eligible=stress.filter(x=>x.withLoan);
    assert.equal(m.through,240);
    assert.equal(m.all.n,eligible.length);
    assert.equal(rows.length,eligible.length);
    assert.ok(m.all.repaid.repaid>0);
    for(const [i,r] of rows.entries()){
        const old=eligible[i];
        assert.deepEqual(key(r),key(old));
        assert.equal(r.repaid.loan,old.withLoan.loan);
        assert.deepEqual(r.repaid.first,r.base.first);
        for(const [now,prior] of [[r.base,old.base],[r.held,old.withLoan]]){
            assert.deepEqual(now.boundary,{commandHash:prior.commandHash,endHash:prior.endHash});
        }
        for(const a of [r.base,r.held,r.repaid])assert.ok(a.bankrupt||a.to===240);
        if(r.repaid.paidAt!==null)assert.equal(r.repaid.principal,0);
        else assert.equal(r.held.commandHash,r.repaid.commandHash);
    }
});
const origin0=inspect('origins-before'),origins=inspect('origins-after',m=>{
    assert.deepEqual(m.universal,[]);
    assert.equal(m.trials,180);
    assert.equal(m.policies.length,9);
    assert.ok(m.counterexamples.every(x=>x.loss));
});
assert.deepEqual(origins.starts,origin0.starts);
assert.deepEqual(origins.rows.map(x=>[x.key,x.policy]),origin0.rows.map(x=>[x.key,x.policy]));
inspect('solo',m=>{
    assert.equal(m.all.daylight.n,1000);
    assert.ok(m.all.daylight.paidDelivery>m.all.flat.paidDelivery);
});
inspect('evening',(m,{starts,cases})=>{
    assert.equal(m.games,1000);
    assert.equal(cases.length,4*starts.reduce((n,s)=>n+s.posted,0));
    for(const d of Object.values(m.byActor)){
        assert.equal(d.day+d.saved-d.lost,d.dusk);
        assert.equal(d.moodPaid,d.scheduled);
        assert.ok(d.saved&&d.lost);
    }
});
inspect('styles',m=>assert.ok(m.all.flips>0&&m.all.n===m.all.matched));
inspect('classics',(m,rows)=>{
    assert.deepEqual(m.tests.map(r=>[r.key,r.winner]),[['book-a','audit'],['book-b','rewrite'],
        ['rescue-loop','swap'],['rescue-retry','keep']]);
    for(const t of m.tests){
        const [win,loss]=rows.filter(r=>r.key===t.key);
        assert.equal(win.startHash,loss.startHash);
        assert.equal(win.net-loss.net,t.delta);
        assert.ok(t.delta>0);
    }
});
inspect('cast',(m,{rows})=>{
    assert.equal(m.reversed,26);
    assert.equal(m.arms,rows.reduce((n,r)=>n+r.arms.length,0));
    assert.equal(m.directedPairs,rows.reduce((n,r)=>n+r.arms.length*(r.arms.length-1),0));
    assert.deepEqual(m.coverage.map(r=>r.id),c.campaign.recruits.map(r=>r.character));
    for(const d of m.coverage){
        assert.equal(d.netWins+d.netLosses+d.netTies,d.matched);
        const win=rows[d.win.row],loss=rows[d.loss.row];
        assert.equal(win.startHash,loss.startHash);
        assert.equal(win.mode,loss.mode);
        assert.notEqual(win.template,loss.template);
        for(const x of [d.win,d.loss]){
            const get=id=>rows[x.row].arms.find(a=>a.actor===id);
            assert.ok(get(d.id).delivered&&get(d.other).delivered);
            assert.equal(get(d.id).net,x.net);
            assert.equal(get(d.other).net,x.otherNet);
        }
        assert.ok(d.win.net>d.win.otherNet&&d.loss.net<d.loss.otherNet);
    }
});
inspect('scope',m=>{
    for(const opt of m.options)assert.ok(m.all.options[opt].uniqueNetWins>0);
});
inspect('events',m=>assert.ok(m.paidOrMoodCost>0&&m.netWins>0&&m.netLosses>0));
inspect('rate-limit',m=>assert.ok(m.all.saved>0&&m.all.losses>0));
inspect('arena',m=>{
    assert.ok(m.armorBreaks>0);
    assert.equal(Object.keys(m.byCup).length,5);
    for(const cup of Object.values(m.byCup)){
        assert.deepEqual(cup.neverOutscored,[]);
        for(const v of Object.values(cup.stats))assert.ok(v.first&&v.behind);
    }
});
inspect('endurance',m=>{
    for(const t of m.routes)for(const r of t.rivals)assert.ok(r.awardsInLastHalf>0&&!r.zeroRepSnapshots);
});
inspect('wardrobe',(m,raw)=>{
    assert.equal(m.accessories,16);
    assert.equal(m.outfits,10);
    assert.equal(hash(raw.commands),m.commandHash);
});
inspect('witnesses',(m,{actors,records,prefixes})=>{
    assert.equal(new Set(actors.map(a=>a.ids[0])).size,26);
    assert.equal(m.forks,records.length);
    assert.equal(m.scope.winners.length,3);
    assert.equal(new Set(m.scope.winners.map(r=>records[r.witness].ref)).size,1);
    assert.equal(m.branches,121);
    assert.equal(m.branches,records.reduce((n,r)=>n+r.branches.length,0));
    for(const r of records){
        validate(prefixes[r.ref].seed);
        for(const b of r.branches){
            assert.ok(b.delivered);
            assert.equal(b.commandHash,hash(b.commands));
        }
    }
    for(const values of Object.values(m.bt))for(const stat of Object.values(values))assert.ok(stat.lower>0);
});
inspect('combined',(m,{groups,seats})=>{
    assert.equal(m.all.actors,26);
    assert.equal(m.all.seats,2880);
    assert.equal(seats.length,m.all.seats);
    assert.deepEqual(groups.map(x=>[x.key,x.policy,x.endHash]),origins.rows.map(x=>[x.key,x.policy,x.endHash]));
    const count={scopes:0,jobs:0,cups:0};
    for(const [i,g] of groups.entries()){
        validate(g.seed,g.split);
        const order=seats.filter(x=>x.ref===i);
        assert.deepEqual(order.map(x=>x.actor).sort(),c.campaign.origins.find(x=>x.id===g.origin).roster.slice().sort());
        for(const seat of order){
            assert.equal(seat.terms.length,3);
            assert.equal(Object.keys(seat.jobs).length,4);
            assert.equal(Object.keys(seat.arena).length,5);
            const add=(name,rows,size)=>{
                for(const x of rows){
                    assert.equal(x.arms.length,size);
                    count[name]+=size;
                }
            };
            add('scopes',seat.terms,3);
            add('jobs',Object.values(seat.jobs),2);
            add('cups',Object.values(seat.arena),3);
        }
    }
    assert.deepEqual(count,m.branches);
});
inspect('rotation',(m,{entries,operating,pairs,unavailable,groups,seats})=>{
    assert.equal(entries.length,32);
    for(const [i,e] of entries.entries()){
        assert.equal(e.seed,validate(723101+i,'validation'));
        assert.equal(e.commandHash,hash(e.prefix));
    }
    assert.equal(operating.length,m.ended*5*2*9);
    assert.equal(operating.length,unavailable.length+seats.length);
    assert.equal(groups.length,seats.length);
    assert.equal(new Set(operating.map(x=>x.key+'/'+x.policy)).size,operating.length);
    assert.deepEqual(m.business.universal,[]);
    assert.equal(pairs.length,9*8);
    for(const p of pairs)assert.equal(p.higher+p.lower+p.ties,m.business.scenarios);
    const trials=new Map(operating.map(x=>[x.key+'/'+x.policy,x]));
    const visited=new Set();
    for(const [i,g] of groups.entries()){
        const actor=seats[i],key=g.key+'/'+g.policy;
        const run=trials.get(key);
        assert.ok(!visited.has(key));
        visited.add(key);
        assert.equal(run.endHash,g.endHash);
        assert.equal(actor.ref,i);
        const ids=c.campaign.origins.find(x=>x.id===g.origin).roster;
        assert.equal(actor.actor,ids[(g.seed-723101+(g.iron?8:0))%ids.length]);
        assert.equal(actor.actor,run.selectedId);
        assert.equal(actor.terms.length,3);
        assert.equal(Object.keys(actor.jobs).length,4);
        assert.equal(Object.keys(actor.arena).length,5);
    }
    for(const miss of unavailable){
        const key=miss.key+'/'+miss.policy;
        assert.ok(trials.has(key)&&!visited.has(key));
        visited.add(key);
    }
    assert.equal(visited.size,operating.length);
});
for(const name of ['city-after','city-panel-after']){
    const m=JSON.parse(read(name,''));
    const cells=Object.entries(m.byCell).filter(([,v])=>v.mean<2||v.mean>4);
    console.log(name,'chapter means',Object.values(m.byChapter).map(x=>x.mean),
        'outside 2..4',cells.length,'/',Object.keys(m.byCell).length);
}
console.log(JSON.stringify({engineVersion,replayed:args.length?0:experiments.length,archives:Object.keys(digests).length,digest:hash(digests)}));
