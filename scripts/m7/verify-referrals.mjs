// Compare the observed outcomes with a fully re-run post-graduation leg.
// Removing a receipt in the accounts cannot model downstream policy changes.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {hash} from '../../packages/oot-persistence/dist/index.js';
import {engineVersion} from '../../packages/oot-core/dist/index.js';
import {policies} from '../../apps/sim-cli/dist/city-work-policy.js';
import {archive} from './balance-archive.mjs';
import {business} from './rotation-origins.mjs';
import {root,c,by,tally,mapGroups,mean} from './balance-kit.mjs';

function outcome(rows){
    const {scenarios,byPolicy,pairs}=business(rows);
    const warm=pairs.find(r=>r.left==='warm'&&r.right==='cash');
    const groups=Object.values(by(rows,r=>r.key));
    const first=tally(groups,group=>group.find(r=>r.policy==='warm').delta>
        Math.max(...group.filter(r=>r.policy!=='warm').map(r=>r.delta)));
    const average=mean(rows,r=>r.delta/100),shop=mean(rows.filter(r=>r.policy==='warm'),r=>r.delta/100);
    return {scenarios,wins:warm.higher,losses:warm.lower,ties:warm.ties,first,
        average,shop,gap:Math.round((average-shop)*1e4)/1e4,
        reversals:tally(pairs,p=>p.higher&&p.lower)/2,byPolicy};
}
function effects(group){
    const changed=group.filter(x=>x.changed),paid=group.filter(r=>r.referrals);
    const cases=[...group].sort((a,b)=>a.change-b.change);
    return {n:group.length,paid:paid.length,changed:changed.length,
        positive:tally(group,x=>x.change>0),negative:tally(group,x=>x.change<0),
        same:tally(group,x=>!x.change),changedLiquidBeyondReceipts:tally(group,x=>x.extra!==0),
        meanEffectCents:mean(group,x=>x.change),meanExtraCents:mean(group,x=>x.extra),
        lowest:cases[0],highest:cases.at(-1)};
}
function checkPanel(name,off){
    const {meta,raw}=archive(name),on=raw.operating;
    assert.equal(on.length,off.length);
    const paired=on.map((a,i)=>{
        const b=off[i];
        const {key,startHash,policy,referrals}=a;
        assert.deepEqual([key,startHash,policy,0],[b.key,b.startHash,b.policy,b.rate]);
        assert.ok(Number.isSafeInteger(b.delta));
        assert.ok([b.commandHash,b.endHash].every(x=>/^[a-f0-9]{64}$/.test(x)));
        const change=a.delta-b.delta,extra=change-referrals,changed=a.commandHash!==b.commandHash;
        if(!referrals)assert.ok(!change&&!changed);
        return {key,policy,referrals,change,extra,changed};
    });
    const matched=Object.values(by(paired,r=>r.key));
    for(const group of matched)assert.deepEqual(group.map(x=>x.policy),policies);
    const group=rows=>Object.values(by(rows,r=>r.key)).map(v=>{
        const cash=v.find(r=>r.policy==='cash'),warm=v.find(r=>r.policy==='warm');
        return {key:cash.key,diff:warm.delta-cash.delta};
    });
    const control=group(off);
    const swings=group(on).map(({key,diff},i)=>{
        assert.equal(key,control[i].key);
        return {key,on:diff,off:control[i].diff};
    });
    const gained=swings.filter(x=>x.on>0&&x.off<=0),lost=swings.filter(x=>x.on<=0&&x.off>0);
    const enabled=outcome(on),disabled=outcome(off);
    assert.equal(enabled.wins-disabled.wins,gained.length-lost.length);
    assert.equal(enabled.scenarios,320);
    assert.equal(enabled.reversals,36);
    return {onHash:meta.rowsHash,offHash:hash(off),enabled,disabled,
        gained:gained.length,lost:lost.length,firstGained:gained[0]??null,firstLost:lost[0]??null,
        overall:effects(paired),effects:mapGroups(paired,x=>x.policy,effects)};
}
export function referralReport(write=false){
    const path=root+'referral-control.json';
    const rows=JSON.parse(gunzipSync(readFileSync(path+'.gz')));
    const panels=['rotation-business','rotation-replication'];
    assert.deepEqual(Object.keys(rows),panels);
    const result={engineVersion,contentHash:hash(c),rate:0,periods:240,controlHash:hash(rows),
        panels:Object.fromEntries(panels.map(k=>[k,checkPanel(k,rows[k])]))};
    if(write)writeFileSync(path,JSON.stringify(result,null,2)+'\n');
    else assert.deepEqual(result,JSON.parse(readFileSync(path)));
    return result;
}
if(import.meta.main){
    const write=process.argv.includes('--write');
    assert.deepEqual(process.argv.slice(2),write?['--write']:[]);
    const report=referralReport(write);
    for(const [name,r] of Object.entries(report.panels))
        console.log(name,'rate=0',r.disabled.wins,'rate=.30',r.enabled.wins,
            'changed inputs',r.overall.changed,'/',r.overall.n);
    console.log('referral-control',report.controlHash);
}
