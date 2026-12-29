// Reproduce the same commands with the unpatched 0.20.0 branch. Check every
// intermediate state, including the new Monday bid and the six halftime plays.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {loadCityCandidate} from '../../packages/oot-content/dist/index.js';
import {createInitialState,dispatchCommand} from '../../packages/oot-core/dist/index.js';
import {hash} from '../../packages/oot-persistence/dist/index.js';
import {loadReference} from './reference-engine.mjs';
import {moves,releaseExamples} from './release-examples.mjs';
import {verifyPackage} from './verify-package.mjs';

const reference='5e7031d65ebe25cb2a89d34f0517a172fa8beb97';
const {engine}=await loadReference(reference);
const c=loadCityCandidate(),folder=process.argv[2];
const check=folder?verifyPackage(folder):null;
const rows=[],steps=[];
const examples=releaseExamples(c,(file,generated)=>{
    const text=check?readFileSync(join(folder,check.name,file),'utf8'):generated;
    assert.equal(text,generated,file);
    rows.push({file,save:JSON.parse(text)});
});
for(const [i,{file,save}] of rows.entries()){
    const {seed,commands,stateHash}=save;
    let state=createInitialState(c,seed),prior=engine.createInitialState(c,seed);
    assert.equal(hash(state),await engine.hashBrowser(prior),file+' initial');
    const hashes=[];
    async function apply(cmd){
        const next=dispatchCommand(state,cmd,c),expected=engine.dispatchCommand(prior,cmd,c);
        assert.equal(next.error,null,file);
        assert.equal(expected.error,null,file);
        assert.deepEqual(next.events,expected.events,file+' events at '+hashes.length);
        state=next.state;
        prior=expected.state;
        const actual=hash(state);
        assert.equal(actual,await engine.hashBrowser(prior),file+' at '+hashes.length);
        hashes.push(actual);
    }
    for(const cmd of commands)await apply(cmd);
    assert.equal(hashes.at(-1),stateHash,file);
    const move=moves[file.slice('examples/'.length,-'.json'.length)];
    if(move)await apply({type:'arena',action:'play',id:state.campaign.arena.active.match.id,move});
    assert.equal(examples[i].file,file);
    steps.push({file,commands:commands.length,stateHash,...(move?{move,settled:hashes.at(-1)}:{}),digest:hash(hashes)});
}
assert.equal(steps.length,15);
assert.equal(steps.filter(r=>r.move).length,6);
console.log(JSON.stringify({reference,zipSHA256:check?.zipSHA256,examples:steps.length,
    steps:steps.reduce((n,s)=>n+s.commands+(s.move?1:0),0),stateHashDiff:0,eventDiff:0,results:steps},null,2));
