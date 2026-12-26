import {GameSession} from '../../../../../packages/oot-platform/dist/index.js';
import {assert,json,content,restore,ctx,page,click,show,hide,key,act,field,entry,fresh,enter,advance,run,replay,saved} from '../../../../../harness/m6/R15/4d521b0/web-01/surface.mjs';
const root='harness/m6/scenarios/metro/';
const game=new GameSession(content);
const data=name=>json(root+name+'.json');
const send=cmd=>{const out=game.send(cmd);assert.equal(out.error,null,JSON.stringify([cmd,out.error]));};
const to=slot=>{while(game.view.absoluteSlot<slot||game.view.pending)send(game.view.pending?{type:'choose',index:0}:{type:'advance'});};
const doc=async()=>JSON.parse(await game.exportSave());
const view=()=>game.getCityView();
const actOn=(n,action,args={})=>{const row=view().tenders.find(t=>t.tenderId==='city:1:'+n);send({type:'city',action,tenderId:row.tenderId,expectedVersion:row.tenderVersion,...args})};
const load=async name=>await game.importSave(JSON.stringify(typeof name==='string'?data(name):name));
const focus=async name=>console.log(name,await page.evaluate(()=>{const el=document.activeElement;return {kind:el.tagName,outer:el.outerHTML.slice(0,115),weekOpen:document.querySelector('[data-week-report]')?.open,stage:document.querySelector('.metro')?.dataset.stage}}));
const start=async(name,english,art,width=390,height=844)=>{await fresh(name,[entry('auto',await doc())],{english,art});await page.setViewportSize({width,height});};
const keyOpen=async sel=>{await page.locator(sel).first().focus();await key('Enter')};
const select=async n=>click('[data-tender="city:1:'+n+'"]');
const chat=async()=>{await click('.ui2-hud-icon[aria-label*="(C)"]');await show('.ui2-messenger-dialog')};
const answer=(lead,choice)=>send({type:'city',action:'respond-lead',leadId:lead.leadId,expectedVersion:lead.leadVersion,choice});
const team=['qwen','kimi'].map(character=>({character,mode:'local',role:'worker'}));

const focusMatch=async(selector,label)=>{
 await page.waitForFunction(selector=>document.activeElement?.matches(selector),selector,{timeout:2200});
 const actual=await page.evaluate(()=>{
  const a=document.activeElement,d=a.closest('dialog[open]');const r=a.getBoundingClientRect();
  return {inside:!!d,shown:r.width>0&&r.height>0&&r.bottom>0&&r.top<innerHeight,tag:a.tagName,label:a.ariaLabel||a.textContent.slice(0,30),matches:a.className};
 });
 console.log(label,actual);assert.ok(actual.inside&&actual.shown,label);
};
const cycle=async label=>{
 await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
 const surface=page.locator('dialog[open]').last();
 const list=surface.locator('button:enabled:visible,select:enabled:visible,input:enabled:visible,summary:visible,a[href]:visible,[tabindex="0"]:visible');
 const count=await list.count();assert.ok(count>=2,'At least two Tab stops '+label);const first=list.first(),last=list.last();
 console.log(label+' loop '+count,'first/last',await first.evaluate(e=>e.outerHTML.slice(0,90)),await last.evaluate(e=>e.outerHTML.slice(0,90)));
 for(const [from,k,to] of [[first,'Shift+Tab',last],[last,'Tab',first]]){
  await from.focus();await key(k);
  const result=await to.evaluate(e=>({matching:document.activeElement===e,inDialog:!!document.activeElement.closest('dialog[open]'),actual:document.activeElement.outerHTML.slice(0,100)}));
  console.log(label,k,result);assert.ok(result.matching&&result.inDialog,label+' '+k);
 }
};
await run(async()=>{
 await load('start');to(130);const original=await doc();
 for(const [en,fault] of [[false,false],[true,false],[false,true],[true,true]]){
  const label=(en?'en':'zh')+(fault?'-503':'-normal');
  await load(original);const lead=view().lead;
  await fresh(label,[entry('auto',original)],{english:en,art:!en,fault});
  await page.setViewportSize({width:en?320:1280,height:en?844:720});
  await key('c');
  if(fault){
   await show('.ui2-secondary-retry:enabled');await cycle(label+' loading');
   await keyOpen('.ui2-secondary-retry');
  }
  await show('.ui2-messenger-dialog [data-message]');await cycle(label+' messenger');
  await keyOpen('[data-lead-answer=keep]');answer(lead,'keep');await show('[data-kept=true]');await replay(label+' keep',await doc());
  await focusMatch('[data-lead-answer=inspect]',label+' after keep');
  await key('Enter');await show('[data-act=start-demo]');await key('Escape');await show('.metro-tasks');
  await focusMatch('[data-lead-answer=inspect]',label+' after Escape from chat deep link');
  await cycle(label+' directory');await key('Escape');await show('.advance-period:enabled');
  await page.waitForFunction(()=>document.activeElement.matches('.ui2-hud-icon[aria-label*="(C)"]'));
  await replay(label+' deep link and close',await doc());
 }
 console.log('PASS');
});
