// Run the existing Experience service protocol on its three reference logs and
// the three city logs. The instrumented page/worker exist only in this folder.
import assert from 'node:assert/strict';
import {join,resolve,dirname} from 'node:path';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {createRequire} from 'node:module';
import {pathToFileURL} from 'node:url';
import {serve,openWindow,sha} from '../../phase2/vf5-local.mjs';
import {hash} from '../../../packages/oot-persistence/dist/index.js';

const source=resolve(process.argv[2]),out=resolve(process.argv[3]),trial=process.argv[4]==='setup';
mkdirSync(out);
const hostMeta=JSON.parse(readFileSync(join(source,'manifest.json'),'utf8'));
assert.equal(hash(hostMeta.inputs),hostMeta.digest);
assert.equal(hostMeta.digest,'242a5e3e25030f6d2a3e02e7094a29170348620804f816239c016470aceb0b8a');
const inputs=hostMeta.inputs.map(row=>{
    const canonical=readFileSync(join(source,row.name+'.json'),'utf8');
    assert.equal(sha(canonical),row.file);
    const {commands,stateHash}=JSON.parse(canonical);
    return {...row,canonical,commands,stateHash,commandsHash:hash(commands)};
});
const write=(name,data)=>writeFileSync(join(out,name+'.json'),JSON.stringify(data,null,2)+'\n',{flag:'wx'});
const web=resolve('apps/web');
const {build}=await import(pathToFileURL(createRequire(join(web,'package.json')).resolve('vite')));
let client=readFileSync('apps/sim-cli/experience-browser-profile.client.js','utf8')
    .replace('__PLATFORM__','oot-platform').replace('__PERSISTENCE__','oot-persistence/browser')
    .replace('__ENCODER__','./src/save-encoder-host').replace('__CONTENT__','./src/content')
    .replace('import {content}', 'import {content as legacy,campaignContent}')
    .replace('for(const input of inputs){',`for(const input of inputs){
        const content=input.content===legacy.version?legacy:campaignContent();
        check(await hashBrowser(content)===input.hash,'CONTENT_HASH');`)
    .replace("fetch('/inputs.json')","fetch('./inputs.json')")
    .replace("fetch('/results',","fetch('./results',")
    .replace('current.worker=encoder.stats.usedWorker;',`current.worker=encoder.stats.usedWorker;
        check(transport?.incoming!=null,'NO_TIMESTAMPS');
        Object.assign(current,transport);`);
if(trial)client=client.replaceAll('i=-5;i<30','i=0;i<1');
client+=`
let transport;
const clock=()=>performance.timeOrigin+performance.now();
globalThis.Worker=class extends Worker{
    constructor(...args){
        super(...args);
        this.addEventListener('message',e=>{
            const {received,sent}=e.data;
            transport={incoming:received-this.outbound,encoding:sent-received,returning:clock()-sent};
        });
    }
    postMessage(...args){this.outbound=clock();super.postMessage(...args)}
};
`;
const instrumentation=()=>({name:'save-observer',enforce:'pre',transform(code,id){
    if(!id.includes('/src/save-encoder-worker.ts'))return;
    const result=code.replace('const {id,input}=e.data;','const received=performance.timeOrigin+performance.now();const {id,input}=e.data;')
        .replace('scope.postMessage({id,text})','scope.postMessage({id,text,received,sent:performance.timeOrigin+performance.now()})');
    assert.ok(result.includes('id,text,received,sent:'));
    return result;
}});
const v=await build({root:web,configFile:false,publicDir:false,logLevel:'error',base:'./',
    worker:{plugins:()=>[instrumentation()]},
    build:{write:false,target:'es2022',rollupOptions:{input:'save-profile-entry'}},
    plugins:[{name:'service-profile',enforce:'pre',
        resolveId(id){if(id==='save-profile-entry')return web+'/save-profile-entry.js'},
        load(id){if(id.endsWith('/save-profile-entry.js'))return client}
    }]});
const output=(Array.isArray(v)?v[0]:v).output;
const entry=output.find(x=>x.isEntry).fileName;
const dir=join(out,'probe'),files={};
for(const unit of output){
    const path=join(dir,unit.fileName);
    mkdirSync(dirname(path),{recursive:true});
    const data=unit.type==='asset'?unit.source:unit.code;
    writeFileSync(path,data,{flag:'wx'});
    files[unit.fileName]=sha(data);
}
writeFileSync(join(dir,'index.html'),'<meta charset="utf-8"><title>Save protocol</title><button id="start">Start</button><pre id="status"></pre><script type="module" src="./'+entry+'"></script>');
files['index.html']=sha(readFileSync(join(dir,'index.html')));
const host=await serve({test:{dir,files}});
let win;
try{
    win=await openWindow(true);
    const {page}=win;
    write('environment',{sha:execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim(),...win.env,
        trial,files,inputs:hostMeta,mode:'Disposable local save service with Worker message timestamps, native IndexedDB'});
    page.on('pageerror',e=>console.error('pageerror',String(e)));
    const url=host.url('test','saves');
    await page.route(url+'inputs.json',r=>r.fulfill({json:inputs}));
    let finish;
    const result=new Promise(resolve=>{finish=resolve});
    await page.route(url+'results',async r=>{
        const dump=r.request().postDataJSON();
        await r.fulfill({status:200,body:'ok'});
        finish(dump);
    });
    await page.goto(url);
    await page.bringToFront();
    await page.click('#start');
    const timer=setInterval(()=>{void page.locator('#status').innerText().then(x=>console.log(x.slice(-110))).catch(()=>{})},30000);
    let report;
    try{
        await page.waitForFunction(()=>document.querySelector('#status').textContent.includes('report '),null,{timeout:2400000,polling:1000});
        report=await result;
    }finally{clearInterval(timer)}
    write('samples',report);
    assert.equal(report.error,null);
    assert.equal(report.results.length,inputs.length);
    assert.deepEqual(report.visibility,[]);
    const summary={};
    for(const row of report.results)for(const [policy,data] of Object.entries(row.policies)){
        const id=row.name+'-'+policy,s=data.samples;
        assert.equal(s.length,trial?1:30);
        assert.ok(s.every(x=>x.worker&&Number.isFinite(x.returning)));
        const maximum=Math.max(...s.flatMap(x=>[x.captureMs,x.postMessageMs,x.enqueueMs,x.constructMs]));
        const longTasks=report.longTasks.filter(t=>s.some(x=>t.start<x.finished&&t.start+t.duration>x.started));
        const p95=trial?s[0].totalMs:data.summary.totalMs.p95;
        summary[id]={n:s.length,p95,maximum,longTasks,pass:p95<=1000&&maximum<=50&&!longTasks.some(x=>x.duration>50)};
        console.log(id,JSON.stringify(summary[id]));
    }
    write('summary',summary);
    if(!trial&&Object.values(summary).some(x=>!x.pass))process.exitCode=1;
}finally{await win?.close();await host.close()}
