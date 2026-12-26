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

const count=sel=>page.locator(sel).count();
const launch=async unlocked=>{
 await load('success');const job='148-4';
 send({type:'accept',job});send({type:'assign',job,team});to(154);send({type:'deliver',job});to(156);
 if(unlocked)send({type:'campaign',action:'duo',id:'qwen-kimi'});
 to(184);actOn(3,'start-demo',{team,style:'experience',tier:'deep'});to(191);actOn(3,'submit-bid',{pricePermille:900});to(196);
};
const proof=async(label,eligible,spoke)=>{
 const n=await count('[data-duo-delta]'),m=await count('[data-partner-spoke]');
 console.log(label,{n,m,faces:await count('.metro-face')});
 assert.equal(n>0,eligible);assert.equal(m,Number(spoke));
};
await run(async()=>{
 for(const unlocked of [false,true]){
  await launch(unlocked);
  const row=view().tenders.find(t=>t.tenderId==='city:1:3');
  console.log('partners',row.partners??null);
  assert.equal(!!row.partners,unlocked);
  await start('duo'+unlocked,true,false,320);await enter();await select(3);await show('[data-prompt=scope-launch]');
  await field('speaker','qwen');await proof('speaker only',false,false);
  await field('lead','kimi');await proof('paired',unlocked,false);
  await replay('preview unchanged',await doc());
  if(unlocked){
   const alt=await page.locator('[data-field=lead]').first().evaluate(el=>Array.from(el.querySelectorAll('option,[data-option]'),e=>e.value||e.dataset.option).filter(x=>x&&x!=='qwen'&&x!=='kimi')[0]); console.log('alternate lead',alt);
   if(alt){await field('lead',alt);await proof('different lead',false,false);await field('lead','kimi');await proof('pair reselected',true,false)}
  }
  await click('[data-answer=accept-scope]');actOn(3,'defend-round',{round:1,optionId:'accept-scope',speakerId:'qwen',leadId:'kimi'});
  await proof('second round',false,unlocked);await replay('one round',await doc());await page.reload();await enter();await select(3);
  await proof('after reload',false,unlocked);await replay('after reload',await doc());
  if(unlocked){
    const line=await page.locator('[data-partner-spoke]').innerText();console.log(line);
    assert.match(line,/Kimi.*Round 1.*D \+1/);
    await page.waitForFunction(()=>document.querySelectorAll('[data-partner-spoke] img').length===0);
    assert.deepEqual(await page.locator('[data-partner-spoke]').evaluate(el=>[el.scrollWidth-el.clientWidth,el.closest('.system-body').scrollWidth-el.closest('.system-body').clientWidth]),[0,0]);
    for(const [i,optionId] of ['show-proof','trade-buffer'].entries()){
      await click('[data-answer='+optionId+']');actOn(3,'defend-round',{round:i+2,optionId,speakerId:'qwen',leadId:'kimi'});
    }
    await proof('offer',false,true);await show('[data-result=selected]');await replay('offer',await doc());
  }
 }
 console.log('PASS');
});
