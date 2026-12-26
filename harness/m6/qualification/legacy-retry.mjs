// Repeat the R15 cache and preview races with both frozen verifiers.
// Use the fixture-backed, disposable profile runner from the original packet.
import {assert,sha,json,originals,ctx,page,click,show,hide,storage,entry,fresh,run}
    from '../R15/4d521b0/web-01/surface.mjs';
import {waitForReading} from './await-reading.mjs';

const {key,legacy}=json('apps/web/dist/offline-assets.json');
assert.deepEqual(legacy.map(x=>x.sourceEngine).sort(),['0.16.0','0.16.4']);
const check='[data-slot=auto] [data-verify-slot]',cancel='[data-cancel-migration]';
const retry='.migration-flow button.primary';
const digest=async()=>sha(JSON.stringify(await storage()));
async function readAsset(worker){
    return page.evaluate(async({key,worker})=>{
        if(!navigator.serviceWorker.controller||!await caches.has(key))return null;
        const response=await (await caches.open(key)).match(worker.path);
        if(!response)return null;
        const bytes=await crypto.subtle.digest('SHA-256',await response.arrayBuffer());
        return Array.from(new Uint8Array(bytes),n=>n.toString(16).padStart(2,'0')).join('');
    },{key,worker});
}
async function activateAnotherTab(url){
    const other=await ctx.newPage();
    try{
        await other.goto(url+'manifest.webmanifest');
        await other.evaluate(async()=>{
            const reg=await navigator.serviceWorker.register('./sw.js?r15-retry=1');
            const until=performance.now()+30000;
            while(!reg.waiting){
                if(performance.now()>until)throw Error('NO_WAITING_WORKER');
                await new Promise(resolve=>setTimeout(resolve,100));
            }
            reg.waiting.postMessage({type:'ACTIVATE'});
        });
        await page.waitForFunction(()=>navigator.serviceWorker.controller?.scriptURL.endsWith('r15-retry=1'));
    }finally{await other.close()}
}
await run(async()=>{
    for(const worker of legacy){
        const version=worker.sourceEngine,doc=originals[version].loss;
        const url=await fresh('updates'+version.replaceAll('.',''),[entry('auto',doc)],{sw:true});
        await page.evaluate(async()=>{await navigator.serviceWorker.ready});
        const first=await digest();
        const initial=await waitForReading(()=>readAsset(worker),'legacy asset '+version,90000);
        assert.equal(initial,worker.hash);
        await click('.ui2-hud-save-pill');await show(check);
        await ctx.setOffline(true);
        try{
            const removed=await page.evaluate(async({key,worker})=>
                (await caches.open(key)).delete(worker.path),{key,worker});
            assert.ok(removed);
            assert.equal(await readAsset(worker),null);
            await click(check);await show('[data-step=failed]');
            assert.match(await page.locator('[data-step]').innerText(),/VERIFIER_UNAVAILABLE/);
            assert.equal(await digest(),first);
        }finally{await ctx.setOffline(false)}
        await click(retry);await show('[data-step=review]');
        assert.equal(await readAsset(worker),worker.hash);
        await click(cancel);
        console.log(version,'missing offline, reconnect verified');
        await page.evaluate(async({key,worker})=>{
            await (await caches.open(key)).put(worker.path,new Response('throw Error("wrong build")'));
        },{key,worker});
        const changed=await readAsset(worker);
        assert.ok(changed&&changed!==worker.hash);
        await click(check);await show('[data-step=failed]');
        assert.match(await page.locator('[data-step]').innerText(),/LEGACY_RESOURCE_MISMATCH/);
        assert.equal(await digest(),first);
        await click(retry);await show('[data-step=review]');
        assert.equal(await readAsset(worker),worker.hash);
        console.log(version,'changed asset refused, checked refill',worker.hash);
        await activateAnotherTab(url);
        await click('[data-target=manual-1]');await click('[data-confirm-migration]');await show('[data-step=failed]');
        assert.match(await page.locator('[data-step]').innerText(),/MIGRATION_STALE/);
        assert.equal(await digest(),first);
        await click(cancel);await hide('.legacy-dialog');
        console.log(version,'migration preview rejected after activation, unchanged slots',first);
    }
});
