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

answer(1,'accept-scope','qwen','kimi');to(197);answer(2,'show-proof','bluewhale');answer(3,'trade-buffer','bluewhale');doCity('decline-contract');
const snapshot=await doc();const view=session.getCityView();
console.log('receipt',view.receipts.filter(x=>x.tenderId===id).map(x=>[x.outcome,x.winner]));
console.log('public record',view.orgs.find(x=>x.orgId==='launch').publicHistory);
await run(async()=>{
 await auto('decline',snapshot);
 console.log('receipt UI',await page.locator('.metro-receipt').innerText());await act('directory');await click('[data-org=launch] summary');console.log('directory UI',await page.locator('[data-org=launch]').innerText());await replay('decline',snapshot);
});
