// Check the two development reruns after R50w. No new games or seed access
// beyond the two previously recorded, closed matrix outputs.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {gunzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';

const [previous,updated]=process.argv.slice(2);
assert.ok(previous&&updated&&previous!==updated);
const sha=data=>createHash('sha256').update(data).digest('hex');
const bytes=(dir,name)=>readFileSync(join(dir,name));
const json=(dir,name)=>JSON.parse(bytes(dir,name+'.json'));
const journal=dir=>bytes(dir,'journal.jsonl').toString().trim().split(/\r?\n/).map(x=>JSON.parse(x)).sort((a,b)=>a.seed-b.seed);
const old=json(previous,'manifest'),current=json(updated,'manifest');
const {use,first,last}=old.request;
assert.ok(use==='train'||use==='validation');
assert.equal(old.request.scenario,'matrix');
assert.deepEqual({...old.request,out:null},{...current.request,out:null});
assert.notEqual(old.scenarioHash,current.scenarioHash);
for(const f of ['policyHash','contentVersion','rulesHash','contentHash'])
    assert.equal(old[f],current[f],f);
const exact={};
for(const file of ['runs.csv','pairs.csv','verified.json']){
    exact[file]=sha(bytes(previous,file));
    assert.equal(exact[file],sha(bytes(updated,file)),file);
}
const summary=dir=>({...json(dir,'summary'),meanSeedMs:null});
assert.deepEqual(summary(previous),summary(updated));
const a=journal(previous),b=journal(updated);
assert.equal(a.length,last-first+1);
assert.equal(a.length,b.length);
function pack(dir,row,i){
    assert.equal(row.seed,first+i);assert.equal(row.failed,0);
    const zip=bytes(dir,'seeds/'+row.seed+'.json.gz');
    assert.equal(sha(zip),row.digest);
    return gunzipSync(zip);
}
const results={use,first,last,previous:old.candidate,current:current.candidate,exact,
    seeds:0,runs:0,commands:0,tenders:0,scouts:0,submitted:0,abstained:0,unresolved:0,
    bids:0,settledWins:0,settledLosses:0,unsettledBids:0,zeroBids:0};
for(const [i,row] of b.entries()){
    const before=pack(previous,a[i],i),after=JSON.parse(pack(updated,row,i));
    assert.equal(after.seed,row.seed);
    assert.equal(after.trials.length,45);
    results.seeds++;
    results.commands+=after.prefix.length;
    for(const t of after.trials){
        results.runs++;
        results.commands+=t.commands.length;
        if(!t.score.bids)results.zeroBids++;
        for(const x of t.score.details.tenders){
            results.tenders++;
            const {closes,scout}=x;
            assert.ok(Number.isInteger(closes));
            delete x.closes;
            if(x.price!=null){
                results.bids++;
                if(!x.assessed)results.unsettledBids++;
                else if(x.win)results.settledWins++;
                else results.settledLosses++;
            }
            if(!scout)continue;
            results.scouts++;
            assert.equal(scout.abstained,x.price!=null?false:t.score.to<closes?null:true);
            if(scout.abstained==null){
                results.unresolved++;
                scout.abstained=false;
            }else if(scout.abstained)results.abstained++;
            else results.submitted++;
        }
    }
    // Exact old, decompressed JSON bytes including all ordinary and city
    // commands, opening prefixes, end hashes, cash and event observations.
    assert.ok(before.equals(Buffer.from(JSON.stringify(after))),'UNEXPECTED_DRIFT '+row.seed);
}
assert.equal(results.commands>0,true);
assert.equal(results.bids,results.unsettledBids+results.settledWins+results.settledLosses);
assert.equal(results.scouts,results.submitted+results.unresolved+results.abstained);
console.log(JSON.stringify(results,null,2));
