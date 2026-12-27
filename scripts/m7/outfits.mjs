import assert from 'node:assert/strict';
import {browserLab,tab,row,chapter,manifest,out,store,screenshot,assertLayout,textButtons} from './lab.mjs';
const g=chapter(710011,2);
g.send({type:'advance'});
 if(g.state.pending)g.send({type:'choose',index:0});
for(const id of ['kimi','qwen','claude'])g.send({type:'campaign',action:'study',id});
g.send({type:'campaign',action:'unlock',id:'qwen.qwq'});
 g.send({type:'advance'});
 if(g.state.pending)g.send({type:'choose',index:0});
g.send({type:'campaign',action:'switch',id:'qwen',target:'qwen.qwq'});

await browserLab(async lab=>{
 const v=await tab(lab,{width:390,height:844,rows:[row('auto',g.snapshot())]});
 const {page,ctx,errors}=v;
 const key=manifest.key;
 const base='art/portraits/base/qwen.webp',flag='art/portraits/flagship/qwen.webp';
 const cached=file=>page.evaluate(async({file,key})=>!!await (await caches.open(key)).match(new URL(file,location.href).href),{file,key});
 const report={key,errors};
 try{
    await page.locator('.advance-period:enabled').waitFor();
    await page.waitForFunction(async({key,file})=>!!(await (await caches.open(key)).match(new URL(file,location.href).href)),{key,file:flag});
    report.flagship=await cached(flag);report.base=await cached(base);
    assert.equal(report.base,false);
    await ctx.setOffline(true);lab.host.setOnline(false);
    await page.keyboard.press('1');
    await page.locator('.poster-card').filter({hasText:'Qwen'}).first().click();
    const art=page.locator('.ui2-stage-art img').first();
    await art.waitFor();assert((await art.getAttribute('src')).endsWith(flag));
    await page.getByText('标准形态',{exact:true}).first().click();
    await page.locator('.m7-art-note').first().waitFor({state:'attached'});
    report.offline=await art.getAttribute('src');
    assert(report.offline.endsWith(flag));assert.equal(await cached(base),false);
    await screenshot(page,'flagship-offline');
    await assertLayout(page);
    lab.host.setOnline(true);await ctx.setOffline(false);
    await page.getByText('标准形态',{exact:true}).first().click();
    await page.locator('.ui2-stage-art img[src$="base/qwen.webp"]').waitFor();
    report.reconnected=await art.getAttribute('src');
    assert(await cached(base));
    assert.deepEqual(errors,[]);console.log(report);
 }catch(e){console.log(errors,(await textButtons(page)).slice(-10));await screenshot(page,'outfits-debug');throw e;}
 finally{lab.host.setOnline(true);store(out+'/outfits.json',report);await v.close();}
});
