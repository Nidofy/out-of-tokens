import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runIsolated} from '../../packages/oot-core/dist/index.js';
import {hash} from '../../packages/oot-persistence/dist/index.js';
import {c,fresh,tally,report} from './balance-kit.mjs';

// The frozen long saves play the exact same actions, including days off.
// Record each market half-season, not just the last week's outcome.
const rows=[];
for(const file of ['seasons','extended']){
    const {seed,dictionary,codes,commandHash}=JSON.parse(readFileSync('harness/m7/0200/'+file+'.json'));
    const commands=codes.map(i=>dictionary[i]);
    assert.equal(hash(commands),commandHash);
    const history=[];
    let i=0,last=-1;
    const state=runIsolated(fresh(seed),c,()=>i===commands.length?null:{input:commands[i++]},({state:s})=>{
        const city=s.campaign?.city,slot=s.absoluteSlot;
        if(!city||slot===last)return;
        last=slot;
        const outcomes=city.market.publicOutcomes;
        for(const studio of Object.values(city.rivals))assert.ok(studio.cashCents>=0);
        if(slot%56&&slot!==city.unlockedAtSlot)return;
        const rivals=Object.values(city.rivals).map(r=>{
            const awards=outcomes.filter(x=>x.winnerOrgId===r.id);
            return {id:r.id,reputation:r.reputation,cashCents:r.cashCents,
                resting:r.resting,projects:r.projects.length,awards:awards.length,
                onTime:tally(awards,x=>x.delivery==='on-time'),failed:tally(awards,x=>x.delivery==='failed')};
        });
        history.push({slot,rivals});
    });
    const city=state.campaign.city,tenders=Object.values(city.tenders);
    const relays=tenders.filter(t=>t.kind==='rescue'||t.kind==='subcontract');
    assert.equal(new Set(relays.map(t=>t.offer.terms.sourceId)).size,relays.length);
    const rivals=history.at(-1).rivals.map(r=>{
        const samples=history.map(x=>x.rivals.find(a=>a.id===r.id));
        return {...r,zeroRepSnapshots:tally(samples,x=>x.reputation===0),
            restingSnapshots:tally(samples,x=>x.resting),
            awardsInLastHalf:r.awards-samples[Math.floor(samples.length/2)].awards};
    });
    assert.ok(rivals.every(r=>r.awardsInLastHalf>0));
    rows.push({file,commands:i,commandHash,seed,to:state.absoluteSlot,public:tally(tenders,t=>t.kind==='public'),
        relays:relays.length,subcontract:tally(relays,t=>t.kind==='subcontract'),snapshots:history.length,
        endHash:hash(state),rivals,history});
    console.log(file,i,state.absoluteSlot,relays.length,rivals.map(x=>[x.id,x.reputation,x.zeroRepSnapshots,x.onTime,x.failed]));
}
report('endurance',{routes:rows.map(({history,...v})=>v)},rows);
