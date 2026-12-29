// The control is live public dispatch with the complete interactive observation.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {loadCityCandidate} from '../../packages/oot-content/dist/index.js';
import {createInitialState,replayCommands} from '../../packages/oot-core/dist/index.js';
import {hash,extractMigrationSnapshot} from '../../packages/oot-persistence/dist/index.js';
import {episode,root} from '../../apps/sim-cli/dist/city-episode.js';
import {measuredEpisode} from '../../apps/sim-cli/dist/measured-episode.js';
import {policyFor} from '../../apps/sim-cli/dist/city-market-policy.js';
import {policies} from '../../apps/sim-cli/dist/city-work-policy.js';
import {meters} from '../../apps/sim-cli/dist/city-measures.js';

const c=loadCityCandidate(),rows=[];
const {seed,entry,dictionary}=JSON.parse(readFileSync('harness/m7/0190/origins/commands.json'));
const chapters=entry.map(i=>dictionary[i]);
const prefix=chapters.slice(0,chapters.findIndex((cmd,i)=>cmd.action==='chapter'&&
    chapters.slice(0,i).some(c=>c.action==='chapter'))+1);
const city={state:replayCommands(createInitialState(c,seed),prefix,c),prefix,inSlot:0};
for(const start of [root(createInitialState(c,712001)),city]){
    const original=hash(start.state);
    for(const policy of policies){
        const slots=start===city?112:240;
        const a=meters(c,start.state),b=meters(c,start.state);
        const expected=episode(c,start,slots,policyFor(policy),a.audit);
        const actual=measuredEpisode(c,start,slots,policy,b);
        const tag=policy+' at '+start.state.absoluteSlot;
        for(let i=0;i<Math.max(expected.commands.length,actual.commands.length);i++)
            assert.deepEqual(actual.commands[i],expected.commands[i],tag+' step '+i);
        assert.equal(actual.error,null,tag);
        assert.equal(actual.inSlot,expected.inSlot);
        assert.equal(hash(actual.state),hash(expected.state),tag);
        assert.deepEqual(actual.state,expected.state,tag);
        assert.equal(JSON.stringify(extractMigrationSnapshot(actual.state)),JSON.stringify(extractMigrationSnapshot(expected.state)),tag);
        assert.deepEqual(b.finish(actual),a.finish(expected),tag);
        assert.equal(hash(start.state),original);
        rows.push({seed:start.state.seed,scenario:start===city?'city':'natural',policy,commands:actual.commands.length,
            commandHash:hash(actual.commands),endHash:hash(actual.state),scoreHash:hash(b.finish(actual))});
        console.log(tag,actual.commands.length);
    }
}
const path='harness/m7/0200/work-parity-tuned.json';
if(process.argv.includes('--write'))writeFileSync(path,JSON.stringify(rows,null,2)+'\n');
else assert.deepEqual(JSON.parse(readFileSync(path)),rows);
