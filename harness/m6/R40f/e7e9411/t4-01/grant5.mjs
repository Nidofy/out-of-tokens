import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {GameSession} from '../../../../../packages/oot-platform/dist/index.js';
import {loadLivingCityContent} from '../../../../../packages/oot-content/dist/index.js';
import {hash,restore} from '../../../../../packages/oot-persistence/dist/index.js';
import {restoreBrowser} from '../../../../../packages/oot-persistence/dist/browser.js';
const c=loadLivingCityContent(),g=new GameSession(c,41);
await g.importSave(readFileSync('harness/m6/scenarios/metro/start.json','utf8'));
const send=cmd=>{const r=g.send(cmd);assert.equal(r.error,null,JSON.stringify({cmd,slot:g.view.absoluteSlot,error:r.error}));};
const to=u=>{while(g.view.absoluteSlot<u)send({type:'advance'})};
const t=()=>g.getCityView().tenders.find(t=>t.kind==='public'&&t.templateId==='tea-window'&&t.postedAt===154);
const city=(action,args)=>send({type:'city',action,tenderId:t().tenderId,expectedVersion:t().tenderVersion,...args});
const recheck=async (n)=>{
 const doc=await g.exportSave(),node=restore(c,doc).state,browser=(await restoreBrowser(c,doc)).state;
 assert.equal(hash(node),hash(browser));
 for(let i=0;i<n;i++){
  await g.importSave(doc);
  assert.equal(doc,await g.exportSave());
  assert.equal(hash(g.workerSnapshot().state),hash(node));
 }
 console.log('slot',node.absoluteSlot,'commands',JSON.parse(doc).commands.length,'reimports',n,'stock',JSON.stringify(node.campaign.city.assets),'cash',node.cash);
};
send({type:'campaign',action:'software',id:'prompt'});to(128);send({type:'city',action:'start-demo',tier:'concept',style:'local',tenderId:'city:1:1',expectedVersion:1,team:[{character:'bluewhale',role:'worker',mode:'local'}]});to(156);
city('start-demo',{tier:'deep',style:'experience',team:[{character:'qwen',role:'worker',mode:'cloud'}]});
to(164);
const d=g.workerSnapshot().state.campaign.city.tenders[t().tenderId].demo;
console.log('demo',d.quality,d.evidenceIds,d.qualifiedAssetId);
city('submit-bid',{pricePermille:1100});to(166);await recheck(1);
city('defend-round',{round:1,optionId:'written'});console.log('outcome',t().status);await recheck(5);
assert.equal(t().status,'lost');
assert.equal(g.getCityView().assets[0].remaining,2);
to(184);console.log('next public',g.getCityView().tenders.find(x=>x.kind==='public'&&x.postedAt===182)?.templateId);
await recheck(2);


const mt=()=>g.getCityView().tenders.find(x=>x.kind==='public'&&x.postedAt===182);
const use=(action,args={})=>send({type:'city',action,tenderId:mt().tenderId,expectedVersion:mt().tenderVersion,...args});
const count=()=>g.getCityView().assets[0].remaining;
use('start-demo',{tier:'deep',style:'experience',assetId:'storyboard-kit',team:[{character:'qwen',role:'worker',mode:'local'}]});
assert.equal(count(),2);await recheck(2);
to(185);assert.equal(count(),1);await recheck(5);
to(188);assert.equal(count(),1);use('abandon-demo');await recheck(3);
assert.equal(count(),1);
assert.equal(g.getCityView().assets[0].sources.length,1);
console.log('PASS unmodified playable fixture, scored full prompt proof from tea-window, no replay farming or double charges after museum-silent production and cancellation');
