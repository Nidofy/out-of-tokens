import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {hash} from '../../packages/oot-persistence/dist/index.js';
import {loadCityCandidate} from '../../packages/oot-content/dist/index.js';
import {runBrowsers} from './browser-core.mjs';
import {reference,loadReference} from './reference-engine.mjs';
import {initialize,trace} from './trace-probe.mjs';

const root='harness/m7/0200/',c=loadCityCandidate();
const data=JSON.parse(gunzipSync(readFileSync(root+'trajectories.json.gz')));
assert.equal(data.reference,reference);assert.equal(data.content,hash(c));
assert.equal(data.rows.filter(x=>x.name.startsWith('random-')).length,1024);
const rows=process.argv.includes('--quick')?data.rows.filter((x,i)=>i<16||i>=1024&&x.name!=='seasons-20'):data.rows;
const commands=rows.reduce((s,r)=>s+r.commands.length,0);
const digest=hash(rows.map(r=>r.hashes));
const {code}=await loadReference();
const control=process.argv.includes('--control');
const impl=control?'reference':'candidate';
function match(r,hashes,label){
    assert.equal(hashes.length,r.commands.length);
    for(let i=0;i<hashes.length;i++)assert.equal(hashes[i],r.hashes[i],label+' '+r.name+' step '+(i+1));
}
function report(){return {trajectories:rows.length,commands,digest,stateHashDiff:0};}
const path=root+'trace-'+impl+'.json';
initialize(c);
if(!control){
    for(const [i,row] of rows.entries()){
        if(i%200===0||row.commands.length>1000)console.log(impl,'node',row.name);
        match(row,await trace(row),'node');
    }
}
const browsers=await runBrowsers('scripts/m7/trace-probe.mjs',async(page,engine)=>{
    if(control)await page.addScriptTag({url:'/reference.js'});
    await page.evaluate(c=>M7Probe.initialize(c),c);
    for(let i=0;i<rows.length;i+=20){
        const chunk=rows.slice(i,i+20);
        if(i%200===0||i+20>=rows.length)console.log(impl,engine,i,chunk.at(-1).name);
        const raw=chunk.map(({name,seed,commands})=>({name,seed,commands}));
        const values=await page.evaluate(([a,b])=>M7Probe.batch(a,b),[raw,impl]);
        for(let k=0;k<chunk.length;k++)match(chunk[k],values[k],engine);
    }
    return report();
},new Map([['/reference.js',code]]));
const result={reference,implementation:impl,content:data.content,
    commandsByType:rows.flatMap(r=>r.commands).reduce((map,x)=>{map[x.action??x.type]=(map[x.action??x.type]??0)+1;return map;},{}),
    commandHash:hash(rows.map(({name,seed,commands})=>({name,seed,commands}))),
    node:{version:process.version,...report()},...browsers};
console.log(result);
if(!process.argv.includes('--quick')){
    if(process.argv.includes('--write'))writeFileSync(path,JSON.stringify(result,null,2)+'\n');
    else assert.deepEqual(JSON.parse(readFileSync(path)),result);
}
