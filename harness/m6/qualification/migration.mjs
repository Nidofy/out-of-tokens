// The original R15 held-save and conflict sequence runs against its r10 fixture.
// Exercise it again on the release Web build and compare both browser
// conversions to fresh Node conversions, keeping the old packet unchanged.
import {convertLegacyNode} from '../../../packages/oot-persistence/dist/index.js';
import {assert,sha,content,json,restore,originals,ctx,page,click,show,hide,key,shot,storage,entry,fresh,run,saved,replay} from '../R15/4d521b0/web-01/surface.mjs';
import {readFileSync} from 'node:fs';
import {checkFocus} from './focus.mjs';
const saves=async()=>{await click('.ui2-hud-save-pill');await show('.save-groups')};
const slot=id=>'[data-slot="'+id+'"] ';
const verify=async(id)=>{await click(slot(id)+'[data-verify-slot]');await show('[data-step=review]')};
const transfer=async id=>{await click('[data-target="'+id+'"]');await click('[data-confirm-migration]');await show('[data-step=saved]');await click('[data-cancel-migration]')};
const launch=async()=>{await click(slot('manual-1')+'button[aria-label^="载入"]');await show('[data-export-original]')};
const protect=async()=>{await click('[data-protect-next]');await click('[data-protect-confirm]');await hide('.saves-dialog')};
const legacy=originals['0.16.4'].loss;

const source=JSON.stringify(legacy);
const start=json('harness/m6/scenarios/metro/start.json');
assert.equal(start.engineVersion,'0.17.0');
assert.throws(()=>restore(content,JSON.stringify(json('harness/m6/scenarios/start.json'))),/INCOMPATIBLE_SAVE/);
async function compareConversion(actual,doc,label){
 const text=JSON.stringify(doc);
 const {converted}=await convertLegacyNode(content,text);
 const expected=JSON.parse(converted);
 assert.deepEqual(actual,expected,label);
 assert.deepEqual(restore(content,JSON.stringify(actual)).state,restore(content,converted).state);
 assert.equal(actual.baseSnapshot.v2.sourceTextHash,sha(text));
 if(doc===legacy)assert.deepEqual(actual,start);
 console.log(label,doc.engineVersion,'=>',actual.engineVersion,actual.stateHash);
}
const ids=['manual-1','manual-2','manual-3','auto','boundary-head',...Array.from({length:5},(_,i)=>'backup-'+(i+1))];
function summary(rows){
 return Object.fromEntries(ids.map(id=>[id,rows[id]?sha(JSON.stringify(rows[id])):'empty']));
}
const compare=(before,after,except=[])=>{
 const a=summary(before),b=summary(after);
 for(const id of ids)if(!except.includes(id))assert.equal(a[id],b[id],id);
};
const download=async(selector)=>{
 const [d]=await Promise.all([page.waitForEvent('download'),click(selector)]);
 return readFileSync(await d.path(),'utf8');
};
const playDays=async(held)=>{
 for(let i=0;i<24;i++){
  await click('.advance-period');
  if(await page.locator('.ui2-choice-card').count())await click('.ui2-choice-card');
  if(!held)await saved();
 }
};
const held=async()=>{
 const chain=ids.slice(3).map(id=>entry(id,id==='auto'||id==='boundary-head'?legacy:originals['0.16.0'].week));
 await fresh('held',chain);
 await show('.ui2-hud-save-pill[data-save-kind=error]');
 const before=await storage();
 await playDays(true);
 await page.evaluate(()=>{
  Object.defineProperty(document,'visibilityState',{configurable:true,value:'hidden'});
  document.dispatchEvent(new Event('visibilitychange'));delete document.visibilityState;
 });
 await saves();await shot('held');
 await click(slot('manual-3')+'button[aria-label^=保存]');await show(slot('manual-3')+'[data-export-slot]');
 const baseline=await storage();
 compare(before,baseline,['manual-3']);
 assert.equal(JSON.parse(baseline['manual-3'].text).commands.filter(x=>x.type==='advance').length,24);
 console.log('held, 6 days + hidden + manual',JSON.stringify(summary(baseline)));
 await click(slot('manual-3')+'button[aria-label^=保存]');
 await click(slot('manual-3')+'[role=alert] button:last-child');
 await page.route('**/legacy-export-host-*.js',r=>r.fulfill({status:503,body:''}),{times:1});
 await click(slot('auto')+'[data-verify-slot]');await show('[data-step=failed]');
 assert.match(await page.locator('[data-step]').innerText(),/VERIFIER_UNAVAILABLE/);
 await click('[data-step=failed] button.primary');await show('[data-step=review]');await cancel();
 await page.route('**/assets/legacy/**',async r=>{await new Promise(ok=>setTimeout(ok,350));await r.continue().catch(()=>{})},{times:1});
 await click(slot('auto')+'[data-verify-slot]');await show('[data-step=checking]');await cancel();
 await page.waitForTimeout(450);compare(baseline,await storage());assert.equal(await page.locator('.legacy-dialog').count(),0);
 await page.route('**/assets/legacy/**',r=>r.fulfill({status:503,body:''}),{times:1});
 await click(slot('auto')+'[data-verify-slot]');await show('[data-step=failed]');
 assert.match(await page.locator('[data-step]').innerText(),/VERIFIER_UNAVAILABLE/);
 await click('[data-step=failed] button.primary');await show('[data-step=review]');await shot('review');
 await key('Escape');await hide('.legacy-dialog');
 compare(baseline,await storage());
 await verify('auto');await transfer('manual-1');
 const post=await storage();compare(baseline,post,['manual-1']);
 await compareConversion(JSON.parse(post['manual-1'].text),legacy,'held to manual');
 console.log('cancel + 503 retry + CAS',JSON.stringify(summary(post)));
 await page.reload();await show('.ui2-hud-save-pill[data-save-kind=error]');await saves();await launch();
 await show('[data-export-original]:focus');await shot('protection');
 const raw=await download('[data-export-original]');
 assert.equal(sha(raw),sha(source));console.log('export identical',sha(raw));
 await click('[data-protect-next]');await click('[data-protect-cancel]');
 compare(post,await storage());
 await launch();await protect();await saved();
 await playDays(false);
 const after=await storage();
 for(const id of ids.slice(3))assert.notEqual(sha(after[id].text),sha(raw),id);
 compare(post,after,ids.slice(3));
 console.log('confirmed, six boundary writes',JSON.stringify(summary(after)));
 await replay('loaded legacy');
};
const file=async obj=>{
 const buffer=Buffer.from(JSON.stringify(obj));
 await page.locator('.save-transfer input[type=file]').last().setInputFiles({name:'legacy.json',mimeType:'application/json',buffer});
 await show('[data-step=review]');
};
const cancel=async()=>{await click('[data-cancel-migration]');await hide('.legacy-dialog')};
const cases=async()=>{
 const older=originals['0.16.0'].loss;
 const url=await fresh('cas',[entry('auto',start),entry('backup-1',older),entry('manual-3',legacy)]);
 await saves();
 const other=await ctx.newPage();await other.goto(url+'index.html');
 await page.bringToFront(); // perform all interactions in the original visible tab
 await click('.save-backups summary');
 await verify('backup-1');
 const moved=await storage([entry('backup-1',legacy)],other);
 await click('[data-target=manual-1]');await click('[data-confirm-migration]');
 await show('[data-step=failed]');compare(moved,await storage());await cancel();
 await verify('backup-1');
 const occupied=await storage([entry('manual-1',start)],other);
 await click('[data-target=manual-1]');await click('[data-confirm-migration]');
 await show('[data-step=failed]');compare(occupied,await storage());await cancel();
 await verify('backup-1');await transfer('manual-2');
 const rows=await storage();compare(occupied,rows,['manual-2']);
 const shifted=await storage([entry('backup-1',older),entry('backup-4',legacy)],other);
 await click(slot('manual-2')+'button[aria-label^=载入]');
 assert.equal(await download('[data-export-original]'),source);
 await click('[data-protect-cancel]');compare(shifted,await storage());
 await file(older);
 assert.equal(await page.locator('[data-target]').count(),0);
 const converted=JSON.parse(await download('.migration-flow>button:first-of-type'));
 await compareConversion(converted,older,'full slots download');
 await cancel();compare(shifted,await storage());
 console.log('two tabs, same revision changed source, occupied target, shifted backup, full slots export OK');
 await fresh('manual',[entry('auto',start),entry('manual-2',older)],{english:true});
 await saves();await verify('manual-2');await transfer('manual-1');
 await click(slot('manual-1')+'button[aria-label^=Load]');await hide('.saves-dialog');
 await compareConversion(await saved(),older,'manual to auto');
 await saves();await file(legacy);await transfer('manual-3');
 await click(slot('manual-3')+'button[aria-label^=Load]');await hide('.saves-dialog');
 await compareConversion(await saved(),legacy,'file to auto');
 console.log('0.16.0 slot / 0.16.4 file, explicit same-version load without rotating-source prompt OK');
 await fresh('file-while-held',[entry('auto',legacy)]);
 await saves();await file(older);await transfer('manual-1');
 const kept=await storage();
 await click(slot('manual-1')+'button[aria-label^=载入]');
 await checkFocus(page,'.ui2-switch-confirm-dialog','switch confirmation');
 await click('.ui2-switch-confirm-dialog button.primary');
 await hide('.saves-dialog');await click('.advance-period');await show('.ui2-hud-save-pill[data-save-kind=error]');
 compare(kept,await storage());
 await saves();await click('.migration-held button:last-child');await click('[data-protect-cancel]');
 compare(kept,await storage());
 await click('.migration-held button:last-child');await protect();const next=await saved();
 assert.equal(next.commands.length,0);assert.equal(next.contentVersion,start.contentVersion);
 console.log('unrelated auto stays held, fresh start cancel and double confirmation OK');
};
await run(async()=>{await held();await cases()});
