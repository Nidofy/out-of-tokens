// Re-run the full matched operating leg of balance-combined --rotation.
// Post-graduation ablations are separate from the nine-policy comparison.
import assert from 'node:assert/strict';
import {hash} from '../../packages/oot-persistence/dist/index.js';
import {meters} from '../../apps/sim-cli/dist/city-measures.js';
import {measuredEpisode} from '../../apps/sim-cli/dist/measured-episode.js';
import {policies} from '../../apps/sim-cli/dist/city-work-policy.js';
import {c,step,report,tally,quick,sum,mean,seeds,args} from './balance-kit.mjs';
import {rotationIds,qualify,business} from './rotation-origins.mjs';

// A second, disjoint validation range was chosen after freezing the rules.
// Never replace a failed qualification or use it to pad the original panel.
const repeat=args.includes('--replication');
const ids=repeat?seeds('validation',3201,32):rotationIds;
const entries=[],operating=[];
for(const source of ids){
    const {record,state,prefix}=qualify(source);
    entries.push(record);
    if(repeat&&!record.ending)continue;
    assert.ok(record.ending,source+' graduation');
    for(const {id:origin} of c.campaign.origins)for(const iron of [false,true]){
        const key=[source,origin,iron?'iron':'normal'].join('/');
        const cmd={type:'career',action:'graduate',origin,iron};
        const start={state:step(state,cmd),prefix:[...prefix,cmd],inSlot:0};
        const startHash=hash(start.state);
        for(const policy of policies){
            const meter=meters(c,start.state);
            const trial=measuredEpisode(c,start,240,policy,meter);
            assert.equal(trial.error,null);
            assert.equal(hash(start.state),startHash);
            const {delta,rest,chapter,bankrupt,fulfilled,details}=meter.finish(trial);
            const weeks=trial.state.ledger.filter(r=>r.reason.startsWith('referrals:'));
            const referrals=sum(weeks,r=>Math.round(r.amount*100));
            operating.push({key,policy,startHash,commandHash:hash(trial.commands),endHash:hash(trial.state),
                delta,rest,chapter,bankrupt,fulfilled,referrals,weeks:weeks.length,relays:tally(details.tenders,t=>t.relay)});
        }
    }
    console.log(source,operating.length);
}
const {pairs,...stats}=business(operating);
const paid=Object.fromEntries(policies.map(id=>{
    const group=operating.filter(r=>r.policy===id);
    return [id,{meanReferralsCents:mean(group,r=>r.referrals),meanWeeks:mean(group,r=>r.weeks),
        noPayment:tally(group,r=>!r.referrals)}];
}));
const warm=pairs.find(r=>r.left==='warm'&&r.right==='cash');
console.log('warm/cash',warm.higher,warm.lower,'reversals',tally(pairs,p=>p.higher&&p.lower)/2);
const failed=entries.filter(x=>!x.ending).map(x=>x.seed);
report(repeat?'rotation-replication':'rotation-business',
    {...stats,paid,...(repeat?{requested:ids.length,failed}: {})},{entries,operating,pairs});
assert.equal(operating.length,(ids.length-failed.length)*90);
if(!quick&&!repeat){
    assert.equal(operating.length,2880);
    assert.equal(stats.scenarios,320);
    assert.equal(pairs.length,72);
    assert.ok(warm.higher>=45);
    assert.ok(pairs.every(p=>p.higher>0&&p.lower>0));
}
