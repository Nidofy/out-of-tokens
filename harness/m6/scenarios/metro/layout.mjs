import {assert,json,page,click,show,hide,key,act,field,shot,entry,fresh,enter,advance,run,replay} from '../../R15/4d521b0/web-01/surface.mjs';
const start=json('harness/m6/scenarios/metro/start.json');
const sizes=[[390,844],[560,800],[619,800],[620,800],[680,900],[844,390],[1280,720],[1920,1080],[2560,1080]];
const matrix=async(label,compact=false)=>{
 for(const [width,height] of sizes){
  await page.setViewportSize({width,height});
  const info=await page.locator('.metro-dialog').evaluate(async box=>{
   await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
   const body=box.querySelector('.system-body'),rect=body.getBoundingClientRect();
   // Check visible plain text on solid surfaces. Report gradients separately.
   function rgb(s){const m=s.match(/[0-9.]+/g);return m?m.map(Number):[]}
   function luma(c){return c.slice(0,3).reduce((v,x,i)=>v+[.2126,.7152,.0722][i]*(x<=10?x/3294.6:((x/255+.055)/1.055)**2.4),0)}
   let checked=0,excluded=0,min=22,low=[];
   for(const el of box.querySelectorAll('*')){
    if(!el.getClientRects().length||el.closest('option,button:disabled,select:disabled')||!Array.from(el.childNodes).some(n=>n.nodeType===3&&n.textContent.trim()))continue;
    const fg=rgb(getComputedStyle(el).color);
    let bg;
    for(let node=el;node;node=node.parentElement){
     const s=getComputedStyle(node),c=rgb(s.backgroundColor);
     if(s.backgroundImage!=='none'||s.opacity!=='1'||c.length===4&&c[3]!==0)break;
     if(c.length===3){bg=c;break}
    }
    if(!bg||fg.length!==3){excluded++;continue}
    const a=luma(fg)+.05,b=luma(bg)+.05,ratio=Math.max(a,b)/Math.min(a,b);
    if(ratio<4.5)low.push([el.textContent.slice(0,10),ratio]);
    checked++;min=Math.min(min,ratio);
   }
   const controls=Array.from(box.querySelectorAll('button,select,input,summary')).filter(el=>el.getClientRects().length);
   const invalid=[],miss=[];
   for(const el of controls){
    const r=el.getBoundingClientRect();
    if(r.width<43.99||r.height<43.99||r.left<rect.left||r.right>rect.right+1)invalid.push([el.tagName,el.innerText.slice(0,12),r.width,r.height,r.left,r.right]);
    if(el.disabled||el.closest('.dialog-head'))continue;
    el.scrollIntoView({block:'center',behavior:'instant'});
    const b=el.getBoundingClientRect();
    if(!el.contains(document.elementFromPoint(b.left+b.width/2,b.top+b.height/2)))miss.push([el.outerHTML.slice(0,135),b.toJSON(),document.elementFromPoint(b.left+b.width/2,b.top+b.height/2)?.outerHTML.slice(0,90)]);
   }
   body.scrollTop=0;
   return {stage:box.querySelector('.metro').dataset.stage,theme:document.documentElement.dataset.theme,
     overflow:body.scrollWidth-body.clientWidth,count:controls.length,checked,excluded,min:+min.toFixed(2),low,invalid,miss};
  });
  console.log(label,width,height,JSON.stringify(info));
  assert.equal(info.overflow,0);assert.deepEqual(info.low,[]);assert.deepEqual(info.invalid,[]);assert.deepEqual(info.miss,[]);
  if((width===390||width===1280)&&!compact)await shot(label+width);
 }
 await page.setViewportSize({width:compact?1280:390,height:compact?720:844});
};
const route=async english=>{
 const tag=english?'en':'zh';
 await fresh(tag,[entry('auto',start)],{english,art:!english});
 await page.addStyleTag({content:'*{backdrop-filter:none!important}'});
 await enter();
 await matrix(tag+'-directory');
 for(const el of await page.locator('.metro-orgs summary').all())await el.click();
 await matrix(tag+'-expanded');
 for(const el of await page.locator('.metro-orgs summary').all())await el.click();
 const close=page.locator('.metro-dialog>.dialog-head button');
 await close.focus();await key('Shift+Tab');assert.ok(await page.locator('.metro-orgs details:last-of-type summary:focus').count());
 await key('Tab');assert.ok(await close.evaluate(el=>el===document.activeElement));
 await page.locator('.metro-tasks [data-tender]').first().focus();await key('Enter');
 await field('first','kimi');await field('second','qwen');await click('.metro-language');
 await key('Escape');await show('.metro-tasks [data-tender]:focus');await key('Enter');
 assert.equal(await page.inputValue('[data-field=first]'),'kimi');
 await click('.metro-language');await matrix(tag+'-prepare');
 await field('second','');await advance(2);await field('scout','qwen');await act('scout');await advance(1);
 await act('start-demo');await advance(5);await matrix(tag+'-bid',true);await act('submit-bid');
 await advance(6);await field('speaker','qwen');await matrix(tag+'-hearing');
 await click('[data-answer=accept-scope]');await matrix(tag+'-proof');await click('[data-answer=written]');await matrix(tag+'-offer');
 await act('confirm-contract');await matrix(tag+'-signed');
 await act('directory');await key('Escape');await show('[data-confirm=close]');
 await key('Escape');await hide('[data-confirm=close]');await key('Escape');
 await click('[data-confirm=close]');await hide('.metro-dialog');
 const doc=await replay(tag+' keyboard');
 assert.equal(doc.commands.length,20);
 console.log('Tab/Shift-Tab, Enter, Escape, restore, resize, language, single signature',tag);
};
await run(async()=>{await route(false);await route(true)});
