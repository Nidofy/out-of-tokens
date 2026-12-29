// Capture the frozen D3 route once on the pre-balance rules. The generator
// aborts if even one command differs from the shipped 20-season evidence.
import assert from 'node:assert/strict';
import {writeFileSync,readFileSync} from 'node:fs';
import {loadCityCandidate} from '../../packages/oot-content/dist/index.js';
import {createInitialState,replayCommands,replayJournal} from '../../packages/oot-core/dist/index.js';
import {hash} from '../../packages/oot-persistence/dist/index.js';
import {cash,episode} from '../../apps/sim-cli/dist/city-episode.js';

const read=file=>JSON.parse(readFileSync('harness/m7/0190/'+file+'.json'));
const original=read('origins/commands'),prior=read('performance/after'),c=loadCityCandidate();
const log=original.entry.map(i=>original.dictionary[i]);
log.push({type:'campaign',action:'endless',id:'continue'});
const state=replayCommands(createInitialState(c,original.seed),log,c);
function route(board){
    const v=board.view;
    if(v.arena?.halftime)return {type:'arena',action:'play',id:v.arena.halftime.id,move:'greed'};
    if(!v.pending&&v.arena?.info.open&&v.arena.info.qualifier&&!v.arena.info.played){
        const team=v.arena.roster.filter(x=>!x.busy&&x.energy>=16).slice(0,3).map(r=>r.id);
        if(team.length===3)return {type:'arena',action:'enter',cup:'boss',team,tier:'ticket'};
    }
    const week=Math.floor(v.absoluteSlot/28)%3;
    const actors=v.actors.map(a=>{
        const version=c.versions.find(r=>r.id===a.version);
        const allowed=week===0?a.price<=8:week===1?a.modes.includes('local'):version.context<=6;
        return allowed?a:{...a,busy:true};
    });
    return cash({...board,view:{...v,actors}});
}
const extend=process.argv.includes('--extended');
const result=episode(c,{state,prefix:log,inSlot:0},(extend?50:22)*112-state.absoluteSlot,route);
assert.equal(result.reason,'limit',result.error);
log.push(...result.commands);
assert.equal(hash(log.slice(0,5350)),prior.commandHash);
if(extend){
    const {journal}=replayJournal(createInitialState(c,original.seed),log,c);
    const receipts=journal.filter(s=>s.delivery).length;
    console.log({receipts});
    assert.ok(receipts>=1535);
}
const dictionary=[],index=new Map();
const codes=log.map(x=>{
    const key=JSON.stringify(x);
    if(!index.has(key)){index.set(key,dictionary.length);dictionary.push(x);}
    return index.get(key);
});
const target='harness/m7/0200/'+(extend?'extended':'seasons')+'.json';
const compressed={seed:original.seed,commandHash:hash(log),dictionary,codes};
if(process.argv.includes('--write'))writeFileSync(target,JSON.stringify(compressed)+'\n');
else assert.deepEqual(compressed,JSON.parse(readFileSync(target)));
console.log(original.seed,log.length,prior.commandHash);
