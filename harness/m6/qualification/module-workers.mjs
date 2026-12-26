// Verify the actual production Worker URLs and valid replies under a subpath.
// Use fresh profiles. The Chrome check reloads offline before either worker is used.
import assert from 'node:assert/strict';
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {serve,sha} from '../../phase2/vf5-local.mjs';
import {signPractice} from './sign.mjs';
import {browserWindow} from '../scenarios/runtime.mjs';

const dir='apps/web/dist',engine=process.argv[2]??'chrome';
const {coreAssets,key}=JSON.parse(readFileSync(dir+'/offline-assets.json'));
const files=Object.fromEntries([...coreAssets,'sw.js','offline-assets.json'].map(x=>[x,true]));
const product={dir,files};
const web=await serve({prod:product});
const unavailable=process.argv[3]==='--missing-advice';
const upgrade=unavailable?null:process.argv[3];
const errors=[];
let win;
try{
    win=await browserWindow(engine);
    const offline=engine==='chrome';
    const context=await win.browser.newContext({viewport:{width:1280,height:800},serviceWorkers:offline?'allow':'block'});
    const page=await context.newPage();
    const url=web.url('prod','workers');
    page.setDefaultTimeout(20000);
    page.on('pageerror',e=>errors.push(e.message));
    await page.addInitScript(()=>{
        globalThis.workerReplies=[];
        globalThis.Worker=class extends Worker{
            constructor(path,opts){
                super(path,opts);
                const file=new URL(path,location.href).href;
                if(!file.includes('/assets/save-encoder-worker-')&&!file.includes('/assets/experience-worker-'))return;
                const row={file,module:opts?.type==='module',encoded:[],jobs:[],errors:0};
                globalThis.workerReplies.push(row);
                this.addEventListener('error',()=>row.errors++);
                this.addEventListener('message',({data})=>{
                    if(data.error)row.errors++;
                    if(data.result)row.jobs.push(data.result.evaluated);
                    if(data.text)row.encoded.push(JSON.parse(data.text).stateHash);
                });
            }
        };
    });
    const show=sel=>page.locator(sel).first().waitFor({state:'visible'});
    const click=sel=>page.locator(sel).first().click();
    await page.goto(url+'index.html');
    await show('.advance-period:enabled');
    let finish;
    if(offline){
        await page.waitForFunction(()=>navigator.serviceWorker.controller?.state==='activated',null,{timeout:90000});
        assert.ok(await page.evaluate(key=>caches.has(key),key));
        if(upgrade)finish=await cutover(upgrade,page,url);
        if(unavailable){
            const script=coreAssets.find(x=>x.startsWith('assets/experience-worker-')&&x.endsWith('.js'));
            assert.ok(script);
            assert.equal(await page.evaluate(async ({key,script})=>
                (await caches.open(key)).delete(script),{key,script}),true);
        }
        await context.setOffline(true);
        if(!upgrade){
            await page.reload();
            await show('.advance-period:enabled');
        }
    }
    const content=readFileSync('harness/m6/scenarios/metro/start.json');
    await click('.ui2-hud-save-pill');
    await page.locator('.save-transfer input[type=file]').first()
        .setInputFiles({name:'source.json',buffer:content,mimeType:'application/json'});
    await show('.ui2-hud-save-pill[data-save-kind=saved]');
    if(await page.locator('[data-modal=open]').count())await page.keyboard.press('Escape');
    await show('.advance-period:enabled');
    await page.keyboard.press('m');
    await click('.map-dialog [data-open-city]');
    await show('.metro');
    await signPractice(page);
    await click('[data-act=assign]');
    await show('.commission-log');
    const used=page.locator('[data-worker-used]').first();
    await used.waitFor({state:'attached'});
    assert.equal(await used.getAttribute('data-worker-used'),String(!unavailable));
    await show('.ui2-candidates-grid button');
    const rows=await page.evaluate(()=>globalThis.workerReplies);
    const lookup=name=>{
        const paths=coreAssets.filter(f=>f.startsWith('assets/'+name+'-worker-')&&f.endsWith('.js'));
        assert.equal(paths.length,1);
        const [row]=rows.filter(x=>x.file===url+paths[0]);
        assert.ok(row?.module,name);
        assert.equal(row.errors,unavailable&&name==='experience'?1:0,name);
        return {path:paths[0],hash:sha(readFileSync(dir+'/'+paths[0])),...row};
    };
    const save=lookup('save-encoder'),advice=lookup('experience');
    assert.ok(save.encoded.includes(JSON.parse(content).stateHash));
    if(unavailable){
        assert.deepEqual(advice.jobs,[]);
        console.log('Missing Worker, first draft automatically recovered',await used.innerText());
    }else assert.ok(advice.jobs.some(n=>Number.isInteger(n)&&n>0));
    assert.deepEqual(errors,[]);
    console.log(JSON.stringify({engine:win.engine,version:win.version,offline,key,save,advice,errors},null,2));
    await finish?.();
    await context.close();
}finally{await win?.close();await web.close()}

// Activate a successor with disjoint filenames from another tab. Keep the
// old app untouched until both module workers have to start offline.
async function cutover(root,page,url){
    const name='assets/successor-00000001.js';
    const newKey='oot-alpha-000000000001';
    const api=readFileSync('apps/web/build/offline-worker.js','utf8');
    const core=['index.html',name];
    mkdirSync(root);
    mkdirSync(join(root,'assets'));
    writeFileSync(join(root,'index.html'),'<title>Successor</title>');
    writeFileSync(join(root,name),'export const later=1;');
    writeFileSync(join(root,'sw.js'),'const CACHE='+JSON.stringify(newKey)+',CORE='+JSON.stringify(core)+',DEFERRED=[];\n'+api);
    const control=await page.context().newPage();
    // A passive controlled client avoids initializing the game a second time.
    await control.goto(url+'icon.svg');
    console.log('Control ready',await control.title());
    Object.assign(product,{dir:root,files:Object.fromEntries([...core,'sw.js'].map(k=>[k,true]))});
    console.log('Switching to synthetic successor');
    const deadline=new Promise((_,reject)=>setTimeout(()=>reject(Error('ACTIVATION_TIMEOUT')),30000).unref());
    await Promise.race([deadline,control.evaluate(async()=>{
        const reg=await navigator.serviceWorker.getRegistration();
        await reg.update();
        const until=performance.now()+25000;
        while(reg.waiting?.state!=='installed'){
            if(performance.now()>until)throw Error('UPDATE_TIMEOUT');
            await new Promise(r=>setTimeout(r,50));
        }
        reg.waiting.postMessage({type:'ACTIVATE'});
    })]);
    console.log('Activation requested');
    await page.waitForFunction(async key=>navigator.serviceWorker.controller?.state==='activated'
        &&await caches.has('oot-previous-'+key),newKey,{polling:100});
    console.log('Bridge ready');
    await control.close();
    const fresh=await page.context().newPage();
    await fresh.goto(url+'index.html');
    assert.equal(await fresh.title(),'Successor');
    console.log('Current tab ready');
    await page.bringToFront();
    return async()=>{
        const retired=coreAssets.filter(p=>p.startsWith('assets/')&&p.endsWith('.js'));
        assert.ok(retired.some(f=>f.includes('experience-worker-')));
        const allowed=await fresh.evaluate(async names=>{
            const ok=[];
            for(const path of names){
                try{if((await fetch(path)).ok)ok.push(path)}catch{/* offline */}
            }
            return ok;
        },retired);
        assert.deepEqual(allowed,[]);
        await page.close();
        // Fetch a current module to let the worker reclaim closed clients.
        await fresh.waitForFunction(async({key,name})=>{
            await fetch(name);
            return !await caches.has('oot-previous-'+key);
        },{key:newKey,name},{polling:100,timeout:15000});
        console.log('Synthetic activation: current blocked',retired.length,'previous scripts, previous cache released');
    };
}
