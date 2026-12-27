import assert from 'node:assert/strict';
import {browserLab,tab,row,chapter,slots,c,manifest,out,store,screenshot,assertLayout,textButtons} from './lab.mjs';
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
    await page.locator('.ui2-stage-art img[src$="base/qwen.webp"]').waitFor();
    report.reconnected=await art.getAttribute('src');
    assert(await cached(base));
    assert.deepEqual(errors,[]);console.log(report);
 }catch(e){console.log(errors,(await textButtons(page)).slice(-10));await screenshot(page,'outfits-debug');throw e;}
 finally{lab.host.setOnline(true);store(out+'/outfits.json',report);await v.close();}
});

import {hash,restore} from '../../packages/oot-persistence/dist/index.js';
await browserLab(async lab=>{
 const s=chapter(710011,2);
 const next=()=>{s.send({type:'advance'});if(s.state.pending)s.send({type:'choose',index:0});};
 next();
 for(const id of ['kimi','qwen','claude'])s.send({type:'campaign',action:'study',id});
 next();
 const v=await tab(lab,{width:390,height:844,rows:[row('auto',s.snapshot())]});
 const {page,ctx,errors}=v;
 const key=manifest.key;
 const base='art/portraits/base/qwen.webp',flag='art/portraits/flagship/qwen.webp';
 const report={key,errors,rpBefore:s.state.campaign.research,pre:hash(s.state)};
 const open=async()=>{
    await page.keyboard.press('1');
    await page.locator('.poster-card').filter({hasText:'Qwen'}).first().click();
    await page.getByText('模型与算力',{exact:true}).first().click();
 };
 try{
    await page.locator('.advance-period:enabled').waitFor();
    await page.waitForFunction(async({key,file})=>!!await(await caches.open(key)).match(new URL(file,location.href).href),{key,file:base});
    assert(!await page.evaluate(async({key,file})=>!!await(await caches.open(key)).match(new URL(file,location.href).href),{key,file:flag}));
    await ctx.setOffline(true);lab.host.setOnline(false);await open();
    await page.locator('.ui2-version-tabs button').nth(1).click();
    await page.locator('.m7-art-note').waitFor({state:'attached'});
    const act=page.locator('.ui2-version-footer button.primary');
    assert.match(await act.innerText(),/研发/);assert(await act.isEnabled());
    await act.click();s.send({type:'campaign',action:'unlock',id:'qwen.qwq'});
    await act.filter({hasText:'切换至此版本'}).click();
    s.send({type:'campaign',action:'switch',id:'qwen',target:'qwen.qwq'});
    await act.filter({hasText:'已是当前启用版本'}).waitFor();
    for(let i=0;i<30;i++){
      const r=restore(c,(await slots(page)).auto.text);
      report.post=hash(r.state);
      if(report.post===hash(s.state))break;
      await page.waitForTimeout(100);
    }
    assert.equal(report.post,hash(s.state));
    await page.reload();await page.locator('.advance-period:enabled').waitFor();await open();
    await page.locator('.ui2-stage-art img[src$="base/qwen.webp"]').waitFor();
    await page.locator('.m7-art-note').waitFor({state:'attached'});
    report.offlineVersion=await page.locator('.ui2-version-tabs [aria-selected=true]').innerText();
    report.remainingRP=s.state.campaign.research;
    assert.match(report.offlineVersion,/QwQ/);assert.equal(report.remainingRP,report.rpBefore-10);
    await act.scrollIntoViewIfNeeded();await screenshot(page,'research-offline');
    await assertLayout(page);
    lab.host.setOnline(true);await ctx.setOffline(false);
    await page.locator('.ui2-stage-art img[src$="flagship/qwen.webp"]').waitFor();
    await page.locator('.m7-art-note').waitFor({state:'detached'});
    report.onlineVersion=await page.locator('.ui2-version-tabs [aria-selected=true]').innerText();
    assert.equal(report.onlineVersion,report.offlineVersion);
    assert.deepEqual(errors,[]);console.log(report);
 }catch(e){console.log(errors,(await textButtons(page)).slice(-14));await screenshot(page,'research-debug');throw e;}
 finally{lab.host.setOnline(true);store(out+'/research.json',report);await v.close();}
});
