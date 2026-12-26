import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
const target='a6a5fc4940432bf698eab095f43bd3afed2d399e';
const sha=v=>createHash('sha256').update(v).digest('hex');
const json=f=>JSON.parse(readFileSync(f,'utf8'));
console.log('target',target,'Node',process.version);
import {execFileSync,spawn} from 'node:child_process';
import {once} from 'node:events';
import {createRequire} from 'node:module';
import {homedir,tmpdir} from 'node:os';
import {join,resolve,dirname,relative} from 'node:path';
import {mkdtempSync,mkdirSync,writeFileSync,realpathSync,readdirSync} from 'node:fs';
import {signPractice,verifyPractice} from './tree/harness/m6/qualification/sign.mjs';
import {waitForReading} from './tree/harness/m6/qualification/await-reading.mjs';
assert.equal(realpathSync(tmpdir()),resolve('../scratch'));
const cwd=mkdtempSync(join(tmpdir(),'starter-'));
const base='apps/web/dist/';
const meta=json(base+'offline-assets.json'),{assets,coreAssets,deferredAssets,key}=meta;
const paths=readdirSync(base,{recursive:true,withFileTypes:true}).filter(x=>x.isFile()).map(x=>relative(base,join(x.parentPath,x.name)).replaceAll('\\','/')).sort();
assert.deepEqual(paths,[...assets,'offline-assets.json','sw.js'].sort());
assert.deepEqual(assets.slice().sort(),[...coreAssets,...deferredAssets].sort());
assert.equal(new Set(assets).size,assets.length);
const hashes={},sizes={};
for(const f of assets){const bytes=readFileSync(base+f);hashes[f]=sha(bytes);sizes[f]=bytes.length}
assert.equal(key,'oot-alpha-'+sha(assets.map(f=>f+hashes[f]).join('|')).slice(0,12));
const size=rows=>rows.reduce((t,f)=>t+sizes[f],0);
assert.ok(size(coreAssets)<=8*1024*1024);
console.log({key,total:paths.length,core:coreAssets.length,coreBytes:size(coreAssets),above6MB:size(coreAssets)-6000000,headroom8MiB:8*1024**2-size(coreAssets),deferred:deferredAssets.length,deferredBytes:size(deferredAssets)});
import {createServer} from 'node:http';
const heldFile=deferredAssets[0];
const serve=new Set([...coreAssets,'sw.js','offline-assets.json']);
let origin,win,block,resolveHeld,requests=0,deferredSuccess=0;
const pending=new Promise(resolve=>{resolveHeld=resolve});
const server=createServer((req,res)=>{
 const url=new URL(req.url,origin),key=decodeURIComponent(url.pathname.slice(1))||'index.html';
 if(url.origin!==origin.slice(0,-1)||req.method!=='GET'){res.writeHead(400);res.end();return}
 if(key===heldFile&&!block&&req.headers['sec-fetch-dest']==='empty'){
   block=res;resolveHeld(key);return
 }
 if(!serve.has(key)){res.writeHead(404);res.end();return}
 if(deferredAssets.includes(key))deferredSuccess++;
 const body=readFileSync(base+key);
 const ext=key.split('.').at(-1);
 const mime=({js:'text/javascript',json:'application/json',html:'text/html; charset=utf-8',css:'text/css',webp:'image/webp',svg:'image/svg+xml',png:'image/png',woff2:'font/woff2',webmanifest:'application/manifest+json'})[ext]||'application/octet-stream';
 requests++;
 res.writeHead(200,{'Content-Type':mime,'Content-Length':body.length,'Cache-Control':'no-cache'});res.end(body);
});
await new Promise((ok,no)=>server.listen(0,'127.0.0.1',ok).once('error',no));
origin='http://127.0.0.1:'+server.address().port+'/';
const errors=[],external=[];
const stored=async page=>page.evaluate(()=>new Promise((resolve,reject)=>{
 const req=indexedDB.open('out-of-tokens-office-2');
 req.onsuccess=()=>{const db=req.result,r=db.transaction('slots','readonly').objectStore('slots').get('auto');
 r.onsuccess=()=>{db.close();resolve(r.result?JSON.parse(r.result.text):null)};r.onerror=()=>reject(r.error)};
 req.onerror=()=>reject(req.error);
}));
const cache=async page=>page.evaluate(async key=>[...(await (await caches.open(key)).keys())].map(r=>decodeURIComponent(new URL(r.url).pathname.slice(1))).sort(),key);

const inspect=async(page,label)=>{
 const point=await page.evaluate(async()=>{
  for(let i=0;i<4;i++)await new Promise(done=>requestAnimationFrame(done));
  const el=document.activeElement;
  return {tag:el.tagName,hasFocus:document.hasFocus(),className:el.className,label:el.getAttribute('aria-label'),visible:el.matches(':focus-visible'),title:el.tagName==='H2',button:el.tagName==='BUTTON'};
 });
 console.log(label,point);
};
const open=async(page)=>{
 await page.keyboard.press('m');await page.locator('.map-dialog [data-open-city]').waitFor();
 await inspect(page,'campus initial');
 await page.locator('.map-dialog [data-open-city]').click();await page.waitForSelector('.metro');
 await inspect(page,'metro initial');
};
try{
 const library=process.env.PHASE2_PLAYWRIGHT||join(homedir(),'.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
 const {chromium}=createRequire(import.meta.url)(library);
 win=await chromium.launch({headless:true,channel:'chrome'});
 const ctx=await win.newContext({viewport:{width:1280,height:720}});
 ctx.setDefaultTimeout(45000);
 ctx.on('page',p=>p.on('pageerror',e=>errors.push(String(e))));
 ctx.on('request',r=>{if(/^https?:/.test(r.url())&&!r.url().startsWith(origin))external.push(r.url())});

 const tab=await ctx.newPage();
 await tab.goto(origin,{waitUntil:'domcontentloaded'});
 await tab.waitForSelector('.advance-period:enabled');
 await Promise.race([pending,new Promise((_,no)=>setTimeout(()=>no(Error('no held worker request')),30000).unref())]);
 const state=await tab.evaluate(async()=>({state:(await navigator.serviceWorker.getRegistration()).active.state,control:!!navigator.serviceWorker.controller}));
 const cached=await cache(tab);
 console.log({state,heldFile,core:cached.length,requests,deferredSuccess});
 assert.equal(state.state,'activating');assert.equal(state.control,true);assert.deepEqual(cached,coreAssets.slice().sort());
 assert.equal(deferredSuccess,0);
 await ctx.setOffline(true);
 const stopped=new Promise(resolve=>server.close(resolve));
 server.closeAllConnections();
 await stopped;
 await tab.waitForFunction(()=>navigator.serviceWorker.controller?.state==='activated',null,{timeout:60000});
 console.log('finished activation after network cut',await tab.evaluate(()=>navigator.onLine));
 const page=await ctx.newPage();await tab.close();
 const cold=await page.goto(origin);
 assert.ok(cold.fromServiceWorker());assert.equal(cold.status(),200);
 await page.waitForSelector('.advance-period:enabled');
 const file='harness/m6/scenarios/metro/start.json',initial=json(file);
 await page.locator('.ui2-hud-save-pill').click();await page.waitForSelector('.save-groups');await inspect(page,'save initial');await page.locator('.save-transfer input[type=file]').first().setInputFiles(file);
 await waitForReading(async()=>(await stored(page))?.stateHash===initial.stateHash,'import');
 if(await page.locator('[data-modal=open]').count())await page.keyboard.press('Escape');
 await page.waitForSelector('.advance-period:enabled');await open(page);
 await signPractice(page,async label=>console.log('stage',label));
 const signed=await stored(page);
 verifyPractice(signed);
 console.log('offline signed',signed.commands.length,signed.stateHash,signed.commands.slice(-3));
 const final=await ctx.newPage();await page.close();
 const reloaded=await final.goto(origin);assert.ok(reloaded.fromServiceWorker());
 await final.waitForSelector('.advance-period:enabled');await open(final);
 await final.locator('[data-tender="city:1:1"]').first().click();
 await final.waitForSelector('[data-result=signed]');
 assert.deepEqual(await stored(final),signed);
 const after=await cache(final);assert.deepEqual(after,cached);
 assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
 console.log('fresh offline / signed',reloaded.status(),reloaded.fromServiceWorker(),'cached',after.length,'deferred 0, page errors 0, external requests 0');

 await ctx.close();
}finally{
 if(server.listening){server.close();server.closeAllConnections()}
 if(win)await win.close();
}
