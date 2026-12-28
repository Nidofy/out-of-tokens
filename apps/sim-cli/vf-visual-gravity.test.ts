import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { loadCityCandidate, loadFullContent } from 'oot-content';
import { createInitialState, dispatchCommand, getViewModel } from 'oot-core';
import type { Command } from 'oot-core';
import { GameSession } from 'oot-platform';
import { campaignContent } from '../web/src/content.js';
import { labCases, labSession } from '../web/src/office-lab.js';
import { probeComponent } from '../web/src/ui3-render-probe.js';
import {
 buildTipText,
 computeTooltipPosition,
 formatCalendarRange,
 formatCalendarSlot,
 formatConfidencePermille,
 formatDiscountPermille,
 formatDiscountRangePermille,
 formatRatioPermille,
 formatSlotDuration,
 parseTipText
} from '../web/src/tooltip-copy.js';
import { TacticalDrawer } from '../web/src/tactical-drawer.js';
import { HudBar } from '../web/src/hud-bar.js';
import { CommissionLog } from '../web/src/commission-log.js';
import { CommissionWorkbench } from '../web/src/commission-workbench.js';
import { HandoverPanel } from '../web/src/handover-panel.js';
import { CityDesk } from '../web/src/city-desk.js';
import { QuoteControls } from '../web/src/city-quote.js';
import { StaffPanel } from '../web/src/staff-panel.js';
import { StudioPlanner } from '../web/src/studio-planner.js';
import { PartnerProfile } from '../web/src/partner-profile.js';
import { OfficeEditor } from '../web/src/office-editor.js';
import { JournalHub } from '../web/src/journal-hub.js';
import { ArenaHub } from '../web/src/arena/hub.js';
import { DeliveryFeedbackModal, buildDeliveryFeedbackPayload } from '../web/src/delivery-feedback-ui.js';
import { CutsceneDirector } from '../web/src/cutscene-director.js';
import {
 MANGA_SCRIPTS,
 buildStandardCutIn,
 deriveCutsceneFromTransition,
 resolveComicExpressionArt,
 resolvePortraitForManga,
 signatureCutsceneForActor
} from '../web/src/cutscene-scripts.js';
import { computeTurnMontage } from '../web/src/stage-turn-montage.js';
import { computeStageCamera, resolveSceneWalkerSnapPositions } from '../web/src/office-scene.js';
import type { SceneWalkerSpawnState } from '../web/src/office-scene.js';
import { formatAdvanceDisplay } from '../web/src/experience-adapter.js';
import { getLivingCatalog, getLivingView } from '../web/src/living-adapter.js';
import {
 appendPolaroidEntry,
 createMemoryUiStore,
 markCutsceneSeen,
 readPolaroidAlbum,
 readSeenCutscenes
} from '../web/src/experience-ui-state.js';
import { castIds } from '../web/src/studio-ui.js';

const WEB_SRC_DIR = resolve(process.cwd(), 'apps/web/src');
const WEB_PUBLIC_DIR = resolve(process.cwd(), 'apps/web/public');

function listTsxFiles(dir: string): string[] {
 const out: string[] = [];
 for (const entry of readdirSync(dir)) {
  const full = join(dir, entry);
  if (statSync(full).isDirectory()) out.push(...listTsxFiles(full));
  else if (full.endsWith('.tsx')) out.push(full);
 }
 return out;
}

function countCjk(text: string): number {
 const matches = text.match(/[\u4e00-\u9fff]/g);
 return matches ? matches.length : 0;
}

function assertZeroEngineJargon(visibleText: string, surfaceName: string): void {
 expect(visibleText, `${surfaceName} exposed raw slot number`).not.toMatch(/槽(位)?\s*\d+|\d+\s*槽/);
 expect(visibleText, `${surfaceName} exposed raw permille ‰`).not.toMatch(/\d+‰/);
 expect(visibleText, `${surfaceName} exposed Web Worker diagnostic`).not.toMatch(/Web Worker|mainThreadBlockingMs/i);
 expect(visibleText, `${surfaceName} exposed ambiguous 金杯星`).not.toContain('金杯星');
}

const noopSend: (cmd: Command) => Promise<boolean> = async () => true;
const dummyRef = { current: null };

describe('UI 3.1 Visual Gravity & Manga Theater Gates (VG-01 ~ VG-07)', () => {
 it('VG-01: 60:40 live tactical drawer keeps >=58% unobstructed workshop stage at 1280x720 and shifts camera left', () => {
  const viewportWidth = 1280;
  const viewportHeight = 720;
  const drawerWidth = Math.min(392, Math.round(viewportWidth * 0.37));
  const drawerRightMargin = 12;
  const unobstructedStageWidth = viewportWidth - (drawerWidth + drawerRightMargin);
  const liveStageRatio = unobstructedStageWidth / viewportWidth;

  expect(liveStageRatio).toBeGreaterThanOrEqual(0.58);
  expect(unobstructedStageWidth).toBe(876);

  const baseCam = computeStageCamera(viewportWidth, viewportHeight, 'overview', null, 1, { x: 0, y: 0 }, 1, false, false);
  const drawerCam = computeStageCamera(viewportWidth, viewportHeight, 'overview', null, 1, { x: 0, y: 0 }, 1, true, false);
  expect(drawerCam.x).toBeLessThan(baseCam.x);
  expect(drawerCam.x).toBeCloseTo(-Math.round(viewportWidth * 0.105), 0);

  // Columns 1..3 desks (640..1160) project inside the unobstructed [0..876px] live stage
  for (const worldX of [640, 900, 1160]) {
   const screenX = drawerCam.x + worldX * drawerCam.scale;
   expect(screenX).toBeGreaterThan(200);
   expect(screenX).toBeLessThan(unobstructedStageWidth);
  }

  // AlphaApp keeps Scene unpaused when panel === 'jobs' (tacticalOpen is excluded from blockingModalOpen)
  const alphaSrc = readFileSync(join(WEB_SRC_DIR, 'alpha-app.tsx'), 'utf8');
  expect(alphaSrc).toContain("const tacticalOpen=panel==='jobs'&&!view.pending&&!view.bankrupt;");
  expect(alphaSrc).toContain("const stageHubOpen=!!(panel&&panel!=='jobs'&&!view.pending&&!view.bankrupt);");
  expect(alphaSrc).toContain('paused={blockingModalOpen&&!arranging}');
  expect(alphaSrc).toContain('drawerOpen={tacticalOpen}');
 });

 it('VG-02: first-screen HUD + Tactical Drawer permanent explanation prose <= 28 CJK chars and card surface prose <= 12 chars', () => {
  const c = loadFullContent();
  const g = labSession(c, 'working');
  const nextPeriod = g.previewNextPeriod();
  const advance = formatAdvanceDisplay(nextPeriod, false, false, false, g.view.jobs);
  const livingCatalog = getLivingCatalog(g.view);
  const livingView = getLivingView(g.view);

  const hudProbe = probeComponent(HudBar, {
   view: g.view,
   english: false,
   dark: false,
   still: false,
   locked: false,
   hud: null,
   panel: 'jobs',
   dockHidden: false,
   placeLabel: '开源车库',
   chapterTitle: '开源车库联盟',
   advance,
   deltas: [],
   unreadThreads: 0,
   teaReady: true,
   cityAttention: false,
   polaroidCount: 2,
   audioPrefs: { sfx: true, ambience: false },
   saveStatus: { kind: 'saved', revision: 1, lineageId: 'vg-02' },
   onDismissDelta: () => {},
   onOpenHud: () => {},
   onOpenMap: () => {},
   onOpenChat: () => {},
   onTeaBreak: () => {},
   onOpenStudioFinance: () => {},
   onOpenAlbum: () => {},
   onOpenPanel: () => {},
   onOpenOffice: () => {},
   onOpenSaves: () => {},
   onOpenSettings: () => {},
   onToggleLocale: () => {},
   onToggleTheme: () => {},
   onToggleSfx: () => {},
   onToggleAmbience: () => {},
   onAdvance: () => {},
   onOpenJob: () => {},
   moreTrigger: dummyRef,
   boardTrigger: dummyRef,
   chatTrigger: dummyRef,
   jobsTrigger: dummyRef
  });

  const activeJob = g.view.jobs.find(j => j.status === 'working') ?? g.view.jobs[0]!;
  const drawerProbe = probeComponent(TacticalDrawer, {
   open: true,
   title: activeJob.title,
   badge: `${activeJob.progress}/${activeJob.work} WP`,
   english: false,
   close: () => {},
   children: null
  });
  const wbProbe = probeComponent(CommissionWorkbench, {
   job: activeJob,
   view: g.view,
   english: false,
   locked: false,
   lastTeam: [],
   onSaveDraft: () => {},
   onJumpToOffice: () => {},
   onJumpToFinance: () => {},
   onJumpToActor: () => {},
   onOpenMap: () => {},
   send: noopSend,
   previewAssignment: (id, team, route) => g.previewAssignment(id, team, route),
   explainTeamDuos: (id, draft) => g.explainTeamDuos(id, draft),
   requestSuggestions: async () => null,
   experienceView: g.getExperienceView(),
   close: () => {},
   closePanel: () => {},
   messages: {},
   notice: null,
   livingView,
   livingCatalog,
   onWorkBark: () => {},
   previewActivity: cmd => g.previewActivity(cmd)
  });

  const permanentExplanationParagraphs = [
   ...hudProbe.paragraphTexts,
   ...drawerProbe.paragraphTexts,
   ...wbProbe.paragraphTexts
  ];
  const explanationCjkTotal = permanentExplanationParagraphs.reduce((sum, p) => sum + countCjk(p), 0);
  expect(explanationCjkTotal).toBeLessThanOrEqual(28);

  // Every card surface `<small>` on HUD & workbench stays ultra-compact (<= 12 CJK explanation chars)
  for (const s of [...hudProbe.smallTexts, ...wbProbe.smallTexts]) {
   expect(countCjk(s), `Verbose surface <small> detected: "${s}"`).toBeLessThanOrEqual(12);
  }
 });

 it('VG-03: zero native <select> elements across all web TSX sources and live rendered core/M7 panels', async () => {
  // 1. Static TSX verification across every `.tsx` file in `apps/web/src` (ignoring JS/TS comments)
  const allTsx = listTsxFiles(WEB_SRC_DIR);
  expect(allTsx.length).toBeGreaterThan(25);
  for (const file of allTsx) {
   const src = readFileSync(file, 'utf8')
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/\/\/.*$/gm, '');
   expect(src, `${file} contains a native <select> element`).not.toMatch(/<select[\s>]/);
  }

  // 2. Live Preact render verification across all core loop & M7 panels
  const c = loadFullContent();
  const g = new GameSession(c, 1);
  const livingCatalog = getLivingCatalog(g.view);
  const livingView = getLivingView(g.view);
  const postedJob = g.view.jobs.find(j => j.status === 'posted')!;

  const logProbe = probeComponent(CommissionLog, {
   selected: postedJob.id,
   select: () => {},
   initialGroup: 'posted',
   clearLocal: () => {},
   tracked: null,
   pinned: false,
   track: () => {},
   locateJob: () => undefined,
   drafts: {},
   lastTeam: [],
   onSaveDraft: () => {},
   onJumpToOffice: () => {},
   onJumpToFinance: () => {},
   onJumpToActor: () => {},
   onOpenMap: () => {},
   view: g.view,
   english: false,
   locked: false,
   send: noopSend,
   previewAssignment: (id, team, route) => g.previewAssignment(id, team, route),
   explainTeamDuos: (id, draft) => g.explainTeamDuos(id, draft),
   requestSuggestions: async () => null,
   experienceView: g.getExperienceView(),
   close: () => {},
   closePanel: () => {},
   messages: {},
   notice: null,
   livingView,
   livingCatalog,
   onWorkBark: () => {},
   previewActivity: cmd => g.previewActivity(cmd)
  });
  expect(logProbe.selectCount).toBe(0);

  // Real engine-generated M7 legacy & rescue HandoverPanel states
  const cityCand = loadCityCandidate();
  cityCand.balance!.eventChance = 0;
  let hs = createInitialState(cityCand, 730030);
  hs.campaign!.chapter = 2;
  hs.cash = 50000;
  hs.actors.find(a => a.id === 'bluewhale')!.version = 'bluewhale.r1';
  hs = dispatchCommand(hs, { type: 'advance' }, cityCand).state;
  const routeView = getViewModel(hs, cityCand);
  const routeJob = routeView.jobs.find(j => j.id === 'handover:0')!;
  const routeProbe = probeComponent(HandoverPanel, {
   job: routeJob,
   view: routeView,
   english: false,
   locked: false,
   route: 'audit',
   choose: () => {},
   close: () => {},
   closePanel: () => {},
   messages: {},
   send: noopSend
  });
  expect(routeProbe.selectCount).toBe(0);
  assertZeroEngineJargon(routeProbe.visibleText, 'HandoverPanel:RoutePicker');

  hs = dispatchCommand(hs, { type: 'accept', job: 'handover:0' }, cityCand).state;
  hs = dispatchCommand(hs, { type: 'assign', job: 'handover:0', route: 'audit', team: [{ character: 'qwen', role: 'worker', mode: 'local' }] }, cityCand).state;
  const rawBook = hs.jobs.find(j => j.id === 'handover:0')!;
  rawBook.progress = 51;
  rawBook.weighted = 41;
  rawBook.deadline = 2;
  hs = dispatchCommand(hs, { type: 'advance' }, cityCand).state;
  const scanView = getViewModel(hs, cityCand);
  const scanJob = scanView.jobs.find(j => j.id === 'handover:0')!;
  const scanProbe = probeComponent(HandoverPanel, {
   job: scanJob,
   view: scanView,
   english: false,
   locked: false,
   route: 'audit',
   choose: () => {},
   close: () => {},
   closePanel: () => {},
   messages: {},
   send: noopSend
  });
  expect(scanProbe.selectCount).toBe(0);
  assertZeroEngineJargon(scanProbe.visibleText, 'HandoverPanel:ScanDesk');

  // Metro save fixture for CityDesk, QuoteControls, StaffPanel & StudioPlanner
  const m7Content = campaignContent();
  const metroJson = readFileSync(resolve(process.cwd(), 'harness/m7/scenarios/metro/start.json'), 'utf8');
  const metroSession = new GameSession(m7Content, 1, 'vg-metro');
  await metroSession.importSave(metroJson);
  const cityView = metroSession.getCityView();
  if (cityView && cityView.tenders[0]) {
   const sampleTender = cityView.tenders[0];
   const quotePreview = metroSession.previewDemoBid({
    tenderId: sampleTender.tenderId,
    expectedVersion: sampleTender.version,
    pricePermille: 1000
   }).quote;
   const quoteProbe = probeComponent(QuoteControls, {
    english: false,
    row: sampleTender,
    price: 1000,
    locked: false,
    quote: quotePreview,
    onChange: () => {}
   });
   expect(quoteProbe.selectCount).toBe(0);

   const cityDetailProbe = probeComponent(CityDesk, {
    initialTenderId: sampleTender.tenderId,
    api: metroSession,
    city: cityView,
    view: metroSession.view,
    english: false,
    busy: false,
    next: metroSession.previewNextPeriod(),
    send: noopSend,
    close: () => {},
    campus: () => {},
    assign: () => {},
    toggleLanguage: () => {},
    returnFocus: () => null,
    openSaves: () => {}
   });
   expect(cityDetailProbe.selectCount).toBe(0);
  }
  if (cityView) {
   const cityProbe = probeComponent(CityDesk, {
    api: metroSession,
    city: cityView,
    view: metroSession.view,
    english: false,
    busy: false,
    next: metroSession.previewNextPeriod(),
    send: noopSend,
    close: () => {},
    campus: () => {},
    assign: () => {},
    toggleLanguage: () => {},
    returnFocus: () => null,
    openSaves: () => {}
   });
   expect(cityProbe.selectCount).toBe(0);
  }

  if (metroSession.view.staff) {
   expect(probeComponent(StaffPanel, { view: metroSession.view, send: noopSend, english: false, locked: false }).selectCount).toBe(0);
  }
  if (metroSession.view.campaign?.studio) {
   expect(probeComponent(StudioPlanner, { view: metroSession.view, send: noopSend, english: false, locked: false, openOffice: () => {} }).selectCount).toBe(0);
  }

  const firstActor = metroSession.view.actors[0]!;
  for (const tab of ['vitals', 'model', 'training', 'stories'] as const) {
   const profileProbe = probeComponent(PartnerProfile, {
    locate: () => {},
    view: metroSession.view,
    characterId: firstActor.id,
    actor: firstActor,
    english: false,
    locked: false,
    send: noopSend,
    close: () => {},
    closePanel: () => {},
    openJob: () => {},
    openMap: () => {},
    selectCharacter: () => {},
    preferredTab: tab,
    setPreferredTab: () => {},
    entryMode: 'direct',
    notice: null,
    livingView: getLivingView(metroSession.view),
    livingCatalog: getLivingCatalog(metroSession.view),
    onTriggerBark: () => {},
    onSendGift: () => {},
    onUnlockDuo: () => {},
    onPlaySignature: () => {}
   });
   expect(profileProbe.selectCount).toBe(0);
  }

  const officeProbe = probeComponent(OfficeEditor, {
   view: metroSession.view,
   session: metroSession,
   english: false,
   send: noopSend,
   onPreview: () => {},
   close: () => {}
  });
  expect(officeProbe.selectCount).toBe(0);
 });

 it('VG-04: zero raw slot indices, permilles (‰), Web Worker diagnostics, or 金杯星 in non-debug UI', async () => {
  // 1. Formatter translation checks (debug=false vs debug=true)
  expect(formatCalendarSlot(56, false)).not.toMatch(/槽\s*\d+/);
  expect(formatCalendarRange(12, 20, false)).not.toMatch(/槽/);
  expect(formatSlotDuration(28, false)).toBe('1 周');
  expect(formatDiscountPermille(900, false)).toContain('9');
  expect(formatDiscountPermille(900, false)).not.toContain('‰');
  expect(formatDiscountPermille(1000, false)).not.toContain('‰');
  expect(formatDiscountPermille(1100, false)).not.toContain('‰');
  expect(formatDiscountRangePermille(900, 1100, false)).not.toContain('‰');
  expect(formatRatioPermille(300)).toBe('30%');
  expect(formatConfidencePermille(800, false)).not.toContain('‰');
  // Debug mode explicitly appends raw diagnostics when `?debug=1`
  expect(formatCalendarSlot(56, false, undefined, { debugSearch: '?debug=1' })).toMatch(/56/);
  expect(formatDiscountPermille(900, false, { debugSearch: '?debug=1' })).toContain('900‰');

  // 2. Rendered UI checks across Arena, Handover, Staff, CityDesk, QuoteControls, JournalHub, PartnerProfile & DeliveryFeedback
  const m7Content = campaignContent();
  const metroJson = readFileSync(resolve(process.cwd(), 'harness/m7/scenarios/metro/start.json'), 'utf8');
  const g = new GameSession(m7Content, 1, 'vg-04');
  await g.importSave(metroJson);

  const cityView = g.getCityView();
  if (cityView && cityView.tenders[0]) {
   const sampleTender = cityView.tenders[0];
   const quotePreview = g.previewDemoBid({
    tenderId: sampleTender.tenderId,
    expectedVersion: sampleTender.version,
    pricePermille: 950
   }).quote;
   const quoteRes = probeComponent(QuoteControls, {
    english: false,
    row: sampleTender,
    price: 950,
    locked: false,
    quote: quotePreview,
    onChange: () => {}
   });
   assertZeroEngineJargon(quoteRes.visibleText, 'QuoteControls');

   const cityDetailRes = probeComponent(CityDesk, {
    initialTenderId: sampleTender.tenderId,
    api: g,
    city: cityView,
    view: g.view,
    english: false,
    busy: false,
    next: g.previewNextPeriod(),
    send: noopSend,
    close: () => {},
    campus: () => {},
    assign: () => {},
    toggleLanguage: () => {},
    returnFocus: () => null,
    openSaves: () => {}
   });
   assertZeroEngineJargon(cityDetailRes.visibleText, 'CityDesk:Detail');
  }
  if (cityView) {
   const cityRes = probeComponent(CityDesk, {
    api: g,
    city: cityView,
    view: g.view,
    english: false,
    busy: false,
    next: g.previewNextPeriod(),
    send: noopSend,
    close: () => {},
    campus: () => {},
    assign: () => {},
    toggleLanguage: () => {},
    returnFocus: () => null,
    openSaves: () => {}
   });
   assertZeroEngineJargon(cityRes.visibleText, 'CityDesk');
  }

  if (g.view.arena) {
   const arenaRes = probeComponent(ArenaHub, {
    view: g.view,
    english: false,
    still: true,
    busy: false,
    durable: true,
    message: '',
    send: noopSend,
    close: () => {},
    save: () => {}
   });
   assertZeroEngineJargon(arenaRes.visibleText, 'ArenaHub');
   expect(arenaRes.html).toContain('赛场金章');
  }

  if (g.view.staff) {
   const staffRes = probeComponent(StaffPanel, { view: g.view, send: noopSend, english: false, locked: false });
   assertZeroEngineJargon(staffRes.visibleText, 'StaffPanel');
  }

  for (const tab of ['chronicle', 'ledger', 'bids', 'expedition', 'album'] as const) {
   const journalRes = probeComponent(JournalHub, {
    view: g.view,
    english: false,
    locked: false,
    tab,
    setTab: () => {},
    send: noopSend,
    finance: g.explainFinance(),
    experienceView: g.getExperienceView(),
    seenCutscenes: new Set(['dragon_sisters']),
    polaroids: [],
    onReplayManga: () => {},
    onReplayCutIn: () => {}
   });
   assertZeroEngineJargon(journalRes.visibleText, `JournalHub:${tab}`);
  }

  const sampleJob = g.view.jobs[0]!;
  const feedbackPayload = buildDeliveryFeedbackPayload(
   1000,
   { ...g.view, cash: 1680 },
   g.getExperienceView(),
   getLivingCatalog(g.view),
   getLivingView(g.view),
   sampleJob.id,
   'deliver'
  );
  if (feedbackPayload) {
   const payoffRes = probeComponent(DeliveryFeedbackModal, {
    payload: feedbackPayload,
    english: false,
    still: true,
    close: () => {}
   });
   assertZeroEngineJargon(payoffRes.visibleText, 'DeliveryFeedbackModal');
   expect(payoffRes.visibleText).not.toContain('1. 交付结果');
  }
 });

 it('VG-05: SmartTooltip 4-edge auto-flip across 5 viewports, structured tip coverage, and 390x844 tab non-truncation', () => {
  const viewports = [
   { w: 1280, h: 720 },
   { w: 768, h: 1024 },
   { w: 844, h: 390 },
   { w: 560, h: 800 },
   { w: 390, h: 844 }
  ] as const;

  for (const vp of viewports) {
   const tipW = Math.min(280, vp.w - 24);
   const tipH = 136;
   const anchors: [number, number][] = [
    [6, 6],
    [vp.w - 6, 6],
    [6, vp.h - 6],
    [vp.w - 6, vp.h - 6],
    [vp.w / 2, vp.h / 2]
   ];
   for (const [ax, ay] of anchors) {
    const pos = computeTooltipPosition(ax, ay, tipW, tipH, vp.w, vp.h);
    expect(pos.x).toBeGreaterThanOrEqual(10);
    expect(pos.y).toBeGreaterThanOrEqual(10);
    expect(pos.x + tipW).toBeLessThanOrEqual(vp.w - 10);
    expect(pos.y + tipH).toBeLessThanOrEqual(vp.h - 10);
   }
  }

  const encoded = buildTipText({
   title: '双屏联排工位',
   tag: '✦ +6%',
   lines: ['基础产出: +10%', '同行邻接加成: +6%', '部署要求: 本地或云端'],
   note: '点击 [⇄] 调整工位排布'
  });
  const parsed = parseTipText(encoded)!;
  expect(parsed).not.toBeNull();
  expect(parsed.title).toBe('双屏联排工位');
  expect(parsed.tag).toBe('✦ +6%');
  expect(parsed.metrics.length).toBeGreaterThanOrEqual(2);
  expect(parsed.note).toBe('点击 [⇄] 调整工位排布');

  // Verify JournalHub 5 tabs at 390x844 stay compact (<= 4 CJK chars per tab) and CSS enables flex-wrap
  const c = loadFullContent();
  const g = new GameSession(c, 1);
  const journal390 = probeComponent(
   JournalHub,
   {
    view: g.view,
    english: false,
    locked: false,
    tab: 'album',
    setTab: () => {},
    send: noopSend,
    finance: g.explainFinance()
   },
   { width: 390, height: 844 }
  );
  expect(journal390.tabLabels).toEqual(['履历', '账本', '竞标', '远征', '纪念册']);
  for (const label of journal390.tabLabels) {
   expect(countCjk(label)).toBeLessThanOrEqual(4);
  }
  const ui3Css = readFileSync(join(WEB_SRC_DIR, 'ui3.css'), 'utf8');
  expect(ui3Css).toContain('flex-wrap: wrap');
 });

 it('VG-06: Three-tier CutsceneDirector consumes 0 state.rng, reuses 100% existing shipped WebP art, and honors ?motion=still', async () => {
  const c = loadFullContent();
  const g = labSession(c, 'working');
  const saveBefore = await g.exportSave();
  const store = createMemoryUiStore();

  // 1. All 12 3-panel manga scripts & 4 Cut-In templates resolve strictly to existing files in `apps/web/public/art`
  expect(MANGA_SCRIPTS).toHaveLength(12);
  for (const script of MANGA_SCRIPTS) {
   expect(script.panels).toHaveLength(3);
   for (const panel of script.panels) {
    for (const actor of panel.actors) {
     const relUrl = actor.fullPortrait
      ? resolvePortraitForManga(g.view, actor.id)
      : resolveComicExpressionArt(actor.id, actor.emotion);
     const diskPath = resolve(WEB_PUBLIC_DIR, relUrl.replace(/^\.\//, ''));
     expect(existsSync(diskPath), `Missing cutscene asset: ${relUrl}`).toBe(true);
    }
   }
  }
  for (const kind of ['deepseek_aha', 'opus_seal', 'sol_blitz', 'qwen_insight'] as const) {
   const cutIn = buildStandardCutIn(kind, g.view);
   const relUrl = resolveComicExpressionArt(cutIn.actorId, cutIn.emotion);
   expect(existsSync(resolve(WEB_PUBLIC_DIR, relUrl.replace(/^\.\//, '')))).toBe(true);
  }
  for (const charId of castIds(g.view)) {
   const sig = signatureCutsceneForActor(charId, g.view);
   expect(Boolean(sig.manga || sig.cutin)).toBe(true);
  }

  // 2. Cutscene derivation, turn montage, and local UI persistence consume 0 RNG and leave save bytes 100% unchanged
  const prevView = g.view;
  const claudeStub = { ...prevView.actors[0]!, id: 'claude', location: 'workshop' as const };
  const fakeNextView = {
   ...prevView,
   absoluteSlot: prevView.absoluteSlot + 1,
   actors: [...prevView.actors, claudeStub],
   pending: {
    id: 'rate-limit-429',
    title: '429 限流',
    actors: ['claude'],
    choices: []
   }
  } as unknown as typeof prevView;

  const firstDecision = deriveCutsceneFromTransition(prevView, fakeNextView, 'run-vg06', readSeenCutscenes(store, 'run-vg06'));
  expect(firstDecision?.type).toBe('manga');
  if (firstDecision?.type === 'manga') {
   expect(firstDecision.script.id).toBe('claude_invert');
   markCutsceneSeen(store, 'run-vg06', firstDecision.script.id);
  }
  // Anti-fatigue: second trigger of an already-seen Easter egg downgrades to non-blocking `mini-toast`
  const secondDecision = deriveCutsceneFromTransition(prevView, fakeNextView, 'run-vg06', readSeenCutscenes(store, 'run-vg06'));
  expect(secondDecision?.type).toBe('mini-toast');

  computeTurnMontage(prevView, fakeNextView, false);
  appendPolaroidEntry(store, 'run-vg06', {
   id: 'meal:1:qwen',
   kind: 'meal',
   slot: 1,
   actorId: 'qwen',
   stickerZh: '🍱 招牌热餐',
   stickerEn: '🍱 Hot Meal',
   tagZh: 'Qwen 饱餐',
   tagEn: 'Qwen meal'
  });
  expect(readPolaroidAlbum(store, 'run-vg06')).toHaveLength(1);
  expect(await g.exportSave()).toBe(saveBefore);

  // 3. `?motion=still` renders all 3 manga panels immediately with zero pending state and zero screen shake
  const stillProbe = probeComponent(CutsceneDirector, {
   view: g.view,
   english: false,
   still: true,
   activeCutIn: null,
   activeManga: MANGA_SCRIPTS[0]!,
   activePolaroid: null,
   miniToast: null,
   onDismissCutIn: () => {},
   onDismissManga: () => {},
   onDismissPolaroid: () => {},
   onOpenMangaFromToast: () => {},
   onDismissToast: () => {}
  });
  expect(stillProbe.html).toContain('data-manga="dragon_sisters"');
  expect(stillProbe.html).not.toContain('is-pending');
  expect(stillProbe.html).not.toContain('is-shaking');
 });

 it('VG-07: eliminates (100, 980) spawn/scene-switch stacking so every visible teammate pair maintains distance >= 48px', async () => {
  const c = loadFullContent();

  function assertPairwiseDistance(walkers: Map<string, SceneWalkerSpawnState>, activeIds: string[], label: string) {
   for (const id of activeIds) {
    const w = walkers.get(id)!;
    expect(w.x === 100 && w.y === 980, `${label}: ${id} stacked at legacy (100, 980)`).toBe(false);
   }
   for (let i = 0; i < activeIds.length; i++) {
    for (let j = i + 1; j < activeIds.length; j++) {
     const a = walkers.get(activeIds[i]!)!;
     const b = walkers.get(activeIds[j]!)!;
     const dist = Math.hypot(a.x - b.x, a.y - b.y);
     expect(dist, `${label}: ${a.id} (${a.x},${a.y}) and ${b.id} (${b.x},${b.y}) closer than 48px`).toBeGreaterThanOrEqual(48);
    }
   }
  }

  // 1. All lab cases initial workshop frame (`still = false`)
  for (const caseName of labCases) {
   const g = labSession(c, caseName);
   const walkers = new Map<string, SceneWalkerSpawnState>();
   const res = resolveSceneWalkerSnapPositions(walkers, g.view, '', false);
   assertPairwiseDistance(walkers, res.activeIds, `lab:${caseName}:initial`);

   // Verify seated teammates snap immediately to `'work'` stage (`arrived === 1`) instead of walking from `(100, 980)`
   for (const id of res.activeIds) {
    const w = walkers.get(id)!;
    if (w.zone === 'work') {
     expect(w.stage).toBe('work');
     expect(w.arrived).toBe(1);
    }
   }
  }

  // 2. Cross-scene navigation (`workshop` -> `canteen` -> `library` -> `workshop`) on M7 multi-actor save
  const m7Content = campaignContent();
  const metroJson = readFileSync(resolve(process.cwd(), 'harness/m7/scenarios/metro/start.json'), 'utf8');
  const m7 = new GameSession(m7Content, 1, 'vg-07');
  await m7.importSave(metroJson);
  const walkers = new Map<string, SceneWalkerSpawnState>();

  let cur = resolveSceneWalkerSnapPositions(walkers, m7.view, '', false);
  assertPairwiseDistance(walkers, cur.activeIds, 'm7:initial-workshop');

  for (const nextScene of ['canteen', 'library', 'workshop'] as const) {
   const prevScene = m7.view.campaign!.scene;
   m7.send({ type: 'campaign', action: 'visit', id: nextScene });
   cur = resolveSceneWalkerSnapPositions(walkers, m7.view, prevScene, false);
   assertPairwiseDistance(walkers, cur.activeIds, `m7:visit-${nextScene}`);
  }
 });
});
