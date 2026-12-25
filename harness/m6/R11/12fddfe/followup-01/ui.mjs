import {serve,openWindow} from '../../../../phase2/vf5-local.mjs';
import {readdirSync} from 'node:fs';
import assert from 'node:assert/strict';
const dir='apps/web/dist';
const files=Object.fromEntries(readdirSync(dir,{recursive:true}).map(name=>[name.replaceAll('\\','/'),true]));
const host=await serve({test:{dir,files}});
let window;
try{
 window=await openWindow(true);
 const {page}=window;
 page.setDefaultTimeout(5000);
 const errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 for(const [w,h,english] of [[1280,720,true],[1280,720,false],[390,844,true],[390,844,false]]){
  await page.setViewportSize({width:w,height:h});
  const tag=english?'en':'zh';
  const label=(zh,en)=>english?en:zh;
  const url=host.url('test',tag+w);
  await page.addInitScript(({url,english})=>{
   if(!location.href.startsWith(url))return;
   for(const id of ['locale','theme'])localStorage.setItem('oot-display-'+id,english?'1':'0');
   localStorage.setItem('oot-display-motion','1');
  },{url,english});
  await page.goto(url);
  await page.locator('.studio-app').waitFor();
  await page.waitForFunction(en=>document.documentElement.lang===(en?'en':'zh-CN'),english);
  const metrics=async selector=>page.locator(selector).first().evaluate(e=>({width:e.clientWidth,scrollWidth:e.scrollWidth,
   height:e.clientHeight,scrollHeight:e.scrollHeight,top:e.getBoundingClientRect().top,bottom:e.getBoundingClientRect().bottom}));
  const click=async name=>page.getByRole('button',{name,exact:true}).first().click();
  const buttons=()=>page.locator('button:visible').evaluateAll(els=>els.map(e=>e.getAttribute('aria-label')||e.innerText).slice(0,35));
  console.log({w,tag,title:await page.title()});
  if(process.argv.includes('--inspect'))break;
  assert.equal(await page.title(),label('Out of Tokens · 开源万事屋','Out of Tokens · Open Source Studio'));
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  if(await page.locator('.ui2-guide-close').isVisible()){
   const head=await metrics('.ui2-guide-head'), close=await metrics('.ui2-guide-close'), toggle=await metrics('.ui2-guide-head .guide-toggle');
   console.log({head,close,toggle});
   assert.ok(close.top<toggle.bottom && toggle.top<close.bottom);
  }
  await click(label('手账','Journal'));
  await page.locator('.stage-hub-title-row h2').waitFor();
  const title=await metrics('.stage-hub-title-row h2');
  console.log('journal',title);
  assert.ok(title.scrollWidth<=title.width+1);
  await page.keyboard.press('Escape');
  await click(label('委托','Jobs'));
  if(w>600){
   const search=page.locator('.commission-directory input').first();
   await search.waitFor();
   const colors=await search.evaluate(el=>({bg:getComputedStyle(el).backgroundColor,ink:getComputedStyle(el).color,theme:document.documentElement.dataset.theme}));
   console.log(colors);
   assert.equal(colors.theme,english?'dark':'light');
   if(english)assert.ok(Number(colors.bg.match(/\d+/)[0])<120);
  }
  await page.keyboard.press('Escape');
  await click(label('工作室终端','Studio terminal'));
  await click(label('布置办公室','Arrange office'));
  await page.locator('.ui2-office-editor').waitFor();
  if(w>600){
   const drawer=await metrics('.ui2-editor-drawer'), card=await metrics('.ui2-furn-card');
   console.log({drawer,card});
   assert.ok(card.top>=drawer.top-1 && card.bottom<=drawer.bottom+1);
  }
  await page.keyboard.press('Escape');
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  console.log('PASS',w,h,tag);
 }
 assert.deepEqual(errors,[]);
}finally{await window?.close();await host.close()}
