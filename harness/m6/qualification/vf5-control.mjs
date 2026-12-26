// Additional same-machine Phase 2 reference. Never enter these rows in the
// three-version test, its confirmation, or any residency result.
import {openWindow,prepare,serve,sha} from '../../phase2/vf5-local.mjs';
import {sample} from '../../phase2/vf5-sample.mjs';
import {inspect,labs,pct} from '../../phase2/vf5-metrics.mjs';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {join} from 'node:path';
import assert from 'node:assert/strict';

const [build,out]=process.argv.slice(2);
const {all,material}=prepare(build);
assert.equal(all.current.meta.sha,'3f9dd438aef11a2e8460ff457692a301e8172c32');
const put=(file,row)=>writeFileSync(join(out,file+'.json'),JSON.stringify(row)+'\n',{flag:'wx',flush:true});
mkdirSync(out);
const server=await serve(material),rows=[];
let win,cleanup={};
try{
    win=await openWindow(false);
    put('protocol',{reference:all.current.meta,build,inventory:sha(readFileSync(join(build,'current.json'))),
        env:win.env,n:6,independent:true});
    for(let i=0;i<6;i++){
        for(const scenario of i%2?[...labs].reverse():labs){
            const row=await sample(win,server,'current',scenario);
            put(scenario+'-'+(i+1),row);
            const verdict=inspect(row);
            console.log(scenario,i+1,verdict);
            assert.ok(verdict.valid,'PHASE2_REFERENCE');
            rows.push(row);
        }
    }
    const groups={};
    for(const scenario of labs){
        const part=rows.filter(x=>x.scenario===scenario).map(x=>x.raw);
        const ready=part.map(x=>x.assetsReady).sort((a,b)=>a-b);
        const frame=part.flatMap(x=>x.frames.slice(0,180).map(y=>y[1]));
        const input=part.flatMap(x=>x.inputs.map(y=>y.latency));
        assert.equal(frame.length,1080);assert.equal(input.length,72);
        groups[scenario]={ready:(ready[2]+ready[3])/2,frame95:pct(frame),input95:pct(input)};
    }
    put('reference',{groups,inspections:rows.map(inspect)});
    console.log(groups);
}finally{
    try{if(win)cleanup=await win.close()}finally{await server.close();put('cleanup',cleanup)}
}
