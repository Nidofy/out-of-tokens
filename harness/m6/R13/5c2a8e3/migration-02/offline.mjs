import {serve,openWindow} from '../../../../phase2/vf5-local.mjs';
import assert from 'node:assert/strict';
import {readdirSync,readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import {loadCityCandidate} from '../../../../../packages/oot-content/dist/index.js';
import {convertLegacyNode,hash} from '../../../../../packages/oot-persistence/dist/index.js';
const {build}=await import(pathToFileURL(createRequire(resolve('apps/web/package.json')).resolve('vite')));
const dir='apps/web/dist',files=Object.fromEntries(readdirSync(dir,{recursive:true}).map(f=>[f.replaceAll('\\','/'),true]));
const manifest=JSON.parse(readFileSync(dir+'/offline-assets.json'));
const originals=JSON.parse(readFileSync('tools/m6-legacy-export/fixtures.json'));
const web=resolve('apps/web');
const result=await build({configFile:false,publicDir:false,root:web,logLevel:'error',define:{__OOT_LEGACY__:JSON.stringify(manifest.legacy)},
 build:{write:false,target:'es2022',lib:{entry:'test-probe',formats:['iife'],name:'testProbe'}},
 plugins:[{name:'probe',enforce:'pre',resolveId(id){if(id.endsWith('test-probe'))return web+'/probe.ts'},
 load(id){if(id.endsWith('probe.ts'))return `
    import {loadCityCandidate} from './src/content';
    import {previewLegacy} from './src/legacy-export-host';
    import {BrowserSaves} from 'oot-platform';
    import {restoreBrowser,hashBrowser} from 'oot-persistence/browser';
    Object.assign(globalThis,{loadCityCandidate,previewLegacy,BrowserSaves,restoreBrowser,hashBrowser});
 `}}]});
const js=(Array.isArray(result)?result[0]:result).output[0].code;
const host=await serve({test:{dir,files}});
let win;
try{
 win=await openWindow(true);
 const {ctx,page}=win,url=host.url('test','m6');
 await page.route('**/probe.html',r=>r.fulfill({contentType:'text/html',body:'<title>Migration test</title>'}));
 await page.goto(url+'probe.html');
 const inject=async p=>{
    await p.addScriptTag({content:js});
    assert.equal(await p.evaluate(async()=>{window.c=await loadCityCandidate();return hashBrowser(c)}),hash(loadCityCandidate()));
 };
 await inject(page);
 const input=JSON.stringify(originals['0.16.0'].advance);
 const fail=async (p,mode)=>p.evaluate(async({mode,text})=>{
    const saves=new BrowserSaves('failure'),ac=new AbortController();
    const original=window.fetch;
    if(mode==='503'||mode==='bad')window.fetch=async()=>new Response('throw Error("should never execute")',{status:mode==='503'?503:200});
    if(mode==='cancel')ac.abort();
    try{
        const preview=await previewLegacy(c,text,{saves,signal:ac.signal,current:()=>true,timeoutMs:mode==='timeout'?1:20000});
        if(mode==='controller')navigator.serviceWorker.dispatchEvent(new Event('controllerchange'));
        await preview.confirm('manual-1');
        return 'unsafe';
    }catch(e){
        if((await saves.list()).some(Boolean))throw Error('write on failure');
        return e.message;
    }finally{window.fetch=original;await saves.close()}
 },{mode,text:input});
 for(const [mode,expected] of Object.entries({'503':'MIGRATION_UNAVAILABLE',bad:'LEGACY_RESOURCE_MISMATCH',cancel:'MIGRATION_STALE',timeout:'MIGRATION_TIMEOUT',controller:'MIGRATION_STALE'})){
    const e=await fail(page,mode);console.log(mode,e);assert.equal(e,expected);
 }
 await page.evaluate(async()=>{
    await caches.open('oot-alpha-previous');
    await navigator.serviceWorker.register('./sw.js');
    await navigator.serviceWorker.ready;
 });
 await page.evaluate(async ({key,legacy})=>{
    for(let n=0;n<600;n++){
        const cache=await caches.open(key);
        if(navigator.serviceWorker.controller&&!(await caches.has('oot-alpha-previous'))&&
          (await Promise.all(legacy.map(a=>cache.match(a.path)))).every(Boolean))return;
        await new Promise(r=>setTimeout(r,100));
    }
    throw Error('Preheat incomplete');
 },manifest);
 console.log('legacy requests',host.requests.filter(([p])=>p.includes('/legacy/')));
 await page.evaluate(async key=>{
    const cache=await caches.open(key);
    await cache.put('./probe.html',new Response('<title>Cold migration</title>',{headers:{'Content-Type':'text/html'}}));
 },manifest.key);
 await page.close();host.stopServing(true);await ctx.setOffline(true);
 const cold=await ctx.newPage();await cold.goto(url+'probe.html');await inject(cold);
 cold.on('requestfailed',r=>console.log(r.url(),r.failure()));cold.on('console',m=>console.log(m.text().slice(0,150)));
 console.log(await cold.evaluate(async ({key,legacy})=>[location.href,document.baseURI,navigator.serviceWorker.controller?.scriptURL,await caches.keys(),...await Promise.all(legacy.map(async a=>(await (await caches.open(key)).match(a.path))?.status))],manifest));
 assert.equal(await cold.title(),'Cold migration');
 for(const [version,examples] of Object.entries(originals))for(const name of ['win','loss']){
    const text=JSON.stringify(examples[name]),slot=name==='win';
    const node=await convertLegacyNode(loadCityCandidate(),text);
    const actual=await cold.evaluate(async({text,slot,version})=>{
        const saves=new BrowserSaves('test-'+version+slot);
        try{
            if(slot)await saves.write('auto',text,0);
            const source=slot?await saves.read('auto'):text;
            const ac=new AbortController();
            const preview=await previewLegacy(c,source,{saves,current:()=>true,signal:ac.signal});
            await preview.confirm('manual-1');
            if(slot&&(await saves.read('auto')).text!==text)throw Error('mutated source');
            const saved=await saves.read('manual-1');
            const restored=await restoreBrowser(c,saved.text);
            return [preview.snapshotHash,await hashBrowser(restored.state)];
        }finally{await saves.close()}
    },{version,text,slot});
    console.log('offline',version,name,actual.join(' '));assert.deepEqual(actual,[node.snapshotHash,hash(node.state)]);
 }
 await cold.close();console.log('PASS',win.env.browser,manifest.key);
}finally{await win?.close();await host.close()}
