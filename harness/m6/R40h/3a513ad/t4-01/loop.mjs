import {GameSession} from '../../../../../packages/oot-platform/dist/index.js';
import {assert,json,content,restore,page,click,show,hide,key,act,field,entry,fresh,enter,advance,run,replay,saved} from '../../../../../harness/m6/R15/4d521b0/web-01/surface.mjs';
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

const cycle=async label=>{
 const dialog=page.locator('dialog[open]').last();
 const handles=dialog.locator('button:enabled:visible,select:enabled:visible,input:enabled:visible,summary:visible,a[href]:visible,[tabindex="0"]:visible');
 const first=handles.first(),last=handles.last();
 for(const [target,k] of [[first,'Shift+Tab'],[last,'Tab']]){
   await target.focus();const before=await target.evaluate(e=>e.ariaLabel||e.textContent.slice(0,28));
   await key(k);const after=await page.evaluate(()=>{const el=document.activeElement;return [!!el.closest('dialog[open]'),el.tagName,el.ariaLabel||el.textContent.slice(0,28)]});
   console.log(label,k,{before,after});
 }
};
await run(async()=>{
 await load('start');to(130);const original=await doc();
 for(const english of [false,true]){
   await fresh('loop'+english,[entry('auto',original)],{english,art:!english,fault:english});
   await page.setViewportSize({width:english?320:1280,height:720});
   await key('c');
   if(english){await show('.ui2-secondary-retry');await cycle('loading');await keyOpen('.ui2-secondary-retry')}
   await show('.ui2-messenger-dialog [data-message]');await cycle(english?'chat-en':'chat-zh');await keyOpen('.ui2-messenger-dialog .dialog-head button');
   await enter();await cycle(english?'city-en':'city-zh');
   await replay('no change',original);
 }
});
