import {assert,json,page,click,show,hide,key,act,field,entry,fresh,enter,advance,run,replay,saved} from '../../../../../harness/m6/R15/4d521b0/web-01/surface.mjs';
const doc=json('harness/m6/scenarios/metro/success.json');
await run(async()=>{
 for(const en of [false,true]){
  await fresh('map-'+en,[entry('auto',doc)],{art:true,english:en});await key('m');await show('.ui2-map-pin');
  for(const [width,height] of [[390,844],[619,800],[620,800],[844,390],[1280,720],[1920,1080]]){
   await page.setViewportSize({width,height});
   const result=await page.locator('.ui2-town-map-stage').evaluate(async el=>{
    const img=el.querySelector('.ui2-town-map-bg');await img.decode();await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(r))));
    const sign=el.querySelector('[data-metro-sign]');sign?.focus();
    const b=sign?.getBoundingClientRect(),bg=img.getBoundingClientRect(),scale=Math.max(bg.width/img.naturalWidth,bg.height/img.naturalHeight);
    const anchorX=bg.x+bg.width/2-.33*img.naturalWidth*scale,anchorY=bg.y+bg.height/2-.24*img.naturalHeight*scale;
    const pins=[...el.querySelectorAll('.ui2-map-pin,.map-people img')].map(e=>e.getBoundingClientRect());
    return sign&&[b.width,b.height,Math.abs(anchorX-(b.left+b.width/2))<1,Math.abs(anchorY-(b.top+b.height/2))<1,pins.every(p=>b.right+4<p.left||p.right+4<b.left||b.bottom+4<p.top||p.bottom+4<b.top),sign.contains(document.elementFromPoint(b.x+b.width/2,b.y+b.height/2))];
   });
   console.log(en,width,height,result);if(width<620||height<500)assert.equal(result,null);else assert.deepEqual(result,[108,46,true,true,true,true]);
  }
  await key('Enter');await show('.metro');
  const before=await page.locator('[data-org]').evaluateAll(a=>a.map(e=>e.dataset.org));
  await click('[data-org=infra] summary');await click('[data-directory-mode=list]');
  assert.ok(await page.locator('[data-org=infra][open]').count());assert.deepEqual(await page.locator('[data-org]').evaluateAll(a=>a.map(e=>e.dataset.org)),before);
  await click('[data-show-campus]');await show('.map-dialog');await key('Escape');await hide('.map-dialog');await replay('map no state change',doc);
 }
});
