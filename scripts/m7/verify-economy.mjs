// Verify both market adoption and matched operating outcomes. These are window-end observations, so
// open offers and signed projects remain censored rather than failed.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {hash} from '../../packages/oot-persistence/dist/index.js';
import {root,c,mean,tally,mapGroups,write,by} from './balance-kit.mjs';

function read(name){
    const key=root+'balance/'+name+'.json';
    const archive=JSON.parse(gunzipSync(readFileSync(key+'.gz')));
    const meta=JSON.parse(readFileSync(key));
    assert.equal(hash(c),meta.contentHash);
    assert.equal(hash(archive),meta.rowsHash);
    return archive;
}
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
const before=read('city-before').rows,after=read('city-after').rows,panel=read('city-panel-after').rows;
const key=row=>[row.split,row.seed,row.chapter,row.policy,row.from,row.to];
assert.deepEqual(before.map(key),after.map(key));
assert.deepEqual(panel.filter(x=>['cash','trust','warm'].includes(x.policy)),after);
const deltas=after.map((x,i)=>x.count-before[i].count);
const changed={more:tally(deltas,x=>x>0),same:tally(deltas,x=>x===0),less:tally(deltas,x=>x<0)};
const result={before:summary(before),after:summary(after),panel:summary(panel),changed};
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
const rotation=read('rotation');
const fresh=comparePolicies(rotation.operating);
assert.equal(original.scenarios,20);
assert.equal(fresh.scenarios,320);
assert.equal(fresh.reversals,36);
for(const p of fresh.pairs){
    const stored=rotation.pairs.find(x=>x.left===p.left&&x.right===p.right);
    assert.deepEqual([stored.higher,stored.lower,stored.ties],[p.higher,p.lower,p.tied]);
}
for(const x of Object.values(fresh.summary))assert.ok(x.first>0&&x.belowTop>0);
const unavailable=mapGroups(rotation.unavailable,x=>x.reason,rs=>rs.length);
const quick=[];
for(const x of rotation.seats)for(const [cup,match] of Object.entries(x.arena)){
    if(!match.tier)continue;
    const {key,policy}=rotation.groups[x.ref];
    assert.equal(match.tier,'quick');
    assert.ok(match.ticketMonday<0);
    quick.push({key,policy,cup,ticketMonday:match.ticketMonday});
}
const reversals={original,fresh,unavailable,quick};
const strategies=root+'strategy-reversals.json';
if(write)writeFileSync(strategies,JSON.stringify(reversals,null,2)+'\n');
else assert.deepEqual(reversals,JSON.parse(readFileSync(strategies)));
console.log('Strict reversals over 36 pairs',original.reversals,fresh.reversals,unavailable,quick.length);
