import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {gunzipSync} from 'node:zlib';
import {createInitialState,dispatchCommand,liquidCash} from '../../../../../packages/oot-core/dist/index.js';
import {loadCityCandidate} from '../../../../../packages/oot-content/dist/index.js';
import {hash,hashRules} from '../../../../../packages/oot-persistence/dist/index.js';
import {failures} from '../../../qualification/bankruptcy.mjs';

const get=name=>readFileSync(join(import.meta.dirname,name)),digest=b=>createHash('sha256').update(b).digest('hex');
const raw=gunzipSync(get('runs.csv.gz')),inventory=JSON.parse(get('inventory.json')),meta=JSON.parse(get('manifest.json'));
assert.equal(digest(raw),inventory.files['runs.csv'].sha256);
const c=loadCityCandidate();
assert.equal(hash(c),meta.contentHash);assert.equal(hashRules(c),meta.rulesHash);
const rows=failures(raw),detail=[],paths=new Set();
for(const [key,row] of rows){
    const packed=gunzipSync(get(key+'.json.gz'));
    const save=JSON.parse(packed);
    assert.equal(digest(packed),inventory.replays[key+'.json']??inventory.derivedBankruptcies[key]?.sha256);
    const commands=save.commands;
    assert.equal(commands.length,row.prefix+row.steps);
    assert.equal(save.seed,row.seed);
    const sequence=digest(JSON.stringify(commands));
    paths.add(row.seed+'/'+sequence);
    let s=createInitialState(c,row.seed),slots=0;
    const crises=[];
    for(const [i,command] of commands.entries()){
        assert.ok(!s.bankrupt);
        const before=liquidCash(s),previous=s.absoluteSlot;
        const next=dispatchCommand(s,command,c);
        assert.ok(!next.error);
        if(next.state.absoluteSlot>previous)slots++;
        const change=next.state.crises.at(-1)!==s.crises.at(-1);
        s=next.state;
        if(change||s.bankrupt)crises.push({at:i+1,slot:s.absoluteSlot,before,after:liquidCash(s),cash:s.cash,
            outstanding:s.loan,chapter:s.campaign.chapter,count:s.crises.length,events:next.events.map(x=>x.type)});
    }
    assert.ok(s.bankrupt);
    assert.equal(s.absoluteSlot,row.to);
    assert.equal(Math.round(liquidCash(s)*100),row.finish);
    assert.equal(hash(s),row.final);
    assert.ok(s.cash<c.balance.bankruptcyFloor||s.crises.length>=3);
    const gross=new Map();
    for(const x of s.ledger){
        gross.set(x.reason,(gross.get(x.reason)??0)+Math.round(x.amount*100));
    }
    const ledger=Object.fromEntries(gross);
    const item={key,seed:row.seed,sequence,commands:commands.length,slots,stop:s.absoluteSlot,chapter:s.campaign.chapter,
        outstanding:s.loan,cash:s.cash,net:liquidCash(s),threshold:s.cash<c.balance.bankruptcyFloor,
        threeCrises:s.crises.length>=3,crises,ledgerCents:ledger,lastEntries:s.ledger.slice(-5)};
    detail.push(item);
}
const total=detail.length,seeds=[...new Set(detail.map(x=>x.seed))].sort((a,b)=>a-b);
const groups=seeds.map(seed=>{
    const rows=detail.filter(x=>x.seed===seed);
    return {seed,failures:rows.length,uniqueRoutes:new Set(rows.map(x=>x.sequence)).size,
        stop:[...new Set(rows.map(x=>x.stop))],allBeforeCity:rows.every(x=>x.chapter<2)};
});
const out={candidate:meta.candidate,total,seeds:seeds.length,uniqueRoutes:paths.size,
    threshold:detail.filter(x=>x.threshold).length,threeCrises:detail.filter(x=>x.threeCrises).length,
    beforeCity:detail.filter(x=>x.chapter<2).length,groups,detail};
console.log(JSON.stringify(out,null,2));
