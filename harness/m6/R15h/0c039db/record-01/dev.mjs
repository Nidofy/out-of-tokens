// Standalone Vite development server, separate browser profile. Run from project root.
import {createRequire} from 'node:module';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const local=f=>pathToFileURL(resolve(f));
const {browserWindow}=await import(local('harness/m6/scenarios/runtime.mjs'));
const {signPractice}=await import(local('harness/m6/qualification/sign.mjs'));
const {createServer}=await import(pathToFileURL(createRequire(resolve('apps/web/package.json')).resolve('vite')));
const cwd=process.cwd();
const content=readFileSync('harness/m6/scenarios/metro/start.json');
const errors=[];
let win,web;
try{
    process.chdir('apps/web');
    web=await createServer({server:{host:'127.0.0.1',port:42987,strictPort:true,open:false},logLevel:'error'});
    await web.listen();
    const url=web.resolvedUrls.local[0];
    assert.match(url,/^http:\/\/127\.0\.0\.1:42987\//);
    win=await browserWindow('chrome');
    const context=await win.browser.newContext({viewport:{width:1280,height:800},serviceWorkers:'block'});
    const page=await context.newPage();
    page.on('pageerror',e=>errors.push(e.message));
    page.on('worker',worker=>{if(worker.url().startsWith(url))console.log('worker',worker.url().split('?')[0])});
    const show=sel=>page.locator(sel).first().waitFor({state:'visible',timeout:60000});
    const click=sel=>page.locator(sel).first().click();
    await page.goto(url);
    await show('.advance-period:enabled');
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
    const urls=page.workers().map(w=>new URL(w.url()).pathname);
    for(const k of ['experience','save-encoder'])assert.ok(urls.includes('/src/'+k+'-worker.ts'),k);
    assert.deepEqual(errors,[]);
    console.log('Dev OK',win.version,await used.innerText());
}finally{await win?.close();await web?.close();process.chdir(cwd)}
