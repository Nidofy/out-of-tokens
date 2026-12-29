import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {hash} from '../../packages/oot-persistence/dist/index.js';
import {loadCityCandidate} from '../../packages/oot-content/dist/index.js';
import {runBrowsers} from './browser-core.mjs';
import {reference,loadReference,preBalance,preCandidate,corpusFile} from './reference-engine.mjs';
import {initialize,trace} from './trace-probe.mjs';

const root='harness/m7/0200/',c=loadCityCandidate();
const data=JSON.parse(gunzipSync(readFileSync(root+corpusFile)));
assert.equal(data.reference,reference);assert.equal(data.content,hash(c));
if(!preBalance){
    assert.equal(data.rows.length,1063);
    assert.equal(data.rows.find(x=>x.name==='champions-26').commands.length,12216);
    assert.equal(data.rows.find(x=>x.name==='wardrobe').commands.length,1351);
    assert.deepEqual(data.rows.filter(x=>x.reject).map(x=>[x.name,x.reject]),[['week',{index:427,error:'STALE_TENDER'}]]);
}
assert.equal(data.rows.filter(x=>x.name.startsWith('random-')).length,1024);
const rows=process.argv.includes('--quick')?data.rows.filter((x,i)=>i<16||i>=1024&&x.commands.length<1400):data.rows;
const commands=rows.reduce((s,r)=>s+r.commands.length,0);
const digest=hash(rows.map(r=>r.hashes));
const control=process.argv.includes('--control');
const direct=process.argv.includes('--public');
assert.ok(!direct||!control&&!preBalance,'--public uses the current public dispatcher');
const impl=control?'reference':direct?'public':'candidate';
const fixed=control||preBalance?await loadReference(control?reference:preCandidate):undefined;
function match(r,hashes,label){
    assert.equal(hashes.length,r.commands.length);
    for(let i=0;i<hashes.length;i++)assert.equal(hashes[i],r.hashes[i],label+' '+r.name+' step '+(i+1));
}
function report(){return {trajectories:rows.length,commands,digest,stateHashDiff:0};}
const path=root+(preBalance?'trace-':'trace-tuned-')+impl+'.json';
initialize(c);
for(const [i,row] of rows.entries()){
    if(i%200===0||row.commands.length>1000)console.log(impl,'node',row.name);
    match(row,await trace(row,impl,fixed?.engine),'node');
}
const browsers=await runBrowsers('scripts/m7/trace-probe.mjs',async(page,engine)=>{
    page.on('console',e=>{if(e.text().startsWith('verified-prefix '))console.log(engine,e.text());});
    if(fixed)await page.addScriptTag({url:'/reference.js'});
    await page.evaluate(c=>M7Probe.initialize(c),c);
    for(let i=0;i<rows.length;i+=20){
        const chunk=rows.slice(i,i+20);
        if(i%200===0||i+20>=rows.length)console.log(impl,engine,i,chunk.at(-1).name);
        const raw=chunk.map(({name,seed,commands,reject})=>({name,seed,commands,reject}));
        const values=await page.evaluate(([a,b])=>M7Probe.batch(a,b),[raw,impl]);
        for(let k=0;k<chunk.length;k++)match(chunk[k],values[k],engine);
    }
    return report();
},fixed?new Map([['/reference.js',fixed.code]]):new Map());
const result={reference,implementation:impl,content:data.content,
    ...(!preBalance?{rejections:rows.filter(x=>x.reject).map(x=>({name:x.name,...x.reject}))}:{}),
    commandsByType:rows.flatMap(r=>r.commands).reduce((map,x)=>{map[x.action??x.type]=(map[x.action??x.type]??0)+1;return map;},{}),
    commandHash:hash(rows.map(({name,seed,commands})=>({name,seed,commands}))),
    node:{version:process.version,...report()},...browsers};
console.log(result);
if(!process.argv.includes('--quick')){
    if(process.argv.includes('--write'))writeFileSync(path,JSON.stringify(result,null,2)+'\n');
    else assert.deepEqual(JSON.parse(readFileSync(path)),result);
}
