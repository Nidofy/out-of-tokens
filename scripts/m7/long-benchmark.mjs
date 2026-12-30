// A real issued itinerary and native receipt reconstruction, no synthetic archive inflation.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {loadCityCandidate} from '../../packages/oot-content/dist/index.js';
import {createInitialState,replayCommands,replayJournal} from '../../packages/oot-core/dist/index.js';
import {hash,save} from '../../packages/oot-persistence/dist/index.js';
import {GameSession} from '../../packages/oot-platform/dist/index.js';

const label=process.argv[2];
if(!/^[a-z0-9-]+$/.test(label))throw Error('label');
const root='harness/m7/0210/',c=loadCityCandidate();
const {seed,dictionary,codes,commandHash}=JSON.parse(readFileSync('harness/m7/0200/seasons.json'));
const commands=codes.map(k=>dictionary[k]);
assert.equal(hash(commands),commandHash);
const init=createInitialState(c,seed),game=new GameSession(c,seed);
const stats={};
async function measure(name,run){
    const t=performance.now(),value=await run();
    stats[name]=Math.round(performance.now()-t);
    return value;
}
const state=await measure('replay',()=>replayCommands(init,commands,c));
const {state:second,journal}=await measure('replayJournal',()=>replayJournal(init,commands,c));
assert.equal(hash(second),hash(state));
const text=await measure('encode',()=>save(c,seed,commands,state));
await measure('restore',()=>game.importSave(text));
const back=await measure('export',()=>game.exportSave());
assert.equal(text,back);
const receipts=game.getExperienceView().receipts;
assert.equal(journal.filter(r=>r.delivery).length,receipts.length);
const report={contentHash:hash(c),seed,commands:commands.length,commandHash,slots:state.absoluteSlot,jobs:state.jobs.length,
    receipts:receipts.length,receiptHash:hash(receipts),album:Object.keys(state.campaign.arena.album).length,
    stateHash:hash(state),bytes:Buffer.byteLength(text),ms:stats};
console.log(report);
writeFileSync(root+'long-'+label+'.json',JSON.stringify(report,null,2)+'\n');
