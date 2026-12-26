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

const duo=[{character:'qwen',mode:'cloud',role:'worker'},{character:'kimi',mode:'local',role:'worker'}];
const base=async()=>{
 await load('success');const earlier=view().previousDemoTeam;assert.deepEqual(earlier,duo.slice(1));
 send({type:'campaign',action:'software',id:'prompt'});to(156);
 actOn(2,'start-demo',{team:duo,style:'experience',tier:'standard'});
 assert.deepEqual(view().previousDemoTeam,earlier);console.log('while in progress',view().previousDemoTeam);
 to(163);console.log('finished',view().previousDemoTeam);assert.deepEqual(view().previousDemoTeam,duo);
 actOn(2,'submit-bid',{pricePermille:1100});to(166);actOn(2,'defend-round',{round:1,optionId:'written'});to(184);
 const snapshot=await doc();const row=view().tenders.find(x=>x.tenderId==='city:1:3');
 console.log('open third tender',row.hardLines,row.asset,view().previousDemoTeam);
 assert.deepEqual(view().previousDemoTeam,duo);await load(snapshot);assert.deepEqual(view().previousDemoTeam,duo);
 return snapshot;
};

const draft=()=>page.evaluate(()=>{
 const value=id=>document.querySelector('[data-field="'+id+'"]')?.value??null;
 const option=id=>document.querySelector('[data-field="'+id+'"] [aria-pressed="true"]')?.dataset.option??null;
 return {first:value('first'),second:value('second'),mode:value('mode'),otherMode:value('otherMode'),style:option('style'),tier:option('tier'),
   price:document.querySelector('[data-field=price] input')?.value,asset:document.querySelector('[data-use-kit]')?.getAttribute('aria-pressed')??null};
});
const button='[data-previous-team]';
const apply=async(label,expected,savedDoc)=>{
 const before=await draft();
 await keyOpen(button);await show('[data-team-note]');const result=await draft();const note=await page.locator('[data-team-note]').innerText();
 console.log(label,JSON.stringify({before,result,note}));assert.deepEqual(result,{...before,...expected});
 const size=await page.locator(button).evaluate(e=>[e.getBoundingClientRect().height>=44,e.getBoundingClientRect().width>=44,e.closest('.system-body').scrollWidth===e.closest('.system-body').clientWidth]);
 assert.deepEqual(size,[true,true,true]);assert.equal(await page.evaluate(()=>document.activeElement.hasAttribute('data-previous-team')),true);
 await key('Enter');assert.deepEqual(await draft(),result);await replay(label+' twice, no command',savedDoc);
 return note;
};
const worker=(first,mode,second='',otherMode=null)=>({first,mode,second,otherMode});
await run(async()=>{
 const snap=await base();
 for(const [label,busy,expect] of [['free',[],worker('qwen','cloud','kimi','local')],['skip first',[0],worker('kimi','local')],['skip second',[1],worker('qwen','cloud')],['skip both',[0,1],{}]]){
   await load(snap);if(busy.length){send({type:'accept',job:'184-0'});send({type:'assign',job:'184-0',team:busy.map(i=>({...duo[i],mode:'local'}))})}
   const snapNow=await doc();await start('roster'+busy.join(''),busy.length!==1,false,320,844);await enter();await select(3);
   await field('style','technical');await field('tier','deep');await field('first','bluewhale');await field('mode','local');await field('second','llama');await field('otherMode','cloud');
   const changePrice=page.locator('[data-field=price] input');await changePrice.press('Home');await changePrice.press('ArrowRight');
   const note=await apply(label,expect,snapNow);
   for(const i of busy)assert.ok(note.toLowerCase().includes(duo[i].character));
   if(!busy.length){
     await field('style','local');const blocked=await apply('local only',worker('kimi','local'),snapNow);assert.match(blocked,/Qwen/);
     await page.reload();await enter();await select(3);const now=await draft();console.log('fresh defaults',now);assert.equal(now.price,'1000');assert.equal(now.tier,'standard');assert.equal(now.style,'technical');assert.equal(now.first,'bluewhale');
     await replay('reload no auto-fill',snapNow);
   }
 }
 await load('start');to(128);assert.equal(view().previousDemoTeam,undefined);
 await start('no-roster',false,false,390,844);await enter();await select(1);assert.equal(await page.locator(button).count(),0);await replay('no finished demo, no button',await doc());
 console.log('PASS');
});
