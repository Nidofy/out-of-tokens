import {
 assert,json,content,getViewModel,dispatchCommand,restore,save,
 start,page,click,show,hide,act,field,entry,fresh,enter,advance,run,saved
} from '../../../R15/4d521b0/web-01/surface.mjs';

function runCommands(baseDoc,extra){
 const restored=restore(content,JSON.stringify(baseDoc));
 let s=restored.state;
 const cmds=[...baseDoc.commands];
 for(const cmd of extra){
  const r=dispatchCommand(s,cmd,content);
  assert.equal(r.error,null,'command failed: '+JSON.stringify(cmd)+' -> '+r.error);
  s=r.state;cmds.push(cmd);
 }
 return {doc:JSON.parse(save(content,baseDoc.seed,cmds,s,baseDoc.baseSnapshot)),state:s};
}

// Probe 1: Segmented buttons for S5 approach (style) & quote (price) + selector upgrade + draft survival across language switch
const probeSegmentedControls=async()=>{
 await fresh('r16-seg',[entry('auto',start)],{english:false,art:true});
 await enter();
 await click('[data-tender="city:1:1"]');
 await show('.metro-estimate');
 assert.equal(await page.locator('[data-field="style"] [data-option]').count(),3,'style segmented group has 3 buttons');
 assert.equal(await page.locator('[data-field="price"] [data-option]').count(),3,'price segmented group has 3 buttons');
 assert.equal(await page.locator('[data-field="style"] [data-option="technical"]').getAttribute('aria-pressed'),'true');
 assert.equal(await page.locator('[data-field="price"] [data-option="1000"]').getAttribute('aria-pressed'),'true');

 await field('style','experience');
 assert.equal(await page.locator('[data-field="style"] [data-option="experience"]').getAttribute('aria-pressed'),'true');
 assert.equal(await page.locator('[data-field="style"] [data-option="technical"]').getAttribute('aria-pressed'),'false');
 await field('price','900');
 assert.equal(await page.locator('[data-field="price"] [data-option="900"]').getAttribute('aria-pressed'),'true');

 // Draft segmented selections survive in-dialog language toggle
 await click('.metro-language');
 assert.equal(await page.locator('[data-field="style"] [data-option="experience"]').getAttribute('aria-pressed'),'true');
 assert.equal(await page.locator('[data-field="price"] [data-option="900"]').getAttribute('aria-pressed'),'true');
 await click('.metro-language');

 // Start demo with non-default style and verify command records style='local' & pricePermille=1100
 await advance(2);
 await field('style','local');
 await field('first','kimi');
 await act('start-demo');
 await advance(5);
 await show('[data-act="submit-bid"]');
 assert.equal(await page.locator('[data-field="price"] [data-option="900"]').getAttribute('aria-pressed'),'true');
 await field('price','1100');
 assert.equal(await page.locator('[data-field="price"] [data-option="1100"]').getAttribute('aria-pressed'),'true');
 await act('submit-bid');
 const doc=await saved();
 const startCmd=doc.commands.find(c=>c.type==='city'&&c.action==='start-demo');
 const bidCmd=doc.commands.find(c=>c.type==='city'&&c.action==='submit-bid');
 assert.equal(startCmd.style,'local','start-demo uses segmented style selection');
 assert.equal(bidCmd.pricePermille,1100,'submit-bid uses segmented price selection');
 console.log('Probe 1 (R16 segmented buttons & upgraded field selector): PASS');
};

// Probe 2 (R16-T4-02): Deferred expression 404 falls back to core default avatar; full 404 unmounts cleanly; switching actor recovers immediately
const probePortraitFallbackAndRecovery=async()=>{
 // 2a: Only bluewhale expression (deferred) returns 404; core avatar bluewhale.webp and qwen expression stay 200
 await fresh('r16-art-partial',[entry('auto',start)],{english:false,art:true});
 await page.route('**/art/portraits/expressions/*bluewhale*',r=>r.fulfill({status:404,body:''}));
 await enter();
 await click('[data-tender="city:1:1"]');
 await show('.metro-estimate');
 await page.waitForFunction(()=>{
  const img=document.querySelector('.metro-pair img.metro-face');
  return !!img&&img.getAttribute('src')?.includes('/avatars/bluewhale.webp')&&img.complete&&img.naturalWidth>0&&!img.hidden;
 });
 const fellBack=await page.locator('.metro-pair img.metro-face').evaluateAll(a=>a.map(img=>({src:img.getAttribute('src'),hidden:img.hidden,naturalWidth:img.naturalWidth})));
 assert.ok(fellBack.every(x=>x.src.includes('/avatars/bluewhale.webp')&&!x.hidden&&x.naturalWidth>0),'deferred 404 fell back to core default avatar');

 // Switch first worker to qwen -> expression loads cleanly with naturalWidth > 0 and hidden=false
 await field('first','qwen');
 await page.waitForFunction(()=>{
  const imgs=Array.from(document.querySelectorAll('.metro-pair img.metro-face'));
  return imgs.some(img=>img.getAttribute('src')?.includes('qwen-')&&img.complete&&img.naturalWidth>0&&!img.hidden);
 });

 // 2b: Both expression and default avatar 404 for bluewhale -> unmounts cleanly, then switching to qwen recovers cleanly
 await fresh('r16-art-all-one',[entry('auto',start)],{english:false,art:true});
 await page.route('**/art/portraits/**bluewhale*',r=>r.fulfill({status:404,body:''}));
 await enter();
 await click('[data-tender="city:1:1"]');
 await show('.metro-estimate');
 await page.waitForFunction(()=>document.querySelectorAll('.metro-pair img.metro-face').length===0);
 await field('first','qwen');
 await page.waitForFunction(()=>{
  const img=document.querySelector('.metro-sheet:not(.metro-brief) .metro-pair img.metro-face');
  return !!img&&img.getAttribute('src')?.includes('qwen-')&&img.complete&&img.naturalWidth>0&&!img.hidden;
 });
 console.log('Probe 2 (R16-T4-02 deferred->core avatar fallback & DOM reuse recovery): PASS');
};

// Probe 3 (R16-T4-03): Pure cloud actor auto-syncs cloud mode on S5; honest evidence copy & single-slot pair preemption warning
const probeCloudModeAndPreemption=async()=>{
 const baseState=restore(content,JSON.stringify(start)).state;
 const vm0=getViewModel(baseState,content);
 const cloudOnly=vm0.catalog.recruits.find(r=>{
  if(vm0.actors.some(a=>a.id===r.character))return false;
  const v=content.versions.find(x=>x.character===r.character);
  return v&&v.modes.length===1&&v.modes[0]==='cloud';
 });
 assert.ok(cloudOnly,'expected recruitable cloud-only actor');

 // 3a: On book-offline (city:1:1) at daytime slot 128: conditional evidence copy, qwen+mistral preemption warning, and cloud-only mode -> HARD_CONSTRAINT (not UNSUPPORTED_DEPLOYMENT)
 const dayWithCloud=runCommands(start,[{type:'advance'},{type:'advance'},{type:'campaign',action:'recruit',id:cloudOnly.character}]);
 await fresh('r16-t4-03-book',[entry('auto',dayWithCloud.doc)],{english:false,art:true});
 await enter();
 await click('[data-tender="city:1:1"]');
 await show('.metro-estimate');
 const est0=await page.locator('.metro-estimate').innerText();
 assert.ok(!est0.includes('预计可取得证明，完成后核实。'),'must not hardcode unconditional evidence guarantee');
 assert.match(est0,/>0 WP/);
 await field('first','qwen');
 await field('second','mistral');
 await show('[data-preempt-warn="qwen"]');
 const warnText=await page.locator('[data-preempt-warn="qwen"]').innerText();
 assert.match(warnText,/Qwen.*0 产出/);
 await field('second','kimi');
 assert.equal(await page.locator('[data-preempt-warn]').count(),0,'no preemption warning when both workers contribute (2 person-slots)');
 await field('second','');
 await field('first',cloudOnly.character);
 assert.equal(await page.inputValue('select[data-field="mode"]'),'cloud','cloud-only actor auto-selects cloud even on local-only brief');
 const localErrText=await page.locator('.metro-estimate').innerText();
 assert.ok(!localErrText.includes('不支持此部署方式'),'must report local-only requirement instead of UNSUPPORTED_DEPLOYMENT');
 assert.match(localErrText,/全本地|改用本地/);

 // 3b: Advance until non-local-only tender (tea-window) opens on a daytime work slot, verify cloud-only actor enables start-demo immediately
 let s=dayWithCloud.state;
 const cmds=[...dayWithCloud.doc.commands];
 let teaId=null;
 for(let i=0;i<60;i++){
  const openTea=Object.values(s.campaign.city.tenders).find(t=>t.templateId==='tea-window'&&t.status==='open');
  if(openTea&&s.absoluteSlot%4<2&&!s.pending){teaId=openTea.id;break}
  const cmd=s.pending?{type:'choose',index:0}:{type:'advance'};
  const r=dispatchCommand(s,cmd,content);
  assert.equal(r.error,null);
  s=r.state;cmds.push(cmd);
 }
 assert.ok(teaId,'expected tea-window open tender');
 const teaDoc=JSON.parse(save(content,start.seed,cmds,s,start.baseSnapshot));
 await fresh('r16-t4-03-tea',[entry('auto',teaDoc)],{english:false,art:true});
 await enter();
 await click(`[data-tender="${teaId}"]`);
 await show('.metro-estimate');
 await field('first',cloudOnly.character);
 assert.equal(await page.inputValue('select[data-field="mode"]'),'cloud','cloud-only actor auto-selects cloud mode on tea-window');
 assert.ok(!await page.locator('[data-act="start-demo"]').isDisabled(),'start-demo enabled immediately for cloud-only actor on tea-window');
 await field('first','qwen');
 await field('second',cloudOnly.character);
 assert.equal(await page.inputValue('select[data-field="otherMode"]'),'cloud','second cloud-only actor auto-selects cloud mode');
 console.log('Probe 3 (R16-T4-03 S5 cloud-only auto-mode & pair preemption warning ['+cloudOnly.character+']): PASS');
};

// Probe 4 (R16-T4-04 + R16-T4-05): S6 happy/flustered mood, live-only stamp animation, 50 WP hero, executing actor on S7, 390px single-row bar
const probeHearingReceiptAndNarrowBar=async()=>{
 const success=json('harness/m6/scenarios/success.json');
 const defendIdx=success.commands.findIndex(c=>c.type==='city'&&c.action==='defend-round');
 const confirmIdx=success.commands.findIndex(c=>c.type==='city'&&c.action==='confirm-contract');
 const hearingDoc=runCommands(start,success.commands.slice(start.commands.length,defendIdx)).doc;
 const offeredDoc=runCommands(start,success.commands.slice(start.commands.length,confirmIdx)).doc;

 // 4a: S6 hearing with verified evidence & healthy slack -> happy expression on speaker & lead
 await fresh('r16-t4-04-hearing',[entry('auto',hearingDoc)],{english:false,art:true});
 await enter();
 await click('[data-tender="city:1:1"]');
 await show('.metro-main');
 await field('speaker','qwen');
 await field('lead','kimi');
 const hearingImgs=await page.locator('.metro-main .metro-pair img.metro-face').evaluateAll(a=>a.map(img=>img.getAttribute('src')));
 assert.ok(hearingImgs.length===2&&hearingImgs.every(s=>s.includes('-happy.webp')),'verified non-crisis hearing routes happy expressions: '+JSON.stringify(hearingImgs));

 // 4b: Live confirm-contract sets data-just-signed="true" once, hero updates to 50 WP, reopening clears animation flag
 await fresh('r16-t4-04-sign',[entry('auto',offeredDoc)],{english:false,art:true});
 await enter();
 await click('[data-tender="city:1:1"]');
 await show('[data-act="confirm-contract"]');
 assert.match(await page.locator('.metro-hero-meta').innerText(),/50 WP/,'offered 50 WP contract reflects committed WP in hero');
 await act('confirm-contract');
 await show('[data-result="signed"]');
 assert.equal(await page.locator('.metro-seal').getAttribute('data-just-signed'),'true','live contract signature activates one-shot stamp animation');
 await act('directory');
 await click('[data-tender="city:1:1"]');
 await show('[data-result="signed"]');
 assert.equal(await page.locator('.metro-seal').getAttribute('data-just-signed'),null,'reopening historical signed receipt does not replay stamp animation');

 // 4c: S7 fulfilled receipt renders executing actor (kimi, not bluewhale/actors[0]) + 50 WP hero + 390px single-row bar (ZH & EN)
 await fresh('r16-t4-04-fulfilled',[entry('auto',success)],{english:false,art:true});
 await enter();
 await click('[data-tender="city:1:1"]');
 await show('[data-result="fulfilled"]');
 assert.match(await page.locator('.metro-hero-meta').innerText(),/50 WP/,'fulfilled 50 WP contract reflects committed WP in hero');
 const thanksImg=await page.locator('.metro-seal-row img.metro-face').getAttribute('src');
 assert.ok(thanksImg&&thanksImg.includes('kimi-happy.webp'),'S7 on-time thanks renders executing teammate Kimi, got '+thanksImg);

 // Check 390x844 single-row .metro-bar in ZH and EN
 await page.setViewportSize({width:390,height:844});
 for(const lang of ['zh','en']){
  const bar=await page.locator('.metro-bar').evaluate(el=>({h:Math.round(el.getBoundingClientRect().height),overflow:el.scrollWidth-el.clientWidth}));
  assert.ok(bar.h<=64,`390x844 ${lang} .metro-bar must remain single-row (<=64px), got ${bar.h}px`);
  assert.equal(bar.overflow,0,`390x844 ${lang} .metro-bar zero overflow`);
  if(lang==='zh')await click('.metro-language');
 }
 console.log('Probe 4 (R16-T4-04 S6/S7 portraits, 50 WP hero, one-shot stamp & R16-T4-05 390px single-row bar): PASS');
};

await run(async()=>{
 await probeSegmentedControls();
 await probePortraitFallbackAndRecovery();
 await probeCloudModeAndPreemption();
 await probeHearingReceiptAndNarrowBar();
});
