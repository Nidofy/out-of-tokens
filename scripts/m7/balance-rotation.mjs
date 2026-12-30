// Re-run the full matched operating leg of balance-combined --rotation.
// Post-graduation ablations are separate from the nine-policy comparison.
import assert from 'node:assert/strict';
import {hash} from '../../packages/oot-persistence/dist/index.js';
import {meters} from '../../apps/sim-cli/dist/city-measures.js';
import {measuredEpisode} from '../../apps/sim-cli/dist/measured-episode.js';
import {policies} from '../../apps/sim-cli/dist/city-work-policy.js';
import {c,step,report,tally,quick} from './balance-kit.mjs';
import {rotationIds,qualify,business} from './rotation-origins.mjs';

const entries=[],operating=[];
for(const source of rotationIds){
    const {record,state,prefix}=qualify(source);
    entries.push(record);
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
            operating.push({key,policy,startHash,commandHash:hash(trial.commands),endHash:hash(trial.state),
                delta,rest,chapter,bankrupt,fulfilled,relays:tally(details.tenders,t=>t.relay)});
        }
    }
    console.log(source,operating.length);
}
const {pairs,...stats}=business(operating);
if(!quick){
    assert.equal(operating.length,2880);
    assert.equal(stats.scenarios,320);
    assert.equal(pairs.length,72);
    assert.ok(pairs.every(p=>p.higher>0&&p.lower>0));
}
report('rotation-business',stats,{entries,operating,pairs});
