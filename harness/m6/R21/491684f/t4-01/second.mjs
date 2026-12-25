import {assert,json,page,click,show,hide,key,act,field,entry,fresh,enter,advance,run,replay,saved} from '../../../../../harness/m6/R15/4d521b0/web-01/surface.mjs';
const doc=json('harness/m6/scenarios/metro/success.json');
await run(async()=>{
 await fresh('second',[entry('auto',doc)],{art:true});await enter();await advance(5);await show('[data-tender="city:1:2"]');
 await click('[data-tender="city:1:2"]'); console.log('tea',await page.locator('.metro-brief').innerText());await click('.metro-language');console.log('en tea',await page.locator('.metro-brief').innerText());await replay('tea');
 await fresh('legacy2',[entry('auto',doc)],{art:true,english:true});await page.evaluate(()=>localStorage.setItem('oot-story-legacy','1'));await page.reload();await show('.advance-period:enabled');await key('m');await show('.map-dialog .world-map');
 console.log('legacy',await page.locator('.map-dialog').innerText(),await page.locator('[data-metro-sign]').count());await click('[data-open-city]');await show('.metro');await replay('legacy ok',doc);
 await fresh('failed-art',[entry('auto',doc)],{art:false,english:false});await key('m');await show('.ui2-map-pin');console.log('failed BG',await page.locator('.ui2-town-map-bg').evaluate(async im=>{await im.decode().catch(()=>{});return im.naturalWidth}),await page.locator('[data-metro-sign]').count());
 await click('[data-open-city]');await show('.metro');await click('.metro-language');await show('[data-org=book-house]');await replay('404 ok',doc);
});
