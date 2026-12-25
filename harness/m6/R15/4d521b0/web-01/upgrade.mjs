import {assert,sha,json,originals,ctx,page,click,show,hide,storage,entry,fresh,run} from './surface.mjs';
const {key,legacy}=json('apps/web/dist/offline-assets.json');
const worker=legacy.find(x=>x.sourceEngine==='0.16.4');
const check='[data-slot=auto] [data-verify-slot]',cancel='[data-cancel-migration]',retry='.migration-flow button.primary';
const digest=async()=>sha(JSON.stringify(await storage()));
await run(async()=>{
 const url=await fresh('updates',[entry('auto',originals['0.16.4'].loss)],{sw:true});
 const first=await digest();
 await page.evaluate(async()=>{await navigator.serviceWorker.ready});
 await page.waitForFunction(async({key,worker})=>navigator.serviceWorker.controller&&!!await (await caches.open(key)).match(worker.path),{key,worker},{timeout:90000});
 await click('.ui2-hud-save-pill');await show(check);
 await page.evaluate(async({key,worker})=>{
  const cache=await caches.open(key);await cache.delete(worker.path);
 },{key,worker});
 await ctx.setOffline(true);await click(check);await show('[data-step=failed]');
 assert.match(await page.locator('[data-step]').innerText(),/VERIFIER_UNAVAILABLE/);
 assert.equal(await digest(),first);
 await ctx.setOffline(false);await click(retry);await show('[data-step=review]');await click(cancel);
 console.log('deferred verifier missing offline, reconnect retry OK');
 await page.evaluate(async({key,worker})=>{
  await (await caches.open(key)).put(worker.path,new Response('throw new Error("not this build")'));
 },{key,worker});
 await click(check);await show('[data-step=failed]');
 assert.match(await page.locator('[data-step]').innerText(),/LEGACY_RESOURCE_MISMATCH/);
 await click(retry);await show('[data-step=review]');
 const refreshed=await page.evaluate(async({key,worker})=>{
  const res=await (await caches.open(key)).match(worker.path);
  const d=await crypto.subtle.digest('SHA-256',await res.arrayBuffer());
  return [...new Uint8Array(d)].map(n=>n.toString(16).padStart(2,'0')).join('');
 },{key,worker});
 assert.equal(refreshed,worker.hash);
 console.log('invalid cached 200 rejected, explicit integrity-checked refill',refreshed);
 const other=await ctx.newPage();
 // A passive same-scope page avoids an app boot registering the old URL concurrently.
 await other.goto(url+'manifest.webmanifest');
 await other.evaluate(async()=>{
  const reg=await navigator.serviceWorker.register('./sw.js?r15-upgrade=1');
  for(let n=0;n<300;n++){
   if(reg.waiting){reg.waiting.postMessage({type:'ACTIVATE'});return}
   await new Promise(resolve=>setTimeout(resolve,100));
  }
  throw Error('worker did not enter waiting');
 });
 await page.waitForFunction(()=>navigator.serviceWorker.controller?.scriptURL.endsWith('r15-upgrade=1'),null,{timeout:15000});
 await click('[data-target=manual-1]');await click('[data-confirm-migration]');await show('[data-step=failed]');
 assert.match(await page.locator('[data-step]').innerText(),/MIGRATION_STALE/);assert.equal(await digest(),first);
 console.log('second tab activation after preview rejected before CAS',first);
 await other.close();await click(cancel);await hide('.legacy-dialog');
});
