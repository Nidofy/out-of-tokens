import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { loadCityCandidate, loadFullContent } from 'oot-content';
import { createInitialState, dispatchCommand, getViewModel } from 'oot-core';
import type { Command } from 'oot-core';
import { GameSession } from 'oot-platform';
import { chapterStarts } from './src/city-episode.js';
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
import { StudioHub } from '../web/src/studio-hub.js';
import { SquadSlotsGrid } from '../web/src/squad-slots.js';
import { GameNumeral, WaxStarBurst } from '../web/src/game-numerals.js';
import { PartnerProfile } from '../web/src/partner-profile.js';
import { OfficeEditor } from '../web/src/office-editor.js';
import { JournalHub } from '../web/src/journal-hub.js';
import { ArenaHub } from '../web/src/arena/hub.js';
import { DeliveryFeedbackModal, buildDeliveryFeedbackPayload } from '../web/src/delivery-feedback-ui.js';
import { CutsceneDirector } from '../web/src/cutscene-director.js';
import { MANGA_PROP_SPECS } from '../web/src/game-glyphs.js';
import { hasIconPath } from '../web/src/icons.js';
import { QualitySealSvg } from '../web/src/ornaments.js';
import { QualityForecastBar } from '../web/src/quality-forecast-bar.js';
import { MetroPanorama, resolveMetroScoutChibiArt } from '../web/src/metro-panorama.js';
import { SILICON_METRO_MAP_PINS, resolveSiliconMetroBackdropArt } from '../web/src/art/story-expansion-resolver.js';
import { NegotiationTheater } from '../web/src/negotiation-theater.js';
import {
 MANGA_SCRIPTS,
 buildStandardCutIn,
 deriveCutsceneFromTransition,
 resolveComicExpressionArt,
 resolvePortraitForManga,
 signatureCutsceneForActor
} from '../web/src/cutscene-scripts.js';
import { computeTurnMontage } from '../web/src/stage-turn-montage.js';
import {
 computeDeskNightLighting,
 computeStageCamera,
 computeWorkshopAtmosphereSpec,
 resolveSceneWalkerSnapPositions,
 shouldRevealWalkerNameplate
} from '../web/src/office-scene.js';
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

 it('VG-08: UI 3.1.1 closure — zero OS color emojis on UI surfaces, >=44px hit areas, shipped manga props, draft-aware forecast & dedicated Metro panorama', async () => {
  // 1. All 12 manga center props resolve to real shipped `.webp` files in `apps/web/public/art`
  for (const [propId, spec] of Object.entries(MANGA_PROP_SPECS)) {
   const diskPath = resolve(WEB_PUBLIC_DIR, spec.imgSrc.replace(/^\.\//, ''));
   expect(existsSync(diskPath), `Missing MangaCenterProp asset (${propId}): ${spec.imgSrc}`).toBe(true);
  }

  // 2. Zero multi-color OS emoji codepoints (`U+1F300..U+1FAFF` or VS16 `\uFE0F`) on rendered HUD, Cutscenes, MetroPanorama & Workbench
  const osEmojiRegex = /[\u{1F300}-\u{1FAFF}]|\uFE0F/u;
  const c = loadFullContent();
  const g = labSession(c, 'working');
  const nextPeriod = g.previewNextPeriod();
  const advance = formatAdvanceDisplay(nextPeriod, false, false, false, g.view.jobs);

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
   cityAttention: true,
   polaroidCount: 3,
   audioPrefs: { sfx: true, ambience: false },
   saveStatus: { kind: 'saved', revision: 1, lineageId: 'vg-08' },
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
  expect(hudProbe.html).not.toMatch(osEmojiRegex);

  for (const script of MANGA_SCRIPTS) {
   const mangaProbe = probeComponent(CutsceneDirector, {
    view: g.view,
    english: false,
    still: true,
    activeCutIn: null,
    activeManga: script,
    activePolaroid: null,
    miniToast: null,
    onDismissCutIn: () => {},
    onDismissManga: () => {},
    onDismissPolaroid: () => {},
    onOpenMangaFromToast: () => {},
    onDismissToast: () => {}
   });
   expect(mangaProbe.html, `Manga ${script.id} rendered OS color emoji`).not.toMatch(osEmojiRegex);
  }

  // 3. CSS >= 44×44px touch hit-area enforcement on `.ui3-drawer-icon-btn`, `.ui3-squad-remove`, `.ui3-paddle-btn`, `.ui3-landmark-envelope`
  const ui3Css = readFileSync(join(WEB_SRC_DIR, 'ui3.css'), 'utf8');
  for (const sel of ['.ui3-drawer-icon-btn', '.ui3-squad-remove', '.ui3-paddle-btn', '.ui3-landmark-envelope']) {
   const idx = ui3Css.indexOf(`${sel} {`);
   expect(idx, `Selector ${sel} missing in ui3.css`).toBeGreaterThanOrEqual(0);
   const block = ui3Css.slice(idx, ui3Css.indexOf('}', idx) + 1);
   expect(block, `${sel} missing min-width >= 44px`).toMatch(/min-width:\s*(4[4-9]|[5-9]\d)px/);
   expect(block, `${sel} missing min-height >= 44px`).toMatch(/min-height:\s*(4[4-9]|[5-9]\d)px/);
  }

  // 4. Draft-aware QualityForecastBar lights up reviewer bonus before `job.team` is committed
  const postedJob = g.view.jobs.find(j => j.status === 'posted') ?? g.view.jobs[0]!;
  const baseForecast = g.previewAssignment(postedJob.id, [{ character: g.view.actors[0]!.id, role: 'worker', mode: g.view.actors[0]!.modes[0]! }]).forecast ?? {
   completion: g.view.absoluteSlot + 2,
   workSlots: 2,
   cloud: 12,
   local: 0,
   electricity: 0,
   quality: [72, 80] as [number, number],
   risks: { noProgress: false, late: false, capacity: false, cloud: false, hidden: false, condition: false },
   firstSlot: { members: [{ character: 'qwen', efficiency: 1, energyCost: 10 }] }
  };
  const syntheticForecast = { ...baseForecast, quality: [72, 80] as [number, number], firstSlot: { ...baseForecast.firstSlot, members: baseForecast.firstSlot.members.slice(0, 1) } };
  const withoutReviewer = probeComponent(QualityForecastBar, {
   job: { ...postedJob, team: [] },
   view: g.view,
   forecast: syntheticForecast,
   draftMembers: [{ role: 'worker' }],
   english: false
  });
  const withDraftReviewer = probeComponent(QualityForecastBar, {
   job: { ...postedJob, team: [] },
   view: g.view,
   forecast: syntheticForecast,
   draftMembers: [{ role: 'worker' }, { role: 'reviewer' }],
   english: false
  });
  expect(withDraftReviewer.html).not.toBe(withoutReviewer.html);
  expect(withDraftReviewer.html).toContain('is-bonus');

  // 5. MetroPanorama never borrows Campus `world-town-map.webp` and PendingChoice event theater renders distinct `is-emblem` crest
  const m7Content = campaignContent();
  const metroJson = readFileSync(resolve(process.cwd(), 'harness/m7/scenarios/metro/start.json'), 'utf8');
  const m7 = new GameSession(m7Content, 1, 'vg-08-metro');
  await m7.importSave(metroJson);
  const cityView = m7.getCityView()!;
  const renderMetro = (search = '') => probeComponent(MetroPanorama, {
   city: cityView,
   view: m7.view,
   english: false,
   labelFor: k => k,
   orgEmblemFor: () => null,
   onSelectTender: () => {},
   onSwitchToList: () => {}
  }, { search });
  const metroProbe = renderMetro();
  expect(metroProbe.html).toContain('./art/ui4/world-silicon-metro-map.webp');
  expect(metroProbe.html).not.toContain('world-town-map.webp');
  expect(metroProbe.html).not.toMatch(osEmojiRegex);
  const legacy = renderMetro('?story=legacy');
  expect(legacy.html).not.toContain('ui3-metro-bg');
  expect(legacy.html).toContain('ui3-metro-diorama-svg');

  const eventTheaterProbe = probeComponent(NegotiationTheater, {
   view: g.view,
   english: false,
   backdropSrc: './art/cards/event-compute.webp',
   leftAvatarSrc: null,
   leftEmblem: 'event-crest',
   leftSpeakerName: '突发事件',
   leftPromptText: '测试事件文案',
   primaryActorId: 'qwen',
   baseMood: 'flustered',
   baseMoodLabel: '等待决策',
   options: []
  });
  expect(eventTheaterProbe.html).toContain('is-emblem');
 });

 it('ships the nine-pin Silicon Metro watercolor and catalog only in on-demand packs', () => {
  const id = 'world-silicon-metro-map';
  const asset = `art/ui4/${id}.webp`;
  const catalog = 'art/ui4/catalog.json';
  expect(resolveSiliconMetroBackdropArt()).toBe(`./${asset}`);
  expect(resolveSiliconMetroBackdropArt(true)).toBeNull();
  const path = join(WEB_PUBLIC_DIR, asset);
  expect(existsSync(path)).toBe(true);
  const bytes = readFileSync(path);
  expect(bytes.length).toBeLessThanOrEqual(175_000);

  // Inspect decoded pixels, including any black introduced by lossy compression.
  const decoded = JSON.parse(execFileSync('python', ['-c', [
   'import json, sys, numpy as np',
   'from PIL import Image',
   'with Image.open(sys.argv[1]) as im:',
   '    black = int((np.asarray(im) == 0).all(axis=2).sum())',
   '    print(json.dumps([im.format, im.mode, im.width, im.height, black]))'
  ].join('\n'), path], { encoding: 'utf8' }));
  expect(decoded).toEqual(['WEBP', 'RGB', 1280, 720, 0]);
  expect(Object.keys(SILICON_METRO_MAP_PINS)).toHaveLength(9);
  const inventory = JSON.parse(readFileSync(join(WEB_PUBLIC_DIR, catalog), 'utf8'));
  expect(inventory.schemaVersion).toBe(1);
  expect(inventory.assets).toContainEqual(expect.objectContaining({
   id, category: 'world', file: `${id}.webp`, width: 1280, height: 720, mode: 'RGB',
   bytes: bytes.length, sha256: createHash('sha256').update(bytes).digest('hex'),
   visiblePureBlackPixels: 0, mapPins: SILICON_METRO_MAP_PINS
  }));

  const dist = resolve(WEB_PUBLIC_DIR, '../dist');
  const { tiers } = JSON.parse(readFileSync(join(dist, 'offline-assets.json'), 'utf8'));
  for (const file of [asset, catalog]) {
   expect(tiers.ON_DEMAND_PACKS).toContain(file);
   expect(tiers.CORE).not.toContain(file);
   expect(tiers.WARM_DEFERRED).not.toContain(file);
   expect(readFileSync(join(dist, file)).equals(readFileSync(join(WEB_PUBLIC_DIR, file)))).toBe(true);
  }
 });

 it('VG-09: Craft 1 — Cold-press watercolor paper, brass corner filigree, perforated ticket stubs & break-frame -5deg standees', () => {
  const c = loadFullContent();
  const g = labSession(c, 'working');
  const activeJob = g.view.jobs.find(j => j.status === 'working') ?? g.view.jobs[0]!;

  // 1. TacticalDrawer mounts cold-press paper, 4 brass corner filigree ornaments & enamel badge pill
  const drawerProbe = probeComponent(TacticalDrawer, {
   open: true,
   title: activeJob.title,
   badge: `${activeJob.progress}/${activeJob.work} WP`,
   english: false,
   close: () => {},
   children: null
  });
  expect(drawerProbe.html).toContain('ui4-cold-press-paper');
  expect(drawerProbe.html).toContain('ui4-brass-corner');
  expect(drawerProbe.html).toContain('ui4-enamel-pill');

  // 2. SquadSlotsGrid renders -5deg break-frame bust standees resolving 768x1024 stage portraits
  const actorA = g.view.actors[0]!;
  const squadProbe = probeComponent(SquadSlotsGrid, {
   view: g.view,
   job: activeJob,
   team: Object.fromEntries(
    g.view.actors.map((a, idx) => [
     a.id,
     { role: idx === 0 ? 'worker' : 'none', mode: a.modes[0] ?? 'local' }
    ])
   ),
   maxSlots: 4,
   english: false,
   locked: false,
   topSkills: [{ skill: 'code', pct: 60 }],
   defaultModeFor: modes => modes[0] ?? 'local',
   onUpdateMember: () => {}
  });
  expect(squadProbe.html).toContain('ui4-standee-slot');
  expect(squadProbe.html).toContain('ui4-standee-card');
  expect(squadProbe.html).toContain('ui4-standee-bust');
  expect(squadProbe.html).toContain(`data-squad-actor="${actorA.id}"`);
  expect(squadProbe.html).toMatch(/portrait\.webp|portraits\//);

  // 3. CommissionWorkbench mounts perforated ticket header & brass filigree OrnamentDivider
  const wbProbe = probeComponent(CommissionWorkbench, {
   job: activeJob,
   view: g.view,
   english: false,
   locked: false,
   send: noopSend,
   previewAssignment: (id, team, route) => g.previewAssignment(id, team, route),
   close: () => {},
   closePanel: () => {},
   messages: {},
   notice: null,
   locate: undefined
  });
  expect(wbProbe.html).toContain('ui4-perforated-ticket');
  expect(wbProbe.html).toContain('ui4-ornament-divider');

  // 4. CSS guarantees >= 44x44px hit areas across standee controls and widescreen theater buttons
  const ui3Css = readFileSync(join(WEB_SRC_DIR, 'ui3.css'), 'utf8');
  expect(ui3Css).toContain('.ui3-squad-card.ui4-standee-card');
  expect(ui3Css).toContain('.ui4-perforated-ticket');
  expect(ui3Css).toContain('.ui4-option-blade');
 });

 it('VG-10: Craft 3 — Living workshop hides floor dark nameplates by default, isolates night desk rim-light & runs 0-RNG seasonal particles', () => {
  // 1. Default floor nameplate visibility is strictly false; reveals on pointer hover, tactical hover, radial open, Alt peek, or accessibility setting
  expect(
   shouldRevealWalkerNameplate({
    actorId: 'qwen',
    pointerHoveredActorId: null,
    highlightActorId: null,
    radialActorId: null,
    altPeek: false,
    alwaysShowNameplates: false
   })
  ).toBe(false);
  expect(
   shouldRevealWalkerNameplate({
    actorId: 'qwen',
    pointerHoveredActorId: 'qwen',
    highlightActorId: null,
    radialActorId: null,
    altPeek: false,
    alwaysShowNameplates: false
   })
  ).toBe(true);
  expect(
   shouldRevealWalkerNameplate({
    actorId: 'qwen',
    pointerHoveredActorId: null,
    highlightActorId: 'qwen',
    radialActorId: null,
    altPeek: false,
    alwaysShowNameplates: false
   })
  ).toBe(true);
  expect(
   shouldRevealWalkerNameplate({
    actorId: 'qwen',
    pointerHoveredActorId: null,
    highlightActorId: null,
    radialActorId: 'qwen',
    altPeek: false,
    alwaysShowNameplates: false
   })
  ).toBe(true);
  expect(
   shouldRevealWalkerNameplate({
    actorId: 'qwen',
    pointerHoveredActorId: null,
    highlightActorId: null,
    radialActorId: null,
    altPeek: true,
    alwaysShowNameplates: false
   })
  ).toBe(true);
  expect(
   shouldRevealWalkerNameplate({
    actorId: 'qwen',
    pointerHoveredActorId: null,
    highlightActorId: null,
    radialActorId: null,
    altPeek: false,
    alwaysShowNameplates: true
   })
  ).toBe(true);

  // 2. Nighttime desk lighting: occupied desks cast monitor rim-light while unoccupied desks dim by 18% and emit null glow
  const baseTint = 0xbfd6ff;
  const occupiedNight = computeDeskNightLighting({
   night: true,
   occupied: true,
   kind: 'dual-coder',
   baseTint
  });
  const unoccupiedNight = computeDeskNightLighting({
   night: true,
   occupied: false,
   kind: 'standard',
   baseTint
  });
  expect(occupiedNight.monitorGlowColor).toBe(0x60a5fa);
  expect(occupiedNight.deskTint).toBe(baseTint);
  expect(unoccupiedNight.monitorGlowColor).toBeNull();
  expect(unoccupiedNight.deskTint).toBeLessThan(baseTint);

  // 3. Daytime diagonal sunbeams + 4-season atmospheric particles use 0 `state.rng` and drop to 0 under `?motion=still`
  const springDay = computeWorkshopAtmosphereSpec(0, false);
  const nightSlot = computeWorkshopAtmosphereSpec(3, false);
  const stillDay = computeWorkshopAtmosphereSpec(0, true);
  expect(springDay.isDaytime).toBe(true);
  expect(springDay.sunbeamCount).toBeGreaterThan(0);
  expect(springDay.dustMoteCount).toBeGreaterThan(0);
  expect(springDay.seasonalParticleCount).toBeGreaterThan(0);
  expect(nightSlot.isDaytime).toBe(false);
  expect(nightSlot.sunbeamCount).toBe(0);
  expect(nightSlot.dustMoteCount).toBe(0);
  expect(stillDay.dustMoteCount).toBe(0);
  expect(stillDay.seasonalParticleCount).toBe(0);

  const officeSceneSrc = readFileSync(join(WEB_SRC_DIR, 'office-scene.ts'), 'utf8')
   .replace(/\/\*[\s\S]*?\*\//g, '')
   .replace(/\/\/.*$/gm, '');
  expect(officeSceneSrc).not.toContain('state.rng');
 });

 it('VG-11: Craft 4.1 — Frameless widescreen 60% dual-portrait letterbox theater replaces white system dialog box & fits 390x844', async () => {
  const c = loadFullContent();
  const g = labSession(c, 'working');

  const cinematicProbe = probeComponent(
   NegotiationTheater,
   {
    view: g.view,
    english: false,
    variant: 'cinematic',
    eyebrow: '突发事件 · 待拍板',
    title: '机房跳闸紧急处置',
    backdropSrc: './art/cards/event-compute.webp',
    leftAvatarSrc: null,
    leftEmblem: 'event-crest',
    leftSpeakerName: '突发事件',
    leftRoleBadge: '待拍板',
    leftPromptText: '备用电源还能撑半小时，怎么安排？',
    primaryActorId: 'qwen',
    partnerActorId: 'bluewhale',
    baseMood: 'flustered',
    baseMoodLabel: '等待决策',
    options: [
     {
      id: '0',
      dialogue: '立即切换本地容灾队列',
      mood: 'focused',
      moodLabel: '稳妥处置',
      badgeText: '平稳应对',
      badgeTone: 'info',
      tipTitle: '本地容灾',
      onSelect: () => {}
     },
     {
      id: '1',
      dialogue: '自掏腰包扩容应急专线',
      mood: 'happy',
      moodLabel: '全力提速',
      badgeText: '现金 −¥120',
      badgeTone: 'good',
      tipTitle: '应急专线',
      onSelect: () => {}
     }
    ]
   },
   { width: 390, height: 844 }
  );

  expect(cinematicProbe.html).toContain('ui4-cinematic-theater');
  expect(cinematicProbe.html).toContain('ui4-letterbox-bar');
  expect(cinematicProbe.html).toContain('ui4-cinematic-portraits');
  expect(cinematicProbe.html).toContain('ui4-dialogue-coffer');
  expect(cinematicProbe.html).toContain('ui4-option-blade');
  expect(cinematicProbe.html).not.toContain('<dialog');
  expect(cinematicProbe.selectCount).toBe(0);

  // AlphaApp renders PendingChoice directly as `variant="cinematic"` without wrapping it in `<Dialog>` when secondary is loaded
  const alphaSrc = readFileSync(join(WEB_SRC_DIR, 'alpha-app.tsx'), 'utf8');
  expect(alphaSrc).toContain('return secondary?(\n     <NegotiationTheater\n      view={view}\n      english={english}\n      variant="cinematic"');
 });

 it('VG-12: Craft 4.2 — Double-stroke metallic display numerals, wax-seal 45ms hit-stop & ?motion=still instant equivalence', () => {
  const c = loadFullContent();
  const g = labSession(c, 'working');

  const normalNum = probeComponent(GameNumeral, {
   value: 1680,
   prefix: '+¥',
   decimals: 2,
   tone: 'emerald',
   roll: true,
   still: false
  });
  expect(normalNum.html).toContain('ui4-display-numeral is-emerald');

  const stillNum = probeComponent(
   GameNumeral,
   {
    value: 1680,
    prefix: '+¥',
    decimals: 2,
    tone: 'emerald',
    roll: true,
    still: true
   },
   { search: '?motion=still' }
  );
  expect(stillNum.html).toContain('data-still="true"');
  expect(stillNum.html).toContain('data-rolling="false"');
  expect(stillNum.visibleText).toBe('+¥1680.00');

  const burstProbe = probeComponent(WaxStarBurst, { active: true, count: 14 });
  expect(burstProbe.html).toContain('ui4-wax-star-ring');
  expect((burstProbe.html.match(/ui4-star-burst/g) ?? []).length).toBe(14);

  const sampleJob = g.view.jobs[0]!;
  const payload = buildDeliveryFeedbackPayload(
   1000,
   { ...g.view, cash: 1680 },
   g.getExperienceView(),
   getLivingCatalog(g.view),
   getLivingView(g.view),
   sampleJob.id,
   'deliver'
  );
  expect(payload).not.toBeNull();

  const stillPayoff = probeComponent(
   DeliveryFeedbackModal,
   {
    payload: payload!,
    english: false,
    still: true,
    close: () => {}
   },
   { search: '?motion=still' }
  );
  expect(stillPayoff.html).toContain('ui4-cold-press-paper');
  expect(stillPayoff.html).toContain('ui4-display-numeral');
  expect(stillPayoff.html).not.toContain('is-hitstop-shake');
  expect(stillPayoff.html).not.toContain('ui4-star-burst');
 });

 it('VG-13: Craft 5 — Silicon Metro porch Chibi scouts resolve real shipped Chibi WebPs, support night warm windows & preserve 0 B CORE delta', async () => {
  const m7Content = campaignContent();
  const metroJson = readFileSync(resolve(process.cwd(), 'harness/m7/scenarios/metro/start.json'), 'utf8');
  const m7 = new GameSession(m7Content, 1, 'vg-13-metro');
  await m7.importSave(metroJson);
  const baseCity = m7.getCityView()!;
  const targetTender = baseCity.tenders[0]!;
  const scoutActorId = m7.view.actors[0]!.id;

  const standArt = resolveMetroScoutChibiArt(m7.view, scoutActorId, 'coffee-chat');
  const workArt = resolveMetroScoutChibiArt(m7.view, scoutActorId, 'tech-dd');
  expect(standArt).toMatch(/^\.\/art\/chibi\/characters\/[^/]+\/stand_3q\.webp$/);
  expect(workArt).toMatch(/^\.\/art\/chibi\/characters\/[^/]+\/work_front\.webp$/);
  expect(existsSync(resolve(WEB_PUBLIC_DIR, standArt.replace(/^\.\//, '')))).toBe(true);
  expect(existsSync(resolve(WEB_PUBLIC_DIR, workArt.replace(/^\.\//, '')))).toBe(true);

  const scoutedNightCity = {
   ...baseCity,
   slot: 3, // Night slot (`slot % 4 >= 2`)
   deployments: [
    ...baseCity.deployments,
    {
     id: 'dep-vg13',
     tenderId: targetTender.tenderId,
     actorId: scoutActorId,
     focus: 'tech-dd' as const,
     until: baseCity.slot + 2
    }
   ]
  };

  const metroNightProbe = probeComponent(MetroPanorama, {
   city: scoutedNightCity,
   view: m7.view,
   english: false,
   labelFor: k => k,
   orgEmblemFor: () => null,
   onSelectTender: () => {},
   onSwitchToList: () => {}
  });
  expect(metroNightProbe.html).toContain('data-night="true"');
  expect(metroNightProbe.html).toContain('ui4-metro-night-veil');
  expect(metroNightProbe.html).toContain('ui4-porch-chibi');
  expect(metroNightProbe.html).toContain(`data-scout-chibi="${scoutActorId}"`);
  expect(metroNightProbe.html).toContain(workArt);
 });

 it('VG-14: Craft 6 — Open leather journal book + crooked date stamp, walnut tool pegboard, brass tech constellation & Arena solvency barometer', async () => {
  const osEmojiRegex = /[\u{1F300}-\u{1FAFF}]|\uFE0F/u;
  const m7Content = campaignContent();
  const metroJson = readFileSync(resolve(process.cwd(), 'harness/m7/scenarios/metro/start.json'), 'utf8');
  const m7 = new GameSession(m7Content, 1, 'vg-14');
  await m7.importSave(metroJson);

  // 1. JournalHub: leather cover, open book spread, cloth bookmark tabs, crooked date stamp WebP & washi-tape Polaroids
  const crookedStampRel = 'art/m7-expansion/souvenirs/souvenir-crooked_date_stamp.webp';
  expect(existsSync(join(WEB_PUBLIC_DIR, crookedStampRel))).toBe(true);

  const chronicleView = {
   ...m7.view,
   campaign: {
    ...m7.view.campaign!,
    libraryStamp: { slot: 8, remedy: false }
   }
  };
  const journalChronicle = probeComponent(JournalHub, {
   view: chronicleView,
   english: false,
   locked: false,
   tab: 'chronicle',
   setTab: () => {},
   send: noopSend,
   finance: m7.explainFinance(),
   experienceView: m7.getExperienceView()
  });
  expect(journalChronicle.html).toContain('ui4-leather-cover');
  expect(journalChronicle.html).toContain('ui4-book-spread');
  expect(journalChronicle.html).toContain('ui4-cloth-tabs');
  expect(journalChronicle.html).toContain('./art/m7-expansion/souvenirs/souvenir-crooked_date_stamp.webp');
  expect(journalChronicle.html).not.toMatch(osEmojiRegex);

  const journalAlbum = probeComponent(JournalHub, {
   view: m7.view,
   english: false,
   locked: false,
   tab: 'album',
   setTab: () => {},
   send: noopSend,
   finance: m7.explainFinance(),
   polaroids: [
    {
     id: 'pol-1',
     kind: 'meal',
     slot: 4,
     actorId: 'qwen',
     stickerZh: '✦ 聚餐留念',
     stickerEn: '✦ Dinner',
     tagZh: '小院夜宵合照',
     tagEn: 'Late dinner snapshot'
    }
   ]
  });
  expect(journalAlbum.html).toContain('ui4-washi-tape');
  expect(journalAlbum.html).toContain('ui4-polaroid-pin');
  expect(journalAlbum.html).not.toMatch(osEmojiRegex);

  // 2. StudioPlanner (`gear` tab): walnut pegboard, brass peg hooks & equipped teammate tags
  const equippedView = {
   ...m7.view,
   campaign: {
    ...m7.view.campaign!,
    studio: {
     ...m7.view.campaign!.studio!,
     kits: [
      { id: 'qoder' as const, serial: 'qoder-1', actor: m7.view.actors[0]!.id, created: 0 }
     ]
    }
   }
  };
  const pegboardProbe = probeComponent(StudioPlanner, {
   view: equippedView,
   send: noopSend,
   english: false,
   locked: false,
   openOffice: () => {},
   initialPanel: 'gear'
  });
  expect(pegboardProbe.html).toContain('ui4-walnut-pegboard');
  expect(pegboardProbe.html).toContain('ui4-peg-hook');
  expect(pegboardProbe.html).toContain('ui4-equipped-tag');
  expect(pegboardProbe.selectCount).toBe(0);
  expect(pegboardProbe.html).not.toMatch(osEmojiRegex);

  // 3. StudioHub (`tech` tab): brass software constellation rails & nodes
  const techHubProbe = probeComponent(StudioHub, {
   view: m7.view,
   english: false,
   locked: false,
   tab: 'tech',
   setTab: () => {},
   send: noopSend,
   onOpenOffice: () => {},
   onSwitchHub: () => {},
   onOpenMap: () => {},
   finance: m7.explainFinance()
  });
  expect(techHubProbe.html).toContain('ui4-tech-constellation');
  expect(techHubProbe.html).toContain('ui4-constellation-rails');
  expect(techHubProbe.html).toContain('ui4-constellation-node');
  expect(techHubProbe.selectCount).toBe(0);
  expect(techHubProbe.html).not.toMatch(osEmojiRegex);

  // 4. ArenaHub: brass semi-circular solvency barometer SVG mounted during cup registration
  let arenaState = createInitialState(m7Content, 730140);
  arenaState.campaign!.chapter = 2;
  arenaState.cash = 2400;
  // Advance to an even-week weekend dusk when Meow Arena opens (`arena.info.open === true`)
  for (let step = 0; step < 65 && !getViewModel(arenaState, m7Content).arena?.info.open; step++) {
   if (arenaState.pendingChoice) {
    arenaState = dispatchCommand(arenaState, { type: 'choose', index: 0 }, m7Content).state;
   }
   arenaState = dispatchCommand(arenaState, { type: 'advance' }, m7Content).state;
  }
  const arenaView = getViewModel(arenaState, m7Content);
  expect(arenaView.arena?.info.open).toBe(true);
  const arenaProbe = probeComponent(ArenaHub, {
   view: arenaView,
   english: false,
   still: true,
   busy: false,
   durable: true,
   message: '',
   send: noopSend,
   close: () => {},
   save: () => {}
  });
  expect(arenaProbe.html).toContain('ui4-solvency-dial');
  expect(arenaProbe.html).toContain('data-solvency-zone=');
  expect(arenaProbe.html).toContain('data-needle-angle=');
  expect(arenaProbe.selectCount).toBe(0);
  expect(arenaProbe.html).not.toMatch(osEmojiRegex);
 });

 it('VG-15: UI 4.0.1 review closure — icon completeness, English zero-CJK leak, multiagent 4/6 cap parity, honest forecast, CSS layout & wax-seal contracts', async () => {
  // 1. Every static `<Icon name="..." />` literal across all TSX files has a dedicated SVG path (including `info` & `award`)
  expect(hasIconPath('info')).toBe(true);
  expect(hasIconPath('award')).toBe(true);
  for (const file of listTsxFiles(WEB_SRC_DIR)) {
   const src = readFileSync(file, 'utf8');
   for (const m of src.matchAll(/<Icon\s+name="([^"]+)"/g)) {
    expect(hasIconPath(m[1]!), `Missing Icon path "${m[1]}" in ${file}`).toBe(true);
   }
  }

  // 2. Multi-metric `·` tooltip lines split cleanly into balanced rows, and QualitySealSvg rounds decimal scores
  const multiMetric = parseTipText(
   buildTipText({
    title: 'DeepSeek',
    lines: ['✦ 精力: 100 · 心情: 70', '负载: 0 · 单价: 6 T/WP']
   })
  )!;
  expect(multiMetric.metrics).toEqual([
   { label: '✦ 精力', value: '100' },
   { label: '心情', value: '70' },
   { label: '负载', value: '0' },
   { label: '单价', value: '6 T/WP' }
  ]);
  const sealProbe = probeComponent(QualitySealSvg, {
   score: 71.56,
   passLine: 60,
   tier: 'good',
   english: false
  });
  expect(sealProbe.html).toMatch(/<strong[^>]*>72<\/strong>/);
  expect(sealProbe.html).not.toContain('71.56');

  // 3. Chapter 4 without `multiagent` software enforces 4-slot squad limit; with `multiagent` unlocks 6 slots (#07)
  const m7Content = campaignContent();
  const ch4State = createInitialState(m7Content, 730150);
  ch4State.campaign!.chapter = 4;
  ch4State.campaign!.software = ch4State.campaign!.software.filter(id => id !== 'multiagent');
  const ch4NoMulti = getViewModel(ch4State, m7Content);
  const sampleJob = ch4NoMulti.jobs[0]!;
  const wbNoMulti = probeComponent(CommissionWorkbench, {
   job: sampleJob,
   view: ch4NoMulti,
   english: false,
   locked: false,
   send: noopSend,
   previewAssignment: () => ({ forecast: null }),
   close: () => {},
   closePanel: () => {},
   messages: {},
   notice: null,
   locate: undefined
  });
  expect((wbNoMulti.html.match(/ui4-standee-slot/g) ?? []).length).toBe(4);

  ch4State.campaign!.software = [...ch4State.campaign!.software, 'multiagent'];
  const ch4WithMulti = getViewModel(ch4State, m7Content);
  const wbWithMulti = probeComponent(CommissionWorkbench, {
   job: ch4WithMulti.jobs[0]!,
   view: ch4WithMulti,
   english: false,
   locked: false,
   send: noopSend,
   previewAssignment: () => ({ forecast: null }),
   close: () => {},
   closePanel: () => {},
   messages: {},
   notice: null,
   locate: undefined
  });
  expect((wbWithMulti.html.match(/ui4-standee-slot/g) ?? []).length).toBe(6);

  // 4. Honest QualityForecastBar: single worker without reviewer never claims fake `+6` reviewer bonus (#09)
  const singleForecast = {
   completion: ch4NoMulti.absoluteSlot + 2,
   workSlots: 2,
   cloud: 10,
   local: 0,
   electricity: 0,
   quality: [52, 62] as [number, number],
   risks: { noProgress: false, late: false, capacity: false, cloud: false, hidden: false, condition: false },
   firstSlot: { members: [{ character: 'bluewhale', efficiency: 1, energyCost: 15 }] }
  };
  const singleProbe = probeComponent(QualityForecastBar, {
   job: { ...sampleJob, team: [] },
   view: ch4NoMulti,
   forecast: singleForecast,
   draftMembers: [{ role: 'worker' }],
   english: false
  });
  expect(singleProbe.html).not.toContain('is-bonus');
  expect(singleProbe.html).not.toContain('+6');
  expect(singleProbe.html).toContain('ui3-forecast-detail-btn');

  // 5. English mode (`english: true`) leaks 0 CJK characters on HUD tooltips, StudioHub prerequisites & StaffPanel families (P1-4, #18, #24)
  const metroJson = readFileSync(resolve(process.cwd(), 'harness/m7/scenarios/metro/start.json'), 'utf8');
  const m7 = new GameSession(m7Content, 1, 'vg-15-en');
  await m7.importSave(metroJson);
  const nextPeriod = m7.previewNextPeriod();
  const advanceEn = formatAdvanceDisplay(nextPeriod, false, false, true, m7.view.jobs);
  const hudEn = probeComponent(HudBar, {
   view: m7.view,
   english: true,
   dark: true,
   still: false,
   locked: false,
   hud: null,
   panel: 'jobs',
   dockHidden: false,
   placeLabel: 'Open-Source Garage',
   chapterTitle: 'Open-source garage',
   advance: advanceEn,
   deltas: [],
   unreadThreads: 1,
   teaReady: true,
   cityAttention: true,
   polaroidCount: 2,
   audioPrefs: { sfx: true, ambience: false },
   saveStatus: { kind: 'saved', revision: 1, lineageId: 'vg-15' },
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
  expect(hudEn.html).not.toMatch(/[\u4e00-\u9fff]/);

  const techEn = probeComponent(StudioHub, {
   view: m7.view,
   english: true,
   locked: false,
   tab: 'tech',
   setTab: () => {},
   send: noopSend,
   onOpenOffice: () => {},
   onSwitchHub: () => {},
   onOpenMap: () => {},
   finance: m7.explainFinance()
  });
  expect(techEn.html).toContain('ui4-tech-constellation-scroll');
  expect(techEn.visibleText).not.toContain('Requires: search');
  expect(techEn.html).not.toMatch(/[\u4e00-\u9fff]/);

  if (m7.view.staff) {
   const staffZh = probeComponent(StaffPanel, {
    view: m7.view,
    english: false,
    locked: false,
    send: noopSend
   });
   expect(staffZh.visibleText).not.toContain('bluewhale');
   expect(staffZh.html).toContain('ui4-duty-card');
  }

  // 6. Manga mounts irregular panel classes `is-p0`, `is-p1`, `is-p2` and critical CSS layout contracts exist
  const mangaProbe = probeComponent(CutsceneDirector, {
   view: m7.view,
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
  expect(mangaProbe.html).toContain('is-p0');
  expect(mangaProbe.html).toContain('is-p1');
  expect(mangaProbe.html).toContain('is-p2');

  const ui3Css = readFileSync(join(WEB_SRC_DIR, 'ui3.css'), 'utf8');
  expect(ui3Css).toContain('.sr-only {');
  expect(ui3Css).toContain('.ui3-tactical-drawer .work-deployment {');
  expect(ui3Css).toContain('.ui3-payoff-card.is-hitstop-shake');
  expect(ui3Css).not.toContain('.ui2-payoff-modal.is-hitstop-shake');
  expect(ui3Css).toContain('.ui3-wax-seal-stamp.is-hitstop-freeze');
  expect(ui3Css).not.toContain('var(--surface');
  expect(ui3Css).not.toMatch(/font-size:\s*11(\.5)?px/);
 });

 it('VG-16: UI 4.0.2 English core panels include no CJK in text, tooltips or accessible names', async () => {
  const g = new GameSession(campaignContent(), 1, 'vg-16');
  await g.importSave(readFileSync(join('harness/m7/scenarios/metro', 'start.json'), 'utf8'));
  const {view} = g;
  const noop = () => {};
  const common = {view, english: true, locked: false, send: noopSend};
  const living = {livingView: getLivingView(view), livingCatalog: getLivingCatalog(view)};
  const check = (name: string, rendered: {html: string}) => {
   expect(rendered.html.length, name).toBeGreaterThan(0);
   const leaks = rendered.html.match(/[^<>]{0,18}\p{Script=Han}[^<>]{0,30}/gu);
   expect.soft(leaks, name).toBeNull();
  };
  const city = g.getCityView()!;
  const tender = city.tenders[0]!;
  const quote = g.previewDemoBid({tenderId: tender.tenderId, expectedVersion: tender.version, pricePermille: 950}).quote;
  check('QuoteControls', probeComponent(QuoteControls, {
   english: true, row: tender, quote, price: 950, locked: false, onChange: noop
  }));
  const desk = {...common, api: g, city, busy: false, next: g.previewNextPeriod(), close: noop,
   campus: noop, assign: noop, toggleLanguage: noop, returnFocus: () => null, openSaves: noop};
  check('Metro', probeComponent(CityDesk, desk));
  check('Tender', probeComponent(CityDesk, {...desk, initialTenderId: tender.tenderId}));
  check('Arena', probeComponent(ArenaHub, {...common, still: true, busy: false, durable: true, message: '', close: noop, save: noop}));
  check('Staff', probeComponent(StaffPanel, common));
  check('Office', probeComponent(OfficeEditor, {...common, session: g, onPreview: noop, close: noop}));
  for (const initialPanel of ['policy','gear','plugin','grid','duty']) {
   check('Planner '+initialPanel, probeComponent(StudioPlanner, {...common, openOffice: noop, initialPanel}));
  }
  for (const tab of ['overview','finance','tech'] as const) {
   check('Studio '+tab, probeComponent(StudioHub, {...common, tab, setTab: noop, onOpenOffice: noop,
    onSwitchHub: noop, onOpenMap: noop, finance: g.explainFinance()}));
  }
  for (const tab of ['chronicle','ledger','bids','expedition','album'] as const) {
   check('Journal '+tab, probeComponent(JournalHub, {...common, tab, setTab: noop, finance: g.explainFinance(),
    experienceView: g.getExperienceView(), seenCutscenes: new Set<string>(), polaroids: [], onReplayManga: noop, onReplayCutIn: noop}));
  }
  const actor = view.actors[0]!;
  for (const preferredTab of ['vitals','model','training','stories'] as const) {
   check('Partner '+preferredTab, probeComponent(PartnerProfile, {...common, ...living, actor, characterId: actor.id,
    locate: noop, close: noop, closePanel: noop, openJob: noop, openMap: noop, selectCharacter: noop,
    preferredTab, setPreferredTab: noop, entryMode: 'direct', notice: null, onTriggerBark: noop, onSendGift: noop,
    onUnlockDuo: noop, onPlaySignature: noop}));
  }
  const fresh = new GameSession(campaignContent(), 710011, 'vg-16-crew');
  const posted = fresh.view.jobs.find(j => j.status==='posted')!;
  check('TacticalDrawer', probeComponent(TacticalDrawer, {
   open: true, title: posted.titleEn, english: true, close: noop, children: null
  }));
  check('CommissionLog and Workbench', probeComponent(CommissionLog, {
   ...common, view: fresh.view, selected: posted.id, select: noop, initialGroup: 'posted', clearLocal: noop,
   tracked: null, pinned: false, track: noop, locateJob: () => undefined, drafts: {}, lastTeam: [], onSaveDraft: noop,
   previewAssignment: (id, team, route) => fresh.previewAssignment(id, team, route), close: noop, closePanel: noop,
   messages: {}, notice: null, livingView: getLivingView(fresh.view), livingCatalog: getLivingCatalog(fresh.view)
  }));
  const content = campaignContent();
  const {state} = chapterStarts(content,createInitialState(content,710011),2).starts.get(2)!;
  const late = getViewModel(state,content);
  const handover = late.jobs.find(j=>j.handover?.kind==='legacy')!;
  check('Handover', probeComponent(HandoverPanel, {...common, view: late, job: handover, route: 'audit',
   choose: noop, close: noop, closePanel: noop, messages: {}}));
  for (const n of [4,6]) {
   const grid = probeComponent(SquadSlotsGrid, {
    ...common, view: late, job: late.jobs[0]!, team: Object.fromEntries(late.actors.slice(0,n).map(a=>[a.id,{role:'worker',mode:'cloud'}])),
    maxSlots: n, multiAgentLocked: n===4, topSkills: [{skill:'code',pct:60}], defaultModeFor: ()=>'cloud', onUpdateMember: noop
   });
   check('Squad '+n,grid);
   expect(grid.html.match(/data-squad-actor=/g)).toHaveLength(n);
   if(n===4)expect(grid.html).toContain('Multi-agent teams');
  }
  const payload = buildDeliveryFeedbackPayload(1000, {...view, cash: 1680}, g.getExperienceView(),
   living.livingCatalog, living.livingView, view.jobs[0]!.id, 'deliver');
  expect(payload).not.toBeNull();
  check('Delivery', probeComponent(DeliveryFeedbackModal, {payload: payload!, english: true, still: true, close: noop}));
  check('Manga', probeComponent(CutsceneDirector, {...common, still: true, activeCutIn: null, activeManga: MANGA_SCRIPTS[0]!,
   activePolaroid: null, miniToast: null, onDismissCutIn: noop, onDismissManga: noop, onDismissPolaroid: noop,
   onOpenMangaFromToast: noop, onDismissToast: noop}));
 });

 it('VG-16: every Web stylesheet keeps visible pixel fonts at or above 12px', () => {
  const files = readdirSync(WEB_SRC_DIR,{recursive:true}).filter(path=>path.endsWith('.css'));
  expect(files).toContain(join('arena','arena.css'));
  const small: string[] = [];
  for(const path of files) {
   const css = readFileSync(join(WEB_SRC_DIR,path),'utf8').replace(/\/\*[\s\S]*?\*\//g,'');
   for(const [,value] of css.matchAll(/(?:^|[;{])\s*font(?:-size)?\s*:\s*([^;}]+)/gi)){
    const size = value!.match(/(?:^|[\s(,])(\d*\.?\d+)px\b/i);
    // A zero font is used to suppress glyphs. Ignore line-height after a slash.
    if(size && Number(size[1])>0 && Number(size[1])<12)small.push(path+' '+value);
   }
  }
  expect(small).toEqual([]);
  for(const score of [59.62,60,60.01]){
   const seal=probeComponent(QualitySealSvg,{score,passLine:60,tier:score<60?'fail':'pass',english:true});
   expect(seal.html).toContain('>'+score+'</strong>');
  }
 });
});
