// Counterfactual experiment in a dedicated Node process. Change exactly one
// parameter in memory, and only for the post-graduation leg. Never write a
// replacement engine or use the control to generate release traces or saves.
import assert from 'node:assert/strict';
import {loadControl} from './referral-variant.mjs';
import {readFileSync,writeFileSync} from 'node:fs';
import {gzipSync,gunzipSync} from 'node:zlib';

const flags=process.argv.slice(2);
const write=flags.includes('--write'),trial=flags.includes('--trial');
assert.deepEqual(flags,write?['--write']:trial?['--trial']:[]);
const {c,root,step,qualify,seeds,tally}=await loadControl();
const {archive}=await import('./balance-archive.mjs');
const {hash}=await import('../../packages/oot-persistence/dist/index.js');
const {meters}=await import('../../apps/sim-cli/dist/city-measures.js');
const {measuredEpisode}=await import('../../apps/sim-cli/dist/measured-episode.js');
const {policies}=await import('../../apps/sim-cli/dist/city-work-policy.js');
const panels=['rotation-business','rotation-replication'];
const data={};
for(const [panel,name] of panels.entries()){
    const on=archive(name).raw;
    const rows=[];
    data[name]=rows;
    const ids=seeds('validation',panel?3201:3101,32);
    assert.deepEqual(on.entries.map(x=>x.seed),ids);
    for(const source of trial?ids.slice(0,1):ids){
        const {state,record,prefix}=qualify(source);
        assert.deepEqual(record,on.entries.find(x=>x.seed===source));
        if(!record.ending)continue;
        for(const {id:origin} of c.campaign.origins)for(const iron of [false,true]){
            const cmd={type:'career',action:'graduate',origin,iron};
            const start={state:step(state,cmd),prefix:[...prefix,cmd],inSlot:0};
            const startHash=hash(start.state);
            const key=[source,origin,iron?'iron':'normal'].join('/');
            assert.equal(start.state.campaign.career.chronicle.length,1);
            for(const policy of policies){
                const baseline=on.operating[rows.length];
                assert.deepEqual([baseline.key,baseline.startHash,baseline.policy],[key,startHash,policy]);
                const meter=meters(c,start.state);
                const game=measuredEpisode(c,start,240,policy,meter);
                assert.equal(game.error,null);
                assert.equal(hash(start.state),startHash);
                assert.ok(!game.state.ledger.some(x=>x.reason.startsWith('referrals:')));
                const rate=game.state.campaign.studio?.lastReferrals?.terms.rate;
                assert.equal(rate,0);
                const {delta,rest,chapter,bankrupt,fulfilled,details}=meter.finish(game);
                const relays=tally(details.tenders,t=>t.relay);
                const row={key,policy,startHash,rate,commandHash:hash(game.commands),
                    endHash:hash(game.state),delta,rest,chapter,bankrupt,fulfilled,relays};
                rows.push(row);
                if(!baseline.referrals){
                    // A different report of the rate alone must not change decisions.
                    for(const k of ['delta','commandHash','chapter','rest','bankrupt','fulfilled','relays'])
                        assert.equal(row[k],baseline[k],key+' '+policy+' '+k);
                }
            }
        }
        console.log(name,source,rows.length);
    }
    assert.equal(rows.length,trial?90:on.operating.length);
}
const path=root+'referral-control.json.gz';
if(write)writeFileSync(path,gzipSync(JSON.stringify(data),{level:9}));
else if(!trial)assert.deepEqual(data,JSON.parse(gunzipSync(readFileSync(path))));
console.log(trial?'Sample only':'Control rows',hash(data));
