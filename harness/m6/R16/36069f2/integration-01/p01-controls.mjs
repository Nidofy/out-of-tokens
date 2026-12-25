import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdtempSync,unlinkSync,rmdirSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {loadCityCandidate} from '../../../../../packages/oot-content/dist/index.js';
import {GameSession} from '../../../../../packages/oot-platform/dist/index.js';

const content=loadCityCandidate();
const startDoc=JSON.parse(readFileSync('harness/m6/scenarios/start.json','utf8'));
const INITIAL_FOUR=new Set(['bluewhale','qwen','llama','mistral']);

async function sessionFrom(doc=startDoc){
 const s=new GameSession(content);
 await s.importSave(JSON.stringify(doc));
 return s;
}

function sendOrThrow(s,cmd){
 const res=s.send(cmd);
 assert.equal(res.error,null,'command failed: '+JSON.stringify(cmd)+' -> '+res.error);
 return res;
}

function stepAdvance(s){
 while(s.view.pending){sendOrThrow(s,{type:'choose',index:0});}
 sendOrThrow(s,{type:'advance'});
 while(s.view.pending){sendOrThrow(s,{type:'choose',index:0});}
}

function findTender(s,templateId){
 return s.getCityView().tenders.find(t=>t.templateId===templateId);
}

async function advanceUntilTender(baseDoc,templateId,prep=null,maxSlots=40){
 const s=await sessionFrom(baseDoc);
 if(prep)prep(s);
 for(let i=0;i<maxSlots;i++){
  const t=findTender(s,templateId);
  if(t&&t.status==='open'&&s.view.absoluteSlot%4<2)return s;
  stepAdvance(s);
 }
 throw Error('Tender not found within '+maxSlots+' slots: '+templateId);
}

async function runBidPath(baseDoc,{templateId,prep=null,scoutActor=null,style,team,price,defenseOption='accept-scope',speaker='qwen',lead=null,confirmAndDeliver=false,assignOverride=null}){
 const s=await advanceUntilTender(baseDoc,templateId,prep);
 const startSlot=s.view.absoluteSlot;
 let t=findTender(s,templateId);
 const tenderId=t.tenderId;

 while(s.view.absoluteSlot%4>=2&&s.view.absoluteSlot<t.lastSubmitSlot){stepAdvance(s);}
 if(scoutActor){
  t=s.getCityView().tenders.find(x=>x.tenderId===tenderId);
  sendOrThrow(s,{type:'city',action:'scout',tenderId,expectedVersion:t.tenderVersion,actorId:scoutActor,focus:'tech-dd'});
  stepAdvance(s);
 }

 t=s.getCityView().tenders.find(x=>x.tenderId===tenderId);
 sendOrThrow(s,{type:'city',action:'start-demo',tenderId,expectedVersion:t.tenderVersion,style,tier:'standard',team});
 const demoStartSlot=s.view.absoluteSlot;

 let demoReadySlot=null;
 while(s.view.absoluteSlot<=t.lastSubmitSlot){
  t=s.getCityView().tenders.find(x=>x.tenderId===tenderId);
  if(t.status==='ready'){demoReadySlot=s.view.absoluteSlot;break;}
  if(t.status!=='building')break;
  stepAdvance(s);
 }

 t=s.getCityView().tenders.find(x=>x.tenderId===tenderId);
 if(t.status!=='ready'){
  return {tenderId,templateId,status:t.status,outcome:'demo-not-ready',slot:s.view.absoluteSlot};
 }

 const demoLedger=s.view.resources.filter(r=>r.job==='demo:'+tenderId);
 const actorUnits={};
 const actorSlots={};
 for(const m of team){actorUnits[m.character]=0;actorSlots[m.character]=0;}
 for(const entry of demoLedger){
  actorUnits[entry.character]=Number(((actorUnits[entry.character]??0)+entry.units).toFixed(2));
  actorSlots[entry.character]=(actorSlots[entry.character]??0)+1;
 }
 const investment=t.investment;

 sendOrThrow(s,{type:'city',action:'submit-bid',tenderId,expectedVersion:t.tenderVersion,pricePermille:price});

 for(let i=0;i<24;i++){
  t=s.getCityView().tenders.find(x=>x.tenderId===tenderId);
  if(t.status==='hearing'||t.status==='offered'||t.status==='not-selected'||t.status==='lost')break;
  stepAdvance(s);
 }

 t=s.getCityView().tenders.find(x=>x.tenderId===tenderId);
 if(t.status==='hearing'){
  while(defenseOption!=='written'&&s.view.absoluteSlot%4>=2&&s.view.absoluteSlot+1<t.hearing.autoWrittenAt){
   stepAdvance(s);
   t=s.getCityView().tenders.find(x=>x.tenderId===tenderId);
   if(t.status!=='hearing')break;
  }
 }
 if(t.status==='hearing'){
  const args={
   type:'city',action:'defend-round',tenderId,expectedVersion:t.tenderVersion,
   round:t.hearing.round,optionId:defenseOption,
   ...(defenseOption==='written'?{}:{speakerId:speaker,...(lead?{leadId:lead}:{})})
  };
  sendOrThrow(s,args);
  for(let i=0;i<8;i++){
   t=s.getCityView().tenders.find(x=>x.tenderId===tenderId);
   if(t.status!=='hearing')break;
   stepAdvance(s);
  }
 }

 const cityAfterBid=s.getCityView();
 t=cityAfterBid.tenders.find(x=>x.tenderId===tenderId);
 const bidReceipt=cityAfterBid.receipts.filter(r=>r.tenderId===tenderId).at(-1);

 let finalOutcome=bidReceipt?.outcome??t.status;
 let deliveredSlot=null;
 let deliveredQuality=null;
 let deliveryActors=null;
 if(confirmAndDeliver&&t.status==='offered'){
  sendOrThrow(s,{type:'city',action:'confirm-contract',tenderId,expectedVersion:t.tenderVersion});
  const contract=s.getCityView().contracts.find(c=>c.tenderId===tenderId);
  assert.ok(contract?.jobId,'signed contract must create a job');
  const assignTeam=assignOverride??team.map(m=>({character:m.character,role:'worker',mode:m.mode}));
  if(assignTeam.length<t.minTeamSize){
   const extra=s.view.actors.find(a=>!assignTeam.some(m=>m.character===a.id)&&(!t.hardLines.includes('local-only')||a.modes.includes('local')));
   assert.ok(extra,'expected second eligible worker');
   assignTeam.push({character:extra.id,role:'worker',mode:t.hardLines.includes('local-only')?'local':'cloud'});
  }
  deliveryActors=assignTeam.map(m=>m.character+':'+m.mode);
  if(assignTeam.some(m=>s.view.actors.find(a=>a.id===m.character)?.busy))stepAdvance(s);
  sendOrThrow(s,{type:'assign',job:contract.jobId,team:assignTeam});
  for(let i=0;i<30;i++){
   const j=s.view.jobs.find(x=>x.id===contract.jobId);
   if(j?.status==='review'){
    deliveredQuality=j.quality;
    sendOrThrow(s,{type:'deliver',job:contract.jobId});
    deliveredSlot=s.view.absoluteSlot;
    break;
   }
   if(j?.status==='delivered'||j?.status==='breached')break;
   stepAdvance(s);
  }
  const endReceipt=s.getCityView().receipts.filter(r=>r.tenderId===tenderId).at(-1);
  finalOutcome=endReceipt?.outcome??finalOutcome;
 }

 const exported=await s.exportSave();
 const allUsedActors=new Set([...team.map(m=>m.character),...(assignOverride??[]).map(m=>m.character)]);
 return {
  tenderId,templateId,style,price,
  team:team.map(m=>m.character+':'+m.mode),
  deliveryActors,
  usesOnlyInitialFour:[...allUsedActors].every(id=>INITIAL_FOUR.has(id)),
  startSlot,demoStartSlot,demoReadySlot,demoDurationSlots:demoReadySlot-demoStartSlot,
  investment,actorUnits,actorSlots,
  zeroContributionActors:team.map(m=>m.character).filter(id=>(actorUnits[id]??0)<=0),
  bidOutcome:bidReceipt?.outcome??t.status,
  ownScore:bidReceipt?.own??null,
  winner:bidReceipt?.winner??null,
  actionableKeys:bidReceipt?.actionableKeys??[],
  reusable:bidReceipt?.reusable??[],
  finalOutcome,deliveredSlot,deliveredQuality,
  saveText:exported
 };
}

function verifyCliReplay(label,saveText){
 const doc=JSON.parse(saveText);
 const temp=mkdtempSync(join(tmpdir(),'oot-r16-p01-'));
 const file=join(temp,'save.json');
 try{
  writeFileSync(file,saveText,'utf8');
  const out=execFileSync(process.execPath,['apps/sim-cli/dist/city.js','replay','--profile','full','--file',file],{encoding:'utf8'});
  assert.ok(out.includes('REPLAY_OK '+doc.stateHash),'CLI replay mismatch for '+label);
  return doc.stateHash;
 }finally{unlinkSync(file);rmdirSync(temp);}
}

// 1. book-offline: Initial-4-only winning path (study at library + train qwen recall 6->7 -> win & fulfill with initial-4 only)
const trainQwenPrep=s=>{
 sendOrThrow(s,{type:'campaign',action:'visit',id:'library'});
 sendOrThrow(s,{type:'campaign',action:'study',id:'qwen'});
 stepAdvance(s);
 sendOrThrow(s,{type:'campaign',action:'train',id:'qwen',target:'recall'});
 while(s.view.actors.find(a=>a.id==='qwen').busy||s.view.absoluteSlot%4>=2)stepAdvance(s);
 sendOrThrow(s,{type:'campaign',action:'visit',id:'workshop'});
};
const bookInitialWin=await runBidPath(startDoc,{
 templateId:'book-offline',prep:trainQwenPrep,style:'technical',
 team:[{character:'qwen',role:'worker',mode:'local'}],
 price:1000,defenseOption:'accept-scope',speaker:'qwen',confirmAndDeliver:true,
 assignOverride:[{character:'qwen',role:'worker',mode:'local'},{character:'bluewhale',role:'worker',mode:'local'}]
});
assert.equal(bookInitialWin.usesOnlyInitialFour,true);
assert.equal(bookInitialWin.bidOutcome,'selected','book-offline initial-4 win');
assert.equal(bookInitialWin.finalOutcome,'fulfilled','book-offline initial-4 fulfilled');

// Specialist winning path on book-offline (kimi)
const bookSpecialistWin=await runBidPath(startDoc,{
 templateId:'book-offline',style:'technical',
 team:[{character:'kimi',role:'worker',mode:'local'}],
 price:1000,defenseOption:'accept-scope',speaker:'qwen',confirmAndDeliver:true,
 assignOverride:[{character:'kimi',role:'worker',mode:'local'},{character:'qwen',role:'worker',mode:'local'}]
});
assert.equal(bookSpecialistWin.bidOutcome,'selected','book-offline specialist win');
assert.equal(bookSpecialistWin.finalOutcome,'fulfilled','book-offline specialist fulfilled');

// 2. book-offline: Same roster + same prefix flipping win/loss on ONLY style OR ONLY price
const bookFlipStyleLoss=await runBidPath(startDoc,{
 templateId:'book-offline',style:'local',
 team:[{character:'kimi',role:'worker',mode:'local'}],
 price:1000,defenseOption:'accept-scope',speaker:'qwen'
});
const bookFlipPriceLoss=await runBidPath(startDoc,{
 templateId:'book-offline',style:'technical',
 team:[{character:'kimi',role:'worker',mode:'local'}],
 price:900,defenseOption:'accept-scope',speaker:'qwen'
});
assert.equal(bookFlipStyleLoss.bidOutcome,'not-selected','book-offline style flip');
assert.equal(bookFlipPriceLoss.bidOutcome,'not-selected','book-offline price flip');

// 3. Kimi solo vs Kimi + Qwen vs Initial pairs (Qwen + Llama, Qwen + Mistral) on book-offline
const kimiSolo=await runBidPath(startDoc,{
 templateId:'book-offline',style:'technical',
 team:[{character:'kimi',role:'worker',mode:'local'}],
 price:1000,defenseOption:'accept-scope',speaker:'qwen'
});
const kimiPlusQwen=await runBidPath(startDoc,{
 templateId:'book-offline',style:'technical',
 team:[{character:'kimi',role:'worker',mode:'local'},{character:'qwen',role:'worker',mode:'local'}],
 price:1000,defenseOption:'accept-scope',speaker:'qwen'
});
const initialPairQwenLlama=await runBidPath(startDoc,{
 templateId:'book-offline',style:'technical',
 team:[{character:'qwen',role:'worker',mode:'local'},{character:'llama',role:'worker',mode:'local'}],
 price:1000,defenseOption:'accept-scope',speaker:'qwen'
});
const initialPairQwenMistral=await runBidPath(startDoc,{
 templateId:'book-offline',style:'technical',
 team:[{character:'qwen',role:'worker',mode:'local'},{character:'mistral',role:'worker',mode:'local'}],
 price:1000,defenseOption:'accept-scope',speaker:'qwen'
});
assert.equal(kimiSolo.bidOutcome,'selected');
assert.equal(kimiPlusQwen.bidOutcome,'selected');
assert.deepEqual(kimiPlusQwen.zeroContributionActors,[]);
assert.deepEqual(initialPairQwenLlama.zeroContributionActors,[]);
// Document honest 0-WP dilution check when fast Mistral finishes solo before Qwen's turn
assert.deepEqual(initialPairQwenMistral.zeroContributionActors,['qwen']);

// 4. tea-window: Initial-4-only winning path (using free written defense to keep 40 WP), specialist winning path, and single-decision flip (style & price)
const teaInitialWin=await runBidPath(startDoc,{
 templateId:'tea-window',style:'experience',
 team:[{character:'qwen',role:'worker',mode:'cloud'},{character:'bluewhale',role:'worker',mode:'cloud'}],
 price:1000,defenseOption:'written',confirmAndDeliver:true,
 assignOverride:[
  {character:'qwen',role:'worker',mode:'cloud'},
  {character:'bluewhale',role:'worker',mode:'cloud'},
  {character:'llama',role:'reviewer',mode:'cloud'}
 ]
});
assert.equal(teaInitialWin.usesOnlyInitialFour,true);
assert.equal(teaInitialWin.bidOutcome,'selected','tea-window initial-4 win');
assert.equal(teaInitialWin.finalOutcome,'fulfilled','tea-window initial-4 fulfilled');

const teaSpecialistWin=await runBidPath(startDoc,{
 templateId:'tea-window',style:'experience',
 team:[{character:'kimi',role:'worker',mode:'cloud'}],
 price:1000,defenseOption:'accept-scope',speaker:'qwen',confirmAndDeliver:true,
 assignOverride:[
  {character:'kimi',role:'worker',mode:'cloud'},
  {character:'qwen',role:'worker',mode:'cloud'},
  {character:'mistral',role:'reviewer',mode:'cloud'}
 ]
});
assert.equal(teaSpecialistWin.bidOutcome,'selected','tea-window specialist win');
assert.equal(teaSpecialistWin.finalOutcome,'fulfilled','tea-window specialist fulfilled');

// Same-roster single-decision flip on tea-window (kimi solo @ 1000 experience wins 66 vs 64; price->1100 loses 61 vs 64; style->technical loses 61 vs 64)
const teaFlipPriceLoss=await runBidPath(startDoc,{
 templateId:'tea-window',style:'experience',
 team:[{character:'kimi',role:'worker',mode:'cloud'}],
 price:1100,defenseOption:'accept-scope',speaker:'qwen'
});
const teaFlipStyleLoss=await runBidPath(startDoc,{
 templateId:'tea-window',style:'technical',
 team:[{character:'kimi',role:'worker',mode:'cloud'}],
 price:1000,defenseOption:'accept-scope',speaker:'qwen'
});
assert.equal(teaFlipPriceLoss.bidOutcome,'not-selected','tea-window price flip');
assert.equal(teaFlipStyleLoss.bidOutcome,'not-selected','tea-window style flip');

// Lost-bid attribution check
for(const loss of [bookFlipStyleLoss,bookFlipPriceLoss,teaFlipPriceLoss,teaFlipStyleLoss]){
 assert.ok(loss.actionableKeys.length>0,'lost bid must provide actionable next-step key');
 assert.ok(loss.winner&&loss.ownScore&&loss.ownScore.parts.length===6,'lost bid must expose 6-part breakdown and winner');
}

// CLI full replay verification across all winning and flipping trajectories
const cliReplayHashes={
 bookInitialWin:verifyCliReplay('bookInitialWin',bookInitialWin.saveText),
 bookSpecialistWin:verifyCliReplay('bookSpecialistWin',bookSpecialistWin.saveText),
 bookFlipStyleLoss:verifyCliReplay('bookFlipStyleLoss',bookFlipStyleLoss.saveText),
 bookFlipPriceLoss:verifyCliReplay('bookFlipPriceLoss',bookFlipPriceLoss.saveText),
 kimiPlusQwen:verifyCliReplay('kimiPlusQwen',kimiPlusQwen.saveText),
 teaInitialWin:verifyCliReplay('teaInitialWin',teaInitialWin.saveText),
 teaSpecialistWin:verifyCliReplay('teaSpecialistWin',teaSpecialistWin.saveText),
 teaFlipPriceLoss:verifyCliReplay('teaFlipPriceLoss',teaFlipPriceLoss.saveText),
 teaFlipStyleLoss:verifyCliReplay('teaFlipStyleLoss',teaFlipStyleLoss.saveText)
};

const strip=x=>{const {saveText:_,...rest}=x;return rest;};
const report={
 generatedAt:new Date().toISOString(),
 engineVersion:content.version,
 note:'Automated engineering controls only; does not substitute for real human P01 playtesting.',
 bookOffline:{
  initialFourWin:strip(bookInitialWin),
  specialistWin:strip(bookSpecialistWin),
  sameRosterDecisionFlip:{
   winTechnical1000:strip(kimiSolo),
   lossStyleLocal1000:strip(bookFlipStyleLoss),
   lossPriceTechnical900:strip(bookFlipPriceLoss)
  },
  rosterComparison:{
   kimiSolo:strip(kimiSolo),
   kimiPlusQwen:strip(kimiPlusQwen),
   initialPairQwenLlama:strip(initialPairQwenLlama),
   initialPairQwenMistral:strip(initialPairQwenMistral)
  }
 },
 teaWindow:{
  initialFourWin:strip(teaInitialWin),
  specialistWin:strip(teaSpecialistWin),
  sameRosterDecisionFlip:{
   winExperience1000:strip(teaSpecialistWin),
   lossPriceExperience1100:strip(teaFlipPriceLoss),
   lossStyleTechnical1000:strip(teaFlipStyleLoss)
  }
 },
 cliReplayHashes
};
writeFileSync('harness/m6/R16/36069f2/integration-01/p01-controls.json',JSON.stringify(report,null,2)+'\n','utf8');
console.log('P01_CONTROLS_PASS',JSON.stringify({
 bookInitialWin:{own:bookInitialWin.ownScore.total,final:bookInitialWin.finalOutcome,onlyInit4:bookInitialWin.usesOnlyInitialFour},
 bookSpecialistWin:{own:bookSpecialistWin.ownScore.total,final:bookSpecialistWin.finalOutcome},
 bookFlips:{style:bookFlipStyleLoss.bidOutcome,price:bookFlipPriceLoss.bidOutcome},
 compare:{
  kimiSolo:{own:kimiSolo.ownScore.total,units:kimiSolo.actorUnits,dur:kimiSolo.demoDurationSlots},
  kimiPlusQwen:{own:kimiPlusQwen.ownScore.total,units:kimiPlusQwen.actorUnits,dur:kimiPlusQwen.demoDurationSlots},
  qwenLlama:{own:initialPairQwenLlama.ownScore.total,units:initialPairQwenLlama.actorUnits,dur:initialPairQwenLlama.demoDurationSlots},
  qwenMistral:{own:initialPairQwenMistral.ownScore.total,units:initialPairQwenMistral.actorUnits,zero:initialPairQwenMistral.zeroContributionActors}
 },
 teaInitialWin:{own:teaInitialWin.ownScore.total,final:teaInitialWin.finalOutcome,onlyInit4:teaInitialWin.usesOnlyInitialFour},
 teaSpecialistWin:{own:teaSpecialistWin.ownScore.total,final:teaSpecialistWin.finalOutcome},
 teaFlips:{price:teaFlipPriceLoss.bidOutcome,style:teaFlipStyleLoss.bidOutcome},
 cliVerifiedCount:Object.keys(cliReplayHashes).length
}));
