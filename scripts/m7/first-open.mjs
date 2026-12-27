import {browserLab,tab,assertLayout,manifest,store,out} from './lab.mjs';
import assert from 'node:assert/strict';
// Run on 0.17.5 only. The next generation intentionally never fetches all assets at startup.
assert(!manifest.tiers,'Use x04.mjs for three-tier builds');
await browserLab(async lab=>{
    const {page,errors,warnings,close}=await tab(lab);
    await page.evaluate(()=>navigator.serviceWorker.ready.then(()=>true));
    await page.waitForLoadState('networkidle');
    console.log('empty src samples',await page.evaluate(()=>[...new Set([...document.images].filter(i=>i.getClientRects().length&&!i.src).map(i=>i.outerHTML.slice(0,140)))].slice(0,4)));
    for(let i=0;i<200;i++){
        const n=await page.evaluate(async key=>(await (await caches.open(key)).keys()).length,manifest.key);
        if(n>=manifest.assets.length)break;
        if(i===199)throw Error('CACHE_TRUNCATED '+n);
        await page.waitForTimeout(100);
    }
    const ready=await assertLayout(page);
    const req=lab.host.requests,network=req.reduce((s,r)=>s+r.bytes,0);
    const report={version:lab.version,key:manifest.key,ready,network,requests:req.length,files:new Set(req.map(r=>r.file)).size,
        errors,warnings:[...new Set(warnings)],missing:manifest.assets.filter(f=>!req.some(x=>x.file===f)),failed:req.filter(r=>r.status!==200)};
    console.log({...report,missing:report.missing.slice(0,6)});
    assert.deepEqual(report.missing,[]);
    store(out+'/first-open.json',report);
    await close();
    assert.deepEqual(errors,[]);
});
