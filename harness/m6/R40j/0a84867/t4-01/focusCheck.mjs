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

const liveFocus=async(label,selector)=>{
 await page.waitForFunction(selector=>document.activeElement.matches(selector),selector,{timeout:2800});
 const result=await page.evaluate(()=>{const e=document.activeElement,d=e.closest('dialog[open]'),b=e.getBoundingClientRect();
   return {inDialog:!!d,visible:b.height>0&&b.width>0&&b.bottom>0&&b.top<innerHeight,
     centerHit:e.contains(document.elementFromPoint(b.left+b.width/2,b.top+b.height/2)),tag:e.tagName,
     label:e.ariaLabel||e.textContent.slice(0,42),reportOpen:document.querySelector('[data-week-report]')?.open};});
 console.log(label,selector,result);assert.ok(result.inDialog&&result.visible&&result.centerHit,label);
};
const fromWeek=async (label,sel,usingEsc)=>{
 await keyOpen(sel);await show('[data-result=not-selected]');
 if(usingEsc)await key('Escape');else await keyOpen('[data-act=directory]');
 await show('.metro-tasks');await liveFocus(label,'[data-week-report][open] '+sel);
};
await run(async()=>{
 await load('success');send({type:'campaign',action:'software',id:'prompt'});to(156);
 actOn(2,'start-demo',{team:team.slice(0,1),style:'experience',tier:'standard'});to(163);actOn(2,'submit-bid',{pricePermille:1100});to(166);
 actOn(2,'defend-round',{round:1,optionId:'written'});to(168);const week=await doc();
 for(const en of [true,false]){
   const label=en?'en':'zh';await start('digest-'+label,en,!en,en?320:844,en?844:390);
   await enter();await keyOpen('[data-week-report] summary');
   const highlight='[data-highlight="city:1:2"]',source='[data-kit-source="city:1:2"]';
   await fromWeek(label+' highlight Escape',highlight,true);await fromWeek(label+' source directory',source,false);
   await replay(label+' same tender',week);await page.reload();await enter();await keyOpen('[data-week-report] summary');
   await fromWeek(label+' source Escape after reload',source,true);await fromWeek(label+' highlight directory after reload',highlight,false);
   await replay(label+' same tender reload',week);
 }
 await load('start');to(130);const orig=await doc();
 for(const where of ['city','chat'])for(const type of ['keep','rest']){
   const label=where+'-'+type;await load(orig);const lead=view().lead;await start(label,where==='city',false,320,844);
   await (where==='city'?enter():chat());
   await keyOpen('[data-lead-answer='+type+']');answer(lead,type);
   const target=type==='keep'?'[data-lead-answer=inspect]':'[data-lead-skipped]';
   await liveFocus(label+' action',target);await replay(label,await doc());await liveFocus(label+' saved',target);
   await page.reload();await enter();
   if(type==='keep'){
     assert.equal(await page.locator('[data-lead-answer]').count(),1);
     await keyOpen(target);await show('[data-act=start-demo]');await key('Escape');await liveFocus(label+' Escape after reload',target);
     await key('Enter');await show('[data-act=start-demo]');await keyOpen('[data-act=directory]');await liveFocus(label+' directory after reload',target);
   }else{
     assert.equal(await page.locator('[data-message]').count(),0);
     assert.equal(await page.locator('[data-lead-skipped]').count(),0);
   }
   await replay(label+' reload',await doc());
 }
 console.log('PASS');
});
