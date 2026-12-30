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
import { HandoverPanel, RoutePicker } from '../web/src/handover-panel.js';
import { IncidentCard } from '../web/src/m7-notes.js';
import { ProjectPanel } from '../web/src/project-panel.js';
import { Pawn, CutIn } from '../web/src/appearance-strip.js';
import { Token as ArenaToken, portrait as resolveArenaPortrait } from '../web/src/arena/look.js';
import { CityDesk } from '../web/src/city-desk.js';
import { QuoteControls } from '../web/src/city-quote.js';
import { StaffPanel, computeDutyRosterPreset } from '../web/src/staff-panel.js';
import { StudioPlanner } from '../web/src/studio-planner.js';
import { StudioHub } from '../web/src/studio-hub.js';
import { SquadSlotsGrid, computeAutoPickSquadDraft } from '../web/src/squad-slots.js';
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
import {
 SILICON_METRO_MAP_PINS,
 resolveCommissionOutcomeSlot,
 resolveExperienceOrExpansionArt,
 resolveSiliconMetroBackdropArt
} from '../web/src/art/story-expansion-resolver.js';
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
 computeWorkshopParallaxTransforms,
 resolveSceneWalkerSnapPositions,
 shouldRevealWalkerNameplate
} from '../web/src/office-scene.js';
import type { SceneWalkerSpawnState } from '../web/src/office-scene.js';
import { BUST_CROP_BY_KEY, resolveBustCrop, resolveBustCropStyle } from '../web/src/art/bust-crops.js';
import {
 CharacterStageActor,
 computeRenderedImageContentBoxForLayout,
 getRegisteredStageRigDrivers,
 registerDefaultStageMeshDriver,
 registerStageRigDriver
} from '../web/src/art/character-stage-actor.js';
import {
 STAGE_MESH_RIG_KEYS,
 createInitialMeshKinematicState,
 evaluateLayerMeshVertex,
 mountStageMeshController,
 normalizeStageMeshRigSpec,
 resetStageMeshCachesForTest,
 resolveCandidateMeshRigKey,
 resolveStageMeshAccessoryTransform,
 setStageMeshImageLoaderForTest,
 stepStageMeshKinematics
} from '../web/src/art/stage-mesh-driver.js';
import {
 resolveAppearanceSpecByLook,
 rigId,
 warmRigId
} from '../web/src/art/appearance.js';
import {
 resolveAvatarArt,
 resolveCharacterStageArt
} from '../web/src/art/portrait-resolver.js';
import { resolveActorChibiRigTarget } from '../web/src/art/chibi-loader.js';
import {
 resolveEraAwareFurnitureLayerUrl,
 resolveFurniturePreviewUrl
} from '../web/src/art/furniture-rig.js';
import {
 AccessorySvgBadge,
 drawProceduralAccessoryPixi
} from '../web/src/art/accessories-procedural.js';
import { DESK_TRINKETS, drawDeskTrinketPixi } from '../web/src/art/desk-trinkets.js';
import {
 isUi5AssetAvailable,
 loadUi5ArtCatalog,
 normalizeUi5Catalog,
 resolveUi5AudioTrackUrl,
 resolveUi5EraFurnitureArt,
 resolveUi5FacePatch,
 resolveUi5OutcomeArt,
 setUi5CatalogForTest,
 toUrl,
 ui5CatalogAssetUrls
} from '../web/src/art/ui5-art-loader.js';
import {
 OUTFIT_SERIES_IDS,
 SHIPPED_ACADEMY_ACTORS,
 UNIVERSAL_ACCESSORY_IDS,
 UNIVERSAL_ACCESSORY_META,
 VINYL_TRACK_IDS,
 dispatchDecorTheme,
 dispatchWardrobeAccessory,
 dispatchWardrobeOutfit,
 extractDisabledReason,
 extractEarnedTrophies,
 isAccessoryUnlocked,
 isOutfitUnlocked,
 previewDeskSpatialSynergy,
 resetUi5WardrobeOverlayForTest,
 resolveActorAccessory,
 resolveActorOutfitSeries,
 resolveEffectiveFurnitureEra,
 resolveEffectiveVinylTrack
} from '../web/src/ui5-domain-bridge.js';
import { OfficeDragGhostOverlay } from '../web/src/office-drag-dispatch.js';
import {
 emitDeliveryCoinFlyaway,
 emitTurnCodeParticles,
 evaluateQuadraticBezier
} from '../web/src/particle-flyaway.js';
import {
 LIVE_CLASH_DURATION_MS,
 LiveDangoClash,
 deriveArenaClashFrames
} from '../web/src/arena/live-clash.js';
import {
 BGM_CROSSFADE_SECONDS,
 BGM_TRACK_CATALOG,
 peekBgmMixerState,
 resetBgmForTest,
 resolveContextualBgmTrack,
 stopStudioBgm,
 syncStudioBgm
} from '../web/src/audio-bgm.js';
import { VinylJukeboxModal } from '../web/src/vinyl-jukebox.js';
import {
 MovingDayCutscene,
 TitleScreenOverlay,
 shouldShowInitialTitleScreen
} from '../web/src/title-screen.js';
import { peekLastExportedShareCard, resolveSharePosterAvatarArt } from '../web/src/share-card-exporter.js';
import { formatAdvanceDisplay } from '../web/src/experience-adapter.js';
import { getLivingCatalog, getLivingView } from '../web/src/living-adapter.js';
import {
 appendPolaroidEntry,
 createMemoryUiStore,
 filterValidLastTeamMembers,
 markCutsceneSeen,
 readLastTeamByCategoryMap,
 readPolaroidAlbum,
 readSeenCutscenes,
 resolveJobCrewCategoryKey,
 writeLastTeamByCategory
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
  // 12 shipped strips + 15 UI 5.0 soul pack signature strips.
  expect(MANGA_SCRIPTS).toHaveLength(12 + 15);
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

describe('UI 5.0 Commercial Edition & Dual-Audit Regression Gates (VG-18 ~ VG-26)', () => {
 const osEmojiRegex = /[\u{1F300}-\u{1FAFF}]|\uFE0F/u;

 it('VG-18: calibrated golden bust crops for all 27+ rigs, walnut-brass dual-state rocker deck, 48x48 enamel tokens, kraft dossier 60 vernier & 0-RNG Bezier particles', async () => {
  const m7Content = campaignContent();
  const g = new GameSession(m7Content, 750018, 'vg-18');
  const saveBefore = await g.exportSave();

  // 1. Golden Bust Crops calibrate all 26 cast characters + base/flagship/academy keys
  expect(Object.keys(BUST_CROP_BY_KEY).length).toBeGreaterThanOrEqual(40);
  for (const charId of castIds(g.view)) {
   for (const tier of ['base', 'flagship', 'academy'] as const) {
    const spec = resolveBustCrop(charId, tier);
    expect(spec.scale).toBeGreaterThanOrEqual(1.0);
    expect(spec.eyePct[0]).toBeGreaterThan(20);
    expect(spec.eyePct[0]).toBeLessThan(80);
    expect(spec.eyePct[1]).toBeGreaterThan(10);
    expect(spec.eyePct[1]).toBeLessThan(45);
    expect(spec.headTopPct).toBeGreaterThanOrEqual(0);
    expect(spec.faceBoxPct[2]).toBeGreaterThan(15);
    expect(spec.faceBoxPct[3]).toBeGreaterThan(15);
   }
  }

  // 2. Walnut-brass dual-state rocker deck + 48x48 magnetic circular enamel tokens + kraft dossier 60 vernier
  const postedJob = g.view.jobs.find(j => j.status === 'posted') ?? g.view.jobs[0]!;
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
   view: g.view,
   english: false,
   locked: false,
   send: noopSend,
   previewAssignment: (id, team, route) => g.previewAssignment(id, team, route),
   close: () => {},
   closePanel: () => {},
   messages: {},
   notice: null,
   livingView: getLivingView(g.view),
   livingCatalog: getLivingCatalog(g.view)
  });
  expect(logProbe.html).toContain('ui5-kraft-dossier');
  expect(logProbe.html).toContain('ui5-vernier-ruler');
  expect(logProbe.html).toContain('ui5-enamel-token');
  expect(logProbe.html).not.toMatch(osEmojiRegex);

  const squadProbe = probeComponent(SquadSlotsGrid, {
   view: g.view,
   job: postedJob,
   team: Object.fromEntries(g.view.actors.map((a, idx) => [a.id, { role: idx === 0 ? 'worker' : 'none', mode: a.modes[0] ?? 'local' }])),
   maxSlots: 4,
   english: false,
   locked: false,
   topSkills: [{ skill: 'code', pct: 60 }],
   defaultModeFor: modes => modes[0] ?? 'local',
   onUpdateMember: () => {}
  });
  expect(squadProbe.html).toContain('ui5-brass-toggle-deck');
  expect(squadProbe.html).toContain('ui5-brass-rocker');

  // 3. Quadratic Bezier trajectory & 0-RNG particle emission (instant [] bypass under still=true)
  const mid = evaluateQuadraticBezier({ x: 0, y: 100 }, { x: 50, y: 0 }, { x: 100, y: 100 }, 0.5);
  expect(mid).toEqual({ x: 50, y: 50 });

  const workingLab = labSession(loadFullContent(), 'working');
  const prevView = workingLab.view;
  const progressedView = {
   ...prevView,
   absoluteSlot: prevView.absoluteSlot + 1,
   jobs: prevView.jobs.map(j => (j.status === 'working' ? { ...j, progress: j.progress + 12 } : j))
  };
  expect(emitTurnCodeParticles(prevView, progressedView, {}, true)).toEqual([]);
  expect(emitDeliveryCoinFlyaway(680, { x: 400, y: 320 }, true)).toEqual([]);
  const liveCoins = emitDeliveryCoinFlyaway(680, { x: 400, y: 320 }, false);
  expect(liveCoins.length).toBeGreaterThanOrEqual(4);
  expect(await g.exportSave()).toBe(saveBefore);
 });

 it('VG-19: pick-up chibi drag dispatch & live spatial synergy preview arcs (+5% / +6% / +8%, 0 RNG)', async () => {
  const m7Content = campaignContent();
  const metroJson = readFileSync(resolve(process.cwd(), 'harness/m7/scenarios/metro/start.json'), 'utf8');
  const m7 = new GameSession(m7Content, 1, 'vg-19');
  await m7.importSave(metroJson);
  const saveBefore = await m7.exportSave();

  const syntheticView = {
   ...m7.view,
   office: {
    ...m7.view.office!,
    items: [
     { id: 'desk-a', kind: 'dual-coder' as const, slot: 'work-3' },
     { id: 'desk-b', kind: 'dual-coder' as const, slot: 'work-4' },
     { id: 'srv-1', kind: 'liquid-rack' as const, slot: 'server-1' }
    ],
    reservations: {
     bluewhale: { item: 'desk-a', job: 'j-1', role: 'worker' as const }
    }
   },
   campaign: {
    ...m7.view.campaign!,
    studio: {
     ...m7.view.campaign!.studio!,
     whiteNoise: ['srv-1']
    }
   }
  };

  const previews = previewDeskSpatialSynergy(syntheticView, 'glm', 'work-4');
  expect(previews.some(p => p.kind === 'duo_adjacent' && p.bonusPct >= 5)).toBe(true);
  expect(previews.some(p => p.kind === 'white_noise' && p.bonusPct === 8)).toBe(true);
  expect(previews.some(p => p.kind === 'ergo_focus' && p.bonusPct === 6)).toBe(true);

  // A kernel rejection must never fall back to simulated bonuses for an invalid actor.
  expect(previewDeskSpatialSynergy(syntheticView, 'missing', 'work-4', undefined, m7)).toEqual([]);
  expect(m7.previewSpatialSynergy('missing','work-4').error).toBe('UNKNOWN_ACTOR');

  const ghostIdle = probeComponent(OfficeDragGhostOverlay, {
   view: m7.view,
   english: false,
   still: false
  });
  expect(ghostIdle.html).toBe('');
  expect(await m7.exportSave()).toBe(saveBefore);
 });

 it('VG-20: Plan A CharacterStageActor (0 extra <img>, procedural face morph, StageRigDriver, 0-404 ui5-art-loader) & Stage 1 theater contracts', async () => {
  const m7Content = campaignContent();
  const g = new GameSession(m7Content, 750020, 'vg-20');

  // 1. ui5-art-loader never throws or issues blind 404 fetches when Thread 1 bitmaps are absent
  expect(await loadUi5ArtCatalog()).toEqual({ schemaVersion: 1 });
  expect(await isUi5AssetAvailable('./art/ui5/face-patches/qwen/happy.webp')).toBe(false);
  expect(resolveUi5FacePatch('qwen', 'happy')).toBeNull();

  // 2. StageRigDriver plugin registry supports Spine/Live2D extension registration
  expect(getRegisteredStageRigDrivers()).toContain('layered-25d');
  registerStageRigDriver('spine-webgl', () => null);
  expect(getRegisteredStageRigDrivers()).toContain('spine-webgl');

  // 3. CharacterStageActor renders procedural anime face overlay as <svg> with strictly 1 <img> tag
  const actorProbe = probeComponent(CharacterStageActor, {
   view: g.view,
   characterId: 'qwen',
   portraitSrc: './art/portraits/qwen-portrait.webp',
   emotion: 'happy',
   still: false
  });
  expect(actorProbe.html).toContain('ui5-stage-actor');
  expect(actorProbe.html).toContain('data-stage-emotion="happy"');
  expect(actorProbe.html).toContain('ui5-procedural-face-svg');
  expect((actorProbe.html.match(/<img\b/g) ?? []).length).toBe(1);
  expect(actorProbe.html).not.toMatch(osEmojiRegex);

  // 4. NegotiationTheater suppresses first-frame auto-tooltip (F05), mounts bidirectional client reaction & explicit dark-surface badge contrast (F04)
  const theaterProbe = probeComponent(NegotiationTheater, {
   view: g.view,
   english: false,
   variant: 'cinematic',
   title: '技术答辩第一轮',
   backdropSrc: './art/cards/event-compute.webp',
   leftAvatarSrc: './art/m7-expansion/clients/client-book-zhou.webp',
   leftSpeakerName: '周店长',
   leftPromptText: '请说明容灾降级策略',
   primaryActorId: 'qwen',
   baseMood: 'focused',
   baseMoodLabel: '审慎答辩',
   options: [
    {
     id: 'blocked-1',
     dialogue: '激进高压方案',
     mood: 'flustered',
     moodLabel: '条件不足',
     badgeText: '精力不足 (<18)',
     badgeTone: 'warn',
     disabled: true,
     disabledReason: '当前代表精力不足 18 点，请改选第 4 项书面保底方案。',
     onSelect: () => {}
    },
    {
     id: 'written',
     dialogue: '提交书面保底答复',
     mood: 'happy',
     moodLabel: '稳健保底',
     badgeText: '保底可用',
     badgeTone: 'good',
     onSelect: () => {}
    }
   ]
  });
  const theaterSrc = readFileSync(join(WEB_SRC_DIR, 'negotiation-theater.tsx'), 'utf8');
  expect(theaterSrc).toContain("setAttribute('data-suppress-initial-tip', 'true')");
  expect(theaterProbe.html).toContain('ui5-client-reactive');
  expect(theaterProbe.html).toContain('ui4-theater-disabled-note');
  expect(theaterProbe.html).toContain('书面保底');
  expect(theaterProbe.html).not.toContain('条款预演');
  expect(extractDisabledReason({ disabledReason: '需先签约前置条款' })).toBe('需先签约前置条款');

  const ui3Css = readFileSync(join(WEB_SRC_DIR, 'ui3.css'), 'utf8');
  expect(ui3Css).toContain('.ui4-cinematic-theater .ui3-theater-opt-badge.tone-good');
  expect(ui3Css).toContain('#6ee7b7');
  expect(ui3Css).toContain('#fda4af');
 });

 it('VG-21: 16 universal procedural accessories (0-<img> SVG & Pixi vector) + ui5-domain-bridge dual-kernel 0.19.1/0.20.0 dispatch', async () => {
  const m7Content = campaignContent();
  const g = new GameSession(m7Content, 750021, 'vg-21');
  const saveBefore = await g.exportSave();

  // 1. All 16 universal accessories render crisp <svg> badges with 0 <img> tags & 0 OS emojis
  expect(UNIVERSAL_ACCESSORY_IDS).toHaveLength(16);
  const drawCalls: string[] = [];
  const mockPixiGfx = new Proxy(
   {},
   {
    get(_target, prop) {
     return () => {
      drawCalls.push(String(prop));
      return mockPixiGfx;
     };
    }
   }
  );

  for (const accId of UNIVERSAL_ACCESSORY_IDS) {
   const meta = UNIVERSAL_ACCESSORY_META.find(m => m.id === accId)!;
   expect(meta).toBeDefined();
   expect(['headTop', 'faceCenter', 'propHand']).toContain(meta.anchor);
   const badgeProbe = probeComponent(AccessorySvgBadge, { id: accId, size: 24 });
   expect(badgeProbe.html).toContain(`data-accessory-svg="${accId}"`);
   expect(badgeProbe.html).not.toContain('<img');
   expect(badgeProbe.html).not.toMatch(osEmojiRegex);

   drawCalls.length = 0;
   drawProceduralAccessoryPixi(mockPixiGfx as never, accId, 'headTop', 0, -90);
   expect(drawCalls.length).toBeGreaterThan(0);
  }

  // A legacy projection has no native wardrobe. Its local overlay cannot edit the session.
  const legacy = {...g.view, wardrobe: null};
  await dispatchWardrobeAccessory(legacy, noopSend, 'qwen', 'acc_bluelight_glasses');
  expect(resolveActorAccessory(legacy, 'qwen')).toBe('acc_bluelight_glasses');
  await dispatchDecorTheme(legacy, noopSend, { era: 'agi', vinylTrack: 'jade_canal' });
  expect(resolveEffectiveFurnitureEra(legacy)).toBe('agi');
  expect(resolveEffectiveVinylTrack(legacy)).toBe('jade_canal');
  expect(await g.exportSave()).toBe(saveBefore);

  // Exercise the actual kernel and its persisted unlock tables.
  expect(OUTFIT_SERIES_IDS).toHaveLength(10);
  expect(isOutfitUnlocked(g.view, 'qwen', 'base')).toBe(true);
  expect(isAccessoryUnlocked(g.view, 'acc_bluelight_glasses')).toBe(true);
  expect(resolveActorAccessory(g.view, 'qwen')).toBeNull();
  const sentCommands: Command[] = [];
  const captureSend = async (cmd: Command) => {
   sentCommands.push(cmd);
   return g.send(cmd).error === null;
  };
  expect(await dispatchWardrobeAccessory(g.view, captureSend, 'qwen', 'acc_cat_headphones')).toBe(false);
  expect(await dispatchWardrobeOutfit(g.view, captureSend, 'qwen', 'season_spring')).toBe(true);
  expect(await dispatchWardrobeAccessory(g.view, captureSend, 'qwen', 'acc_bluelight_glasses')).toBe(true);
  expect(await dispatchDecorTheme(g.view, captureSend, { era: 'studio', vinylTrack: 'midnight_rhodes' })).toBe(true);
  expect(await dispatchDecorTheme(g.view, captureSend, { vinylTrack: 'agi_pulse' })).toBe(true);
  expect(sentCommands).toEqual([
   { type: 'staff', action: 'outfit', character: 'qwen', outfit: 'season_spring' },
   { type: 'staff', action: 'accessory', character: 'qwen', accessory: 'acc_bluelight_glasses' },
   { type: 'office', action: 'decorTheme', era: 'studio', vinylTrack: 'midnight_rhodes' },
   { type: 'office', action: 'decorTheme', era: 'studio', vinylTrack: 'agi_pulse' }
  ]);
  const restored = new GameSession(m7Content, 1, 'vg-21-restored');
  await restored.importSave(await g.exportSave());
  expect(resolveActorOutfitSeries(restored.view, 'qwen')).toBe('season_spring');
  expect(resolveActorAccessory(restored.view, 'qwen')).toBe('acc_bluelight_glasses');
  expect(resolveEffectiveFurnitureEra(restored.view)).toBe('studio');
  expect(resolveEffectiveVinylTrack(restored.view)).toBe('agi_pulse');
  expect(await restored.exportSave()).toBe(await g.exportSave());
  // C-6: kernel `{code, zh, en}` reasons render as text, never `[object Object]`.
  expect(extractDisabledReason({ disabledReason: { code: 'TIRED', zh: '出席者精力不足。', en: 'Each speaker needs 5 energy.' } }, true)).toBe('Each speaker needs 5 energy.');
 });

 it('VG-22: Workshop 2.5D 3-layer parallax (0.85x / 1.00x / 1.14x, 11% planar reflection, ?motion=still lock) & era furniture themes', async () => {
  // 1. Differential parallax math & reduced-motion 1.00x lock
  const liveCh3 = computeWorkshopParallaxTransforms({ x: -200, y: -100, scale: 1.2 }, false, 3);
  expect(liveCh3.back.factor).toBe(0.85);
  expect(liveCh3.back.x).toBe(-170);
  expect(liveCh3.mid.factor).toBe(1.0);
  expect(liveCh3.mid.x).toBe(-200);
  expect(liveCh3.fore.factor).toBe(1.14);
  expect(liveCh3.fore.x).toBe(-228);
  expect(liveCh3.planarReflectionAlpha).toBe(0.11);

  const garageCh0 = computeWorkshopParallaxTransforms({ x: -100, y: -50, scale: 1 }, false, 0);
  expect(garageCh0.planarReflectionAlpha).toBe(0);

  const stillCh3 = computeWorkshopParallaxTransforms({ x: -200, y: -100, scale: 1.2 }, true, 3);
  expect(stillCh3.back.factor).toBe(1.0);
  expect(stillCh3.fore.factor).toBe(1.0);
  expect(stillCh3.back.x).toBe(stillCh3.mid.x);
  expect(stillCh3.fore.x).toBe(stillCh3.mid.x);

  // 2. OfficeEditor era furniture skin selector + mobile collapsible guide (F08)
  const m7Content = campaignContent();
  const metroJson = readFileSync(resolve(process.cwd(), 'harness/m7/scenarios/metro/start.json'), 'utf8');
  const m7 = new GameSession(m7Content, 1, 'vg-22');
  await m7.importSave(metroJson);

  const editorEn = probeComponent(OfficeEditor, {
   view: m7.view,
   session: m7,
   english: true,
   send: noopSend,
   onPreview: () => {},
   close: () => {}
  });
  expect(editorEn.html).toContain('data-era-theme="garage"');
  expect(editorEn.html).toContain('data-era-theme="studio"');
  expect(editorEn.html).toContain('data-era-theme="agi"');
  expect(editorEn.html).not.toMatch(/[\u4e00-\u9fff]/);
 });

 it('VG-23: all 26 character-signature desk trinkets, back-wall 5-trophy curio shelf & Silicon Metro Jade Canal boats/steam', async () => {
  const m7Content = campaignContent();
  const metroJson = readFileSync(resolve(process.cwd(), 'harness/m7/scenarios/metro/start.json'), 'utf8');
  const m7 = new GameSession(m7Content, 1, 'vg-23');
  await m7.importSave(metroJson);

  // 1. Every single cast character (all 26) has a signature desk trinket spec & Pixi draw routine
  const allCast = castIds(m7.view);
  expect(allCast.length).toBe(26);
  const mockGfx = new Proxy({}, { get: () => () => mockGfx });
  for (const id of allCast) {
   const spec = DESK_TRINKETS[id];
   expect(spec, `Missing desk trinket for ${id}`).toBeDefined();
   expect(spec!.nameZh.length).toBeGreaterThan(1);
   expect(spec!.nameEn.length).toBeGreaterThan(2);
   expect(drawDeskTrinketPixi(mockGfx as never, id, 100, 100)).toBe(true);
  }

  // 2. Back-wall 5-cup trophy curio shelf extractor
  const trophyView = {
   ...m7.view,
   arena: m7.view.arena
    ? { ...m7.view.arena, prizes: ['bridge' as const, 'boss' as const] }
    : undefined,
   campaign: {
    ...m7.view.campaign!,
    career: {
     ...m7.view.campaign!.career!,
     iron: true,
     gallery: {
      ...(m7.view.campaign!.career?.gallery ?? { characters: [], outfits: [], endings: [], stamp: false }),
      trophies: ['soccer', 'aurora', 'iron_basin']
     }
    }
   }
  };
  const trophies = extractEarnedTrophies(trophyView as unknown as typeof m7.view);
  expect(trophies.earnedCups).toEqual(expect.arrayContaining(['bridge', 'soccer', 'boss']));
  expect(trophies.hasAurora).toBe(true);
  expect(trophies.hasIronBasin).toBe(true);

  // 3. Silicon Metro Jade Canal animated boats & chimney steam puffs + F09 mobile smoke suppression CSS
  const cityView = m7.getCityView()!;
  const metroProbe = probeComponent(MetroPanorama, {
   city: cityView,
   view: m7.view,
   english: false,
   labelFor: k => k,
   orgEmblemFor: () => null,
   onSelectTender: () => {},
   onSwitchToList: () => {}
  });
  expect(metroProbe.html).toContain('ui5-jade-canal-route');
  expect(metroProbe.html).toContain('ui5-canal-ripples');
  expect(metroProbe.html).toContain('ui5-canal-boat');
  expect(metroProbe.html).toContain('ui5-chimney-steam');
  expect(metroProbe.html).not.toMatch(osEmojiRegex);
 });

 it('VG-24: 4.6s real-time Jelly Dango Arena Clash (1x/2x/Skip, Boss armor break & ?motion=still instant bypass)', () => {
  const m7Content = campaignContent();
  const g = new GameSession(m7Content, 750024, 'vg-24');
  const lead = g.view.actors[0]!;

  const sampleBossReplay = {
   match: {
    id: 'm-boss-1',
    weekend: 2,
    rival: 'apex',
    bill: { id: 'quick', tokens: 0, cash: 0, energy: 8, power: 0, monday: 1200 },
    team: {
     players: [{ id: lead.id, look: `${lead.id}_base`, power: 42 }],
     kin: false,
     duo: false
    },
    board: {
     cup: 'boss',
     home: 0,
     away: 1000
    }
   },
   won: true,
   basin: false,
   mood: true,
   delta: 24,
   end: {
    cup: 'boss',
    move: 'combo',
    home: 1280,
    away: 900,
    guest: 'claude_opus'
   }
  } as unknown as Parameters<typeof deriveArenaClashFrames>[0];

  expect(LIVE_CLASH_DURATION_MS).toBe(4600);
  const frames = deriveArenaClashFrames(sampleBossReplay);
  expect(frames.map(f => f.kind)).toEqual(['charge', 'clash', 'skill_cutin', 'boss_break', 'settle']);

  const t = (zh: string, en: string) => (false ? en : zh);
  const liveProbe = probeComponent(LiveDangoClash, {
   r: sampleBossReplay,
   view: g.view,
   t,
   still: false
  });
  expect(liveProbe.html).toContain('ui5-live-clash');
  expect(liveProbe.html).toContain('data-clash-speed="1"');
  expect(liveProbe.html).toContain('data-skip-clash');
  expect(liveProbe.html).not.toMatch(osEmojiRegex);

  const stillProbe = probeComponent(LiveDangoClash, {
   r: sampleBossReplay,
   view: g.view,
   t,
   still: true
  });
  expect(stillProbe.html).toBe('');
 });

 it('VG-25: 4-track 0-byte WebAudio Lo-Fi arranger contextual routing & spinning VinylJukeboxModal', () => {
  const m7Content = campaignContent();
  const g = new GameSession(m7Content, 750025, 'vg-25');

  expect(Object.keys(BGM_TRACK_CATALOG)).toEqual([
   'daylight_lofi',
   'jade_canal',
   'midnight_rhodes',
   'agi_pulse'
  ]);
  expect(VINYL_TRACK_IDS).toEqual([
   'auto',
   'daylight_lofi',
   'jade_canal',
   'midnight_rhodes',
   'agi_pulse'
  ]);

  // Contextual auto-routing across Day / Night / Silicon Metro / 429 Crisis
  const dayView = { ...g.view, absoluteSlot: 0, liquidCash: 1500, crisisSince: null, possibleStops: [] };
  const nightView = { ...dayView, absoluteSlot: 2 };
  const crisisView = { ...dayView, liquidCash: -120 };
  expect(resolveContextualBgmTrack(dayView, 'auto', false)).toBe('daylight_lofi');
  expect(resolveContextualBgmTrack(nightView, 'auto', false)).toBe('midnight_rhodes');
  expect(resolveContextualBgmTrack(dayView, 'auto', true)).toBe('jade_canal');
  expect(resolveContextualBgmTrack(crisisView, 'auto', false)).toBe('agi_pulse');
  expect(resolveContextualBgmTrack(dayView, 'midnight_rhodes', false)).toBe('midnight_rhodes');

  const jukeboxEn = probeComponent(VinylJukeboxModal, {
   open: true,
   view: dayView,
   english: true,
   still: false,
   send: noopSend,
   close: () => {}
  });
  expect(jukeboxEn.html).toContain('ui5-jukebox-dialog');
  expect(jukeboxEn.html).toContain('ui5-vinyl-disc');
  expect(jukeboxEn.html).toContain('data-jukebox-play');
  expect(jukeboxEn.html).toContain('data-vinyl-track="jade_canal"');
  expect(jukeboxEn.html).not.toMatch(/[\u4e00-\u9fff]/);
  expect(jukeboxEn.html).not.toMatch(osEmojiRegex);
 });

 it('VG-27: every art/ui5 catalog asset resolves via normalizeUi5Catalog + toUrl to a real file (0 dead links, 0 double prefix)', () => {
  const raw = JSON.parse(readFileSync(resolve(WEB_PUBLIC_DIR, 'art/ui5/catalog.json'), 'utf8'));
  expect(raw.assets).toHaveLength(1061);
  expect(toUrl('ui5/world/fg-pothos-canopy.webp')).toBe('./art/ui5/world/fg-pothos-canopy.webp');
  expect(toUrl('face-patches/qwen/smug.webp')).toBe('./art/ui5/face-patches/qwen/smug.webp');
  const urls = ui5CatalogAssetUrls(raw);
  const shipped = new Set<string>(raw.assets.map((a: {file: string}) => toUrl(a.file)));
  expect(shipped.size).toBe(1061);
  expect(urls).toEqual([...shipped].sort());
  const dead = urls.filter(u => u.includes('ui5/ui5/') || !existsSync(resolve(WEB_PUBLIC_DIR, u.replace(/^\.\//, ''))));
  expect(dead).toEqual([]);
  const cat = normalizeUi5Catalog(raw);
  expect(Object.keys(cat.facePatches ?? {})).toHaveLength(54);
  expect(cat.facePatches?.qwen_flagship?.confident?.file).toBe('ui5/face-patches/qwen_flagship/smug.webp');
  expect(Object.keys(cat.chibiV3Frames ?? {})).toHaveLength(27);
  const scholars = ['bluewhale', 'claude', 'gemini', 'glm', 'grok', 'kimi', 'minimax', 'qwen', 'seedance'];
  expect(Object.keys(cat.academyChibi ?? {}).sort()).toEqual(scholars);
  expect([...SHIPPED_ACADEMY_ACTORS].sort()).toEqual(scholars);
  const link = (file: string | undefined, ext: string) => {
   expect(file?.endsWith(ext)).toBe(true);
   expect(shipped.has(toUrl(file!)), file).toBe(true);
  };
  for (const id of scholars) {
   const rig = cat.academyChibi?.[id]?.rigJson;
   link(rig, '/rig.json');
   const data = JSON.parse(readFileSync(resolve(WEB_PUBLIC_DIR, toUrl(rig!)), 'utf8'));
   expect(data.id).toBe(id + '_academy');
   for (const pose of ['stand_3q', 'walk_3q', 'work_front', 'rest_3q', 'back_3q']) {
    const spec = data.poses[pose] ?? data.optionalPoses[pose];
    link(rig!.replace(/rig\.json$/, spec.file), '/' + pose + '.webp');
   }
   if (['bluewhale', 'kimi', 'minimax', 'seedance'].includes(id)) {
    const outfit = cat.outfitPortraits?.[id]?.academy;
    expect(outfit?.rig).toBe(rig);
    for (const key of ['base', 'avatar', 'topper'] as const) link(outfit?.[key], '.webp');
   }
  }
  expect(Object.keys(cat.meshRigs ?? {}).sort()).toEqual([...STAGE_MESH_RIG_KEYS].sort());
  for (const [key, mesh] of Object.entries(cat.meshRigs!)) {
   link(mesh.rigJson, '/' + key + '/mesh-rig.json');
   expect(Object.keys(mesh.parts ?? {})).toHaveLength(8);
   for (const [part, file] of Object.entries(mesh.parts!)) link(file, '/' + key + '/' + part + '.webp');
  }
  expect(Object.keys(cat.audio ?? {}).sort()).toEqual(['agi_pulse', 'daylight_lofi', 'jade_canal', 'midnight_rhodes']);
  for (const [id, file] of Object.entries(cat.audio!)) link(file, '/' + id + '.opus');
  expect(Object.keys(cat.outcomes ?? {})).toHaveLength(10);
  for (const [key, file] of Object.entries(cat.outcomes!)) link(file, '/' + key + '.webp');
  expect(Object.keys(cat.world ?? {})).toHaveLength(9);
  const desks = ['basic', 'standard', 'dual-coder', 'ergo-creative', 'focus-pod'];
  const kinds = [...desks, 'whiteboard', 'arch-board', 'sofa', 'gpu-rack', 'liquid-rack', 'coffee'];
  for (const era of ['studio', 'agi'] as const) {
   const table = cat.eraFurniture?.[era] ?? {};
   expect(Object.keys(table).filter(k => k.endsWith('-back'))).toHaveLength(11);
   for (const kind of kinds) {
    for (const layer of desks.includes(kind) ? ['back', 'preview', 'front'] : ['back', 'preview']) {
     link(table[kind + '-' + layer], '/' + era + '/' + kind + '-' + layer + '.webp');
    }
   }
  }
  expect(cat.outfitPortraits?.bluewhale?.career_pro?.base).toBe('ui5/outfits/career_pro/bluewhale-portrait.webp');
  // Offline tiers: every art/ui5 file ships as an on-demand pack; CORE and warm budgets stay intact.
  const offlinePath = resolve(WEB_PUBLIC_DIR, '../dist/offline-assets.json');
  if (existsSync(offlinePath)) {
   const offline = JSON.parse(readFileSync(offlinePath, 'utf8'));
   const ui5Files: string[] = offline.assets.filter((f: string) => f.startsWith('art/ui5/'));
   expect(ui5Files).toHaveLength(1063);
   expect(ui5Files.filter(f => f.endsWith('/catalog.json'))).toHaveLength(2);
   expect(ui5Files.filter(f => !f.endsWith('/catalog.json')).map(f => './' + f).sort()).toEqual(urls);
   expect(ui5Files.filter(f => !offline.tiers.ON_DEMAND_PACKS.includes(f))).toEqual([]);
   expect([...offline.coreAssets, ...offline.warmAssets].filter(f => f.startsWith('art/ui5/'))).toEqual([]);
   expect(offline.coreBytes).toBeLessThanOrEqual(6_200_000);
   expect(offline.largestWarm).toBeLessThanOrEqual(4_500_000);
  }
 });

 it('VG-26: dynamic cast TitleScreen (0 deferred neighbor leaks), MovingDayCutscene, ShareCard poster hooks & Stage 1 dual-audit regression guards', () => {
  const m7Content = campaignContent();
  const g = new GameSession(m7Content, 750026, 'vg-26');

  // 1. Lab / automated modes bypass initial title screen automatically unless `?title=1`
  expect(shouldShowInitialTitleScreen(true)).toBe(false);

  // 2. TitleScreenOverlay & MovingDayCutscene exclusively use CORE starter assets (0 deferred neighbor leaks!)
  const deferredNeighborRegex = /\/(?:grok|glm|minimax|seedance|gemini)(?:\/|-|\.)/;
  const titleZh = probeComponent(TitleScreenOverlay, {
   open: true,
   view: g.view,
   english: false,
   dark: false,
   still: false,
   onContinue: () => {},
   onNewRun: () => {},
   onOpenSaves: () => {},
   onToggleLocale: () => {},
   onToggleTheme: () => {}
  });
  expect(titleZh.html).toContain('ui5-title-screen');
  expect(titleZh.html).toContain('data-title-continue');
  expect(titleZh.html).not.toMatch(deferredNeighborRegex);
  expect(titleZh.html).not.toMatch(osEmojiRegex);

  const movingEn = probeComponent(MovingDayCutscene, {
   fromChapter: 0,
   toChapter: 1,
   chapterTitle: 'The first large order',
   english: true,
   still: true,
   onDone: () => {}
  });
  expect(movingEn.html).toContain('ui5-moving-cutscene');
  expect(movingEn.html).not.toMatch(deferredNeighborRegex);
  expect(movingEn.html).not.toMatch(/[\u4e00-\u9fff]/);
  expect(movingEn.html).not.toMatch(osEmojiRegex);

  // 3. Share poster buttons exist across DeliveryFeedbackModal, JournalHub Album, and Arena stage
  expect(peekLastExportedShareCard()).toBeNull();
  const albumProbe = probeComponent(JournalHub, {
   view: g.view,
   english: false,
   locked: false,
   tab: 'album',
   setTab: () => {},
   send: noopSend,
   finance: g.explainFinance()
  });
  expect(albumProbe.html).toContain('data-share-poster="polaroid"');

  const arenaStageSrc = readFileSync(join(WEB_SRC_DIR, 'arena/stage.tsx'), 'utf8');
  expect(arenaStageSrc).toContain('data-share-poster="arena"');

  // 4. Stage 1 dual-audit static/DOM regression guards (R02, R03, R11, F10)
  const profileSrc = readFileSync(join(WEB_SRC_DIR, 'partner-profile.tsx'), 'utf8');
  expect(profileSrc).toContain('e.repeat');
  expect(profileSrc).toContain("tr('工具卡槽','Agent Harness')");

  const alphaSrc = readFileSync(join(WEB_SRC_DIR, 'alpha-app.tsx'), 'utf8');
  expect(alphaSrc).toContain('const verDisplay=verDef?.name??switchedAdv.version;');

  const copySrc = readFileSync(join(WEB_SRC_DIR, 'experience-ui-copy.ts'), 'utf8');
  expect(copySrc).not.toContain('0.18.0');

  const arenaCss = readFileSync(join(WEB_SRC_DIR, 'arena/arena.css'), 'utf8');
  expect(arenaCss).toContain('max(12px,');
 });
});

describe('M8 (0.21.0) Plan B 2.5D Mesh Rig, 5-Surface Wardrobe, WebAudio .opus & 26-Member QoL Gates (VG-27 ~ VG-33)', () => {
 const osEmojiRegex = /[\u{1F300}-\u{1FAFF}]|\uFE0F/u;

 it('VG-27 (M8 Plan B): 4-character StageMeshDriver skeletal/soft-body kinematics, single-<img> contract, accessory bone follow, ?motion=still fallback & 320px fitting alignment', async () => {
  registerDefaultStageMeshDriver();
  expect(STAGE_MESH_RIG_KEYS).toEqual([
   'bluewhale',
   'gpt_astra_star',
   'gemini_neon',
   'claude_opus'
  ]);
  expect(getRegisteredStageRigDrivers()).toContain('spine-webgl');

  // Candidate lock onto the exact 4 rigs (and null when wearing non-base outfits or on non-mesh actors)
  expect(resolveCandidateMeshRigKey('bluewhale', 'bluewhale', 'base', 'base')).toBe('bluewhale');
  expect(resolveCandidateMeshRigKey('gpt', 'gpt_astra_star', 'astra_star', 'base')).toBe('gpt_astra_star');
  expect(resolveCandidateMeshRigKey('gpt', 'gpt', 'astra_dragon', 'base')).toBeNull();
  expect(resolveCandidateMeshRigKey('gemini_neon', 'gemini_neon', 'base', 'base')).toBe('gemini_neon');
  expect(resolveCandidateMeshRigKey('claude_opus', 'claude_opus', 'base', 'base')).toBe('claude_opus');
  expect(resolveCandidateMeshRigKey('bluewhale', 'bluewhale_career_pro', 'career_pro', 'base')).toBeNull();
  expect(resolveCandidateMeshRigKey('qwen', 'qwen', 'base', 'base')).toBeNull();

  // Catalog normalization supports both top-level `meshRigs / audio / outcomes` and `assets[]` entries
  const normalizedMock = normalizeUi5Catalog({
   schemaVersion: 1,
   meshRigs: {
    bluewhale: {
     rigJson: 'ui5/mesh-rigs/bluewhale/mesh-rig.json',
     parts: {
      torso: 'ui5/mesh-rigs/bluewhale/torso.webp',
      head: 'ui5/mesh-rigs/bluewhale/head_face_base.webp'
     }
    }
   },
   audio: {
    daylight_lofi: 'ui5/audio/daylight_lofi.opus'
   },
   outcomes: {
    'outcome-m8-clinic': 'ui5/outcomes/outcome-m8-clinic.webp'
   },
   assets: [
    {
     id: 'mesh-rigs/gemini_neon/mesh-rig.json',
     file: 'ui5/mesh-rigs/gemini_neon/mesh-rig.json',
     category: 'mesh-rig',
     rigId: 'gemini_neon',
     bytes: 512
    },
    {
     id: 'mesh-rigs/gemini_neon/hair_front.webp',
     file: 'ui5/mesh-rigs/gemini_neon/hair_front.webp',
     category: 'mesh-rig',
     rigId: 'gemini_neon',
     layer: 'hair_front',
     bytes: 4096
    },
    {
     id: 'audio/jade_canal.opus',
     file: 'ui5/audio/jade_canal.opus',
     category: 'audio',
     kind: 'jade_canal',
     bytes: 12000
    },
    {
     id: 'outcomes/outcome-project-winter-grid.webp',
     file: 'ui5/outcomes/outcome-project-winter-grid.webp',
     category: 'outcome',
     bytes: 8192
    }
   ]
  });
  expect(normalizedMock.meshRigs?.bluewhale?.rigJson).toBe('ui5/mesh-rigs/bluewhale/mesh-rig.json');
  expect(normalizedMock.meshRigs?.gemini_neon?.parts?.hair_front).toBe(
   'ui5/mesh-rigs/gemini_neon/hair_front.webp'
  );
  expect(normalizedMock.audio?.daylight_lofi).toBe('ui5/audio/daylight_lofi.opus');
  expect(normalizedMock.audio?.jade_canal).toBe('ui5/audio/jade_canal.opus');
  expect(normalizedMock.outcomes?.['outcome-m8-clinic']).toBe('ui5/outcomes/outcome-m8-clinic.webp');
  expect(normalizedMock.outcomes?.['outcome-project-winter-grid']).toBe(
   'ui5/outcomes/outcome-project-winter-grid.webp'
  );

  // Skeletal & soft-body kinematics: 0.36Hz chest breathing, ±4° head clamp, 2nd-order hair spring, 3.2..5.6s blink, lip-sync & accessory tracking
  for (const rigKey of STAGE_MESH_RIG_KEYS) {
   const spec = normalizeStageMeshRigSpec(rigKey, { schemaVersion: 1, rigKey, canvas: [768, 1024] });
   const kState = createInitialMeshKinematicState(rigKey, 'neutral');
   expect(kState.nextBlinkPeriodSec).toBeGreaterThanOrEqual(3.2);
   expect(kState.nextBlinkPeriodSec).toBeLessThanOrEqual(5.6);

   // Quarter-cycle of 0.36Hz (~0.694s) reaches peak chest inhalation
   let pose = stepStageMeshKinematics(kState, 0);
   const baseAccTop = resolveStageMeshAccessoryTransform(spec, pose, 'headTop');
   const baseAccFace = resolveStageMeshAccessoryTransform(spec, pose, 'faceCenter');
   for (let i = 0; i < 14; i++) pose = stepStageMeshKinematics(kState, 0.05);
   expect(Math.abs(pose.chestDy)).toBeGreaterThan(2.5);
   expect(pose.chestScaleY).toBeGreaterThan(1.004);

   // Full pointer deflection (+1, -0.5) turns head smoothly within ±4° and excites 2nd-order damped hair springs
   kState.pointerTargetX = 1;
   kState.pointerTargetY = -0.5;
   kState.speechRemainingSec = 0.45;
   for (let i = 0; i < 8; i++) pose = stepStageMeshKinematics(kState, 0.03);
   const headDeg = (pose.headRotRad * 180) / Math.PI;
   expect(Math.abs(headDeg)).toBeLessThanOrEqual(5.3); // ±4° gaze + small speech nod
   expect(headDeg).toBeGreaterThan(2.2);
   expect(pose.mouthOpen).toBeGreaterThan(0.2);
   expect(Math.abs(pose.hairFrontDispX)).toBeGreaterThan(0.05);
   expect(Math.abs(pose.hairBackDispX)).toBeGreaterThan(0.05);

   // Universal accessories on headTop & faceCenter follow head translation and rotation
   const turnedAccTop = resolveStageMeshAccessoryTransform(spec, pose, 'headTop');
   const turnedAccFace = resolveStageMeshAccessoryTransform(spec, pose, 'faceCenter');
   expect(turnedAccTop.rotDeg).toBeCloseTo(headDeg, 2);
   expect(turnedAccFace.leftPct).not.toBeCloseTo(baseAccFace.leftPct, 2);
   expect(turnedAccTop.topPct).not.toBeCloseTo(baseAccTop.topPct, 2);

   // Soft-body hair mesh tip deforms relative to hair root
   const hairLayer = spec.layers.find(l => l.role === 'hair_front')!;
   const rootPt = evaluateLayerMeshVertex(spec, hairLayer, pose, 0.5, 0);
   const tipPt = evaluateLayerMeshVertex(spec, hairLayer, pose, 0.5, 1);
   expect(tipPt[0] - rootPt[0]).not.toBe(0);

   // Advance into blink window and verify smooth eyelid closure
   const remToBlink = Math.max(0.01, kState.nextBlinkPeriodSec - kState.blinkTimerSec + 0.08);
   let rem = remToBlink;
   while (rem > 0) {
    const step = Math.min(0.08, rem);
    pose = stepStageMeshKinematics(kState, step);
    rem -= step;
   }
   expect(pose.eyelidAlpha).toBeGreaterThan(0.5);
  }

  // Controller mount & canvas 2D strip-warp render across all 4 rigs + accessory callback + fallback when uncached
  const gGlobal = globalThis as Record<string, unknown>;
  const prevFetch = gGlobal.fetch;
  const prevDoc = gGlobal.document;
  const prevWin = gGlobal.window;
  let drawImageCalls = 0;
  const mountedCanvases: unknown[] = [];

  try {
   const mockMeshRigs = Object.fromEntries(
    STAGE_MESH_RIG_KEYS.map(rk => [
     rk,
     {
      rigJson: `ui5/mesh-rigs/${rk}/mesh-rig.json`,
      parts: {
       hair_back: `ui5/mesh-rigs/${rk}/hair_back.webp`,
       torso: `ui5/mesh-rigs/${rk}/torso.webp`,
       prop_float: `ui5/mesh-rigs/${rk}/prop_float.webp`,
       head_face_base: `ui5/mesh-rigs/${rk}/head_face_base.webp`,
       eye_iris: `ui5/mesh-rigs/${rk}/eye_iris.webp`,
       eyelid_blink: `ui5/mesh-rigs/${rk}/eyelid_blink.webp`,
       mouth_open: `ui5/mesh-rigs/${rk}/mouth_open.webp`,
       hair_front: `ui5/mesh-rigs/${rk}/hair_front.webp`
      }
     }
    ])
   );
   setUi5CatalogForTest({ schemaVersion: 1, meshRigs: mockMeshRigs });
   setStageMeshImageLoaderForTest(async () => ({
    image: {} as CanvasImageSource,
    width: 256,
    height: 256
   }));
   gGlobal.fetch = async (url: string) => ({
    ok: true,
    json: async () => ({
     schemaVersion: 1,
     rigKey: /mesh-rigs\/([^/]+)\//.exec(String(url))?.[1] ?? 'bluewhale',
     canvas: [768, 1024]
    })
   });
   const fakeCtx2d = {
    clearRect: () => {},
    save: () => {},
    restore: () => {},
    scale: () => {},
    transform: () => {},
    drawImage: () => {
     drawImageCalls += 1;
    },
    globalAlpha: 1
   };
   const makeHost = () => ({
    children: [] as unknown[],
    appendChild(child: unknown) {
     this.children.push(child);
     mountedCanvases.push(child);
     return child;
    }
   });
   gGlobal.document = {
    createElement: (tag: string) => ({
     tagName: tag.toUpperCase(),
     className: '',
     width: 0,
     height: 0,
     dataset: {} as Record<string, string>,
     setAttribute(k: string, v: string) {
      if (k.startsWith('data-')) this.dataset[k.slice(5)] = v;
     },
     getContext: (kind: string) => (kind === '2d' ? fakeCtx2d : null),
     remove() {}
    })
   };
   gGlobal.window = {
    devicePixelRatio: 1,
    requestAnimationFrame: () => 1,
    cancelAnimationFrame: () => {}
   };

   for (const rk of STAGE_MESH_RIG_KEYS) {
    const host = makeHost();
    let readyFired = false;
    let lastAccRot = 0;
    const ctrl = mountStageMeshController(host as unknown as HTMLElement, rk, 'happy', {
     onReady: () => {
      readyFired = true;
     },
     onFrameAccessory: resolveAnchor => {
      lastAccRot = resolveAnchor('faceCenter').rotDeg;
     }
    });
    await new Promise(r => setTimeout(r, 15));
    expect(readyFired, `Mesh controller failed to mount for ${rk}`).toBe(true);
    expect(ctrl?.isReady()).toBe(true);
    expect(host.children).toHaveLength(1);
    ctrl!.setPointerNormalized(0.85, -0.25);
    ctrl!.triggerSpeech(3);
    ctrl!.stepFrameForTest(0.04);
    expect(Math.abs(lastAccRot)).toBeGreaterThan(0.2);
    ctrl!.destroy();
   }
   expect(mountedCanvases).toHaveLength(4);
   expect(drawImageCalls).toBeGreaterThan(40);

   // Uncached asset guard: if a mesh texture is missing, falls back cleanly with 0 canvas mount
   setUi5CatalogForTest(
    { schemaVersion: 1, meshRigs: mockMeshRigs },
    url => !url.includes('hair_front.webp')
   );
   resetStageMeshCachesForTest();
   const fallbackHost = makeHost();
   let fallbackFired = false;
   const fbCtrl = mountStageMeshController(
    fallbackHost as unknown as HTMLElement,
    'bluewhale',
    'neutral',
    {
     onFallback: () => {
      fallbackFired = true;
     }
    }
   );
   await new Promise(r => setTimeout(r, 15));
   expect(fallbackFired).toBe(true);
   expect(fallbackHost.children).toHaveLength(0);
   fbCtrl?.destroy();
  } finally {
   resetStageMeshCachesForTest();
   setStageMeshImageLoaderForTest(null);
   setUi5CatalogForTest(null);
   if (prevFetch === undefined) delete gGlobal.fetch;
   else gGlobal.fetch = prevFetch;
   if (prevDoc === undefined) delete gGlobal.document;
   else gGlobal.document = prevDoc;
   if (prevWin === undefined) delete gGlobal.window;
   else gGlobal.window = prevWin;
  }

  // Single-`<img>` DOM contract & `?motion=still` Plan A degradation on `CharacterStageActor`
  const g = new GameSession(campaignContent(), 800027, 'vg-27-stage');
  const viewWithGlasses = {
   ...g.view,
   wardrobe: g.view.wardrobe
    ? {
       ...g.view.wardrobe,
       accessories: { ...g.view.wardrobe.accessories, bluewhale: 'acc_bluelight_glasses' as const }
      }
    : null
  };
  if (!viewWithGlasses.wardrobe) {
   await dispatchWardrobeAccessory(viewWithGlasses, noopSend, 'bluewhale', 'acc_bluelight_glasses');
  }
  const stillActor = probeComponent(
   CharacterStageActor,
   {
    view: viewWithGlasses,
    characterId: 'bluewhale',
    portraitSrc: './art/portraits/base/bluewhale.webp',
    tier: 'base',
    emotion: 'happy'
   },
   { search: '?motion=still' }
  );
  expect((stillActor.html.match(/<img\b/g) ?? []).length).toBe(1);
  expect(stillActor.html).toContain('data-stage-driver="layered-25d"');
  expect(stillActor.html).toContain('ui5-stage-fit-frame');
  expect(stillActor.html).toContain('data-accessory-svg="acc_bluelight_glasses"');
  expect(stillActor.html).not.toContain('ui5-stage-mesh-canvas');

  // 320px portrait fitting-room coordinate alignment (`0.20.1` `fitting-320.jpg` fix)
  const fittingBox = computeRenderedImageContentBoxForLayout({
   imgWidth: 308,
   imgHeight: 130,
   naturalWidth: 768,
   naturalHeight: 1024,
   objectFit: 'contain',
   objectPosition: '50% 0%'
  });
  expect(fittingBox).toEqual({
   leftPx: 105.25,
   topPx: 0,
   widthPx: 97.5,
   heightPx: 130
  });
  resetUi5WardrobeOverlayForTest();
 });

 it('VG-28: .opus WebAudio AudioBuffer decode cache, loop=true, 1.8s linearRampToValueAtTime crossfade & procedural synth fallback (zero <audio>/blob:)', async () => {
  const bgmSrc = readFileSync(join(WEB_SRC_DIR, 'audio-bgm.ts'), 'utf8');
  expect(bgmSrc).not.toContain('createObjectURL');
  expect(bgmSrc).not.toContain('blob:');
  expect(bgmSrc).not.toContain('new Audio(');
  expect(bgmSrc).not.toMatch(/<audio\b/i);
  expect(BGM_CROSSFADE_SECONDS).toBe(1.8);

  const gGlobal = globalThis as Record<string, unknown>;
  const prevWin = gGlobal.window;
  const prevDoc = gGlobal.document;
  const prevFetch = gGlobal.fetch;

  const ramps: { value: number; endTime: number }[] = [];
  const createdSources: { loop: boolean; buffer: unknown; started: boolean; stopped: boolean }[] = [];
  const fetchCalls: string[] = [];

  class FakeAudioParam {
   value = 0;
   cancelScheduledValues() {}
   setValueAtTime(v: number) {
    this.value = v;
   }
   setTargetAtTime(v: number) {
    this.value = v;
   }
   linearRampToValueAtTime(v: number, endTime: number) {
    this.value = v;
    ramps.push({ value: Number(v.toFixed(4)), endTime: Number(endTime.toFixed(3)) });
   }
   exponentialRampToValueAtTime(v: number) {
    this.value = v;
   }
  }

  class FakeAudioContext {
   state = 'running';
   currentTime = 10;
   destination = {};
   resume() {
    return Promise.resolve();
   }
   createGain() {
    return {
     gain: new FakeAudioParam(),
     connect() {},
     disconnect() {}
    };
   }
   createOscillator() {
    return {
     type: 'sine',
     frequency: new FakeAudioParam(),
     connect() {},
     start() {},
     stop() {}
    };
   }
   createBiquadFilter() {
    return {
     type: 'lowpass',
     frequency: new FakeAudioParam(),
     Q: new FakeAudioParam(),
     connect() {}
    };
   }
   createBufferSource() {
    const node = {
     loop: false,
     buffer: null as unknown,
     started: false,
     stopped: false,
     connect() {},
     disconnect() {},
     start() {
      this.started = true;
     },
     stop() {
      this.stopped = true;
     }
    };
    createdSources.push(node);
    return node;
   }
   async decodeAudioData(buf: ArrayBuffer) {
    if (buf.byteLength === 0) throw new Error('CORRUPT_OPUS_STREAM');
    return { duration: 48, sampleRate: 48000, length: 48 * 48000 };
   }
  }

  try {
   resetBgmForTest();
   const storageMap = new Map<string, string>([
    ['oot-audio-bgm', 'on'],
    ['oot-audio-bgm-vol', '0.60']
   ]);
   gGlobal.document = {
    hidden: false,
    documentElement: { dataset: { motion: 'full' } }
   };
   gGlobal.window = {
    location: { search: '' },
    localStorage: {
     getItem: (k: string) => storageMap.get(k) ?? null,
     setItem: (k: string, v: string) => {
      storageMap.set(k, v);
     }
    },
    matchMedia: () => ({ matches: false }),
    AudioContext: FakeAudioContext
   };
   gGlobal.fetch = async (url: string) => {
    const u = String(url);
    fetchCalls.push(u);
    if (u.includes('midnight_rhodes.opus')) {
     return { ok: true, arrayBuffer: async () => new ArrayBuffer(0) };
    }
    return { ok: true, arrayBuffer: async () => new ArrayBuffer(2048) };
   };

   const g = new GameSession(campaignContent(), 800028, 'vg-28-bgm');
   const baseView = { ...g.view, absoluteSlot: 0, liquidCash: 1600, crisisSince: null, possibleStops: [] };

   // 1. No `.opus` in catalog -> immediate procedural synth fallback
   setUi5CatalogForTest({ schemaVersion: 1 });
   syncStudioBgm({ view: baseView, preferredTrack: 'daylight_lofi' });
   await new Promise(r => setTimeout(r, 15));
   expect(peekBgmMixerState().playingTrack).toBe('daylight_lofi');
   expect(peekBgmMixerState().activeMode).toBe('synth');

   // 2. Enable `.opus` stems -> switch to `jade_canal`, decode once, loop=true, and execute 1.8s crossfade (`10 + 1.8 = 11.8s`)
   stopStudioBgm();
   ramps.length = 0;
   setUi5CatalogForTest({
    schemaVersion: 1,
    audio: {
     daylight_lofi: 'ui5/audio/daylight_lofi.opus',
     jade_canal: 'ui5/audio/jade_canal.opus',
     midnight_rhodes: 'ui5/audio/midnight_rhodes.opus'
    }
   });
   expect(resolveUi5AudioTrackUrl('jade_canal')).toBe('./art/ui5/audio/jade_canal.opus');

   syncStudioBgm({ view: baseView, preferredTrack: 'jade_canal' });
   await new Promise(r => setTimeout(r, 25));
   const snap1 = peekBgmMixerState();
   expect(snap1.playingTrack).toBe('jade_canal');
   expect(snap1.activeMode).toBe('opus');
   expect(snap1.cachedStems).toContain('jade_canal');
   expect(createdSources.at(-1)?.loop).toBe(true);
   expect(createdSources.at(-1)?.started).toBe(true);
   expect(ramps.some(r => r.endTime === 11.8 && r.value === 0)).toBe(true); // synth bus faded out over 1.8s
   expect(ramps.some(r => r.endTime === 11.8 && r.value === 0.45)).toBe(true); // opus stem faded in over 1.8s

   // 3. Switch `jade_canal` -> `daylight_lofi` -> back to `jade_canal`: AudioBuffer Map cache deduplicates fetch!
   syncStudioBgm({ view: baseView, preferredTrack: 'daylight_lofi' });
   await new Promise(r => setTimeout(r, 25));
   expect(peekBgmMixerState().playingTrack).toBe('daylight_lofi');
   expect(peekBgmMixerState().activeMode).toBe('opus');
   const jadeFetchCountBefore = fetchCalls.filter(u => u.includes('jade_canal.opus')).length;
   expect(jadeFetchCountBefore).toBe(1);

   syncStudioBgm({ view: baseView, preferredTrack: 'jade_canal' });
   await new Promise(r => setTimeout(r, 15));
   expect(peekBgmMixerState().playingTrack).toBe('jade_canal');
   expect(peekBgmMixerState().activeMode).toBe('opus');
   expect(fetchCalls.filter(u => u.includes('jade_canal.opus')).length).toBe(1);

   // 4. Corrupt / failing `.opus` decode (`midnight_rhodes`) -> 0 errors, seamless procedural synth continuity
   syncStudioBgm({ view: baseView, preferredTrack: 'midnight_rhodes' });
   await new Promise(r => setTimeout(r, 25));
   expect(peekBgmMixerState().playingTrack).toBe('midnight_rhodes');
   expect(peekBgmMixerState().activeMode).toBe('synth');
  } finally {
   resetBgmForTest();
   setUi5CatalogForTest(null);
   if (prevWin === undefined) delete gGlobal.window;
   else gGlobal.window = prevWin;
   if (prevDoc === undefined) delete gGlobal.document;
   else gGlobal.document = prevDoc;
   if (prevFetch === undefined) delete gGlobal.fetch;
   else gGlobal.fetch = prevFetch;
  }
 });

 it('VG-29: 9-scholar Academy roster & 5-surface outfitPortraits wiring (CharacterStageActor, Chibi rig, SquadSlotsGrid, Arena Pawn/CutIn & ShareCard poster) with 0-404 fallback', async () => {
  expect([...SHIPPED_ACADEMY_ACTORS].sort()).toEqual([
   'bluewhale',
   'claude',
   'gemini',
   'glm',
   'grok',
   'kimi',
   'minimax',
   'qwen',
   'seedance'
  ]);

  // All 9 Academy rigs have calibrated bust crops and safe non-crashing AppearanceSpec lookups
  for (const scholar of SHIPPED_ACADEMY_ACTORS) {
   expect(BUST_CROP_BY_KEY[`${scholar}_academy`]).toBeDefined();
   const spec = resolveAppearanceSpecByLook(`${scholar}_academy`, scholar);
   expect(spec.characterId).toBe(scholar);
  }

  const rawDiskCatalog = JSON.parse(
   readFileSync(resolve(WEB_PUBLIC_DIR, 'art/ui5/catalog.json'), 'utf8')
  );
  try {
   setUi5CatalogForTest(rawDiskCatalog);
   const g = new GameSession(campaignContent(), 800029, 'vg-29-outfits');
   const withOutfit = (
    actorId: string,
    series: 'career_pro' | 'career_agi' | 'season_spring' | 'academy'
   ) => ({
    ...g.view,
    wardrobe: g.view.wardrobe
     ? {
        ...g.view.wardrobe,
        outfits: { ...g.view.wardrobe.outfits, [actorId]: series },
        unlockedOutfits: {
         ...g.view.wardrobe.unlockedOutfits,
         [actorId]: ['base', 'academy', 'career_pro', 'career_agi', 'season_spring'] as const
        }
       }
     : null
   });
   // `warmRigId` keeps SW WARM_MANIFEST restricted to canonical shipped warm packs
   const proView = withOutfit('bluewhale', 'career_pro');
   expect(rigId(proView, 'bluewhale')).toBe('bluewhale_career_pro');
   expect(warmRigId(proView, 'bluewhale')).toBe('bluewhale');

   // Surface 1: CharacterStageActor & portrait-resolver
   const stageArt = resolveCharacterStageArt(rigId(proView, 'bluewhale'), { versionId: 'bluewhale.r1' });
   expect(stageArt.src).toBe('./art/ui5/outfits/career_pro/bluewhale-portrait.webp');
   const stageProbe = probeComponent(CharacterStageActor, {
    view: proView,
    characterId: 'bluewhale',
    portraitSrc: './art/portraits/base/bluewhale.webp',
    tier: 'base'
   });
   expect(stageProbe.html).toContain('./art/ui5/outfits/career_pro/bluewhale-portrait.webp');
   expect(stageProbe.html).toContain('data-stage-outfit="career_pro"');

   // Surface 2: Workshop / Silicon Metro 5-pose Chibi rig & scout idle frame
   const chibiTarget = resolveActorChibiRigTarget(proView, 'bluewhale');
   expect(chibiTarget.isOutfitOverride).toBe(true);
   expect(chibiTarget.rigUrl).toBe('./art/ui5/outfits/career_pro/chibi/bluewhale/rig.json');
   expect(chibiTarget.fallbackActorId).toBe('bluewhale');
   expect(resolveMetroScoutChibiArt(proView, 'bluewhale')).toBe(
    './art/ui5/outfits/career_pro/chibi/bluewhale/stand_3q.webp'
   );

   // Surface 3: SquadSlotsGrid break-frame bust standee & bottom enamel token
   const job = proView.jobs[0]!;
   const squadProbe = probeComponent(SquadSlotsGrid, {
    view: proView,
    job,
    team: { bluewhale: { role: 'worker', mode: 'cloud' } },
    maxSlots: 4,
    english: false,
    locked: false,
    topSkills: [{ skill: 'code', pct: 60 }],
    defaultModeFor: () => 'cloud',
    onUpdateMember: () => {}
   });
   expect(squadProbe.html).toContain('./art/ui5/outfits/career_pro/bluewhale-portrait.webp');
   expect(squadProbe.html).toContain('./art/ui5/outfits/career_pro/bluewhale-avatar.webp');
   const outfitBustStyle = resolveBustCropStyle(
    'bluewhale_career_pro',
    'base',
    './art/ui5/outfits/career_pro/bluewhale-portrait.webp'
   );
   expect(outfitBustStyle.objectPosition).toBe('50% 4%');

   // Surface 4: Arena Pawn (dango avatar + topper) & CutIn / Arena look helpers
   const pawnProbe = probeComponent(Pawn, { view: proView, id: 'bluewhale' });
   expect(pawnProbe.html).toContain('./art/ui5/outfits/career_pro/bluewhale-avatar.webp');
   expect(pawnProbe.html).toContain('./art/ui5/outfits/career_pro/toppers/bluewhale.webp');
   const cutInProbe = probeComponent(CutIn, { view: proView, id: 'bluewhale' });
   expect(cutInProbe.html).toContain('./art/ui5/outfits/career_pro/bluewhale-portrait.webp');
   const arenaPlayer = { id: 'bluewhale', version: 'bluewhale.r1', look: 'bluewhale_career_pro', power: 50 };
   expect(resolveArenaPortrait(arenaPlayer as never, proView)).toBe(
    './art/ui5/outfits/career_pro/bluewhale-portrait.webp'
   );
   const tokenProbe = probeComponent(ArenaToken, {
    player: arenaPlayer as never,
    view: proView,
    face: 'happy'
   });
   expect(tokenProbe.html).toContain('./art/ui5/outfits/career_pro/bluewhale-avatar.webp');

   // Surface 5: Commemorative ShareCard PNG poster avatar resolver
   expect(resolveSharePosterAvatarArt(proView, 'bluewhale', 'happy')).toBe(
    './art/ui5/outfits/career_pro/bluewhale-avatar.webp'
   );

   // Exercise the production catalog on all five surfaces, including legacy portrait paths.
   for (const id of SHIPPED_ACADEMY_ACTORS) {
    // The fresh session has only four recruits. Include the selected actor in the roster strip.
    const view = {...withOutfit(id, 'academy'), actors: [{...g.view.actors[0]!, id}]};
    const look = id + '_academy';
    const added = ['bluewhale', 'kimi', 'minimax', 'seedance'].includes(id);
    const prefix = added ? './art/ui5/outfits/academy/' + id + '/' : './art/portraits/academy/' + id + '-';
    const avatar = prefix + 'avatar.webp';
    const portrait = prefix + (added ? 'portrait.webp' : 'base.webp');
    expect(rigId(view, id)).toBe(look);
    expect(resolveCharacterStageArt(look).src).toBe(portrait);
    expect(resolveAvatarArt(look)).toBe(avatar);
    expect(resolveActorChibiRigTarget(view, id)?.rigUrl).toBe('./art/ui5/chibi/characters/' + look + '/rig.json');
    expect(resolveMetroScoutChibiArt(view, id)).toBe('./art/ui5/chibi/characters/' + look + '/stand_3q.webp');
    const standee = probeComponent(SquadSlotsGrid, {
     view, job, team: {[id]: {role: 'worker', mode: 'cloud'}}, maxSlots: 4, english: false,
     locked: false, topSkills: [{skill: 'code', pct: 60}], defaultModeFor: () => 'cloud', onUpdateMember: () => {}
    });
    expect(standee.html).toContain(portrait);
    expect(standee.html).toContain(avatar);
    const player = {id, look, power: 50};
    expect(resolveArenaPortrait(player as never, view)).toBe(portrait);
    expect(probeComponent(ArenaToken, {player: player as never, view, face: 'happy'}).html).toContain(avatar);
    expect(probeComponent(Pawn, {view, id}).html).toContain(avatar);
    expect(probeComponent(CutIn, {view, id}).html).toContain(portrait);
    expect(resolveSharePosterAvatarArt(view, id, 'happy')).toBe(avatar);
   }
   setUi5CatalogForTest(rawDiskCatalog, () => false);
   for (const id of ['bluewhale', 'kimi', 'minimax', 'seedance']) {
    const view = withOutfit(id, 'academy');
    expect(rigId(view, id)).toBe(id);
    expect(resolveActorChibiRigTarget(view, id)?.isOutfitOverride).toBe(false);
    expect(resolveAppearanceSpecByLook(id + '_academy', id, view).avatar).toBe('portraits/avatars/' + id + '.webp');
   }
   setUi5CatalogForTest(rawDiskCatalog);
   // Uncached / non-existent outfit fallback (e.g. `llama` wearing `academy` without catalog assets) -> 0 dead links!
   const llamaFallbackView = withOutfit('llama', 'academy');
   expect(resolveAvatarArt(rigId(llamaFallbackView, 'llama'))).toBe('./art/portraits/avatars/llama.webp');
   expect(resolveCharacterStageArt(rigId(llamaFallbackView, 'llama')).src).toBe('./art/portraits/base/llama.webp');
   expect(resolveActorChibiRigTarget(llamaFallbackView, 'llama').isOutfitOverride).toBe(false);
  } finally {
   resetUi5WardrobeOverlayForTest();
   setUi5CatalogForTest(null);
  }
 });

 it('VG-30: all 11 era furniture kinds hot-swap in studio & agi eras + Batch 29 template/project outcome art resolution', () => {
  const all11EraKinds = [
   'basic',
   'standard',
   'dual-coder',
   'focus-pod',
   'ergo-creative',
   'whiteboard',
   'arch-board',
   'gpu-rack',
   'liquid-rack',
   'sofa',
   'coffee'
  ] as const;
  const dualLayerKinds = new Set(['basic', 'standard', 'dual-coder', 'focus-pod', 'ergo-creative']);

  const mockFurnitureAssets = (['studio', 'agi'] as const).flatMap(era =>
   all11EraKinds.flatMap(kind => {
    const layers = dualLayerKinds.has(kind) ? (['back', 'front'] as const) : (['back'] as const);
    return layers.map(layer => ({
     id: `furniture-eras/${era}/${kind}-${layer}.webp`,
     file: `ui5/furniture-eras/${era}/${kind}-${layer}.webp`,
     category: 'furniture',
     era,
     kind,
     layer,
     bytes: 4096
    }));
   })
  );

  try {
   setUi5CatalogForTest({
    schemaVersion: 1,
    assets: mockFurnitureAssets,
    outcomes: {
     'outcome-m8-clinic': 'ui5/outcomes/outcome-m8-clinic.webp',
     'outcome-m8-coldchain': 'ui5/outcomes/outcome-m8-coldchain.webp',
     'outcome-project-canal-atlas': 'ui5/outcomes/outcome-project-canal-atlas.webp',
     'outcome-project-winter-grid': 'ui5/outcomes/outcome-project-winter-grid.webp',
     'outcome-project-open-eval': 'ui5/outcomes/outcome-project-open-eval.webp'
    }
   });

   for (const era of ['studio', 'agi'] as const) {
    for (const kind of all11EraKinds) {
     const back = resolveEraAwareFurnitureLayerUrl(kind, 'back', era);
     expect(back?.isEraSkin, `${era}:${kind}:back`).toBe(true);
     expect(back?.url).toBe(`./art/ui5/furniture-eras/${era}/${kind}-back.webp`);

     const preview = resolveFurniturePreviewUrl(kind, era);
     expect(preview).toContain(`./art/ui5/furniture-eras/${era}/${kind}-`);

     const front = resolveEraAwareFurnitureLayerUrl(kind, 'front', era);
     if (dualLayerKinds.has(kind)) {
      expect(front?.isEraSkin, `${era}:${kind}:front`).toBe(true);
      expect(front?.url).toBe(`./art/ui5/furniture-eras/${era}/${kind}-front.webp`);
     } else {
      // Single-back-layer kinds (whiteboard, gpu-rack, sofa, coffee...) never emit a duplicate front sprite
      expect(resolveUi5EraFurnitureArt(kind, era, 'front')).toBeNull();
     }
    }
   }

   // Garage era preserves canonical garage furniture art
   expect(resolveEraAwareFurnitureLayerUrl('gpu-rack', 'back', 'garage')?.isEraSkin).toBe(false);

   // Batch 29 template & flagship project outcome resolution + graceful category fallback
   expect(resolveCommissionOutcomeSlot('m8-clinic-records')).toBe('outcome-m8-clinic');
   expect(resolveExperienceOrExpansionArt('outcome-m8-clinic')).toBe(
    './art/ui5/outcomes/outcome-m8-clinic.webp'
   );
   expect(resolveCommissionOutcomeSlot('any-step-template', undefined, 'winter-grid')).toBe(
    'outcome-project-winter-grid'
   );
   expect(resolveExperienceOrExpansionArt('outcome-project-winter-grid')).toBe(
    './art/ui5/outcomes/outcome-project-winter-grid.webp'
   );
   expect(resolveUi5OutcomeArt('outcome-project-open-eval')).toBe(
    './art/ui5/outcomes/outcome-project-open-eval.webp'
   );
   // Uncached M8 template (`m8-festival-subtitles` not in mock catalog) falls back cleanly to shipped `outcome-museum-media`
   expect(resolveCommissionOutcomeSlot('m8-festival-subtitles')).toBe('outcome-museum-media');
  } finally {
   setUi5CatalogForTest(null);
  }
 });

 it('VG-31: empty squad slots hide floating brass rockers as -5deg filigree standby plinths; filled slots unite bust standee & rocker deck', () => {
  const g = new GameSession(campaignContent(), 800031, 'vg-31-standee');
  const job = g.view.jobs[0]!;

  const emptyProbe = probeComponent(SquadSlotsGrid, {
   view: g.view,
   job,
   team: Object.fromEntries(g.view.actors.map(a => [a.id, { role: 'none', mode: 'cloud' }])),
   maxSlots: 4,
   english: false,
   locked: false,
   topSkills: [{ skill: 'code', pct: 70 }],
   defaultModeFor: () => 'cloud',
   onAutoPick: () => {},
   onApplyLastCrew: () => {},
   lastCrewNames: ['DeepSeek'],
   onUpdateMember: () => {}
  });
  expect((emptyProbe.html.match(/ui5-standby-plinth/g) ?? []).length).toBe(4);
  expect(emptyProbe.html).toContain('点选或拖入伙伴');
  expect(emptyProbe.html).not.toContain('data-brass-rocker');
  expect(emptyProbe.html).not.toContain('ui5-brass-toggle-deck');
  expect(emptyProbe.html).toContain('data-squad-autopick');
  expect(emptyProbe.html).toContain('data-squad-last-crew');
  expect(emptyProbe.html).not.toMatch(osEmojiRegex);

  const oneFilledProbe = probeComponent(SquadSlotsGrid, {
   view: g.view,
   job,
   team: {
    ...Object.fromEntries(g.view.actors.map(a => [a.id, { role: 'none', mode: 'cloud' }])),
    [g.view.actors[0]!.id]: { role: 'worker', mode: 'cloud' }
   },
   maxSlots: 4,
   english: true,
   locked: false,
   topSkills: [{ skill: 'code', pct: 70 }],
   defaultModeFor: () => 'cloud',
   onAutoPick: () => {},
   onApplyLastCrew: () => {},
   lastCrewNames: ['DeepSeek'],
   onUpdateMember: () => {}
  });
  expect((oneFilledProbe.html.match(/ui5-integrated-standee/g) ?? []).length).toBe(1);
  expect((oneFilledProbe.html.match(/ui5-standby-plinth/g) ?? []).length).toBe(3);
  expect((oneFilledProbe.html.match(/data-brass-rocker=/g) ?? []).length).toBe(2);
  expect(oneFilledProbe.html).not.toMatch(/[\u4e00-\u9fff]/);
  expect(oneFilledProbe.html).not.toMatch(osEmojiRegex);
 });

 it('VG-32: [Auto-Pick] & per-category [Last Crew] consume 0 kernel commands & 0 state.rng while honoring energy >= 38, hazard audit & Duo synergy', async () => {
  const m7Content = campaignContent();
  const state0 = createInitialState(m7Content, 800032);
  const rngBefore = JSON.stringify(state0.rng);
  const session = new GameSession(m7Content, 800032, 'vg-32-autopick');
  const snapBefore = await session.exportSave();

  const syntheticView = {
   ...session.view,
   actors: session.view.actors.map((a, idx) =>
    idx === 0
     ? { ...a, energy: 22 } // Tired teammate (< 38) should be deprioritized
     : { ...a, energy: 84 }
   ),
   living: {
    ...(session.view.living ?? { threads: [], duos: [], gifted: {} }),
    duos: [
     {
      id: 'duo-test',
      actors: [
       session.view.actors[1]?.id ?? 'qwen',
       session.view.actors[2]?.id ?? 'llama'
      ] as [string, string],
      unlocked: true,
      sharedDeliveries: 3
     }
    ]
   }
  } as unknown as typeof session.view;

  const legacyJob = {
   ...session.view.jobs[0]!,
   work: 56,
   passQuality: 78,
   handover: {
    kind: 'legacy',
    ratio: 0.45,
    baseline: 64,
    bountyPool: 260,
    bounty: 0,
    warning: true,
    canReset: false,
    fee: 0,
    last: 20,
    choices: [],
    cost: { tokens: 0, electricity: 0, fee: 0 }
   }
  } as unknown as (typeof session.view.jobs)[number];

  const picked = computeAutoPickSquadDraft({
   view: syntheticView,
   job: legacyJob,
   maxSlots: 4,
   route: 'audit'
  });
  expect(picked.length).toBeGreaterThanOrEqual(2);
  expect(picked.some(m => m.role === 'worker')).toBe(true);
  expect(picked.some(m => m.role === 'reviewer')).toBe(true);
  // Rested (`energy: 84`) teammates beat tired (`energy: 22`) actor[0]
  expect(picked.every(m => m.character !== syntheticView.actors[0]!.id)).toBe(true);

  // Zero kernel command & zero RNG mutation
  expect(JSON.stringify(state0.rng)).toBe(rngBefore);
  expect(await session.exportSave()).toBe(snapBefore);

  // Per-category Last Crew persistence & off-duty/busy filtering
  const store = createMemoryUiStore();
  const catLegacy = resolveJobCrewCategoryKey(legacyJob);
  const catCode = resolveJobCrewCategoryKey({
   weights: { code: 0.8, reason: 0.2, creative: 0, media: 0, recall: 0 },
   handover: undefined
  });
  expect(catLegacy).toBe('handover:legacy');
  expect(catCode).toBe('skill:code');

  writeLastTeamByCategory(store, 'lin-1', catLegacy, [
   { character: 'bluewhale', role: 'worker', mode: 'cloud' },
   { character: 'qwen', role: 'reviewer', mode: 'local' }
  ]);
  writeLastTeamByCategory(store, 'lin-1', catCode, [
   { character: 'llama', role: 'worker', mode: 'local' }
  ]);
  const map = readLastTeamByCategoryMap(store, 'lin-1');
  expect(map[catLegacy]?.map(m => m.character)).toEqual(['bluewhale', 'qwen']);
  expect(map[catCode]?.map(m => m.character)).toEqual(['llama']);

  const filteredWithDuty = filterValidLastTeamMembers(
   map[catLegacy]!,
   {
    ...session.view,
    campaign: {
     ...session.view.campaign!,
     duty: {
      ...session.view.campaign!.duty!,
      front: ['qwen'] // `bluewhale` resting in lounge -> filtered out!
     }
    }
   },
   false
  );
  expect(filteredWithDuty.valid.map(m => m.character)).toEqual(['qwen']);
  expect(filteredWithDuty.dropped).toEqual(['bluewhale']);
 });

 it('VG-33: 26-member weekly duty 1-tap presets, dynamic multi-industry handover hazards & Ch.2-4 multi-route flagship projects (0 CJK leaks in EN)', () => {
  const m7Content = campaignContent();
  const ch3 = chapterStarts(m7Content, createInitialState(m7Content, 710011), 3).starts.get(3);
  expect(ch3).toBeDefined();
  const view3 = getViewModel(ch3!.state, m7Content);
  expect(view3.staff).toBeDefined();

  for (const preset of ['energy', 'audit', 'arena'] as const) {
   const roster = computeDutyRosterPreset(view3, preset);
   const fronts = Object.entries(roster).filter(([, r]) => r === 'front').map(([id]) => id);
   const aides = Object.entries(roster).filter(([, r]) => r === 'aide').map(([id]) => id);
   expect(fronts.length).toBeGreaterThanOrEqual(1);
   expect(fronts.length).toBeLessThanOrEqual(view3.staff!.limit);
   expect(aides.length).toBeLessThanOrEqual(3);
  }

  const staffEn = probeComponent(StaffPanel, {
   view: view3,
   english: true,
   locked: false,
   send: noopSend
  });
  expect(staffEn.html).toContain('data-duty-preset="energy"');
  expect(staffEn.html).toContain('data-duty-preset="audit"');
  expect(staffEn.html).toContain('data-duty-preset="arena"');
  expect(staffEn.html).not.toMatch(/[\u4e00-\u9fff]/);
  expect(staffEn.html).not.toMatch(osEmojiRegex);

  // Dynamic multi-industry handover hazards (clinic electronic records — zero hardcoded Ch.1 library-card copy)
  const clinicHazards = [
   { id: 'hl7-null-dob', name: 'HL7 出生日期空指针', nameEn: 'HL7 Null DOB Pointer', bounty: 140 },
   { id: 'icd10-code-drift', name: 'ICD-10 诊断码错位', nameEn: 'ICD-10 Diagnosis Drift', bounty: 180 }
  ];
  const baseJob = view3.jobs[0]!;
  const clinicLegacyUnpicked = {
   ...baseJob,
   id: 'm8-clinic-1',
   template: 'm8-clinic-records',
   title: '社区门诊病历迁移',
   titleEn: 'Clinic Records Migration',
   handover: {
    kind: 'legacy',
    ratio: 0.5,
    baseline: 66,
    bountyPool: 320,
    bounty: 0,
    warning: true,
    canReset: false,
    fee: 0,
    last: view3.absoluteSlot + 12,
    choices: [],
    cost: { tokens: 0, electricity: 0, fee: 0 },
    details: { cleared: 0, total: 2, hazards: clinicHazards }
   }
  } as unknown as typeof baseJob;

  const pickerZh = probeComponent(RoutePicker, {
   view: view3,
   job: clinicLegacyUnpicked,
   english: false,
   locked: false,
   send: noopSend,
   close: () => {},
   closePanel: () => {},
   messages: {},
   route: 'audit',
   choose: () => {}
  });
  expect(pickerZh.html).toContain('HL7 出生日期空指针');
  expect(pickerZh.html).toContain('ICD-10 诊断码错位');
  expect(pickerZh.html).not.toContain('借书证');

  const handoverEn = probeComponent(HandoverPanel, {
   view: view3,
   job: {
    ...clinicLegacyUnpicked,
    handover: { ...(clinicLegacyUnpicked.handover as object), route: 'audit' }
   } as unknown as typeof baseJob,
   english: true,
   locked: false,
   send: noopSend,
   close: () => {},
   closePanel: () => {},
   messages: {},
   route: 'audit',
   choose: () => {}
  });
  expect(handoverEn.html).toContain('HL7 Null DOB Pointer');
  expect(handoverEn.html).toContain('ICD-10 Diagnosis Drift');
  expect(handoverEn.html).not.toMatch(/[\u4e00-\u9fff]/);

  const incidentEn = probeComponent(IncidentCard, {
   view: { ...view3, jobs: [clinicLegacyUnpicked] },
   item: {
    job: 'm8-clinic-1',
    hazardId: 'hl7-null-dob',
    severity: 'high-severity',
    at: view3.absoluteSlot,
    deadline: view3.absoluteSlot + 8,
    resolved: false,
    recurred: false
   },
   locked: false,
   english: true,
   send: noopSend
  });
  expect(incidentEn.html).toContain('HL7 Null DOB Pointer');
  expect(incidentEn.html).not.toMatch(/[\u4e00-\u9fff]/);

  // Ch.3 multi-route flagship project (`winter-grid`) in StudioHub & ProjectPanel without Ch.1 pitch assumptions
  const winterProject = {
   id: 'winter-grid',
   chapter: view3.campaign!.chapter,
   title: '寒潮电网负荷联防',
   titleEn: 'Winter Grid Load Defense',
   brief: '在寒潮峰值前重构区域变电站调度预测。',
   briefEn: 'Rebuild substation load forecasting ahead of the polar cold wave.',
   route: 'edge-dispatch',
   step: 1,
   attempts: 1,
   completed: false,
   closed: false,
   canAdvance: true,
   canRetry: false,
   lastStep: true,
   research: 8,
   retryCost: 200,
   target: 80,
   quality: 86,
   status: 'delivered',
   job: null,
   feedback: '调度曲线平稳渡过晚高峰。',
   feedbackEn: 'Dispatch curve held steady through the evening peak.',
   feedbackHistory: [],
   accounting: { receipts: 2400, retries: 0, cloud: 90, purchased: 0, electricity: 18 },
   routes: [
    {
     id: 'edge-dispatch',
     label: '边缘自治预测',
     labelEn: 'Edge Autonomous Forecast',
     description: '下沉至变电站边缘节点实时推理。',
     descriptionEn: 'Run low-latency inference on substation edge nodes.',
     steps: [
      { title: '遥测清洗', titleEn: 'Telemetry Scrub', phases: 1, quality: 76 },
      { title: '寒潮演练', titleEn: 'Cold-Wave Drill', phases: 2, quality: 80 }
     ]
    },
    {
     id: 'central-twin',
     label: '中心数字孪生',
     labelEn: 'Central Digital Twin',
     description: '全网集中潮流仿真。',
     descriptionEn: 'Centralized grid-wide power-flow simulation.',
     steps: [{ title: '孪生建模', titleEn: 'Twin Modeling', phases: 2, quality: 82 }]
    }
   ]
  } as unknown as (typeof view3.projects)[number];

  const viewWithWinter = { ...view3, projects: [winterProject] };
  const g3 = new GameSession(m7Content, 800033, 'vg-33-fin');
  const hubEn = probeComponent(StudioHub, {
   view: viewWithWinter,
   english: true,
   locked: false,
   tab: 'overview',
   setTab: () => {},
   send: noopSend,
   onOpenOffice: () => {},
   onSwitchHub: () => {},
   onOpenMap: () => {},
   finance: g3.explainFinance()
  });
  expect(hubEn.html).toContain('data-flagship-project="winter-grid"');
  expect(hubEn.html).toContain('Winter Grid Load Defense');
  expect(hubEn.html).toContain('Edge Autonomous Forecast');
  expect(hubEn.html).not.toMatch(/[\u4e00-\u9fff]/);

  const projEn = probeComponent(ProjectPanel, {
   view: viewWithWinter,
   english: true,
   busy: false,
   send: noopSend,
   openJob: () => {}
  });
  expect(projEn.html).toContain('Archive flagship deliverable');
  expect(projEn.html).not.toContain('Archive pitch materials');
  expect(projEn.html).not.toContain('The pitch has no extra cash reward');
  expect(projEn.html).not.toMatch(/[\u4e00-\u9fff]/);
 });
});
