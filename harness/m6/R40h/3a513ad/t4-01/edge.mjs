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

const kit='storyboard-kit';
const weekly=async()=>keyOpen('[data-week-report] summary');
const balance=async(n,label)=>{
 const info=await page.locator('[data-kit=storyboard-kit]').innerText();
 console.log(label,info.replaceAll('\n',' ')); assert.match(info,new RegExp('Left '+n+'|余 '+n));assert.equal(view().assets[0].remaining,n);
};
const noOverflow=async sel=>{const dims=await page.locator(sel).first().evaluate(el=>[el.scrollWidth-el.clientWidth,el.closest('.system-body').scrollWidth-el.closest('.system-body').clientWidth]);assert.deepEqual(dims,[0,0],sel);};
await run(async()=>{
 await load('success');
 send({type:'campaign',action:'software',id:'prompt'});to(156);
 actOn(2,'start-demo',{team:team.slice(0,1),style:'experience',tier:'standard'});to(163);actOn(2,'submit-bid',{pricePermille:1100});to(166);
 actOn(2,'defend-round',{round:1,optionId:'written'});await start('source',true,false,320);await enter();await weekly();
 await balance(2,'Before selection');await noOverflow('[data-week-report]');
 await keyOpen('[data-kit-source="city:1:2"]');await show('[data-result=not-selected]');await key('Escape');await show('.metro-tasks');await focus('back from source');await replay('source unchanged',await doc());
 to(184);const base=await doc();
 await start('preview',false,false,390);await enter();await select(3);
 await field('style','experience');await field('first','qwen');await field('mode','local');await field('tier','deep');await click('[data-use-kit]');await show('[data-saved-wp]');await noOverflow('[data-prep-kit]');
 await replay('preview unchanged',base);
 await page.reload();await enter();await weekly();await balance(2,'Preview restored');await replay('draft no debit',base);
 actOn(3,'start-demo',{team:team.slice(0,1),style:'experience',tier:'deep'});to(191);actOn(3,'submit-bid',{pricePermille:900});to(196);
 await start('scope-decline',true,false,320);await enter();await select(3);await field('speaker','qwen');await noOverflow('[data-scope-kit]');await noOverflow('.metro');
 for(const [i,optionId] of ['reuse-scope','show-proof','trade-buffer'].entries()){
  await click('[data-answer='+optionId+']');actOn(3,'defend-round',{round:i+1,optionId,speakerId:'qwen'});
 }
 await show('[data-result=selected]');await noOverflow('.metro-contract');await replay('pre-decline offer',await doc());
 await keyOpen('[data-request=decline-contract]');await show('[data-confirm=decline-contract]');await key('Escape');await show('[data-request=decline-contract]');await focus('cancel decline');await replay('cancel decline unchanged',await doc());
 await keyOpen('[data-request=decline-contract]');await keyOpen('[data-confirm=decline-contract]');actOn(3,'decline-contract');
 await replay('decline unchanged balance',await doc());await page.reload();await enter();await weekly();await balance(2,'Decline restored');await noOverflow('[data-week-report]');await replay('decline reload',await doc());console.log('PASS');
});
