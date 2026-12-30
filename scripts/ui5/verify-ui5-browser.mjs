// UI 5 (Engine 0.21.0) browser acceptance suite
// Run from worktree root after `pnpm build`:
//   $env:M7_CHANNEL='chrome'; node scripts/ui5/verify-ui5-browser.mjs
//   $env:M7_CHANNEL='msedge'; node scripts/ui5/verify-ui5-browser.mjs
import assert from 'node:assert/strict';
import {fittingCase,spatialCase} from './closure-cases.mjs';
import {join} from 'node:path';
import {
 browserLab,
 c,
 game,
 chapter,
 tab,
 row,
 json,
 manifest,
 out,
 slots,
 store,
 assertLayout,
 screenshot
} from '../m7/lab.mjs';
import {engineVersion} from '../../packages/oot-core/dist/index.js';
import {hash, restore} from '../../packages/oot-persistence/dist/index.js';
import {episode} from '../../apps/sim-cli/dist/city-episode.js';
import {policyFor} from '../../apps/sim-cli/dist/city-market-policy.js';
import {create, find, enterFor} from '../m7/seasons.mjs';

const channel = process.env.M7_CHANNEL ?? 'chrome';
assert.ok(['chrome', 'msedge'].includes(channel), `Unsupported M7_CHANNEL: ${channel}`);

// All 9 mandatory viewports from the UI 5.0 Commercial Masterplan & Dual-Audit Gate Spec
const NINE_VIEWPORTS = [
 [320, 568],
 [360, 640],
 [390, 844],
 [560, 800],
 [568, 320],
 [667, 375],
 [768, 1024],
 [844, 390],
 [1280, 720]
];

const PORTRAIT_DRAWER_VIEWPORTS = [
 [320, 568],
 [360, 640],
 [390, 844],
 [560, 800],
 [768, 1024]
];

const {seed, entry, dictionary} = json('harness/m7/0190/origins/commands.json');
const at = n => game(seed, entry.slice(0, n).map(k => dictionary[k]));
const advance = {type: 'advance'};

function workshop(n) {
 const g = chapter(seed, n);
 if (g.state.campaign.scene !== 'workshop') {
  g.send({type: 'campaign', action: 'visit', id: 'workshop'});
 }
 return g;
}

function hearing() {
 const g = workshop(2);
 const run = episode(c, {state: g.state, prefix: g.log, inSlot: 0}, 110, policyFor('intel'));
 const i = run.commands.findIndex(x => x.action === 'defend-round');
 assert.equal(run.commands[i].tenderId, 'city:1:1');
 return game(seed, [...g.log, ...run.commands.slice(0, i)]);
}

const late = workshop(4);
const trial = hearing();
const scout = game(
 seed,
 trial.log.slice(0, trial.log.findIndex(cmd => cmd.action === 'scout') + 1)
);

const edgeJob = '0-0';
const edge = game(seed, [
 {type: 'accept', job: edgeJob},
 {
  type: 'assign',
  job: edgeJob,
  team: [
   {character: 'bluewhale', role: 'worker', mode: 'cloud'},
   {character: 'llama', role: 'worker', mode: 'local'},
   {character: 'qwen', role: 'reviewer', mode: 'local'}
  ]
 }
]);
for (let i = 0; i < 5; i++) edge.send(advance);
edge.send({type: 'choose', index: 0});
edge.send(advance);

// Rich research fixture so `bluewhale.r1` can be unlocked & switched cleanly
const unlockIndex = late.log.findIndex(cmd => cmd.action === 'unlock' && cmd.id === 'bluewhale.r1');
assert.ok(unlockIndex > 0);
const researchReady = game(seed, late.log.slice(0, unlockIndex));
assert.ok(!researchReady.state.campaign.unlocked.includes('bluewhale.r1') && researchReady.state.campaign.research >= 10);
if (researchReady.state.campaign.scene !== 'workshop') researchReady.send({type:'campaign',action:'visit',id:'workshop'});

const settle = async p => {
 await p.evaluate(() => document.fonts.ready);
 await p.waitForTimeout(220);
};

// Rendering can finish before the IndexedDB transaction commits. Wait for the
// first changed command list, then verify its full prefix and single new entry.
async function savedCommand(p, before) {
 const deadline = performance.now() + 6000;
 do {
  const raw = (await slots(p)).auto.text;
  const {commands} = JSON.parse(raw);
  if (commands.length !== before.length) {
   assert.equal(commands.length, before.length + 1, 'Expected exactly one persisted command');
   assert.deepEqual(commands.slice(0, -1), before);
   return raw;
  }
  await p.waitForTimeout(60);
 } while (performance.now() < deadline);
 assert.fail('No new command persisted after ' + before.length + ' commands');
}

async function resize(p, [width, height]) {
 await p.setViewportSize({width, height});
 await p.mouse.move(2, 2);
 await settle(p);
}

async function center(locator) {
 await locator.evaluate(el =>
  el.scrollIntoView({block: 'center', inline: 'nearest', behavior: 'instant'})
 );
 await settle(locator.page());
}

const dock = (p, i) => p.locator('.studio-dock button').nth(i).click();

async function holdTouch(p, button, ms = 530) {
 await center(button);
 const point = await button.evaluate(b => {
  const r = b.getBoundingClientRect();
  const x = r.x + r.width / 2;
  const y = r.y + r.height / 2;
  if (b.disabled || !b.contains(document.elementFromPoint(x, y))) {
   throw Error('Touch target is not reachable at center');
  }
  return {x, y};
 });
 const session = await p.context().newCDPSession(p);
 try {
  await session.send('Input.dispatchTouchEvent', {type: 'touchStart', touchPoints: [point]});
  await p.waitForTimeout(ms);
  await session.send('Input.dispatchTouchEvent', {type: 'touchEnd', touchPoints: []});
 } finally {
  await session.detach();
 }
}

/**
 * Samples a `9×5 = 45`-point interior grid across `selector` and asserts `elementFromPoint` hits `el.contains(hit)`.
 */
async function sampleGridHits45(p, selector) {
 return p.locator(selector).evaluateAll(elements => {
  const xs = [0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9];
  const ys = [0.18, 0.34, 0.5, 0.66, 0.82];
  let total = 0;
  let hits = 0;
  const misses = [];
  for (const el of elements) {
   const r = el.getBoundingClientRect();
   if (r.width <= 0 || r.height <= 0) {
    misses.push({label: el.innerText || el.ariaLabel || el.className, reason: 'zero-rect'});
    continue;
   }
   for (const fx of xs) {
    for (const fy of ys) {
     total++;
     const px = r.left + r.width * fx;
     const py = r.top + r.height * fy;
     const topEl = document.elementFromPoint(px, py);
     if (topEl && (el === topEl || el.contains(topEl))) {
      hits++;
     } else {
      misses.push({
       label: (el.innerText || el.ariaLabel || el.className).slice(0, 28),
       px: Math.round(px),
       py: Math.round(py),
       hitTag: topEl ? `${topEl.tagName}.${topEl.className}` : 'null'
      });
     }
    }
   }
  }
  return {count: elements.length, total, hits, misses: misses.slice(0, 6)};
 });
}

/**
 * Runtime computed `fontSize >= 12px` scanner across visible text nodes inside `rootSelector`.
 */
async function assertComputedFontFloor12(p, rootSelector = 'body') {
 const violations = await p.evaluate(sel => {
  const root = document.querySelector(sel);
  if (!root) return [];
  const bad = [];
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT);
  let node = walker.currentNode;
  while (node) {
   const el = node;
   if (
    el instanceof HTMLElement &&
    !el.classList.contains('sr-only') &&
    el.getClientRects().length > 0
   ) {
    const cs = getComputedStyle(el);
    if (cs.visibility !== 'hidden' && cs.display !== 'none' && Number(cs.opacity) > 0) {
     const directText = [...el.childNodes]
      .filter(n => n.nodeType === Node.TEXT_NODE)
      .map(n => n.textContent?.trim() ?? '')
      .join('');
     if (directText.length > 0) {
      const px = parseFloat(cs.fontSize);
      if (px > 0 && px < 11.95) {
       bad.push({
        tag: el.tagName,
        cls: String(el.className).slice(0, 40),
        text: directText.slice(0, 24),
        px
       });
      }
     }
    }
   }
   node = walker.nextNode();
  }
  return bad.slice(0, 10);
 }, rootSelector);
 assert.deepEqual(violations, [], `Runtime computed font-size < 12px: ${JSON.stringify(violations)}`);
}

// The standard run retains its cross-size resize checks. --matrix also runs
// every complete interaction in a fresh context at each individual viewport.
const matrix = process.argv.includes('--matrix');
const selected = process.env.M7_VIEWPORT;
const sizes = matrix ? NINE_VIEWPORTS.filter(v => !selected || v.join('x') === selected) : [null];
assert.ok(sizes.length);
const report = {
 suite: 'M8-UI5-Commercial-Gate',
 channel,
 engineVersion,
 key: manifest.key,
 coreBytes: manifest.coreBytes,
 largestWarmBytes: manifest.largestWarm,
 viewportsCovered: matrix ? sizes : NINE_VIEWPORTS,
 matrix,
 cases: []
};
assert.ok(report.coreBytes <= 6200000 && report.largestWarmBytes <= 4500000, 'Offline byte budget exceeded');

const failures = [];
const pattern = process.argv.slice(2).find(arg => arg !== '--matrix');
const filter = pattern ? new RegExp(pattern) : null;

await browserLab(async lab => {
 const {host} = lab;
 report.browser = lab.version;

 async function runCase(name, source, options, fn) {
  if (filter && !filter.test(name)) return;
  for (const size of sizes) await runAt(name, source, options, fn, size);
 }
 async function runAt(name, source, options, fn, size) {
  const label = size ? name + '-' + size.join('x') : name;
  if (size) options = {...options, width: size[0], height: size[1]};
  const g = source ? game(seed, source.log) : null;
  const rows = options.rawRows ?? (g ? [row('auto', g.snapshot())] : []);
  const v = await tab(lab, {sw: false, go: false, ...options, rows});
  const {page: p, errors} = v;
  const csp = [];
  await p.exposeFunction('reportUi5Csp', msg => csp.push(msg));
  await p.addInitScript(() =>
   document.addEventListener('securitypolicyviolation', e =>
    window.reportUi5Csp(e.violatedDirective)
   )
  );
  const offset = host.requests.length;
  const record = {name, ok: false, checks: {}, viewport: size};
  try {
   if (options.customUrl) {
    await p.goto(host.url + options.customUrl);
    if (!options.expectTitleFirst) {
     await v.ready();
    }
   } else {
    await v.start();
   }
   await settle(p);
   await fn({p, v, g, record, offset});
   if (size) assert.deepEqual(p.viewportSize(), {width: size[0], height: size[1]});
   record.layout = await assertLayout(p);
   const caseReqs = host.requests.slice(offset);
   const httpFailures = caseReqs.filter(r => r.status !== 200);
   Object.assign(record, {httpFailures, errors, csp});
   assert.deepEqual(httpFailures, [], `HTTP non-200 requests in ${name}: ${JSON.stringify(httpFailures)}`);
   assert.deepEqual(errors, [], `Console/page errors in ${name}: ${JSON.stringify(errors)}`);
   assert.deepEqual(csp, [], `CSP violations in ${name}: ${JSON.stringify(csp)}`);
   record.requests = caseReqs.length;
   record.ok = true;
   console.log(`PASS [${channel}] ${label}`);
  } catch (err) {
   failures.push(label);
   record.failure = String(err?.stack ?? err).slice(0, 1800);
   console.error(`FAIL [${channel}] ${label}\n`, record.failure);
   await screenshot(p, `ui5-fail-${channel}-${label}`).catch(() => {});
  } finally {
   host.setOnline(true);
   await v.close();
   report.cases.push(record);
  }
 }

 // 1. All 9 Viewports HUD, Locations Pill, Bottom Dock & Radial Ring Zero-Collision Sweep (F02, R04, R05, F07, R10, F10-1)
 await runCase('01-nine-viewports-hud-dock-ring', null, {still: false}, async ({p, record}) => {
  const sweep = [];
  for (const vp of matrix ? [record.viewport] : NINE_VIEWPORTS) {
   await resize(p, vp);
   await assertComputedFontFloor12(p);

   const boxes = await p.evaluate(() => {
    const inter = (a, b) =>
     a && b
      ? Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left)) *
        Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top))
      : 0;
    const hud = document.querySelector('.ui2-hud')?.getBoundingClientRect();
    const leftStack = document.querySelector('.scene-left-stack')?.getBoundingClientRect();
    const dockEl = document.querySelector('.studio-dock')?.getBoundingClientRect();
    const advEl = document.querySelector('.ui2-advance-wrap')?.getBoundingClientRect();

    // R10: Resource numerals & units must stay single-line (all client rects on the same vertical row)
    const splitResources = [...document.querySelectorAll('.ui2-resources button > span')].filter(el => {
     const range = document.createRange();
     range.selectNodeContents(el);
     const rects = [...range.getClientRects()].filter(r => r.width > 0 && r.height > 0);
     if (rects.length <= 1) return false;
     const baseMidY = rects[0].top + rects[0].height / 2;
     return rects.some(r => Math.abs(r.top + r.height / 2 - baseMidY) > 6);
    }).length;

    return {
     hudVsLeftOverlap: Math.round(inter(hud, leftStack)),
     dockVsAdvOverlap: Math.round(inter(dockEl, advEl)),
     splitResources,
     dockRows:[...document.querySelectorAll('.studio-dock button')].filter(b=>b.offsetWidth).map(b=>{
      const r=b.getBoundingClientRect(),labels=[],walker=document.createTreeWalker(b,NodeFilter.SHOW_TEXT);
      for(let node;node=walker.nextNode();){
       if(!node.textContent.trim()||node.parentElement.closest('svg'))continue;
       const range=document.createRange();range.selectNodeContents(node);
       labels.push(...[...range.getClientRects()].filter(t=>t.width&&t.height).map(t=>Math.round(t.top+t.height/2)));
      }
      return {top:Math.round(r.top),height:Math.round(r.height),lines:new Set(labels).size};
     })
    };
   });

   if(vp[0]>=360&&vp[0]<=390){
    assert.equal(boxes.dockRows.length,4);
    assert.equal(new Set(boxes.dockRows.map(b=>b.top+'/'+b.height)).size,1);
    assert.ok(boxes.dockRows.every(b=>b.lines===1),JSON.stringify(boxes.dockRows));
   }
   assert.equal(boxes.hudVsLeftOverlap, 0, `HUD overlapped Locations stack at ${vp}`);
   assert.equal(boxes.dockVsAdvOverlap, 0, `Dock overlapped Advance button at ${vp}`);
   assert.equal(boxes.splitResources, 0, `Resource digits wrapped across lines at ${vp}`);

   // 45-point hit sampling on Locations button and all 4 bottom Dock buttons (including Journal at 320x568!)
   const locHits = await sampleGridHits45(p, '.scene-tools button:visible');
   assert.equal(locHits.hits, locHits.total, `Locations button occluded at ${vp}: ${JSON.stringify(locHits)}`);
   const dockHits = await sampleGridHits45(p, '.studio-dock button:visible');
   assert.equal(dockHits.count, 4);
   assert.equal(dockHits.hits, 180, `Dock buttons occluded at ${vp}: ${JSON.stringify(dockHits)}`);

   sweep.push({vp, ...boxes, locHits: locHits.hits, dockHits: dockHits.hits});
  }

  // F07: HUD gold numeral luminance contrast >= 7:1 against dark walnut `.ui2-resources` button
  const goldContrast = await p.evaluate(() => {
   const lum = ([r, g, b]) => {
    const f = c => {
     const s = c / 255;
     return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
    };
    return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
   };
   const btn = document.querySelector('.ui2-resources button');
   const bgMatch = getComputedStyle(btn).backgroundColor.match(/\d+(\.\d+)?/g)?.map(Number) ?? [28, 20, 14];
   const bgLum = lum(bgMatch);
   // Mid-stop `#fde68a` (253, 230, 138) of `.ui2-resources .ui4-display-numeral.is-gold`
   const fgLum = lum([253, 230, 138]);
   return Number(((Math.max(fgLum, bgLum) + 0.05) / (Math.min(fgLum, bgLum) + 0.05)).toFixed(2));
  });
  assert.ok(goldContrast >= 7.0, `Expected HUD gold numeral contrast >= 7:1, got ${goldContrast}`);

  // F10-1: 390x844 RadialActorRing accurate viewport anchoring via `canvas.getBoundingClientRect()`
  if (!matrix) await resize(p, [390, 844]);
  await dock(p, 0);
  await p.locator('.poster-card:visible').first().click();
  const hasLocate = await p.locator('.ui2-stage-controls button', {hasText: /定位|Locate/}).count();
  await p.locator('.stage-hub-close').click();
  await settle(p);
  record.checks = {sweepCount: sweep.length, dock:sweep.map(({vp,dockRows})=>({vp,dockRows})), goldContrast, hasLocate};
 });

 // 2. PartnerProfile P1 Triple Fix + Wardrobe & 16-Accessory Showcase (F01, R01, R02, R03, F08, F10, R11)
 await runCase(
  '02-partner-profile-subtabs-latch-touch-wardrobe',
  researchReady,
  {width: 390, height: 844, touch: true},
  async ({p, record}) => {
   await dock(p, 0);
   await p.locator('.poster-card:visible').filter({hasText: 'DeepSeek'}).first().click();
   await p.locator('.ui2-profile-shell').waitFor();
   await settle(p);

   // F10: Localized Chinese `工具卡槽` (zero raw `Agent Harness` in zh-CN mode)
   const zhProfileText = await p.locator('.ui2-profile-shell').innerText();
   assert.ok(!zhProfileText.includes('Agent Harness'), 'Raw English "Agent Harness" leaked in zh-CN profile');

   // F01 + R01: Across all 5 portrait viewports (320x568..768x1024), `.ui2-stage-meta` & `.ui2-subtabs` have 0 overlap and 180/180 9x5 subtab hits!
   const portraitChecks = [];
   for (const vp of matrix ? [record.viewport] : PORTRAIT_DRAWER_VIEWPORTS) {
    await resize(p, vp);
    await p.locator('.ui2-subtabs').evaluate(el =>
     el.scrollIntoView({block: 'center', inline: 'nearest', behavior: 'instant'})
    );
    await settle(p);
    const metaOverlap = await p.evaluate(() => {
     const a = document.querySelector('.ui2-stage-meta')?.getBoundingClientRect();
     const b = document.querySelector('.ui2-subtabs')?.getBoundingClientRect();
     if (!a || !b) return 0;
     return (
      Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left)) *
      Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top))
     );
    });
    assert.equal(metaOverlap, 0, `.ui2-stage-meta overlapped .ui2-subtabs at ${vp}`);

    const tabHits = await sampleGridHits45(p, '.ui2-subtabs [role="tab"]');
    assert.equal(tabHits.count, 4);
    assert.equal(tabHits.hits, 180, `Subtabs missed 9x5 hit points at ${vp}: ${JSON.stringify(tabHits)}`);
    await assertComputedFontFloor12(p, '.ui2-profile-shell');
    portraitChecks.push({vp, hits: tabHits.hits});
   }

   if (!matrix) await resize(p, [390, 844]);

   // F08: Workstation pin buttons `#1~#16` all >= 44x44px
   await p.locator('.ui2-subtabs [role="tab"]').nth(0).click();
   await settle(p);
   const pinBtns = p.locator('.desk-pins button');
   if ((await pinBtns.count()) > 0) {
    const minPin = await pinBtns.evaluateAll(btns => {
     const rects = btns.map(b => b.getBoundingClientRect());
     return {
      minW: Math.min(...rects.map(r => r.width)),
      minH: Math.min(...rects.map(r => r.height))
     };
    });
    assert.ok(minPin.minW >= 43.9 && minPin.minH >= 43.9, `Desk pin button < 44px: ${JSON.stringify(minPin)}`);
   }

   // Stage 3 Wardrobe Drawer & 16 Universal Accessories (0 extra `<img>` tags on stage actor)
   const wardrobeBtn = p.locator('[data-wardrobe-toggle]');
   assert.equal(await wardrobeBtn.count(), 1);
   {
    await center(wardrobeBtn);
    await wardrobeBtn.click();
    await p.locator('.ui5-wardrobe-drawer').waitFor();
    const before = JSON.parse((await slots(p)).auto.text);
    const glassesTile = p.locator('[data-wardrobe-accessory="acc_bluelight_glasses"]');
    await center(glassesTile);
    await glassesTile.click();
    await settle(p);
    await p.locator('.ui3-profile-stage-hero .ui5-stage-actor [data-accessory-svg="acc_bluelight_glasses"]').waitFor();
    const saved = await savedCommand(p, before.commands);
    const after = JSON.parse(saved);
    assert.deepEqual(after.commands.slice(before.commands.length),
     [{type: 'staff', action: 'accessory', character: 'bluewhale', accessory: 'acc_bluelight_glasses'}]);
    const restored = restore(c, saved).state;
    assert.equal(restored.campaign.wardrobe.accessories.bluewhale, 'acc_bluelight_glasses');
    assert.equal(hash(restored), after.stateHash);
    record.wardrobeHash = after.stateHash;
    if(await p.evaluate(()=>innerWidth<=859&&innerHeight>innerWidth)){
     const preview=await p.locator('.ui3-profile-stage-hero .ui2-stage-art img').evaluate(img=>{
      const r=img.getBoundingClientRect(),stage=img.closest('aside').getBoundingClientRect();
      const meta=document.querySelector('.ui2-stage-meta').getBoundingClientRect();
      return {height:Math.min(innerHeight,r.bottom,meta.top,stage.bottom)-Math.max(0,r.top,stage.top),ready:img.naturalHeight>0};
     });
     assert.ok(preview.ready&&preview.height>=120,JSON.stringify(preview));
     const tabs=await sampleGridHits45(p,'.ui2-subtabs [role="tab"]');
     assert.equal(tabs.hits,180,JSON.stringify(tabs));
     record.checks.fitting={...preview,hits:tabs.hits};
     await screenshot(p,'fitting-'+(await p.evaluate(()=>innerWidth)));
    }
    assert.equal(
     await p.locator('.ui3-profile-stage-hero .ui2-stage-art img').count(),
     1,
     'Accessory overlay must use <svg>, never adding extra <img> tags'
    );
   }

   // R03 + R02 + R11: Model version 500ms touch hold protection + Enter repeat keyup latch + localized ritual title
   await p.locator('.ui2-subtabs [role="tab"]').nth(1).click();
   await settle(p);
   const researchTab = p.locator('.ui2-version-tabs [role="tab"]').filter({hasText:/待研发|Research/});
   assert.equal(await researchTab.count(),1);
   await researchTab.click();
   const unlockBtn = p.locator('.ui2-version-footer button.primary:enabled');
   await unlockBtn.waitFor();
   assert.equal(await unlockBtn.count(),1);
   assert.match(await unlockBtn.innerText(),/研发解锁|Research/);
   const before = (await slots(p)).auto.text;
   await holdTouch(p, unlockBtn, 560);
   await p.waitForTimeout(350);
   assert.equal((await slots(p)).auto.text,before,'R03: long press changed the save');
   await center(unlockBtn);
   await unlockBtn.focus();
   await p.keyboard.down('Enter');
   const mid = JSON.parse(await savedCommand(p,JSON.parse(before).commands));
   assert.deepEqual(mid.commands.at(-1),{type:'campaign',action:'unlock',id:'bluewhale.r1'});
   await unlockBtn.waitFor();
   assert.match(await unlockBtn.innerText(),/切换|Switch/);
   await unlockBtn.focus();
   await unlockBtn.evaluate(el=>el.addEventListener('keydown',e=>el.dataset.repeat=String(e.repeat),{once:true}));
   await p.keyboard.down('Enter');
   await p.keyboard.down('Enter');
   assert.equal(await unlockBtn.getAttribute('data-repeat'),'true');
   await p.waitForTimeout(350);
   assert.deepEqual(JSON.parse((await slots(p)).auto.text),mid);
   const unlocked=restore(c,JSON.stringify(mid)).state;
   assert.equal(unlocked.actors.find(a=>a.id==='bluewhale').version,'bluewhale.v3');
   assert.equal(unlocked.campaign.research,researchReady.state.campaign.research-10);
   assert.equal(Math.round(unlocked.cash*100),Math.round(researchReady.state.cash*100)-60000);
   await p.keyboard.up('Enter');
   await p.keyboard.press('Enter');
   const ritualDialog=p.locator('.ui2-ritual-dialog[open]');
   await ritualDialog.waitFor({timeout:6000});
   const ritualHeading=(await ritualDialog.locator('h2').allInnerTexts()).join(' · ');
   assert.match(ritualHeading,/DeepSeek R1/);
   assert.doesNotMatch(ritualHeading,/bluewhale\.r1/i);
   const switched=JSON.parse(await savedCommand(p,mid.commands));
   assert.deepEqual(switched.commands.at(-1),{type:'campaign',action:'switch',id:'bluewhale',target:'bluewhale.r1'});
   await ritualDialog.locator('.ui2-ritual-skip').click();
   if(!matrix){
    await resize(p,[1280,800]);
    record.collection=await fittingCase(host,p,savedCommand);
   }
   Object.assign(record.checks,{portraitChecks,holdMs:560,holdFee:0,repeatUnlocks:1,ritualHeading,switchHash:switched.stateHash});
  }
 );

 // 3. Theater WCAG Light-Theme Contrast, No Auto-Tooltip Occlusion, Short-Landscape Defense & Esc Focus Return (F03, R09, F04, F05, F06, R06, R08)
 await runCase('03-event-theater-contrast-tooltip-tone', at(12), {dark: false}, async ({p, record}) => {
  const opts = p.locator('.ui4-option-blade');
  await opts.first().waitFor();

  // F05: First-frame programmatic focus MUST NOT pop `#ui3-smart-tooltip` over sibling options
  const tipOpenOnMount = await p.evaluate(
   () => document.querySelector('#ui3-smart-tooltip')?.getAttribute('data-open') === 'true'
  );
  assert.equal(tipOpenOnMount, false, 'F05: SmartTooltip auto-opened on first frame of theater');
  const bladeHits = await sampleGridHits45(p, '.ui4-option-blade');
  assert.equal(bladeHits.hits, bladeHits.total, `Theater option blades occluded: ${JSON.stringify(bladeHits)}`);

  // F04: Option with negative quality impact (`质量 -7`) uses `tone-warn`, and light-theme badge contrast >= 4.5:1
  const toneAndContrast = await p.evaluate(() => {
   const lum = ([r, g, b]) => {
    const f = c => {
     const s = c / 255;
     return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
    };
    return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
   };
   const badges = [...document.querySelectorAll('.ui4-cinematic-theater .ui3-theater-opt-badge')];
   return badges.map(b => {
    const fg = getComputedStyle(b).color.match(/\d+(\.\d+)?/g)?.map(Number) ?? [255, 255, 255];
    // Effective dark theater card surface (~rgb(24, 18, 14)) blended with badge alpha fill
    const fgLum = lum(fg);
    const bgLum = lum([30, 22, 18]);
    const ratio = Number(((Math.max(fgLum, bgLum) + 0.05) / (Math.min(fgLum, bgLum) + 0.05)).toFixed(2));
    return {text: b.textContent?.trim() ?? '', className: b.className, ratio};
   });
  });
  for (const item of toneAndContrast) {
   assert.ok(item.ratio >= 4.5, `F04: Theater badge contrast < 4.5:1 in light theme: ${JSON.stringify(item)}`);
   if (/-\d/.test(item.text)) {
    assert.match(item.className, /tone-warn/, `F04: Negative penalty option used positive tone: ${JSON.stringify(item)}`);
   }
  }

  // Hovering option morphs Plan A `CharacterStageActor` procedural expression (`VG-20` live E2E)
  await opts.nth(0).hover();
  await settle(p);
  assert.ok((await p.locator('.ui4-cinematic-theater .ui5-stage-actor').count()) >= 1);
  record.checks = {toneAndContrast, bladeHits: bladeHits.hits};
 });

 await runCase('04-defense-short-landscapes-and-reasons', trial, {width: 667, height: 375, english: true}, async ({p, record}) => {
  await dock(p, 1);
  await p.locator('.metro-entry:visible').click();
  await p.locator('.ui3-landmark-envelope[data-tender="city:1:1"]').click();
  const opts = p.locator('.ui4-option-blade');
  await opts.first().waitFor();

  const defenseChecks = [];
  for (const vp of matrix ? [record.viewport] : [
   [568, 320],
   [667, 375],
   [320, 568],
   [844, 390]
  ]) {
   await resize(p, vp);
   // F03 + R09: Focus disabled Option 1 and verify explicit disabled reason (never neutral "Clause preview")
   await p.keyboard.press('1');
   await settle(p);
   const previewNote = await p.locator('.ui4-theater-disabled-note, .ui3-theater-preview-note').first().innerText();
   assert.doesNotMatch(previewNote, /Clause preview|条款预演/i, `F03/R09: Neutral fallback shown on disabled option at ${vp}: ${previewNote}`);
   assert.match(previewNote, /written|fallback|energy|contract|requirement|保底|精力|条件/i);

   // F06 + R06: Portrait head top never collides with Speaker Picker, and prompt + Option 4 are reachable
   const geom = await p.evaluate(() => {
    const picker = document.querySelector('.ui4-letterbox-speaker-select, .ui3-theater-speaker-picker')?.getBoundingClientRect();
    const actorImg = document.querySelector('.ui4-cinematic-portrait.is-lead .ui5-stage-actor > img, .ui3-theater-actor-wrap img')?.getBoundingClientRect();
    let headPickerOverlap = 0;
    if (picker && actorImg && picker.width > 0 && actorImg.width > 0) {
     // Top 18% of portrait above eye-line crown
     const headBottom = actorImg.top + actorImg.height * 0.18;
     headPickerOverlap =
      Math.max(0, Math.min(picker.right, actorImg.right) - Math.max(picker.left, actorImg.left)) *
      Math.max(0, Math.min(picker.bottom, headBottom) - Math.max(picker.top, actorImg.top));
    }
    const promptText = document.querySelector('.ui4-dialogue-coffer p, .ui3-theater-client-bubble p')?.textContent?.trim() ?? '';
    return {headPickerOverlap: Math.round(headPickerOverlap), hasPrompt: promptText.length > 0};
   });
   assert.equal(geom.headPickerOverlap, 0, `R06: Portrait head collided with Speaker Picker at ${vp}`);
   assert.ok(geom.hasPrompt);
   await assertComputedFontFloor12(p, '.ui4-cinematic-theater');
   defenseChecks.push({vp, previewNote: previewNote.slice(0, 48)});
  }
  record.checks = {defenseChecks};
 });

 await runCase('05-scope-esc-focus-and-drawer-inspect', at(14), {}, async ({p, record}) => {
  await dock(p, 1);
  await p.locator('.commission-tabs button').nth(1).click();
  await p.locator('.commission-card[data-job="4-0"]').click();
  const expandBtn = p.locator('.ui4-theater-expand-btn');
  await expandBtn.waitFor();
  await expandBtn.click();
  await p.locator('.ui4-cinematic-theater .ui4-option-blade').first().waitFor();

  // Move the pointer off the trigger. A hover tooltip consumes Escape
  // by design, so exercise the theater itself with a single keypress.
  await p.mouse.move(1,1);
  await p.locator('.ui4-cinematic-theater:focus-within').waitFor();
  await p.locator('#ui3-smart-tooltip.is-open').waitFor({state:'hidden'});
  // R08: Pressing Escape from widescreen scope negotiation restores focus accurately to `.ui4-theater-expand-btn`
  await p.keyboard.press('Escape');
  await p.locator('.ui4-cinematic-theater').waitFor({state: 'hidden'});
  await settle(p);
  const restored = await p.evaluate(() =>
   Boolean(document.activeElement?.classList.contains('ui4-theater-expand-btn'))
  );
  assert.ok(restored, 'R08: Focus did not return to .ui4-theater-expand-btn after Escape');

  // F11: Inspect mode `ⓘ` allows pure group tab switching, and external Advance auto-resets `ⓘ`
  await p.locator('[data-drawer-back]').click();
  await p.locator('.commission-tabs button').first().waitFor();
  const inspectBtn = p.locator('[data-inspect-toggle]');
  await inspectBtn.click();
  assert.equal(await inspectBtn.getAttribute('aria-pressed'), 'true');
  await p.locator('.commission-tabs button').nth(0).click();
  assert.equal(await p.locator('.commission-tabs button').nth(0).getAttribute('aria-pressed'), 'true');
  await p.locator('.advance-period:enabled').first().click();
  await settle(p);
  assert.equal(await inspectBtn.getAttribute('aria-pressed'), 'false', 'F11: External advance must auto-exit inspect mode');
  record.checks = {restored};
 });

 // 4. Secondary Panels: OfficeEditor First-Screen Cards (F08), Constellation Focus Scroll (R07), Metro Mobile Smoke/Scout (F09), Seal Threshold (F11)
 await runCase('06-office-constellation-metro-seal', scout, {width: 360, height: 640, touch: true}, async ({p, record}) => {
  const studio=p.locator('.workshop canvas[data-desk-layers*="ui5-studio:basic-back"][data-ornaments*="fg-brass-pendant-lamps"][data-ornaments*="fg-pothos-canopy"]');
  await studio.waitFor();
  record.studio=await studio.getAttribute('data-desk-layers');
  // F08: Mobile OfficeEditor folds verbose prose so >= 1 row of `.ui2-furn-card` is visible on first screen
  await p.locator('.ui2-hud-icon[aria-label*="终端"], .ui2-hud-icon[aria-label*="terminal"]').click();
  await p.locator('.ui2-terminal-grid button').first().click();
  await p.locator('.office-editor').waitFor();
  await settle(p);
  const firstScreenFurn = await p.evaluate(() => {
   const cards = [...document.querySelectorAll('.office-editor .ui2-furn-card')];
   return cards.filter(c => {
    const r = c.getBoundingClientRect();
    return r.width > 0 && r.top >= 0 && r.bottom <= innerHeight;
   }).length;
  });
  assert.ok(firstScreenFurn >= 1, `F08: Expected >= 1 visible furniture card on first screen, got ${firstScreenFurn}`);
  const beforeTheme = JSON.parse((await slots(p)).auto.text);
  const eraButton = p.locator('[data-era-theme="studio"]');
  await eraButton.click();
  await p.locator('[data-era-theme="studio"][aria-pressed="true"]').waitFor();
  await settle(p);
  const themed = await savedCommand(p, beforeTheme.commands);
  const themeState = restore(c, themed).state;
  assert.deepEqual(JSON.parse(themed).commands.slice(beforeTheme.commands.length),
   [{type: 'office', action: 'decorTheme', era: 'studio', vinylTrack: 'auto'}]);
  assert.equal(themeState.campaign.wardrobe.furnitureEra, 'studio');
  record.themeHash = hash(themeState);
  await p.keyboard.press('Escape');
  await p.locator('.office-editor').waitFor({state: 'hidden'});
  await settle(p);

  // R07: Tech constellation keyboard focus keeps `button + .ui4-node-caption + 4px focus ring` inside scroll container
  if (!matrix) await resize(p, [390, 844]);
  await dock(p, 2);
  await p.locator('.stage-hub[open] [role=tablist] button:visible').nth(2).click();
  const nodes = p.locator('[data-sw-node]');
  await nodes.first().waitFor();
  const count = await nodes.count();
  for (const idx of [0, 5, 11, count - 1]) {
   await nodes.nth(idx).focus();
   await p.waitForTimeout(120);
   const fit = await nodes.nth(idx).evaluate(btn => {
    const scroller = btn.closest('.ui4-tech-constellation-scroll');
    const sr = scroller.getBoundingClientRect();
    const br = btn.getBoundingClientRect();
    const cr = btn.querySelector('.ui4-node-caption')?.getBoundingClientRect() ?? br;
    const unionLeft = Math.min(br.left, cr.left) - 4;
    const unionRight = Math.max(br.right, cr.right) + 4;
    return {
     leftMargin: Math.round(unionLeft - sr.left),
     rightMargin: Math.round(sr.right - unionRight)
    };
   });
   assert.ok(fit.leftMargin >= -2 && fit.rightMargin >= -2, `R07: Focused constellation node/caption clipped at idx ${idx}: ${JSON.stringify(fit)}`);
  }
  await p.locator('.stage-hub-close').click();
  await settle(p);

  // F09: Mobile MetroPanorama hides `.ui3-chimney-smoke` & keeps `gapToScout >= 6px`
  await dock(p, 1);
  await p.locator('.metro-entry:visible').click();
  await p.locator('.ui3-metro-panorama').waitFor();
  await settle(p);
  const metroMobile = await p.evaluate(() => {
   const smoke = document.querySelector('.ui3-chimney-smoke');
   const smokeHidden = !smoke || getComputedStyle(smoke).display === 'none';
   const scoutImg = document.querySelector('[data-scout-chibi="kimi"] img');
   const sr = scoutImg?.getBoundingClientRect();
   const lr = scoutImg?.closest('.ui3-landmark-node')?.querySelector('.ui3-landmark-body')?.getBoundingClientRect();
   return {
    smokeHidden,
    gapToScout: sr && lr ? Math.round((sr.left - lr.right) * 10) / 10 : null
   };
  });
  if (p.viewportSize().width <= 639) assert.ok(metroMobile.smokeHidden, 'F09: .ui3-chimney-smoke must be hidden on mobile');
  assert.ok(metroMobile.gapToScout !== null && metroMobile.gapToScout >= 6, `F09: Expected gapToScout >= 6px, got ${metroMobile.gapToScout}`);
  record.checks = {firstScreenFurn, metroMobile};
 });

 // 5. UI 5.0 E2E Showcase: Brass Rocker, Enamel Token Drag, Vinyl Jukebox, Share Poster PNG, Title Screen & Live Dango Clash
 await runCase('07-ui5-drag-jukebox-poster-english-lexical', late, {english: true, still: false}, async ({p, record}) => {
  const agi=p.locator('.workshop canvas[data-desk-layers*="ui5-agi:basic-back"][data-desk-layers*="ui5-agi:basic-front"]');
  await agi.waitFor();
  record.agi=await agi.getAttribute('data-desk-layers');
  await screenshot(p,'agi-'+p.viewportSize().width);
  // Bidirectional lexical scan: English mode HUD + TacticalDrawer + Jukebox + Journal Album has 0 CJK leaks!
  const assertZeroCjkVisible = async label => {
   const leaks = await p.evaluate(() => {
    const cjk = /[\u4e00-\u9fff]/;
    const found = [];
    for (const el of document.querySelectorAll('button, h1, h2, h3, h4, b, small, span, p, [aria-label], [data-tip]')) {
     if (!(el instanceof HTMLElement) || el.getClientRects().length === 0) continue;
     const aria = el.getAttribute('aria-label') ?? '';
     const tip = el.getAttribute('data-tip') ?? '';
     const direct = [...el.childNodes]
      .filter(n => n.nodeType === Node.TEXT_NODE)
      .map(n => n.textContent ?? '')
      .join('');
     for (const sample of [direct, aria, tip]) {
      if (cjk.test(sample)) {
       found.push(sample.trim().slice(0, 36));
       break;
      }
     }
     if (found.length >= 5) break;
    }
    return found;
   });
   assert.deepEqual(leaks, [], `CJK leak in English surface (${label}): ${JSON.stringify(leaks)}`);
  };

  await assertZeroCjkVisible('HUD');

  // Open TacticalDrawer -> verify Kraft Dossier, Enamel Token & Brass Dual-State Rocker + Drag Ghost
  await dock(p, 1);
  await p.locator('.commission-tabs button').nth(0).click();
  await p.locator('.commission-card.ui5-kraft-dossier').first().waitFor();
  await p.locator('.commission-card[data-job="204-3"]').click();
  await p.locator('.ui5-enamel-token').first().waitFor();
  await assertZeroCjkVisible('CommissionWorkbench');

  // Pick up an enamel token with real mouse drag toward the live workshop canvas -> verify `.ui5-drag-chibi-ghost` activates!
  const token = p.locator('.ui5-enamel-token:enabled').first();
  await settle(p);
  const dragSave = (await slots(p)).auto.text;
  await center(token);
  await token.hover();
  // A tray hover can reflow the compact preview. Read the hit and the point
  // in the same frame after that layout settles, then observe the real press.
  await settle(p);
  const start = await token.evaluate(el => {
   const rect = el.getBoundingClientRect();
   const x = rect.left + rect.width / 2, y = rect.top + rect.height / 2;
   if (el.disabled || !el.contains(document.elementFromPoint(x, y))) throw Error('Teammate token is occluded');
   window.observedTrayPress = null;
   window.addEventListener('pointerdown', e => {
    window.observedTrayPress = e.target.closest('[data-token-actor]')?.dataset.tokenActor ?? null;
   }, {capture: true, once: true});
   return {x, y, id: el.dataset.tokenActor};
  });
  await p.mouse.move(start.x, start.y);
  await p.mouse.down();
  record.picked = await p.evaluate(() => window.observedTrayPress);
  assert.equal(record.picked, start.id, 'Drag must start on the visible teammate token');
  const {width, height} = p.viewportSize();
  await p.mouse.move(Math.min(420, width * 0.68), Math.min(360, height * 0.45), {steps: 8});
  await p.locator('.ui5-drag-chibi-ghost').waitFor({timeout: 2000});
  const ghostVisible = await p.locator('.ui5-drag-chibi-ghost').count();
  assert.equal(ghostVisible, 1, 'Expected .ui5-drag-chibi-ghost while dragging teammate token');
  assert.equal((await slots(p)).auto.text, dragSave, 'A hover must not persist any command');
  record.hoverHash = JSON.parse(dragSave).stateHash;
  await p.mouse.up();
  await settle(p);

  // Assign 1 teammate and toggle Walnut-Brass Dual-State Rocker (`worker -> reviewer`)
  if ((await p.locator('[data-squad-actor]').count()) === 0) {
   await p.locator('.ui5-enamel-token:not(.is-selected):enabled').first().click();
  }
  const roleRocker = p.locator('[data-brass-rocker="role"]').first();
  await roleRocker.waitFor();
  const stateBefore = await roleRocker.getAttribute('data-active-state');
  await roleRocker.click();
  const stateAfter = await roleRocker.getAttribute('data-active-state');
  assert.notEqual(stateAfter, stateBefore, 'Brass role rocker did not toggle state');
  await p.locator('[data-drawer-close]').click();
  await settle(p);

  // Open 4-Track Lo-Fi Vinyl Jukebox -> lock `jade_canal` -> verify spinning disc & 0 CJK leaks
  if (await p.locator('[data-open-jukebox]').isVisible()) {
   await p.locator('[data-open-jukebox]').click();
  } else {
   await p.getByRole('button', {name: 'Studio terminal'}).click();
   await p.locator('[data-terminal-jukebox]').click();
  }
  await p.locator('dialog.ui5-jukebox-dialog[open]').waitFor();
  await assertComputedFontFloor12(p, 'dialog.ui5-jukebox-dialog');
  await assertZeroCjkVisible('VinylJukebox');
  const beforeVinyl = (await slots(p)).auto.text;
  // A responsive canvas can put different desks at these coordinates.
  // Only releasing over a workstation may append a pin to the saved log.
  const beforeDrop = JSON.parse(dragSave).commands;
  const afterDrop = JSON.parse(beforeVinyl).commands;
  assert.deepEqual(afterDrop.slice(0, beforeDrop.length), beforeDrop);
  record.dropCommands = afterDrop.slice(beforeDrop.length);
  assert.ok(record.dropCommands.length <= 1);
  for (const cmd of record.dropCommands) {
   assert.deepEqual([cmd.type, cmd.action, cmd.id], ['campaign', 'pin', 'bluewhale']);
   assert.match(cmd.target, /^work-\d+$/);
  }
  await p.locator('[data-vinyl-track="jade_canal"]').click();
  await settle(p);
  const vinyl = await savedCommand(p, JSON.parse(beforeVinyl).commands);
  assert.deepEqual(JSON.parse(vinyl).commands.at(-1), {
   type: 'office', action: 'decorTheme', era: restore(c, beforeVinyl).state.campaign.wardrobe.furnitureEra,
   vinylTrack: 'jade_canal'
  });
  assert.equal(restore(c, vinyl).state.campaign.wardrobe.vinylTrack, 'jade_canal');
  record.vinylHash = JSON.parse(vinyl).stateHash;
  assert.equal(await p.locator('.ui5-jukebox-shell').getAttribute('data-playing'), 'true');
  assert.equal(await p.locator('.ui5-vinyl-disc.is-spinning').count(), 1);
  await p.locator('dialog.ui5-jukebox-dialog .dialog-head button').click();
  await settle(p);

  // Open Journal Album -> Export 1200x675 Commemorative PNG Poster (100% strict-CSP compliant)
  await dock(p, 3);
  await p.locator('[data-tab-id="album"]').click();
  const shareBtn = p.locator('[data-share-poster="polaroid"]');
  await shareBtn.waitFor();
  const downloadPromise = p.waitForEvent('download', {timeout: 8000});
  await shareBtn.click();
  const download = await downloadPromise;
  assert.match(download.suggestedFilename(), /^out-of-tokens-.*\.png$/);
  const dlPath = await download.path();
  assert.ok(dlPath, 'Expected completed local PNG download');

  if(!matrix)record.spatial=await spatialCase(host,p,late);
  record.checks = {
   rockerToggled: `${stateBefore}->${stateAfter}`,
   posterFilename: download.suggestedFilename()
  };
 });

 // 6. Dynamic Cast Title Screen (`?title=1`): 0 Deferred Neighbor Leaks, >= 44x44px Hit Areas & Clean Entry
 await runCase(
  '08-title-screen-zero-neighbor-leak',
  null,
  {customUrl: '?title=1', expectTitleFirst: true, still: false},
  async ({p, offset, record}) => {
   const titleDialog = p.locator('.ui5-title-screen');
   await titleDialog.waitFor();
   await settle(p);
   await assertComputedFontFloor12(p, '.ui5-title-screen');

   // Verify all buttons on TitleScreen >= 44x44px and pass 45-point hit sampling
   const btnSizes = await p.locator('.ui5-title-screen button').evaluateAll(btns =>
    btns.map(b => {
     const r = b.getBoundingClientRect();
     return {w: Math.round(r.width), h: Math.round(r.height)};
    })
   );
   assert.ok(
    btnSizes.every(s => s.w >= 44 && s.h >= 44),
    `Title screen button < 44x44px: ${JSON.stringify(btnSizes)}`
   );
   // Worst-case composite of the translucent card over pure white,
   // including every gradient stop on the heading and primary button.
   const contrast=await p.locator('.ui5-title-content').evaluate(card=>{
    const rgb=s=>s.match(/[0-9.]+/g).map(Number);
    const blend=([r,g,b,a=1],base)=>[r,g,b].map((n,i)=>a*n+(1-a)*base[i]);
    const lum=c=>c.reduce((s,x,i)=>s+[.2126,.7152,.0722][i]*(x<=10.31475?x/3294.6:((x/255+.055)/1.055)**2.4),0);
    const stops=s=>(s.match(/rgba?\([^)]+\)/g)??[]).map(rgb);
    const bg=blend(rgb(getComputedStyle(card).backgroundColor),[255,255,255]);
    return [...card.querySelectorAll('button,h1,.ui5-title-eyebrow,.ui5-title-sub')].map(el=>{
     const style=getComputedStyle(el),inks=stops(style.backgroundImage);
     const text=el.tagName==='H1'?inks:[rgb(style.color).slice(0,3)];
     const backgrounds=el.tagName==='BUTTON'&&inks.length?inks:[blend(rgb(style.backgroundColor),bg)];
     return Math.min(...text.flatMap(ink=>backgrounds.map(b=>(Math.max(lum(ink),lum(b))+.05)/(Math.min(lum(ink),lum(b))+.05))));
    });
   });
   assert.ok(contrast.length===btnSizes.length+3&&contrast.every(n=>Number.isFinite(n)&&n>=7),JSON.stringify(contrast));
   const titleHits = await sampleGridHits45(p, '.ui5-title-screen button');
   assert.equal(titleHits.hits, titleHits.total);

   // Verify ZERO deferred neighbor character requests (`grok`, `glm`, `minimax`, `seedance`, `gemini`)
   const titleReqs = host.requests.slice(offset).map(r => r.file);
   const leakedNeighbors = titleReqs.filter(f =>
    /\/(?:grok|glm|minimax|seedance|gemini)(?:\/|-|\.)/.test(f)
   );
   assert.deepEqual(leakedNeighbors, [], `Deferred neighbor assets leaked on Title Screen: ${JSON.stringify(leakedNeighbors)}`);

   // Click Continue -> enters live workshop cleanly
   await p.locator('[data-title-continue]').click();
   await p.locator('.ui5-title-screen').waitFor({state: 'hidden'});
   await p.locator('.workshop canvas').first().waitFor();
   record.checks = {buttons: btnSizes.length, leakedNeighbors: 0,contrast,minContrast:Math.min(...contrast)};
  }
 );

 // 7. Live 4.6s Jelly Dango Arena Clash (`1x -> 2x`, `Skip`, Poster Button) & `?motion=still` Instant 3-Panel Strip
 const bossFixture = find('partners');
 const bossGame = create(bossFixture);
 bossGame.send(enterFor(bossFixture));
 const bossSnap = bossGame.snapshot();

 await runCase(
  '09-arena-live-dango-clash-and-poster',
  null,
  {rawRows: [row('auto', bossSnap)], still: false},
  async ({p, record}) => {
   await p.locator('[data-halftime] [data-move="combo"]:enabled').waitFor();
   await p.locator('[data-move="combo"]').click();
   const clash = p.locator('.ui5-live-clash');
   await clash.waitFor();
   assert.equal(await p.locator('.arena-field,.arena-strip,[data-skip-arena]').count(),0);
   assert.equal(await p.locator('[data-skip-clash]').count(),1);
   await assertComputedFontFloor12(p, '.arena-shell');

   const speedBtn = p.locator('[data-clash-speed]');
   assert.equal(await speedBtn.getAttribute('data-clash-speed'), '1');
   await speedBtn.click();
   assert.equal(await speedBtn.getAttribute('data-clash-speed'), '2');

   await p.locator('[data-skip-clash]').click();
   await p.locator('[data-arena-finish]').waitFor();
   assert.equal(await p.locator('[data-share-poster="arena"]').count(), 1);
   assert.equal(await p.locator('.arena-strip figure').count(),3);
   assert.equal(await clash.count(),0);
   if(!matrix){
    await p.locator('[data-watch-again]').click();
    await clash.waitFor();
    await p.locator('.arena-strip').waitFor({timeout:12000});
    assert.equal(await p.locator('.arena-strip figure').count(),3);
   }
   record.checks = {liveClashVerified:true,skipButtons:1,staticDuringLive:0,panels:3,naturalFinish:!matrix};
  }
 );

 await runCase(
  '10-arena-still-instant-strip-and-threshold-seal',
  edge,
  {still: true},
  async ({p, record}) => {
   // Verify threshold seal `59.62` rework accuracy (F11 / VG-16)
   await dock(p, 1);
   await p.locator('.commission-tabs button').nth(0).click();
   await p.locator('.commission-card[data-job="0-0"]').click();
   const sealText = await p.locator('.ui3-review-seal-card .ui2-seal-core strong').innerText();
   assert.equal(sealText, '59.62');
   record.checks = {sealText};
  }
 );

 // 8. M8 (0.21.0) 5-Surface Wardrobe (`outfitPortraits`), 320px Fitting Alignment, Empty Standee Plinth, 0-RNG Auto-Pick & 26-Member Duty Presets
 await runCase(
  '11-m8-wardrobe-fitting-standee-qol',
  late,
  {still: false},
  async ({p, record}) => {
   // A. Equip `bluewhale` with Batch 24 `career_pro` outfit + `acc_bluelight_glasses` and verify live portrait + 320px fitting alignment
   await dock(p, 0);
   await p.locator('.poster-card:visible').filter({hasText: 'DeepSeek'}).first().click();
   await p.locator('.ui2-profile-shell').waitFor();
   await settle(p);

   const wardrobeBtn = p.locator('[data-wardrobe-toggle]');
   await center(wardrobeBtn);
   await wardrobeBtn.click();
   await p.locator('.ui5-wardrobe-drawer').waitFor();

   const beforeOutfit = JSON.parse((await slots(p)).auto.text);
   const proPill = p.locator('[data-wardrobe-outfit="career_pro"]');
   await center(proPill);
   await proPill.click();
   await savedCommand(p, beforeOutfit.commands);
   await settle(p);

   const stageImgSrc = await p
    .locator('.ui3-profile-stage-hero .ui5-stage-actor > img')
    .getAttribute('src');
   assert.match(stageImgSrc ?? '', /ui5\/outfits\/career_pro\/bluewhale-portrait\.webp/);
   assert.equal(
    await p.locator('.ui3-profile-stage-hero .ui5-stage-actor').getAttribute('data-stage-outfit'),
    'career_pro'
   );

   const beforeAcc = JSON.parse((await slots(p)).auto.text);
   const glassesTile = p.locator('[data-wardrobe-accessory="acc_bluelight_glasses"]');
   await center(glassesTile);
   await glassesTile.click();
   await savedCommand(p, beforeAcc.commands);
   await settle(p);

   if (!matrix) await resize(p, [320, 568]);
   if ((await p.evaluate(() => innerWidth <= 420 && innerHeight > innerWidth))) {
    const fittingAlign = await p.evaluate(() => {
     const img = document.querySelector('.ui3-profile-stage-hero .ui5-stage-actor > img');
     const fit = document.querySelector('.ui3-profile-stage-hero .ui5-stage-fit-frame');
     const acc = document.querySelector('.ui3-profile-stage-hero .ui5-stage-accessory-anchor');
     if (!img || !fit || !acc) return null;
     const ir = img.getBoundingClientRect();
     const fr = fit.getBoundingClientRect();
     const ar = acc.getBoundingClientRect();
     const expectedW = ir.height * (768 / 1024);
     const expectedLeft = ir.left + (ir.width - expectedW) / 2;
     return {
      fitWidthDelta: Math.abs(fr.width - expectedW),
      fitLeftDelta: Math.abs(fr.left - expectedLeft),
      accInsidePaintedWidth: ar.left >= fr.left && ar.right <= fr.right,
      accEyeBandRatio: (ar.top + ar.height / 2 - fr.top) / Math.max(1, fr.height)
     };
    });
    assert.ok(fittingAlign, 'Expected live fitting-room stage elements');
    assert.ok(fittingAlign.fitWidthDelta <= 2.5, `Fit frame width drifted: ${JSON.stringify(fittingAlign)}`);
    assert.ok(fittingAlign.fitLeftDelta <= 2.5, `Fit frame left drifted: ${JSON.stringify(fittingAlign)}`);
    assert.ok(fittingAlign.accInsidePaintedWidth, `Glasses drifted outside painted portrait: ${JSON.stringify(fittingAlign)}`);
    assert.ok(
     fittingAlign.accEyeBandRatio >= 0.14 && fittingAlign.accEyeBandRatio <= 0.34,
     `Glasses drifted off eye line onto bangs/chin: ${JSON.stringify(fittingAlign)}`
    );
    record.fittingAlign = fittingAlign;
   }
   if (!matrix) await resize(p, [1280, 720]);
   await p.locator('.stage-hub-close').click();
   await settle(p);

   // B. Open TacticalDrawer on posted commission -> verify empty slots have 0 floating brass rockers, and `[Auto-Pick]` mutates 0 save bytes!
   await dock(p, 1);
   await p.locator('.commission-tabs button').nth(1).click();
   const postedCards = p.locator('.commission-card.ui5-kraft-dossier');
   if ((await postedCards.count()) > 0) {
    await postedCards.first().click();
   } else {
    await p.locator('.commission-tabs button').nth(0).click();
    await p.locator('.commission-card[data-job="204-3"]').click();
   }
   await p.locator('.ui4-standee-grid').waitFor();
   await settle(p);
   await assertComputedFontFloor12(p, '.ui3-tactical-drawer');

   const emptyRockers = await p.locator('.ui4-standee-slot.is-empty [data-brass-rocker]').count();
   assert.equal(emptyRockers, 0, 'Empty squad slots must not render floating [Work | Cloud] brass rockers');

   const saveBeforeAutoPick = (await slots(p)).auto.text;
   const autoPickBtn = p.locator('[data-squad-autopick]');
   assert.equal(await autoPickBtn.count(), 1);
   await center(autoPickBtn);
   await autoPickBtn.click();
   await settle(p);
   assert.equal((await slots(p)).auto.text, saveBeforeAutoPick, '[Auto-Pick] must be pure draft (0 save/RNG mutation)');
   const filledAfterAutoPick = await p.locator('.ui4-standee-slot.is-filled.ui5-integrated-standee').count();
   assert.ok(filledAfterAutoPick >= 1, 'Expected >= 1 filled integrated standee after [Auto-Pick]');
   assert.equal(
    await p.locator('.ui4-standee-slot.is-empty [data-brass-rocker]').count(),
    0,
    'Remaining empty slots must still have 0 floating rockers'
   );
   await p.locator('[data-drawer-close]').click();
   await settle(p);

   // C. Open StudioHub -> Tech -> Duty Roster -> verify 3 duty preset pills >= 44px & 0-save-mutation draft fill
   await dock(p, 2);
   await p.locator('.stage-hub[open] [role=tablist] button:visible').nth(2).click();
   const dutySubtab = p.locator('.m7-tabs button').filter({hasText: /值班带教|Duty/});
   await dutySubtab.waitFor();
   await center(dutySubtab);
   await dutySubtab.click();
   const presetBtns = p.locator('[data-duty-preset]');
   await presetBtns.first().waitFor();
   assert.equal(await presetBtns.count(), 3);
   await assertComputedFontFloor12(p, '.m7-staff');
   const presetSizes = await presetBtns.evaluateAll(btns =>
    btns.map(b => {
     const r = b.getBoundingClientRect();
     return {w: Math.round(r.width), h: Math.round(r.height)};
    })
   );
   assert.ok(
    presetSizes.every(s => s.w >= 44 && s.h >= 44),
    `Duty preset pill < 44x44px: ${JSON.stringify(presetSizes)}`
   );
   const saveBeforeDutyPreset = (await slots(p)).auto.text;
   await center(p.locator('[data-duty-preset="audit"]'));
   await p.locator('[data-duty-preset="audit"]').click();
   await settle(p);
   assert.equal(
    (await slots(p)).auto.text,
    saveBeforeDutyPreset,
    'Duty preset pill must update local draft only before Save is clicked'
   );
   await p.locator('.stage-hub-close').click();
   await settle(p);

   record.checks = {
    stageImgSrc,
    emptyRockers,
    filledAfterAutoPick,
    dutyPresets: presetSizes.length
   };
  }
 );
});

assert.ok(report.cases.length);
if (!filter) assert.equal(report.cases.length, 11 * sizes.length);
const outFile = join(out, `ui5-${channel}${matrix ? '-matrix' : ''}${filter || selected ? '-subset' : ''}${failures.length ? '-failed' : ''}.json`);
store(outFile, report);
assert.deepEqual(failures, [], `UI 5.0 Browser Gate failed cases: ${JSON.stringify(failures)}`);
console.log(
 `M8 UI 5 Commercial Gate [${channel}] ${report.browser} — ${report.cases.length} passed across ${report.viewportsCovered.length} viewports (0 HTTP errors, 0 console errors, 0 CSP violations)`
);
