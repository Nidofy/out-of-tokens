import {GameSession} from '../../../../../packages/oot-platform/dist/index.js';
import {assert,json,content,restore,page,click,show,hide,key,act,field,entry,fresh,enter,advance,run,replay,saved} from '../../../../../harness/m6/R15/4d521b0/web-01/surface.mjs';
const root='harness/m6/scenarios/metro/';
const session=new GameSession(content);
await session.importSave(JSON.stringify(json(root+'success.json')));
const send=cmd=>{const out=session.send(cmd);assert.equal(out.error,null,JSON.stringify([cmd,out.error]));};
const to=slot=>{while(session.getCityView().slot<slot||session.view.pending)send(session.view.pending?{type:'choose',index:0}:{type:'advance'});};
const tender=()=>session.getCityView().tenders.find(x=>x.templateId==='launch-brief');
const doCity=(action,args={})=>{const row=tender();send({type:'city',action,tenderId:row.tenderId,expectedVersion:row.tenderVersion,...args});};
const doc=async()=>JSON.parse(await session.exportSave());
const team=ids=>ids.map(character=>({character,mode:'local',role:'worker'}));
const answer=(round,optionId,speakerId='qwen',leadId)=>doCity('defend-round',{round,optionId,...(speakerId?{speakerId}:{}),...(leadId?{leadId}:{})});
to(184);
const start=await doc(), id=tender().tenderId, jid='job:'+id;
doCity('start-demo',{team:team(['qwen']),style:'experience',tier:'deep'});
to(191);const ready=await doc();doCity('submit-bid',{pricePermille:900});const sealed=await doc();to(196);
const hearing=await doc();
const open=async()=>{await enter();await click('[data-tender="'+id+'"]')};
const auto=async(name,document,english=false)=>{await fresh(name,[entry('auto',document)],{english,art:!english});await open();};

const slider='[data-field=price] input', price=()=>page.inputValue(slider);
await run(async()=>{
 await fresh('switch',[entry('auto',start),entry('manual-1',sealed),entry('manual-2',hearing)]);
 await open();await page.setViewportSize({width:390,height:844});
 await field('tier','concept');await field('style','local');await field('first','qwen');await page.locator(slider).press('End');await click('[data-price-step=down]');
 await click('.metro-language');await key('Escape');await click('[data-tender="'+id+'"]');await show('[data-field=price]');
 assert.equal(await price(),'1390');assert.equal(await page.inputValue('[data-field=first]'),'qwen');assert.equal(await page.locator('[data-field=tier] [aria-pressed=true]').getAttribute('data-option'),'concept');
 await replay('local draft',start);await key('Escape');await key('Escape');await click('[data-confirm=close]');await hide('.metro');
 const load=async n=>{
  await click('.ui2-hud-save-pill');await show('.save-groups');
  await click('[data-slot=manual-'+n+'] button[aria-label^=Load]');await page.waitForFunction(()=>document.querySelector('.ui2-switch-confirm-dialog')||!document.querySelector('.saves-dialog'));
  if(await page.locator('.ui2-switch-confirm-dialog').count())await click('.ui2-switch-confirm-dialog button.primary');
  await hide('.saves-dialog');await open();
 };
 await load(1);assert.equal(await price(),'900');assert.equal(await page.inputValue(slider),'900');assert.ok(await page.locator('[data-act=revise-bid]').isDisabled());await replay('loaded sealed',sealed);
 await click('[data-price-step=up]');assert.equal(await price(),'910');console.log('old and new',await page.locator('[data-current-price]').innerText(),await page.locator('.metro-quote').innerText());
 await act('revise-bid');await saved();await replay('revised');await key('Escape');await key('Escape');await click('[data-confirm=close]');await hide('.metro');await load(2);await show('[data-prompt=scope-launch]');await replay('original sealed hearing',hearing);
});
