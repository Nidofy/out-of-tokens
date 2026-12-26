import {assert,json,host,mid,ctx,page,click,show,hide,key,act,field,shot,entry,fresh,enter,advance,run,replay,saved} from '../../R15/4d521b0/web-01/surface.mjs';
const start=json('harness/m6/scenarios/metro/start.json');

const openTender=async(expanded=false)=>{
 await enter();
 const orgs=await page.locator('[data-org]').evaluateAll(a=>a.map(e=>e.dataset.org));
 assert.deepEqual([...orgs].sort(),['book-house','tea-chain','boutique','budget',...expanded?['commons','launch','infra','museum','collective','wrapper']:[]].sort());
 await shot('directory');
 await click('[data-tender="city:1:1"]');
};
const work=async()=>{
 await act('assign');
 await show('.commission-log');
 await click('button.stage-hub-advance');
 for(const actor of ['Kimi','Qwen']){
  await page.selectOption('select[aria-label^="'+actor+' "]:has(option[value="worker"])','worker');
  const mode=page.locator('select[aria-label^="'+actor+' "]:has(option[value="local"])');
  assert.equal(await mode.inputValue(),'local');
 }
 await click('.commission-detail button.primary:visible');
 await show('[data-modal=closed]');
 await click('.advance-period');
 await click('.ui2-choice-card');
 for(let i=0;i<7;i++)await click('.advance-period');
 await key('2');await click('.commission-card');
 await click('.commission-detail button.primary:visible');await show('.ui2-delivery-dialog');
 await click('.ui2-delivery-dialog .dialog-head button');
 await show('[data-modal=closed]');
 await click('.studio-dock button:nth-child(2)');await show('[data-modal=open]');
 await click('.commission-directory [data-open-city]');await click('[data-tender="city:1:1"]');
 await show('[data-result=fulfilled]');await shot('receipt');
};
const play=async(name,{english=false,sw=false}={})=>{
 const expected=json('harness/m6/scenarios/metro/'+name+'.json');
 const url=await fresh(name,[entry('auto',start)],{english,art:!english,sw});
 if(sw){
  await page.evaluate(async()=>{await navigator.serviceWorker.ready});
  await page.waitForFunction(()=>navigator.serviceWorker.controller!==null);
  await ctx.setOffline(true);host.stopServing(true);
  await page.reload();
  console.log('SW controlled reload, host 503, browser offline');
 }
 try{
  await openTender();
  await advance(2);await field('scout','qwen');await act('scout');await advance(1);await show('[data-report]');
  await field('first',name==='failure'?'qwen':'kimi');
  await act('start-demo');await advance(5);await act('submit-bid');await advance(6);
  await field('speaker','qwen');await shot('hearing');
  await click('[data-answer="accept-scope"]');await show('[data-answer=show-proof]');await click('[data-answer=written]');
  if(name==='failure')await show('[data-result=not-selected]');
  else{
   await show('[data-result=selected]');
   assert.match(await page.locator('[data-result]').innerText(),/¥0/);
   await shot('sign');
   if(name==='decline'){
    await click('.metro-contract button:not(.primary)');
    await click('[data-cancel]');await show('[data-request=decline-contract]:focus');
    await click('.metro-contract button:not(.primary)');
    await click('[data-confirm=decline-contract]');await show('[data-result=declined]');
   }else{
    await page.locator('[data-act=confirm-contract]').dblclick();
    await show('[data-result=signed]');
    assert.match(await page.locator('[data-result]').innerText(),/498\.00/);
    await work();
   }
  }
  await replay(name,expected);
  assert.ok(url.startsWith('http://127.0.0.1:'));
 }finally{if(sw){host.stopServing(false);await ctx.setOffline(false)}}
};

const natural=async()=>{
 const initial=mid();
 await fresh('chapter2',[entry('auto',initial)],{english:true,art:false,fault:true});
 await key('m');await show('.ui2-secondary-retry');await click('.ui2-secondary-retry');
 await hide('.ui2-secondary-retry');await click('.map-dialog [data-open-city]');
 await click('[data-tender]');await advance(2);await field('first','qwen');
 await field('mode','cloud');assert.ok(await page.locator('[data-act=start-demo]').isDisabled());
 await field('mode','local');await field('second','llama');
 await field('second','');await act('start-demo');await advance(1);
 await show('[data-act=submit-bid]');await act('submit-bid');await advance(11);
 await click('[data-answer=written]');
 await show('[data-result]');
 console.log('503 retry, no art, no scout, written reply',await page.locator('[data-result]').getAttribute('data-result'));
 const doc=await replay('chapter 2 written');
 console.log('natural suffix',JSON.stringify(doc.commands.slice(initial.commands.length)));
 assert.equal(doc.commands.slice(initial.commands.length).filter(c=>c.action==='scout').length,0);
 await page.reload();await openTender(true);await show('[data-result]');
 assert.deepEqual((await saved()).commands,doc.commands);
};
await run(async()=>{
 await play('success',{sw:true});
 await play('failure',{english:true});
 await play('decline');
 await natural();
});
