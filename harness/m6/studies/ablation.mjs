import assert from 'node:assert/strict';
import {cpSync,readFileSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {hash} from '../../../packages/oot-persistence/dist/index.js';
import {policyFor} from '../../../apps/sim-cli/dist/city-market-policy.js';
import {fingerprint} from '../../../apps/sim-cli/dist/city-worker.js';
import {branch,value,observe} from './shared.mjs';

// Prepare one disposable compiled research copy. No edit to sources, package,
// saves or installed dependencies. Reject drift in the intended single change.
export function prepareStatic(out){
    const folder=join(out,'static-core');
    cpSync(new URL('../../../packages/oot-core/dist/',import.meta.url),folder,{recursive:true,
        errorOnExist:true,force:false,filter:f=>!f.endsWith('.d.ts')});
    writeFileSync(join(folder,'package.json'),'{"type":"module"}\n',{flag:'wx'});
    const entry=join(folder,'city/rival-economy.js');
    const original=readFileSync(entry,'utf8');
    const pin='const choice = choose(evaluate(ctx), draw);';
    assert.equal(original.split(pin).length,2,'ABLATED_SOURCE_DRIFT');
    const patch='ctx.self.performance = {}; ctx.market.prices = [];\n        ';
    const study=original.replace(pin,patch+pin);
    writeFileSync(entry,study);
    return {path:'static-core/city/rival-economy.js',before:fingerprint(original),after:fingerprint(study),pin,patch};
}
export async function staticEngine(out,stamp){
    const source=readFileSync(join(out,stamp.path),'utf8');
    assert.equal(fingerprint(source),stamp.after);
    assert.equal(fingerprint(source.replace(stamp.patch,'')),stamp.before);
    return (await import(pathToFileURL(join(out,'static-core/index.js')))).dispatchCommand;
}
function arm(start,policy,flags,engine){
    const g=branch(start,engine),decide=policyFor(policy,flags);
    g.until(start.state.absoluteSlot+240,(s,n)=>decide(observe(s,n)));
    const city=g.state.campaign.city;
    const tenders=Object.values(city.tenders).filter(t=>t.submitted);
    return {hash:hash(g.state),delta:value(g.state)-value(start.state),slot:g.state.absoluteSlot,
        bankrupt:g.state.bankrupt,bids:tenders.length,wins:tenders.filter(t=>t.scoreReceipt?.winnerOrgId==='player').length,
        commands:g.commands};
}
export function ablations(pack,start,staticDispatch){
    if(!start)return null;
    const reference=pack.trials.find(x=>x.scenario==='chapter2'&&x.policy==='blind');
    const arms={noIntel:arm(start,'intel',{noIntel:true}),noTrust:arm(start,'trust',{noTrust:true}),
        noReuse:arm(start,'blind',{noReuse:true}),staticRivals:arm(start,'blind',{},staticDispatch)};
    for(const x of [arms.noIntel,arms.noTrust]){
        assert.deepEqual(x.commands,reference.commands);
        assert.equal(x.hash,reference.endHash);
    }
    return arms;
}
