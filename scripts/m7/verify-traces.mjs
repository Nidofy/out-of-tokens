import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,existsSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {execFileSync} from 'node:child_process';
import {hash} from '../../packages/oot-persistence/dist/index.js';
import {loadCityCandidate} from '../../packages/oot-content/dist/index.js';
import {runBrowsers} from './browser-core.mjs';
import {reference,loadReference,preBalance,preCandidate,corpusFile,controlModules} from './reference-engine.mjs';
import {initialize,trace} from './trace-probe.mjs';

const root='harness/m7/0210/',c=loadCityCandidate();
const concurrent=process.argv.includes('--concurrent');
if(concurrent)assert.ok(!preBalance&&!process.argv.some(k=>['--quick','--control','--public'].includes(k)));
const data=JSON.parse(gunzipSync(readFileSync(root+(concurrent?'.scratch/plan.json.gz':corpusFile))));
assert.equal(data.reference,reference);assert.deepEqual(data.controlModules,controlModules);assert.equal(data.content,hash(c));
if(!preBalance){
    assert.equal(data.rows.length,1114);
    const source=name=>JSON.parse(gunzipSync(readFileSync(root+'balance/'+name+'.json.gz')));
    const branches=[...source('flagship-routes'),...source('m8').traces];
    assert.equal(branches.length,46);
    for(const x of branches){
        const r=data.rows.find(r=>r.name==='m8-'+x.name);
        assert.equal(r.seed,x.seed);
        assert.deepEqual(r.commands,x.commands);
        if(!concurrent)assert.equal(r.hashes.at(-1),x.stateHash,x.name);
    }
    assert.equal(data.rows.find(x=>x.name==='champions-26').commands.length,12216);
    assert.deepEqual(data.rows.find(x=>x.name==='wardrobe').commands,JSON.parse(gunzipSync(readFileSync(root+'balance/wardrobe.json.gz'))).commands);
    assert.deepEqual(data.rows.filter(x=>x.reject).map(x=>[x.name,x.reject]),[
        ['week',{index:427,error:'STALE_TENDER'}],['old-random-713641',{index:36,error:'NOT_READY'}],
        ['old-random-713905',{index:27,error:'REWORK_AVAILABLE'}],['old-wardrobe-seal',{index:824,error:'NOT_SEALABLE'}]
    ]);
}
assert.equal(data.rows.filter(x=>x.name.startsWith('random-')).length,1024);
const rows=process.argv.includes('--quick')?data.rows.filter((x,i)=>i<16||i>=1024&&x.commands.length<1400):data.rows;
const commands=rows.reduce((s,r)=>s+r.commands.length,0);
const observed={node:new Map(),chromium:new Map(),webkit:new Map()};
let digest;
const control=process.argv.includes('--control');
const direct=process.argv.includes('--public');
assert.ok(!direct||!control&&!preBalance,'--public uses the current public dispatcher');
const impl=control?'reference':direct?'public':'candidate';
const fixed=control||preBalance?await loadReference(control?reference:preCandidate):undefined;
function match(r,hashes,label){
    assert.equal(hashes.length,r.commands.length);
    assert.ok(!observed[label].has(r.name));
    observed[label].set(r.name,hashes);
}
function report(){return {trajectories:rows.length,commands,digest,stateHashDiff:0};}
const path=root+(preBalance?'trace-':'trace-tuned-')+impl+'.json';
async function nodeReplay(){
initialize(c);
for(const [i,row] of rows.entries()){
    if(i%200===0||row.commands.length>1000)console.log(impl,'node',row.name);
    match(row,await trace(row,impl,fixed?.engine),'node');
}
}
const [,browsers]=await Promise.all([nodeReplay(),runBrowsers('scripts/m7/trace-probe.mjs',async(page,engine)=>{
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
    return {};
},fixed?new Map([['/reference.js',fixed.code]]):new Map(),true)]);
if(concurrent){
    // Wait for a complete, independently serialized reference before attesting.
    const end=Date.now()+3600000;
    while(!existsSync(root+corpusFile)&&Date.now()<end)await new Promise(r=>setTimeout(r,1500));
    const fixed=JSON.parse(gunzipSync(readFileSync(root+corpusFile)));
    assert.deepEqual({...fixed,rows:fixed.rows.map(({hashes,...row})=>row)},data);
    rows.forEach((row,i)=>row.hashes=fixed.rows[i].hashes);
}
for(const [label,output] of Object.entries(observed)){
    assert.equal(output.size,rows.length);
    for(const r of rows){
        const hashes=output.get(r.name);
        assert.equal(r.hashes.length,r.commands.length);
        for(let i=0;i<hashes.length;i++)assert.equal(hashes[i],r.hashes[i],label+' '+r.name+' step '+(i+1));
    }
}
digest=hash(rows.map(r=>r.hashes));
for(const v of Object.values(browsers))Object.assign(v,report());
const testedTree=control?reference:execFileSync('git',['rev-parse','HEAD:packages'],{encoding:'utf8'}).trim();
if(!control)execFileSync('git',['diff','--exit-code','HEAD','--','packages']);
const result={reference,controlModules,testedTree,implementation:impl,content:data.content,
    ...(!preBalance?{rejections:rows.filter(x=>x.reject).map(x=>({name:x.name,...x.reject}))}:{}),
    commandsByType:rows.flatMap(r=>r.commands).reduce((map,x)=>{map[x.action??x.type]=(map[x.action??x.type]??0)+1;return map;},{}),
    commandHash:hash(rows.map(({name,seed,commands})=>({name,seed,commands}))),
    node:{version:process.version,...report()},...browsers};
console.log(result);
if(!process.argv.includes('--quick')){
    if(process.argv.includes('--write'))writeFileSync(path,JSON.stringify(result,null,2)+'\n');
    else assert.deepEqual(JSON.parse(readFileSync(path)),result);
}
