// Verify both market adoption and matched operating outcomes. These are window-end observations, so
// open offers and signed projects remain censored rather than failed.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {archive,old,prior} from './balance-archive.mjs';
import {root,mean,tally,mapGroups,write,by,sum} from './balance-kit.mjs';

const read=(name,dir=root)=>archive(name,dir).raw;
function breakdown(offers){
    const types=['fulfilled','failed','declined','expired','signed','offered'];
    const statuses=Object.fromEntries(types.map(k=>[k,tally(offers,x=>x.status===k)]));
    assert.equal(Object.values(statuses).reduce((v,x)=>v+x,0),offers.length);
    const wp=offers.map(x=>x.missing/100).sort((a,b)=>a-b);
    const percentile=p=>wp[Math.floor((wp.length-1)*p)]??null;
    const closed=statuses.fulfilled+statuses.failed;
    const used=closed+statuses.signed;
    return {n:offers.length,used,closed,...statuses,min:percentile(0),q1:percentile(.25),median:percentile(.5),
        q3:percentile(.75),max:percentile(1),meanWP:mean(wp,x=>x),meanDelay:mean(offers,x=>x.posted-x.slot)};
}
function summary(rows){
    const all=rows.flatMap(r=>r.offers);
    for(const row of rows){
        assert.equal(row.count,row.offers.length);
        assert.equal(row.count,new Set(row.offers.map(t=>t.source)).size);
        for(const x of row.offers){
            assert.ok(x.posted>=row.from&&x.posted<row.to);
            assert.ok(x.slot<=x.posted&&x.missing>0&&x.source&&x.studio&&x.id!==x.source);
            assert.ok(x.kind==='rescue'||x.kind==='subcontract');
        }
    }
    return {windows:rows.length,all:breakdown(all),byKind:mapGroups(all,t=>t.kind,breakdown),
        byStudio:mapGroups(all,t=>t.studio,breakdown),
        byPolicy:mapGroups(rows,r=>r.policy,rs=>breakdown(rs.flatMap(r=>r.offers)))};
}
const before=read('city-before',old).rows,previous=read('city-after',prior).rows,after=read('city-after').rows,panel=read('city-panel-after').rows;
const key=row=>[row.split,row.seed,row.chapter,row.policy,row.to-row.from];
assert.deepEqual(previous.map(key),after.map(key));
const shifted=after.filter((r,i)=>r.from!==previous[i].from);
assert.ok(shifted.length<after.length);
for(const r of [...previous,...after])assert.equal(r.to-r.from,112);
assert.deepEqual(before.map(key),after.map(key));
assert.deepEqual(panel.filter(x=>['cash','trust','warm'].includes(x.policy)),after);
const deltas=after.map((x,i)=>x.count-before[i].count);
const changed={more:tally(deltas,x=>x>0),same:tally(deltas,x=>x===0),less:tally(deltas,x=>x<0)};
const sameWindow=after.filter((r,i)=>r.from===previous[i].from);
const previousWindow=previous.filter((r,i)=>r.from===after[i].from);
const result={before:summary(before),previous:summary(previous),after:summary(after),panel:summary(panel),changed,
    shifted:shifted.map(r=>({seed:r.seed,chapter:r.chapter,policy:r.policy,from:r.from})),
    exactWindow:{previous:summary(previousWindow),after:summary(sameWindow)}};
assert.ok(result.after.all.fulfilled>result.before.all.fulfilled);
for(const k of ['rescue','subcontract'])assert.ok(result.panel.byKind[k].fulfilled>0);
const file=root+'relays.json';
if(write)writeFileSync(file,JSON.stringify(result,null,2)+'\n');
else assert.deepEqual(result,JSON.parse(readFileSync(file)));
console.log(changed);
console.table({before:result.before.all,after:result.after.all,panel:result.panel.all,...result.panel.byKind});

// Compare every unordered strategy pair within the exact same start.
// Record actual witnesses in both directions, including weaker policies.
function comparePolicies(rows){
    const policies=[...new Set(rows.map(x=>x.policy))];
    const groups=Object.values(by(rows,x=>x.key));
    assert.equal(policies.length,9);
    for(const g of groups){
        assert.deepEqual(g.map(x=>x.policy),policies);
        assert.ok(g[0].startHash);
        assert.equal(new Set(g.map(x=>x.startHash)).size,1);
    }
    const summary=Object.fromEntries(policies.map((policy,i)=>{
        const gaps=groups.map(g=>g[i].delta-Math.max(...g.filter(x=>x.policy!==policy).map(x=>x.delta)));
        return [policy,{first:tally(gaps,d=>d>0),tiedTop:tally(gaps,d=>d===0),belowTop:tally(gaps,d=>d<0)}];
    }));
    const pairs=[];
    for(let i=0;i<policies.length;i++)for(let j=i+1;j<policies.length;j++){
        const diff=groups.map(g=>({key:g[i].key,deltaCents:g[i].delta-g[j].delta,
            rest:g[i].rest-g[j].rest,chapter:g[i].chapter-g[j].chapter}));
        pairs.push({left:policies[i],right:policies[j],higher:tally(diff,x=>x.deltaCents>0),
            lower:tally(diff,x=>x.deltaCents<0),tied:tally(diff,x=>!x.deltaCents),
            win:diff.find(x=>x.deltaCents>0)??null,loss:diff.find(x=>x.deltaCents<0)??null});
    }
    return {scenarios:groups.length,summary,pairs,reversals:tally(pairs,p=>p.win&&p.loss)};
}
const fixed=read('origins-after');
const original=comparePolicies(fixed.rows.map(x=>({...x,startHash:fixed.starts.find(s=>s.key===x.key).startHash})));
const rotation=read('rotation-business');
const fresh=comparePolicies(rotation.operating);
assert.equal(original.scenarios,20);
assert.equal(fresh.scenarios,320);
assert.equal(fresh.reversals,36);
for(const p of fresh.pairs){
    const stored=rotation.pairs.find(x=>x.left===p.left&&x.right===p.right);
    assert.deepEqual([stored.higher,stored.lower,stored.ties],[p.higher,p.lower,p.tied]);
}
for(const x of Object.values(fresh.summary))assert.ok(x.first>0&&x.belowTop>0);
function shop(rows){
    const warm=rows.filter(r=>r.policy==='warm');
    const average=mean(rows,r=>r.delta/100);
    const value=mean(warm,r=>r.delta/100);
    const matched=warm.map(w=>{
        const cash=rows.find(r=>r.key===w.key&&r.policy==='cash');
        assert.equal(w.startHash,cash.startHash);
        return w.delta-cash.delta;
    });
    return {n:warm.length,wins:tally(matched,x=>x>0),losses:tally(matched,x=>x<0),
        average,warm:value,gap:Number((average-value).toFixed(4))};
}
const last=read('rotation-business',prior).operating;
assert.deepEqual(last.map(r=>[r.key,r.policy]),rotation.operating.map(r=>[r.key,r.policy]));
const comparison={previous:shop(last),current:shop(rotation.operating)};
assert.ok(comparison.current.wins>=45&&Math.abs(comparison.current.gap)<Math.abs(comparison.previous.gap));
// Separate the cash difference actually observed from a *bookkeeping*
// sensitivity. Removing the recorded receipts does not rerun either policy.
const matches=Object.values(by(rotation.operating,x=>x.key)).map(group=>{
    const w=group.find(r=>r.policy==='warm'),b=group.find(r=>r.policy==='cash');
    const [seed,origin,mode]=w.key.split('/');
    const diff=w.delta-b.delta,extra=w.referrals-b.referrals;
    assert.ok(group.every(r=>Number.isSafeInteger(r.referrals)&&r.referrals>=0&&r.referrals<=420000*r.weeks));
    return {key:w.key,seed,origin,mode,diff,extra,beforeReceipts:diff-extra};
});
function distribution(group){
    const sorted=group.slice().sort((a,b)=>a.diff-b.diff);
    const point=x=>({key:x.key,differenceCents:x.diff,referralDifferenceCents:x.extra});
    const wins=tally(group,r=>r.diff>0),losses=tally(group,r=>r.diff<0);
    const first=sorted[Math.floor((group.length-1)/2)].diff,second=sorted[Math.floor(group.length/2)].diff;
    return {n:group.length,wins,losses,ties:group.length-wins-losses,
        beforeReceiptsWins:tally(group,r=>r.beforeReceipts>0),
        meanDeltaCents:mean(group,r=>r.diff),medianDeltaCents:(first+second)/2,
        low:point(sorted[0]),high:point(sorted.at(-1))};
}
const stratified={all:distribution(matches),byOrigin:mapGroups(matches,x=>x.origin,distribution),
    byMode:mapGroups(matches,x=>x.mode,distribution),bySeed:mapGroups(matches,x=>x.seed,distribution)};
assert.equal(stratified.all.wins,comparison.current.wins);
assert.equal(Object.keys(stratified.byOrigin).length,5);
assert.equal(Object.keys(stratified.byMode).length,2);
assert.equal(Object.keys(stratified.bySeed).length,32);
for(const [rows,n] of [[stratified.byOrigin,64],[stratified.byMode,160],[stratified.bySeed,10]]){
    assert.ok(Object.values(rows).every(x=>x.n===n));
    assert.equal(sum(Object.values(rows),x=>x.wins),comparison.current.wins);
}
const next=read('rotation-replication');
const replication={...comparePolicies(next.operating),shop:shop(next.operating),
    failed:next.entries.filter(r=>!r.ending).map(r=>r.seed)};
assert.equal(replication.scenarios,(32-replication.failed.length)*10);
for(const p of replication.pairs){
    const stored=next.pairs.find(x=>x.left===p.left&&x.right===p.right);
    assert.deepEqual([stored.higher,stored.lower,stored.ties],[p.higher,p.lower,p.tied]);
}
const reversals={original,fresh,comparison,stratified,replication};
const strategies=root+'strategy-reversals.json';
if(write)writeFileSync(strategies,JSON.stringify(reversals,null,2)+'\n');
else assert.deepEqual(reversals,JSON.parse(readFileSync(strategies)));
console.log('Strict reversals over 36 pairs',original.reversals,fresh.reversals);
