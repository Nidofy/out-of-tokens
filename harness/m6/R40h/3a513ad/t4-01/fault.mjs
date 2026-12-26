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

const loopTrace=async label=>{
 const before=await page.evaluate(()=>document.activeElement.tagName);
 await key('Shift+Tab');
 const after=await page.evaluate(()=>[document.activeElement.tagName,document.activeElement.className,!!document.activeElement.closest('dialog[open]')]);
 console.log('Shift+Tab '+label,{before,after});
};
await run(async()=>{
 await load('start');to(130);const original=await doc();const lead=view().lead;
 for(const english of [true,false]){
  await load(original);
  await fresh('503-chat'+english,[entry('auto',original)],{english,art:false,fault:true});
  await page.setViewportSize({width:320,height:740});
  await key('c');await show('.ui2-secondary-retry');await keyOpen('.ui2-secondary-retry');await show('.ui2-messenger-dialog [data-message]');
  await page.waitForFunction(()=>document.querySelectorAll('[data-message] img').length===0);
  console.log('503 recovered; no artwork',await page.locator('[data-message]').innerText());
  await page.locator('.ui2-messenger-dialog .dialog-head button').focus();await loopTrace('chat from close');
  await ctx.setOffline(true);await keyOpen('[data-lead-answer=inspect]');answer(lead,'inspect');
  await show('[data-act=start-demo]');await replay('opened while offline',await doc());
  await page.locator('dialog[open] .dialog-head button').focus();await loopTrace('city from close');
  await key('Escape');await show('.metro-tasks');await key('Escape');await show('.advance-period:enabled');await focus('closed deep link');
  await ctx.setOffline(false);await page.reload();await enter();assert.equal(await page.locator('[data-message]').count(),0);
  await replay('inspected only once',await doc());
 }
 console.log('PASS');
});
