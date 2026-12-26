import {assert,json,page,click,show,hide,key,entry,fresh,run,storage} from '../../R15/4d521b0/web-01/surface.mjs';
import {checkFocus} from '../../qualification/focus.mjs';
const start=json('harness/m6/scenarios/metro/start.json');
const faults=[];
const test=async(selector,label)=>{
    try{await checkFocus(page,selector,label)}
    catch(error){faults.push(String(error));await page.bringToFront()}
};
await run(async()=>{
    for(const english of [false,true]){
        const label=english?'en':'zh';
        await fresh('keyboard-'+label,[entry('auto',start)],{english,fault:true,art:false});
        if(english)await page.setViewportSize({width:390,height:844});
        const old=await storage();
        await key('m');await show('.map-dialog .ui2-secondary-retry:enabled');
        await test('.map-dialog',label+' map fallback');
        await click('.map-dialog [data-open-city]');
        await hide('.map-dialog');await show('dialog .ui2-secondary-retry:enabled');
        await test('dialog[open]:has(.ui2-secondary-retry)',label+' city fallback');
        await click('.ui2-secondary-retry');await show('.metro');
        await test('.metro-dialog',label+' directory');
        await click('[data-show-campus]');await show('.map-dialog [data-open-city]');
        await test('.map-dialog',label+' campus');
        await key('Escape');await hide('.map-dialog');
        await click('.ui2-hud-save-pill');await show('.save-groups');
        await test('.saves-dialog',label+' saves');
        await key('Escape');await hide('.saves-dialog');
        assert.deepEqual((await storage()).auto.text,old.auto.text);
    }
    assert.deepEqual(faults,[]);
});
