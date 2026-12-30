// Full M7-only balance gate. Without flags, replay every post-tuning arm
// from public commands, including failures. Never update an expected record.
import {experiments,runExperiments} from './balance-plan.mjs';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {archive,old} from './balance-archive.mjs';
import {hash} from '../../packages/oot-persistence/dist/index.js';
import {engineVersion} from '../../packages/oot-core/dist/index.js';
import {args,root,c,tally,validate,by} from './balance-kit.mjs';

assert.ok(args.length===0||args.length===1&&args[0]==='--archived');
if(!args.length)runExperiments();

const digests={};
const read=(name,suffix)=>readFileSync(root+'balance/'+name+'.json'+suffix);
function inspect(name,check){
    const {meta:m,raw}=archive(name,name.endsWith('-before')?old:root);
    digests[name]=m.rowsHash;
    check?.(m,raw);
    return raw;
}
const cityKey=r=>[r.split,r.seed,r.chapter,r.policy];
const a=inspect('city-before'),b=inspect('city-after');
assert.deepEqual(a.rows.map(cityKey),b.rows.map(cityKey));
assert.equal(b.rows.length,576);
assert.equal(b.origins.length,192);
const originKey=r=>[r.split,r.seed,r.chapter];
assert.deepEqual(a.origins.map(originKey),b.origins.map(originKey));
for(const r of b.origins){
    assert.ok(r.commands>0&&[r.prefixHash,r.startHash].every(x=>/^[a-f0-9]{64}$/.test(x)));
}
// The historical three-policy diagnostic and the broader panel have
// different denominators. Report every out-of-band cell in both of them.
const panel=inspect('city-panel-after',({all,unreached})=>{
    assert.deepEqual(unreached,[]);
    assert.equal(all.n,1728);
    assert.equal(all.complete,all.n);
    assert.ok(all.mean>=1.8&&all.mean<=3);
});
assert.deepEqual(panel.origins,b.origins);
assert.deepEqual(panel.rows.filter(x=>['cash','trust','warm'].includes(x.policy)),b.rows);
for(const group of [b.rows,panel.rows]){
    const failed=group.reduce((n,r)=>n+r.rivalFailed,0);
    const closed=group.reduce((n,r)=>n+r.rivalDelivered+r.rivalFailed,0);
    const exposures=group.reduce((n,r)=>n+r.count,0)/group.length;
    assert.ok(closed>0&&failed/closed<=.22);
    assert.ok(exposures>=1.8&&exposures<=3);
    assert.ok(tally(group,r=>!r.count)/group.length<=.15);
}
for(const r of panel.rows){
    validate(r.seed,r.split);
    assert.ok(r.complete&&r.to-r.from===112);
    assert.equal(r.count,r.rescue+r.subcontract);
    assert.equal(r.count,new Set(r.offers.map(t=>t.source)).size);
    assert.ok(r.offers.every(t=>t.missing>0&&!t.duplicates&&t.posted>=r.from&&t.posted<r.to));
}
const key=x=>[x.seed,x.split,x.policy,x.idle,x.base.first];
const credit0=inspect('credit-before'),credit=inspect('credit-after');
const design=r=>[r.seed,r.split,r.policy,r.idle];
assert.deepEqual(credit.map(design),credit0.map(design));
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
const start=r=>[r.seed,r.key];
assert.deepEqual(origins.starts.map(start),origin0.starts.map(start));
assert.deepEqual(origins.rows.map(x=>[x.key,x.policy]),origin0.rows.map(x=>[x.key,x.policy]));
inspect('solo',(m,rows)=>{
    assert.equal(rows.length,3000);
    for(const name of ['daylight','local']){
        const arm=rows.filter(r=>r.forecast===name);
        assert.equal(new Set(arm.map(r=>r.seed)).size,1000);
        const paid=arm.flatMap(r=>r.solo).filter(x=>x.delivered&&x.paidCents>0);
        assert.equal(paid.length,m.all[name].paidDelivery);
        assert.ok(paid.every(x=>x.work>0&&x.completed===x.phases&&x.mode===(name==='local'?'local':'cloud')));
        assert.ok(paid.some(x=>x.actor==='llama')&&paid.some(x=>x.actor==='mistral'));
    }
    assert.equal(m.all.daylight.n,1000);
    assert.ok(m.all.daylight.paidDelivery>m.all.flat.paidDelivery);
});
inspect('writing',(m,{rows,missing})=>{
    assert.equal(rows.length+missing.length,2000);
    const ids=new Set();
    for(const row of [...rows,...missing]){
        validate(row.seed,row.split);
        ids.add(row.seed+'/'+row.template);
    }
    assert.equal(ids.size,2000);
    for(const {arms,job} of rows){
        assert.deepEqual(arms.map(a=>a.actor),['llama','mistral']);
        assert.deepEqual(arms[0].commands[0],arms[1].commands[0]);
        for(const a of arms){
            assert.equal(hash(a.commands),a.commandHash);
            assert.deepEqual(a.commands[1],{type:'assign',job,team:[{character:a.actor,mode:'local',role:'worker'}]});
            if(a.fullyPaid)assert.ok(a.paidCents>0&&a.delivered);
        }
    }
    for(const [name,x] of Object.entries(m.all)){
        const sample=rows.filter(r=>r.template===name);
        assert.equal(sample.length,x.n);
        assert.equal(x.neither+x.llamaOnly+x.mistralOnly+x.fullyPaidBoth,x.n);
        assert.equal(x.bothLlamaHigher+x.bothMistralHigher+x.bothTied,x.fullyPaidBoth);
        const both=sample.filter(r=>r.arms.every(a=>a.fullyPaid));
        assert.equal(both.length,x.fullyPaidBoth);
        assert.equal(tally(both,r=>r.arms[0].net>r.arms[1].net),x.bothLlamaHigher);
        assert.equal(tally(both,r=>r.arms[1].net>r.arms[0].net),x.bothMistralHigher);
    }
    assert.ok(m.all.newsletter.llamaOnly>0&&m.all.newsletter.bothLlamaHigher>0&&m.all.translation.bothMistralHigher>0);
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
function checkBriefs(m,groups,seats,rotation){
    const jobs=seats.flatMap(row=>Object.entries(row.jobs).map(([variant,x])=>{
        const {template}=groups[row.ref].posts[variant];
        const win=x.arms.filter(a=>a.delivered&&x.arms.every(b=>a===b||a.net>b.net));
        assert.equal(x.winner,win[0]?.choice??null);
        return {template,variant,ref:row.ref,...x};
    }));
    assert.equal(jobs.length,seats.length*4);
    const counts=(rows,f)=>Object.fromEntries(Object.entries(by(rows,f)).map(([k,v])=>[k,v.length]));
    const split=by(jobs,r=>r.template);
    assert.deepEqual(Object.keys(m.byBrief).sort(),Object.keys(split).sort());
    if(rotation)assert.deepEqual(Object.keys(split).sort(),c.commissions.filter(t=>t.kind).map(t=>t.id).sort());
    for(const [name,rows] of Object.entries(split)){
        const def=c.commissions.find(t=>t.id===name);
        assert.ok(def?.kind);
        const wins=counts(rows,r=>r.winner??'noUniqueWin');
        const choices=def.kind==='legacy'?['audit','rewrite']:['keep','swap'];
        if(rotation)assert.ok(choices.every(k=>wins[k]>0),name);
        assert.deepEqual(m.byBrief[name],{n:rows.length,starts:new Set(rows.map(r=>r.ref)).size,
            variants:counts(rows,r=>r.variant),wins,both:tally(rows,r=>r.arms.every(a=>a.delivered)),
            neither:tally(rows,r=>r.arms.every(a=>!a.delivered))});
    }
}
inspect('combined',(m,{groups,seats})=>{
    checkBriefs(m,groups,seats,false);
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
const standalone=inspect('rotation-business',(m,{operating,pairs})=>{
    assert.equal(m.scenarios,320);
    assert.equal(operating.length,2880);
    assert.equal(pairs.length,72);
    assert.ok(pairs.every(p=>p.higher>0&&p.lower>0&&p.higher+p.lower+p.ties===320));
    assert.ok(pairs.find(p=>p.left==='warm'&&p.right==='cash').higher>=45);
});
inspect('rotation-replication',(m,{entries,operating,pairs})=>{
    assert.equal(m.requested,32);
    assert.equal(entries.length,32);
    assert.deepEqual(entries.filter(e=>!e.ending).map(e=>e.seed),m.failed);
    assert.equal(m.scenarios,10*(32-m.failed.length));
    assert.equal(operating.length,9*m.scenarios);
    assert.equal(pairs.length,72);
    const primary=new Set(standalone.entries.map(e=>e.seed));
    for(const [i,e] of entries.entries()){
        assert.equal(e.seed,validate(723201+i,'validation'));
        assert.ok(!primary.has(e.seed));
        assert.equal(e.commandHash,hash(e.prefix));
        assert.equal(tally(operating,r=>r.key.startsWith(e.seed+'/')),e.ending?90:0);
    }
    const members=new Set(operating.map(x=>x.key+'/'+x.policy));
    assert.equal(members.size,operating.length);
    assert.ok(pairs.every(p=>p.higher+p.lower+p.ties===m.scenarios));
});
inspect('rotation',(m,{entries,operating,pairs,unavailable,groups,seats})=>{
    checkBriefs(m,groups,seats,true);
    assert.deepEqual(standalone.entries,entries);
    assert.deepEqual(standalone.pairs,pairs);
    assert.deepEqual(standalone.operating.map(({weeks,referrals,...run})=>run),operating.map(({selectedId,...run})=>run));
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
inspect('flagship-routes',(m,rows)=>{
    assert.deepEqual([m.flagshipRoutes,m.steps,m.retryControls,m.handoverCases],[6,18,1,24]);
    assert.equal(rows.length,31);
    assert.ok(rows.every(r=>r.commandHash===hash(r.commands)));
    assert.equal(new Set(rows.slice(7).map(r=>r.steps[0].template)).size,12);
    for(const {steps:[r]} of rows.slice(7)){
        assert.equal(r.bountyCents,Math.round(r.bounty*100));
        assert.equal(r.netWithBounty,r.net+r.bountyCents);
    }
    assert.equal(rows.slice(0,6).flatMap(r=>r.steps).filter(t=>t.delivered).length,18);
});
inspect('m8',(m,{groups,aides,matches,traces})=>{
    const all=groups.flatMap(g=>g.arms),above=all.filter(a=>a.quality>a.forecast[1]);
    assert.equal(all.length,78);
    assert.deepEqual(m.ranges,{n:all.length,below:tally(all,a=>a.quality<a.forecast[0]),above:above.length,
        aboveWithDecision:tally(above,a=>a.commands.some(x=>x.type==='choose'))});
    assert.ok(all.every(a=>a.netWithBounty===a.net+a.bountyCents));
    assert.equal(aides[1].xp-aides[0].xp,1);
    assert.equal(aides[1].cash,aides[0].cash);
    assert.equal(traces.length,15);
    assert.ok(matches[0].delta>0&&matches[1].delta<0);
    for(const r of groups){
        const [fast,...others]=r.arms;
        assert.equal(r.arms.length,3);
        for(const a of r.arms)assert.equal(hash(a.commands),a.commandHash);
        for(const a of others){
            if(r.kind!=='control')assert.ok(a.forecast[0]>fast.forecast[0]);
            if(r.kind==='audit')assert.ok(a.scans<fast.scans&&a.atReview.cleared>fast.atReview.cleared);
        }
    }
});
for(const name of ['city-after','city-panel-after']){
    const m=JSON.parse(read(name,''));
    const cells=Object.entries(m.byCell).filter(([,v])=>v.mean<1.8||v.mean>3);
    console.log(name,'chapter means',Object.values(m.byChapter).map(x=>x.mean),
        'outside 1.8..3.0',cells.length,'/',Object.keys(m.byCell).length);
}
console.log(JSON.stringify({engineVersion,replayed:args.length?0:experiments.length,archives:Object.keys(digests).length,digest:hash(digests)}));
