import {readFileSync} from 'node:fs';
import {
 assert,sha,json,content,getViewModel,dispatchCommand,restore,save,
 start,originals,page,click,show,hide,key,act,field,storage,entry,fresh,enter,advance,run
} from '../../4d521b0/web-01/surface.mjs';

const slot=id=>'[data-slot="'+id+'"] ';
const saves=async()=>{await click('.ui2-hud-save-pill');await show('.save-groups')};
const download=async sel=>{
 const [d]=await Promise.all([page.waitForEvent('download'),click(sel)]);
 return readFileSync(await d.path(),'utf8');
};
const playDays=async n=>{
 for(let i=0;i<n*4;i++){
  await click('.advance-period');
  if(await page.locator('.ui2-choice-card').count())await click('.ui2-choice-card');
 }
};

function runCommands(baseDoc,extra){
 const restored=restore(content,JSON.stringify(baseDoc));
 let s=restored.state;
 const cmds=[...baseDoc.commands];
 for(const cmd of extra){
  const r=dispatchCommand(s,cmd,content);
  assert.equal(r.error,null,'command failed: '+JSON.stringify(cmd)+' -> '+r.error);
  s=r.state;cmds.push(cmd);
 }
 const doc=JSON.parse(save(content,baseDoc.seed,cmds,s,baseDoc.baseSnapshot));
 return {doc,state:s};
}

// Probe 1 (R15-T4-01 P1): Migrating and loading backup-1 while auto holds a different unexported 0.16 save must keep auto held.
const probeHeldBackupMigration=async()=>{
 const autoOrig=originals['0.16.4'].loss;
 const backupOrig=originals['0.16.0'].week;
 const autoRaw=JSON.stringify(autoOrig);
 const backupRaw=JSON.stringify(backupOrig);
 await fresh('r15-t4-01',[entry('auto',autoOrig),entry('backup-1',backupOrig)]);
 await show('.ui2-hud-save-pill[data-save-kind=error]');
 await saves();
 await click('.save-backups summary');
 await click(slot('backup-1')+'[data-verify-slot]');
 await show('[data-step=review]');
 await click('[data-target="manual-1"]');
 await click('[data-confirm-migration]');
 await show('[data-step=saved]');
 await click('[data-cancel-migration]');
 await click(slot('manual-1')+'button[aria-label^="载入"]');
 await show('[data-export-original]');
 const exported=await download('[data-export-original]');
 assert.equal(sha(exported),sha(backupRaw),'ProtectOriginal exports backup-1');
 assert.notEqual(sha(exported),sha(autoRaw),'ProtectOriginal did not export auto');
 await click('[data-protect-next]');
 await click('[data-protect-confirm]');
 await hide('.saves-dialog');
 const rightAfter=await storage();
 assert.equal(sha(rightAfter.auto.text),sha(autoRaw),'auto must not be overwritten immediately');
 await show('.ui2-hud-save-pill[data-save-kind=error]');
 await playDays(6);
 const after6Days=await storage();
 assert.equal(sha(after6Days.auto.text),sha(autoRaw),'auto must stay intact after 6 days');
 assert.equal(sha(after6Days['backup-1'].text),sha(backupRaw),'backup-1 must stay intact after 6 days');
 await show('.ui2-hud-save-pill[data-save-kind=error]');
 console.log('Probe 1 (R15-T4-01 P1 held auto + backup-1 load): PASS',sha(after6Days.auto.text).slice(0,12));
};

// Probe 2 (R15-T4-04 P2): While held, rotating slot Load buttons are disabled and loading an incompatible manual save shows explicit feedback.
const probeHeldLoadFeedback=async()=>{
 await fresh('r15-t4-04',[
  entry('auto',originals['0.16.4'].loss),
  entry('backup-1',originals['0.16.0'].week),
  entry('manual-2',originals['0.16.0'].loss)
 ]);
 await show('.ui2-hud-save-pill[data-save-kind=error]');
 await saves();
 assert.ok(await page.locator(slot('auto')+'button[aria-label^="载入"]').isDisabled(),'auto load button disabled while held');
 await click('.save-backups summary');
 assert.ok(await page.locator(slot('backup-1')+'button[aria-label^="载入"]').isDisabled(),'backup-1 load button disabled while held');
 await click(slot('manual-2')+'button[aria-label^="载入"]');
 await show('.ui2-switch-confirm-dialog');
 await click('.ui2-switch-confirm-dialog button.primary');
 await show('.saves-dialog .system-notice .feedback-notice');
 const noticeText=await page.locator('.saves-dialog .system-notice').innerText();
 assert.match(noticeText,/不兼容|Incompatible/);
 console.log('Probe 2 (R15-T4-04 P2 held load guard & feedback): PASS');
};

// Probe 3 (R15-T4-02 P2 + R15-T4-06 P3): Late delivery hides praise letter; urgent review confirmation works inside CityDesk; positive receipts collapse actionable hint.
const probeLateDeliveryAndGuards=async()=>{
 const success=json('harness/m6/scenarios/success.json');
 // Find prefix right up to offer (selected, before confirm-contract)
 const confirmIdx=success.commands.findIndex(c=>c.type==='city'&&c.action==='confirm-contract');
 assert.ok(confirmIdx>0);
 const offered=runCommands(start,success.commands.slice(start.commands.length,confirmIdx));
 await fresh('r15-t4-06-positive',[entry('auto',offered.doc)]);
 await enter();
 await click('[data-tender="city:1:1"]');
 await show('[data-result="selected"]');
 const heroText=await page.locator('.metro-hero').innerText();
 assert.match(heroText,/签约截止槽/);
 const topReceiptParagraphs=await page.locator('.metro-receipt > p').allInnerTexts();
 assert.ok(!topReceiptParagraphs.some(p=>p.includes('下次可改进')||p.includes('For next time')),'positive receipt should not show For next time at top');

 // Now take signed + assigned state and advance to deadline 154 while job is in review, then deliver at slot 155 (late).
 const deliverIdx=success.commands.findIndex(c=>c.type==='deliver');
 assert.ok(deliverIdx>confirmIdx);
 const preDeliver=runCommands(start,success.commands.slice(start.commands.length,deliverIdx));
 const vm0=getViewModel(preDeliver.state,content);
 const job=vm0.jobs.find(j=>j.status==='review');
 assert.ok(job,'expected review job');
 // Advance up to deadline slot (154) using legal commands (answering any pending choice along the way).
 let s=preDeliver.state;
 const cmds=[...preDeliver.doc.commands];
 while(s.absoluteSlot<job.deadline){
  const cmd=s.pending?{type:'choose',index:0}:{type:'advance'};
  const r=dispatchCommand(s,cmd,content);
  assert.equal(r.error,null);
  s=r.state;cmds.push(cmd);
 }
 const atDeadlineDoc=JSON.parse(save(content,start.seed,cmds,s,start.baseSnapshot));
 await fresh('r15-t4-02-late',[entry('auto',atDeadlineDoc)]);
 await enter();
 // At deadline slot 154 with job in review, CityDesk must surface an urgent-review alert & Review first jump, and still advance on click.
 await show('.metro-urgent-review');
 assert.equal(await page.locator('[data-act="advance"]').getAttribute('data-urgent'),'true');
 await act('advance');
 // Now at slot 155 (> deadline 154). Close CityDesk and deliver late.
 await click('.metro-dialog > .dialog-head button');
 await hide('.metro');
 await click('.studio-dock button:nth-child(2)');
 await show('.commission-log');
 await click('.commission-card');
 await click('.commission-detail button.primary:visible');
 await show('.ui2-delivery-dialog');
 await click('.ui2-delivery-dialog .dialog-head button');
 await show('[data-modal=closed]');
 await enter();
 await click('[data-tender="city:1:1"]');
 await show('[data-result="fulfilled"]');
 const receiptText=await page.locator('[data-result="fulfilled"]').innerText();
 assert.match(receiptText,/\+2/,'late delivery trust delta +2');
 assert.equal(await page.locator('.metro-thanks').count(),0,'no praise letter on late delivery');
 assert.ok(!receiptText.includes('按时收到')&&!receiptText.includes('Right on time'),'no on-time praise text');
 console.log('Probe 3 (R15-T4-02 late delivery + R15-T4-06 positive receipt & urgent review guard): PASS');
};

// Probe 4 (R15-T4-03 P2 + R15-T4-06 P3): Localized NO_WORKSTATION / NO_MEETING_SEAT / HARD_CONSTRAINT, cloud-only actor mode init, hearing header & written defense enabled.
const probeLocalizedErrorsAndCloudMode=async()=>{
 // 4a: 0 workstations & 0 meeting seats at open tender
 const startState=restore(content,JSON.stringify(start)).state;
 const emptyOfficeItems=startState.campaign.office.items.map(i=>({...i,slot:null}));
 const noDesk=runCommands(start,[{type:'office',revision:startState.campaign.office.revision,items:emptyOfficeItems}]);
 await fresh('r15-t4-03-nodesk',[entry('auto',noDesk.doc)]);
 await enter();
 await click('[data-tender="city:1:1"]');
 await show('.metro-estimate');
 const estText=await page.locator('.metro-estimate').innerText();
 assert.ok(!estText.includes('NO_WORKSTATION'),'no raw NO_WORKSTATION code');
 assert.match(estText,/电脑工位/);

 // 4b: 0 meeting seats at hearing
 const success=json('harness/m6/scenarios/success.json');
 const defendIdx=success.commands.findIndex(c=>c.type==='city'&&c.action==='defend-round');
 assert.ok(defendIdx>0);
 const atHearing=runCommands(start,success.commands.slice(start.commands.length,defendIdx));
 const hearingOffice=atHearing.state.campaign.office;
 const noMeetingItems=hearingOffice.items.map(i=>i.slot?.startsWith('meeting-')?{...i,slot:null}:i);
 const noMeetingHearing=runCommands(atHearing.doc,[{type:'office',revision:hearingOffice.revision,items:noMeetingItems}]);
 await fresh('r15-t4-03-nomeeting',[entry('auto',noMeetingHearing.doc)]);
 await enter();
 await click('[data-tender="city:1:1"]');
 await show('.metro-main');
 const hearingText=await page.locator('.metro-main').innerText();
 assert.ok(!hearingText.includes('NO_MEETING_SEAT'),'no raw NO_MEETING_SEAT code');
 assert.match(hearingText,/会议席/);
 const hearingHero=await page.locator('.metro-hero').innerText();
 assert.match(hearingHero,/自动书面回复槽/);
 assert.ok(!hearingHero.includes('最后投标槽'),'hearing header must not show past last bid slot');
 assert.ok(!await page.locator('[data-answer="written"]').isDisabled(),'written defense must stay enabled');

 // 4c: Cloud-only actor (gpt) in local-only contract (book-offline) + HARD_CONSTRAINT localization
 const assignIdx=success.commands.findIndex(c=>c.type==='assign');
 assert.ok(assignIdx>0);
 const signed=runCommands(start,success.commands.slice(start.commands.length,assignIdx));
 const vmSigned=getViewModel(signed.state,content);
 const cloudOnlyRecruit=vmSigned.catalog.recruits.find(r=>{
  if(vmSigned.actors.some(a=>a.id===r.character))return false;
  const v=content.versions.find(x=>x.character===r.character);
  return v&&v.modes.length===1&&v.modes[0]==='cloud';
 });
 assert.ok(cloudOnlyRecruit,'expected a recruitable cloud-only actor');
 const withCloudActor=runCommands(signed.doc,[{type:'campaign',action:'recruit',id:cloudOnlyRecruit.character}]);
 await fresh('r15-t4-03-cloud',[entry('auto',withCloudActor.doc)]);
 await click('.studio-dock button:nth-child(2)');
 await show('.commission-log');
 await click('.commission-card');
 await show('.assignment-team');
 const cloudModeSelect=page.locator('select[aria-label="GPT 模式"], select[aria-label="Claude 模式"], select[aria-label="Gemini 模式"], select[aria-label="Grok 模式"], select[aria-label="MiniMax 模式"], select[aria-label="Seedance 模式"]').first();
 assert.equal(await cloudModeSelect.inputValue(),'cloud','cloud-only actor must initialize to cloud, never blank');
 // Selecting cloud-only actor as worker on local-only contract must report localized HARD_CONSTRAINT, not UNSUPPORTED_DEPLOYMENT
 const cloudActorName=(await cloudModeSelect.getAttribute('aria-label')).replace(/ 模式$/,'');
 await page.selectOption('select[aria-label="'+cloudActorName+' 岗位"]','worker');
 await show('.assignment-error');
 const cloudErr=await page.locator('.assignment-error').innerText();
 assert.ok(!cloudErr.includes('HARD_CONSTRAINT'),'no raw HARD_CONSTRAINT code');
 assert.match(cloudErr,/全本地|本地模式/);
 // Reset cloud actor and switch Qwen to worker + cloud -> also localized HARD_CONSTRAINT
 await page.selectOption('select[aria-label="'+cloudActorName+' 岗位"]','none');
 await page.selectOption('select[aria-label="Qwen 岗位"]','worker');
 await page.selectOption('select[aria-label="Qwen 模式"]','cloud');
 await show('.assignment-error');
 const errText=await page.locator('.assignment-error').innerText();
 assert.ok(!errText.includes('HARD_CONSTRAINT'),'no raw HARD_CONSTRAINT code');
 assert.match(errText,/全本地|本地模式/);
 console.log('Probe 4 (R15-T4-03 localized errors & cloud-only mode ['+cloudActorName+'] + R15-T4-06 hearing header/written): PASS');
};

await run(async()=>{
 await probeHeldBackupMigration();
 await probeHeldLoadFeedback();
 await probeLateDeliveryAndGuards();
 await probeLocalizedErrorsAndCloudMode();
});
