import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {resolve} from 'node:path';
import {hash} from '../../../packages/oot-persistence/dist/index.js';
import {branch,startOf} from './shared.mjs';
import {staticEngine} from './ablation.mjs';

// Verify a representative seed against its exact fresh-game prefix and the
// archived choices. No policy decision function is called on replay.
export async function verifyStudy(pack,study,staticDispatch){
    const b2=startOf(pack,'chapter2'),b4=startOf(pack,'chapter4');
    const result={seed:pack.seed,controls:0,forks:0,swaps:0,unavailable:0};
    assert.equal(pack.seed,study.seed);
    const check=(start,location,arm,engine)=>{
        const g=branch(start,engine);
        if(location){
            assert.equal(location.prefix,start.index);
            for(const command of start.trial.commands.slice(0,location.continued))g.send(command);
            assert.equal(hash(g.state),location.hash);
            assert.equal(g.inSlot,location.inSlot);
        }
        for(const cmd of arm.commands)g.send(cmd);
        if(arm.hash)assert.equal(hash(g.state),arm.hash);
    };
    for(const [name,x] of Object.entries(study.controls??{})){
        check(b2,null,x,name==='staticRivals'?staticDispatch:undefined);
        result.controls++;
    }
    for(const x of Object.values(study.forks)){
        if(!x)continue;
        assert.deepEqual(x.arms.map(a=>a.name),['immediate','informed','delay']);
        for(const arm of x.arms){
            check(b2,x.location,arm);
            assert.deepEqual(arm.boundaries.map(x=>x.until),x.arms[0].boundaries.map(x=>x.until));
            result.forks++;
        }
    }
    for(const x of Object.values(study.swaps)){
        if(!x)continue;
        for(const test of [...Object.values(x.trials),...x.roster]){
            if(test.legal){check(b4,x.location,test);result.swaps++}
            else result.unavailable++;
        }
    }
    return result;
}
if(import.meta.main){
    const [matrix,out,seed]=process.argv.slice(2);
    const input=name=>JSON.parse(gunzipSync(readFileSync(resolve(name,seed+'.json.gz'))));
    const pack=input(resolve(matrix,'seeds')),report=input(resolve(out,'branches'));
    const {stamp}=JSON.parse(readFileSync(resolve(out,'manifest.json'),'utf8'));
    const engine=await staticEngine(resolve(out),stamp);
    console.log(await verifyStudy(pack,report,engine));
}
