// Verify the actual production Worker URLs and valid replies under a subpath.
// Use fresh profiles. The Chrome check reloads offline before either worker is used.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {serve,sha} from '../../phase2/vf5-local.mjs';
import {signPractice} from './sign.mjs';
import {browserWindow} from '../scenarios/runtime.mjs';

const dir='apps/web/dist',engine=process.argv[2]??'chrome';
const {coreAssets,key}=JSON.parse(readFileSync(dir+'/offline-assets.json'));
const files=Object.fromEntries([...coreAssets,'sw.js','offline-assets.json'].map(x=>[x,true]));
const web=await serve({prod:{dir,files}});
const errors=[];
let win;
try{
    win=await browserWindow(engine);
    const offline=engine==='chrome';
    const context=await win.browser.newContext({viewport:{width:1280,height:800},serviceWorkers:offline?'allow':'block'});
    const page=await context.newPage();
    const url=web.url('prod','workers');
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
    if(offline){
        await page.waitForFunction(()=>navigator.serviceWorker.controller?.state==='activated',null,{timeout:90000});
        assert.ok(await page.evaluate(key=>caches.has(key),key));
        await context.setOffline(true);
        await page.reload();
        await show('.advance-period:enabled');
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
    assert.equal(await used.getAttribute('data-worker-used'),'true');
    const rows=await page.evaluate(()=>globalThis.workerReplies);
    const lookup=name=>{
        const paths=coreAssets.filter(f=>f.startsWith('assets/'+name+'-worker-')&&f.endsWith('.js'));
        assert.equal(paths.length,1);
        const [row]=rows.filter(x=>x.file===url+paths[0]);
        assert.ok(row&&row.module&&row.errors===0,name);
        return {path:paths[0],hash:sha(readFileSync(dir+'/'+paths[0])),...row};
    };
    const save=lookup('save-encoder'),advice=lookup('experience');
    assert.ok(save.encoded.includes(JSON.parse(content).stateHash));
    assert.ok(advice.jobs.some(n=>Number.isInteger(n)&&n>0));
    assert.deepEqual(errors,[]);
    console.log(JSON.stringify({engine:win.engine,version:win.version,offline,key,save,advice,errors},null,2));
    await context.close();
}finally{await win?.close();await web.close()}
