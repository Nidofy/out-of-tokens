import {campaignContent,content} from './content.js';
import {MetroSign,CampusSwitch} from './metro-map.js';
import {saveFileErrors} from './legacy-transfer.js';
import {LegacyPanel,ProtectOriginal} from './legacy-panel.js';
import {officeErrors,actionErrors} from './experience-ui-copy.js';
import {furnitureJobId} from './scene-layout.js';
import {chapterBannerArt,eventArt,ritualBackdropArt} from './generated-art.js';
import './generated-art.css';
import {sceneCamera,initialSceneCamera,dismissPresence} from './scene-navigation.js';
import {loadScene,preloadWorkshop} from './scene-preload.js';
import {visualReviewEnabled} from './visual-review.js';
import {enteringPan,createActorAnchors,actorFocus,jobFocus,zoneNames,clampOfficePan,zoomOfficeCamera,defaultCameraPan} from './office-scene-spec.js';
import type {CameraPan,OfficeFocus,CameraZone} from './office-scene-spec.js';
import type {Furniture} from 'oot-core';
import {Onboarding} from './onboarding.js';
import {rigId} from './art/appearance.js';
import {castPosters as characterPosters,recruitmentBlock,recruitmentReasons,reputationWaived} from './character-profiles.js';
import {isFlagshipVersion,resolveBasePortraitArt,resolveCharacterStageArt,resolveFlagshipPortraitArt} from './art/portrait-resolver.js';
import {TOWN_MAP_PINS,resolveTownMapBackdropArt} from './art/story-expansion-resolver.js';
import {storyClientArt} from './story-art.js';
import {effectLabel} from './player-labels.js';
import {controllerTracker} from './update-observer.js';
import {Icon} from './icons.js';
import {Portrait,castIds,sceneArt,chapterPlaces} from './studio-ui.js';
import {waitingUpdate,activateUpdate} from './updates.js';
import {useCallback,useEffect,useMemo,useRef,useState,useReducer} from 'preact/hooks';
import {defaultMemberMode} from './commission-workbench.js';
import type {DraftTeam,JobFilter} from './commission-workbench.js';
import {
 OfficeDragGhostOverlay,
 registerOfficeDragContext,
 DeskTrinketHotspots,
 subscribeWorkshopDecorTap,
 triggerWorkstationSitBounce
} from './office-drag-dispatch.js';
import {ParticleFlyawayOverlay,emitTurnCodeParticles} from './particle-flyaway.js';
import {peekPlayingBgmTrack,stopStudioBgm,subscribeBgmState,syncStudioBgm} from './audio-bgm.js';
import {VinylJukeboxModal} from './vinyl-jukebox.js';
import {MovingDayCutscene,TitleScreenOverlay,shouldShowInitialTitleScreen} from './title-screen.js';
import {resolveEffectiveVinylTrack,useUi5WardrobeRevision} from './ui5-domain-bridge.js';
import {CommissionHudTracker} from './commission-tracker.js';
import {trackingState,readTrackingPin,writeTrackingPin,commissionNotice} from './commission-tracking.js';
import './commission.css';
import './ui3.css';
import {FeedbackNotice,feedbackSurface} from './feedback-notice.js';
import type {Command,Member} from 'oot-core';
import type {CapacityExplanation,Draft,GameView} from 'oot-platform';
import type {DeliveryFeedbackPayload} from './delivery-feedback-ui.js';
import {useGame} from './use-game.js';
import {names} from './presentation.js';
import {sceneText,skillText} from './ui-labels.js';
import {StageHubShell} from './stage-hub.js';
import {HudBar} from './hud-bar.js';
import type {FloatDelta} from './hud-bar.js';
import type {StudioTab} from './studio-hub.js';
import type {JournalTab} from './journal-hub.js';
import {isFlagshipUnlocked,resolveGlobalShortcut} from './ui2-logic.js';
import type {HubPanel,ProfileTab} from './ui2-logic.js';
import {formatAdvanceDisplay} from './experience-adapter.js';
import type {ActorHeadAnchor,StageOverlayMeta} from './office-scene.js';
import {GameGlyph} from './game-glyphs.js';
import {readAudioPrefs,writeAudioPrefs,prepareFoley,unlockAudio,playFoley,playVoiceBlip,syncAmbience} from './audio-foley.js';
import {getLivingCatalog,getLivingView,giftReactionTier,pickSocialBark,pickEventQuote,pickSlotBeat,pickStageChatter} from './living-adapter.js';
import type {DuoDef,GiftDef} from './living-adapter.js';
import {StageChatterOverlay,PeriodBeatBanner} from './stage-chatter.js';
import {OfflineButton,useOffline} from './offline.js';
import {morningLines} from './m7-notes.js';
import {BarkOverlay} from './bark-overlay.js';
import type {BarkPayload} from './bark-overlay.js';
import {
 createBrowserUiStore,
 createMemoryUiStore,
 readThreadReadIds,
 markThreadRead,
 countUnreadThreads,
 readLastTeamDraft,
 writeLastTeamDraft,
 readLastTeamByCategoryMap,
 writeLastTeamByCategory,
 resolveJobCrewCategoryKey,
 readSeenCutscenes,
 markCutsceneSeen,
 readPolaroidAlbum,
 appendPolaroidEntry
} from './experience-ui-state.js';
import type {PolaroidSnapshotEntry} from './experience-ui-state.js';
import {SaveAlertBanner,SwitchConfirmDialog,saveBannerIncidentKey} from './save-status-ui.js';
import {Dialog} from './dialog.js';
import {createSecondaryLoader} from './secondary-loader.js';
import type {SecondaryLoadState,SecondaryLoadStatus} from './secondary-loader.js';
import {SmartTooltipHost} from './smart-tooltip.js';
import {TacticalDrawer} from './tactical-drawer.js';
import {RadialActorRing} from './radial-actor-ring.js';
import {StageTurnMontageOverlay,computeTurnMontage} from './stage-turn-montage.js';
import type {StagePopupBeat} from './stage-turn-montage.js';
import {CutsceneDirector} from './cutscene-director.js';
import {
 buildStandardCutIn,
 deriveCutsceneFromTransition,
 resolveComicExpressionArt,
 signatureCutsceneForActor
} from './cutscene-scripts.js';
import type {CutInPayload,MangaScriptDef,PolaroidCutscenePayload,PolaroidShotSpec} from './cutscene-scripts.js';
import {NegotiationTheater} from './negotiation-theater.js';
import {buildTipText,formatCalendarSlot,formatSlotDuration} from './tooltip-copy.js';

type Tr=(zh:string,en:string)=>string;
type ReturnContext={panel:'jobs';jobId:string}|{panel:'actors';actorId:string};
type RitualCard={kind:'recruit'|'version'|'chapter';title:string;subtitle:string;badge:string;img:string;themeColor:string;sWord?:string};
type SecondaryPanels=typeof import('./secondary-panels.js');

export {preloadWorkshop};
const secondaryLoader=createSecondaryLoader<SecondaryPanels>(()=>import('./secondary-panels.js'),import.meta.url);

const CLIENT_ORG_TO_STORY_KEY:Record<string,Parameters<typeof storyClientArt>[0]>={
 'book-house':'book-zhou',
 'tea-chain':'tea-lin',
 museum:'curator-su',
 infra:'tech-yan',
 commons:'oss-zhe',
 launch:'vc-lu'
};

function SecondaryFallbackSurface({
 status,
 english,
 onRetry,
 onCancel,
 cancelLabel,
 mandatoryNote,
 extraAction
}:{
 status:SecondaryLoadStatus;
 english:boolean;
 onRetry:()=>void;
 onCancel?:(()=>void)|undefined;
 cancelLabel?:string|undefined;
 mandatoryNote?:string|undefined;
 extraAction?:{label:string;disabled?:boolean;onClick:()=>void}|undefined;
}){
 const tr=(zh:string,en:string)=>english?en:zh;
 const retryRef=useRef<HTMLButtonElement>(null);
 const failed=status==='error';
 const loading=status==='loading'||status==='idle';
 useEffect(()=>{
  if(!failed)return;
  const active=document.activeElement;
  if(!active||active===document.body||active.matches('dialog,dialog>.dialog-head>h2')||!active.closest('button,[tabindex]')){
   requestAnimationFrame(()=>{
    if(document.activeElement===active||document.activeElement===document.body)retryRef.current?.focus({preventScroll:true});
   });
  }
 },[failed]);
 return (
  <div class="ui2-secondary-fallback" data-load-state={status} role={failed?'alert':'status'} aria-live={failed?'assertive':'polite'}>
   <div class="ui2-secondary-fallback-copy">
    <Icon name={failed?'warning':'refresh'}/>
    <div>
     <b>{failed?tr('界面模块加载失败（当前进度安全保留在内存中）','Interface module failed to load (progress kept safely in memory)'):tr('正在载入界面模块…','Loading interface module…')}</b>
     <p>{mandatoryNote??(failed?tr('可能是网络或服务短暂中断所致；恢复后可直接重试，无需刷新整页或重开游戏。','A temporary network or server interruption may have occurred. Retry directly here without reloading or restarting.'):tr('正在准备完整面板内容，请稍候；也可随时取消返回主画面。','Preparing panel content. You can cancel back to the studio anytime.'))}</p>
    </div>
   </div>
   <div class="ui2-secondary-fallback-actions">
    <button ref={retryRef} type="button" class="primary ui2-secondary-retry" disabled={loading} onClick={onRetry}>
     <Icon name="refresh"/>
     <span>{loading?tr('加载中…','Loading…'):tr('重试加载','Retry load')}</span>
    </button>
    {extraAction&&(
     <button type="button" disabled={extraAction.disabled} onClick={extraAction.onClick}>
      <span>{extraAction.label}</span>
     </button>
    )}
    {onCancel&&(
     <button type="button" class="ui2-secondary-cancel" onClick={onCancel}>
      <span>{cancelLabel??tr('关闭并返回','Close')}</span>
     </button>
    )}
   </div>
  </div>
 );
}

function Scene({
 view,english,select,furniture,camera,zone,zoom,pan,onCamera,presence,anchors,stageMeta,paused,capacityByActor,drawerOpen=false,highlightActorId=null,radialActorId=null,alwaysShowNameplates=false
}:{
 paused:boolean;
 zone:CameraZone;
 zoom:number;
 pan:CameraPan;
 onCamera:(next:{zoom:number;pan:CameraPan;clearFocus?:boolean|undefined})=>void;
 presence:(ids:string[])=>void;
 anchors?:(next:Record<string,ActorHeadAnchor>)=>void;
 stageMeta?:(next:StageOverlayMeta)=>void;
 camera:OfficeFocus;
 view:GameView;
 english:boolean;
 select:(id:string)=>void;
 furniture:(id:string)=>void;
 capacityByActor?:Readonly<Record<string,CapacityExplanation>>;
 drawerOpen?:boolean;
 highlightActorId?:string|null;
 radialActorId?:string|null;
 alwaysShowNameplates?:boolean;
}){
 const host=useRef<HTMLDivElement>(null),scene=useRef<Awaited<ReturnType<typeof import('./scene.js')['createWorkshop']>>|null>(null);
 const latest=useRef({view,english,camera,zone,zoom,pan,paused,capacityByActor,drawerOpen,highlightActorId,radialActorId,alwaysShowNameplates});
 const presenceRef=useRef(presence),anchorsRef=useRef(anchors),stageMetaRef=useRef(stageMeta),cameraRef=useRef(onCamera),click=useRef(select),furnitureClick=useRef(furniture);
 furnitureClick.current=furniture;
 latest.current={view,english,camera,zone,zoom,pan,paused,capacityByActor,drawerOpen,highlightActorId,radialActorId,alwaysShowNameplates};
 presenceRef.current=presence;anchorsRef.current=anchors;stageMetaRef.current=stageMeta;cameraRef.current=onCamera;click.current=select;
 const[failed,setFailed]=useState(false);
 useEffect(()=>{
  let dead=false;
  void loadScene()
   .then(m=>{if(import.meta.env.DEV&&new URLSearchParams(location.search).get('test-fault')==='renderer')throw Error('TEST_RENDER_FAILURE');return m;})
   .then(m=>m.createWorkshop(host.current!,id=>click.current(id),id=>furnitureClick.current(id),ids=>presenceRef.current(ids),next=>cameraRef.current(next),next=>anchorsRef.current?.(next),latest.current.view,next=>stageMetaRef.current?.(next)))
   .then(s=>{
    if(dead){s.destroy();return;}
    scene.current=s;
    s.update(latest.current.view,latest.current.english?'en':'zh',latest.current.camera,latest.current.zone,latest.current.zoom,latest.current.pan,latest.current.paused,latest.current.capacityByActor,latest.current.drawerOpen,latest.current.highlightActorId,latest.current.radialActorId,latest.current.alwaysShowNameplates);
   })
   .catch(()=>{if(!dead)setFailed(true);});
  return()=>{dead=true;scene.current?.destroy();scene.current=null;};
 },[]);
 useEffect(
  ()=>scene.current?.update(view,english?'en':'zh',camera,zone,zoom,pan,paused,capacityByActor,drawerOpen,highlightActorId,radialActorId,alwaysShowNameplates),
  [view,english,camera,zone,zoom,pan,paused,capacityByActor,drawerOpen,highlightActorId,radialActorId,alwaysShowNameplates]
 );
 return <div class="workshop" ref={host} aria-label={english?'Current scene; use the navigation below':'当前场景；可通过下方导航操作'}>{failed&&<p class="scene-fallback">{english?'Scene unavailable. All controls below still work.':'场景暂不可用，下方操作仍可使用。'}</p>}</div>;
}

const messages:Record<string,[string,string]>={
 ...saveFileErrors,
 ARENA_JOINED:['已报名，经营时钟暂停。','Entered the cup. Studio time paused.'],
 ARENA_FINISHED:['比赛结束，可在荣誉柜回看。','Match complete. Replay in Honors.'],
 MIGRATION_STALE:['来源信息已变化，请刷新后重新验证。','Source changed. Reload and verify again.'],DONE:['安排好了。','Done.'],SAVED:['进度已保存。','Progress saved.'],LOADED:['存档已载入。','Save loaded.'],MIGRATED:['已继承跨版本工作室进度。','Migrated legacy studio progression.'],EXPORTED:['已导出进度。','Save exported.'],BAD_JSON:['JSON格式损坏，当前进度不变。','Invalid JSON. Current progress is unchanged.'],EXTERNAL_CHANGE:['另一窗口更新了存档，自动保存已暂停。请先载入最新档。','Another tab updated saves. Autosave paused; load the latest save.'],AUTO_PAUSED:['自动存档暂停，请先载入最新档。','Autosave paused. Load the latest save.'],SAVE_CONFLICT:['存档已被更新，请载入后再保存。','Save changed elsewhere. Load it before saving.'],STORAGE_UNAVAILABLE:['存储不可用，可继续玩并导出进度。','Storage unavailable. Continue playing and export your progress.'],IMPORTED_NO_STORAGE:['文件已载入，后续请用导出保存。','Imported. Use export to save further progress.'],INCOMPATIBLE_SAVE:['版本不兼容，可使用跨版本继承导入或用原版本打开。','Incompatible save. Use legacy migration import or open with its original version.'],MIGRATION_UNAVAILABLE:['该旧版存档不含快照，无法跨版本继承。','This legacy save has no snapshot for cross-version migration.'],HASH_MISMATCH:['存档校验失败，当前进度保持不变。','Save integrity check failed. Current progress is unchanged.'],ACTOR_BUSY:['伙伴正在忙碌，请推进时段或换人。','This character is busy. Advance time or choose someone else.'],ACTOR_ELSEWHERE:['先去同一场景找伙伴。','Visit the character in their current scene.'],WRONG_SCENE:['这项活动需要去食堂或图书馆。','Visit the appropriate scene for this activity.'],INSUFFICIENT_RESOURCES:['现金或研发点不足。','Not enough cash or research points.'],INSUFFICIENT_CASH:['现金不足。','Not enough cash.'],STORY_LOCKED:['剧情好感、位置或时段条件未满足。','Story requirements, location or availability are not met.'],CHAPTER_LOCKED:['本章经营目标尚未完成。','This chapter business goal is not complete.'],CRISIS_SMALL_ONLY:['危机期仅能接总量≤40WP的合同。','During a crisis, only contracts up to 40 total WP are allowed.'],VERSION_LOCKED:['请先研发该版本。','Research that version first.'],UPGRADE_LOCKED:['请完成前置研发；已安装升级不能重复购买。','Complete prerequisites; installed upgrades cannot be bought twice.'],TRAINING_LIMIT:['已达该版本训练上限。','This version has reached its training limit.'],TRAINING_LOCKED:['只有空闲开源角色能训练。','Only idle open-source characters can train.'],RECRUIT_LOCKED:['招募需要达到章节、声望和资金条件，且不能重复招募。','Recruitment requires the chapter, reputation and cash; each teammate joins once.'],INVALID_ROLES:['至少一位执行者，负责人和审查者各最多一位。','Use at least one worker and at most one planner and reviewer.'],PENDING_CHOICE:['先处理当前事件。','Resolve the pending event first.'],Clarified:['揭示了新的需求，请查看委托。','A requirement was revealed. Check the commission.'],ClarificationMiss:['这次未揭示新要求，仍消耗个人时段。','No new requirement was revealed; the personal slot was used.'],DayEnd:['新的一天，配额已刷新。','A new day; quota refreshed.'],SlotResolved:['时段已推进。','Time advanced.'],CommandApplied:['委托操作已完成。','Commission updated.'],PendingChoice:['发生了一件事。','An event needs your decision.']};
Object.assign(messages,officeErrors,actionErrors,{
 PROJECT_LOCKED:['当前章节尚未开放该项目，或项目还未开始。','This project is unavailable in this chapter or has not started.'],
 PROJECT_ACTIVE:['路线已经确定，请继续当前项目。','A route is already selected. Continue the current project.'],
 PROJECT_ROUTE:['请选择有效的交付路线。','Choose a valid delivery route.'],
 PROJECT_NOT_READY:['先完成当前合同，并达到项目验收要求。','Finish this contract and meet the project acceptance requirement.'],
 PROJECT_COMPLETE:['项目已经归档，不会重复发奖。','This project is archived; rewards cannot be claimed again.'],
 ScopeAgreed:['范围已确认，请核对新合同再接单。','Scope agreed. Read the revised contract before accepting.'],
 SCOPE_NOT_CLARIFIED:['先澄清全部需求，并等待下个时段再协商。','Clarify every requirement and wait until the next period before agreeing on scope.'],
 ACCEPTED:['接单成功，请为委托安排执行者。','Accepted. Assign a worker to begin.'],
 ASSIGNED:['队伍已就位，推进时段开始工作。','Team assigned. Advance time to work.'],
 RECONCILED:['自动档已只读核对，当前进度保留；可以继续保存。','Autosave reconciled. Current progress is preserved.'],
 RECONCILED_EMPTY:['宿主确认所有存档位为空，可以重新保存。','Host confirmed empty slots. You may save again.'],
 EXISTING_SAVE:['宿主已有存档，请显式载入，不覆盖。','A save exists. Load it explicitly before writing.'],
 WRITE_UNCERTAIN:['上次宿主写入结果未知。请先点「只读核对自动档」，也可导出当前进度。','Host write unconfirmed. Select Reconcile autosave or export current progress.'],
 Restarted:['新的工作室，新的开始。','A new studio, a new start.'],
 ENDING_FINISHED:['本周目已结束，可选择继续无尽经营。','This run has ended. Continue in endless mode.'],
 CHALLENGE_TEAM:['队伍不符合本周挑战，请调整版本或部署方式。','Adjust versions or deployment for this weekly challenge.'],
 HOST_CLOSED:['宿主已关闭，请重新打开工坊。','Host closed. Reopen the workshop.'],
 INVALID_TEAM:['至少一位执行者，伙伴不可重复；默认最多4人，研发「多智能体协同」后提升至6人。','Choose at least one worker without duplicates; up to 4 members by default, or 6 after researching Multi-agent teams.'],
 TOOL_LOCKED:['工具岗位需要先研发工具调用升级，且最多安排1名工具人。','Research the tool-calling upgrade first; at most one tool teammate is allowed.'],
 STILL_CLARIFYING:['澄清占用尚未结束，请推进到下一时段后再接单或试算。','Clarification is still in progress. Advance one period before accepting or previewing.'],
 TEA_COOLDOWN:['今日工坊茶歇已经办过了，明天再来吧。','Today’s studio tea break has already been held.'],
 DUO_LOCKED:['尚未满足搭档茶会解锁条件（需同队交付2次且未解锁）。','Duo synergy requirements are not yet met.'],
 THREAD_LOCKED:['该群聊话题暂不可回复或已回复过。','This chat thread is locked or already answered.'],
 UNKNOWN_GIFT:['未找到该心意礼物。','Unknown gift item.'],
 TIRED:['伙伴精力不足，请先休息或用餐。','Not enough energy. Rest or have a meal first.'],
 LINEAGE_RESET:['宿主存档来源已重置，本局提示与未读状态将按新会话记录。','Host save lineage reset; UI unread and onboarding flags start fresh for this run.'],
 SESSION_SWITCHING:['正在切换会话，请稍候再操作。','Session switch in progress; wait a moment before sending commands.'],
 SWITCH_REQUIRES_CONFIRMATION:['存在未保存或异常状态，请先导出并确认后再切换存档。','Confirm discarding or exporting unsaved progress before switching saves.'],
 ALREADY_HERE:['伙伴已经在工作室里了。','This teammate is already at the workshop.']
});
for(const code of ['FINALE_LOCKED','ENDING_LOCKED','ENDLESS_LOCKED','EXPEDITION_LOCKED','BID_LOCKED','CHALLENGE_LOCKED'])messages[code]=['条件尚未满足，请查看面板要求。','Requirements are not met. Check the panel.'];

export function AlphaApp(){
 const [{sceneFocus,editorFocus,cameraZone,zoom:cameraZoom,pan:cameraPan},cameraDispatch]=useReducer(sceneCamera,initialSceneCamera);
 const [offscreen,setOffscreen]=useState<string[]>([]),[locationsOpen,setLocationsOpen]=useState(false),locationsTrigger=useRef<HTMLButtonElement>(null);
 const [arranging,setArranging]=useState(false),[layoutItems,setLayoutItems]=useState<Furniture[]|null>(null);

 const game=useGame(),{view,busy,send}=game;
 const actorIds=castIds(view);
 const offline=useOffline(view,!busy,!game.held&&!game.hosted&&!visualReviewEnabled&&!new URLSearchParams(location.search).has('desktop'));
 const [panel,updatePanel]=useState<HubPanel|null>(null);
 const [portraitsWarm,setPortraitsWarm]=useState(false);
 const [secondaryState,setSecondaryState]=useState<SecondaryLoadState<SecondaryPanels>>(()=>secondaryLoader.getState());
 const secondary=secondaryState.module;
 const retrySecondary=()=>{void secondaryLoader.retry();};
 const lastHubRef=useRef<HubPanel>('actors');
 if(panel&&panel!=='jobs')lastHubRef.current=panel;
 const [studioTab,setStudioTab]=useState<StudioTab>('overview');
 const [requestedJournalTab,setJournalTab]=useState<JournalTab>('chronicle');
 const hasActiveCity=()=>game.session.cityContract===1&&game.session.getCityView()!=null;
 const cityView=useMemo(()=>game.session.cityContract===1?game.session.getCityView():null,[game.session,view]);
 const cityActive=cityView!=null;
 const cityAttention=cityView?.todos.some(x=>x.kind==='hearing'||x.kind==='sign')??false;
 const [metro,setMetro]=useState(false);
 const [arenaOpen,setArenaOpen]=useState(false);
 const halftime=view.arena?.halftime;
 useEffect(()=>{if(halftime)setArenaOpen(true);},[halftime?.id,game.lineageId]);
 const [metroTarget,setMetroTarget]=useState<{lineageId:string;id:string}|null>(null);
 const metroTrigger=useRef<HTMLElement|null>(null);
 const journalTab=cityActive&&requestedJournalTab==='bids'?'chronicle':requestedJournalTab;
 useEffect(()=>{if(cityActive&&requestedJournalTab==='bids')setJournalTab('chronicle');},[cityActive,requestedJournalTab]);
 const [preferredProfileTab,setPreferredProfileTab]=useState<ProfileTab>('vitals');
 const [actorEntry,setActorEntry]=useState<'gallery'|'direct'>('gallery');
 const [actorFilter,setActorFilter]=useState<'all'|'recruited'|'available'>('all');
 const [jobFilter,setJobFilter]=useState<JobFilter>('active');
 const [jobId,updateJobId]=useState<string|null>(null),[actorId,setActorId]=useState<string|null>(null);
 const [jobInDetail,setJobInDetail]=useState(false);
 const [draftTeams,setDraftTeams]=useState<Record<string,DraftTeam>>({});
 const [returnTo,setReturnTo]=useState<ReturnContext|null>(null);

 // UI 3.1 live stage state
 const [inspectTips,setInspectTips]=useState(false);
 const [hoveredSquadActor,setHoveredSquadActor]=useState<string|null>(null);
 const [radialActorId,setRadialActorId]=useState<string|null>(null);
 const [montageBeats,setMontageBeats]=useState<StagePopupBeat[]>([]);
 const [activeCutIn,setActiveCutIn]=useState<CutInPayload|null>(null);
 const [activeManga,setActiveManga]=useState<MangaScriptDef|null>(null);
 const [activePolaroid,setActivePolaroid]=useState<PolaroidCutscenePayload|null>(null);
 const [miniToast,setMiniToast]=useState<MangaScriptDef|null>(null);
 const [cinematicScopeOpen,setCinematicScopeOpen]=useState(false);
 const [jukeboxOpen,setJukeboxOpen]=useState(false);
 const [titleOpen,setTitleOpen]=useState(()=>shouldShowInitialTitleScreen(Boolean(game.lab)));
 const [movingCutscene,setMovingCutscene]=useState<{from:number;to:number;title:string}|null>(null);
 const [,setBgmTick]=useState(0);
 const ui5WardrobeRev=useUi5WardrobeRevision();
 const jukeboxTrigger=useRef<HTMLElement|null>(null);

 const [mapOpen,setMapOpen]=useState(false),[settings,setSettings]=useState(false),[saves,setSaves]=useState(false);
 const [dark,setDark]=useState(()=>{
  if(new URLSearchParams(location.search).has('theme'))return new URLSearchParams(location.search).get('theme')==='dark';
  try{return localStorage.getItem('oot-display-theme')==='1';}catch{return false;}
 });
 const [still,setStill]=useState(()=>{
  const sp=new URLSearchParams(location.search);
  if(sp.has('motion'))return sp.get('motion')==='still';
  try{
   const saved=localStorage.getItem('oot-display-motion');
   if(saved==='1'||saved==='0')return saved==='1';
  }catch{/* ignore */}
  return typeof window!=='undefined'&&typeof window.matchMedia==='function'&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;
 });
 const [english,setEnglish]=useState(()=>{
  if(new URLSearchParams(location.search).has('locale'))return new URLSearchParams(location.search).get('locale')==='en';
  try{return localStorage.getItem('oot-display-locale')==='1';}catch{return false;}
 });
 const [alwaysShowNameplates,setAlwaysShowNameplates]=useState(()=>{
  try{return localStorage.getItem('oot-display-nameplates')==='1';}catch{return false;}
 });
 const [reloadReady,setReloadReady]=useState(false),[update,setUpdate]=useState<ServiceWorker|null>(null);
 const [hud,setHud]=useState<'board'|'view'|'more'|null>(null);
 const [ritual,setRitual]=useState<RitualCard|null>(null),[ritualReady,setRitualReady]=useState(false);
 const [deliveryFeedback,setDeliveryFeedback]=useState<DeliveryFeedbackPayload|null>(null);
 const [deltas,setDeltas]=useState<FloatDelta[]>([]);
 const [audioPrefs,setAudioPrefs]=useState(readAudioPrefs);
 const [activeBark,setActiveBark]=useState<BarkPayload|null>(null);
 const [chatOpen,setChatOpen]=useState(false);
 const [periodBeat,setPeriodBeat]=useState<string|null>(null);
 const [anchors]=useState(createActorAnchors);
 const [stageMeta,setStageMeta]=useState<StageOverlayMeta>({board:null,synergies:[],hoveredActor:null});
 const [chatterStep,setChatterStep]=useState(0),[banterPhase,setBanterPhase]=useState<0|1>(0);
 const [dismissedSaveKey,setDismissedSaveKey]=useState<string|null>(null);
 const [uiStore]=useState(()=>game.lab?createMemoryUiStore():createBrowserUiStore());
 const [readThreadIds,setReadThreadIds]=useState<Set<string>>(()=>readThreadReadIds(uiStore,game.lineageId));
 const [lastTeam,setLastTeam]=useState<Member[]>(()=>readLastTeamDraft(uiStore,game.lineageId));
 const [lastTeamByCategory,setLastTeamByCategory]=useState<Record<string,Member[]>>(()=>readLastTeamByCategoryMap(uiStore,game.lineageId));
 const [seenCutscenes,setSeenCutscenes]=useState<Set<string>>(()=>readSeenCutscenes(uiStore,game.lineageId));
 const [polaroidAlbum,setPolaroidAlbum]=useState<PolaroidSnapshotEntry[]>(()=>readPolaroidAlbum(uiStore,game.lineageId));

 useEffect(()=>{
  setReadThreadIds(readThreadReadIds(uiStore,game.lineageId));
  setLastTeam(readLastTeamDraft(uiStore,game.lineageId));
  setLastTeamByCategory(readLastTeamByCategoryMap(uiStore,game.lineageId));
  setSeenCutscenes(readSeenCutscenes(uiStore,game.lineageId));
  setPolaroidAlbum(readPolaroidAlbum(uiStore,game.lineageId));
 },[uiStore,game.lineageId]);

 const moreTrigger=useRef<HTMLButtonElement>(null),boardTrigger=useRef<HTMLButtonElement>(null),chatTrigger=useRef<HTMLButtonElement>(null),jobsTrigger=useRef<HTMLButtonElement>(null);
 const commissionTrigger=useRef<HTMLElement|null>(null),officeTrigger=useRef<HTMLElement|null>(null),officeDockIndex=useRef(-1),managementTrigger=useRef<HTMLElement|null>(null),savesTrigger=useRef<HTMLElement|null>(null),mapTrigger=useRef<HTMLElement|null>(null);
 const prevSnap=useRef<{cash:number;quota:number;rp:number;actors:string[];chapter:number;versions:Record<string,string>;awakened:string[]}|null>(null);
 const prevViewRef=useRef<{lineageId:string;view:GameView}>({lineageId:game.lineageId,view});
 const seenRituals=useRef<Set<string>>(new Set());
 const hydrated=useRef(false),loadedLineage=useRef(game.lineageId);
 const deltaSeq=useRef(0);
 const lastSlotRef=useRef<number|null>(null);
 const barkSeqRef=useRef(0);
 const barkTriggerRef=useRef<HTMLElement|null>(null);

 const [trackedJobId,setTrackedJobId]=useState<string|null>(()=>{if(game.lab)return null;try{return readTrackingPin(false,localStorage);}catch{return null;}});
 useEffect(()=>{if(!game.lab)try{writeTrackingPin(false,localStorage,trackedJobId);}catch{/* Storage denied is harmless. */}},[trackedJobId]);
 const tracking=trackingState(view,trackedJobId),tracked=tracking.id;
 useEffect(()=>{if(trackedJobId&&!tracking.pinned)setTrackedJobId(null);},[tracking.pinned,trackedJobId]);

 const clearTransientState=()=>{
  setInspectTips(false);
  setArenaOpen(false);setMetro(false);setSaves(false);setRitual(null);setDeltas([]);
  prevSnap.current=null;seenRituals.current.clear();lastSlotRef.current=null;
  setTrackedJobId(null);setDraftTeams({});setReturnTo(null);setActiveBark(null);
  setPeriodBeat(null);setDeliveryFeedback(null);setDismissedSaveKey(null);
  setRadialActorId(null);setHoveredSquadActor(null);setMontageBeats([]);
  setActiveCutIn(null);setActiveManga(null);setActivePolaroid(null);setMiniToast(null);
  setCinematicScopeOpen(false);setJukeboxOpen(false);setMovingCutscene(null);
 };
 const commissionReturnFocus=()=>[commissionTrigger.current,jobsTrigger.current,boardTrigger.current].find(e=>e?.isConnected&&!e.closest('dialog,.studio-drawer,.priority-rail,.ui3-tactical-drawer'))??boardTrigger.current;
 const selectCommission=(id:string|null)=>{if(jobId!==id&&jobId)game.dismissLocalFeedback({surface:'job',id:jobId});setCinematicScopeOpen(false);updateJobId(id);setJobInDetail(!!id);};
 const setJobId=(id:string|null)=>{if(id){if(panel!=='jobs')commissionTrigger.current=document.activeElement as HTMLElement;setHud(null);setRadialActorId(null);setActorId(null);updatePanel('jobs');}selectCommission(id);};

 const setPanel=(next:HubPanel|null)=>{
  setRadialActorId(null);
  setHoveredSquadActor(null);
  if(next!=='jobs')setInspectTips(false);
  if(next==='jobs'&&panel!=='jobs'){commissionTrigger.current=document.activeElement as HTMLElement;setHud(null);setActorId(null);selectCommission(null);}
  if(next&&!panel){const active=document.activeElement as HTMLElement|null;managementTrigger.current=active?.closest('.studio-dock')?active:moreTrigger.current;}
  if(next!=='actors')setActorId(null);
  updatePanel(next);
 };

 const closeHub=()=>{
  if(actorId)game.dismissLocalFeedback({surface:'actor',id:actorId});
  if(jobId)game.dismissLocalFeedback({surface:'job',id:jobId});
  setInspectTips(false);
  setCinematicScopeOpen(false);
  setHoveredSquadActor(null);setDraftTeams({});setActiveBark(null);setActorId(null);selectCommission(null);updatePanel(null);
  requestAnimationFrame(()=>{if(!document.querySelector('dialog[open]'))(managementTrigger.current??moreTrigger.current)?.focus({preventScroll:true});});
 };

 const openDirectActor=(id:string)=>{
  const active=document.activeElement as HTMLElement|null;
  if(active)managementTrigger.current=active;
  setInspectTips(false);
  setRadialActorId(null);setHoveredSquadActor(null);
  setActiveBark(null);setHud(null);setLocationsOpen(false);
  setActorEntry('direct');setActorId(id);updatePanel('actors');
 };

 const captureReturnTrigger=(fallback:HTMLElement|null)=>{
  const active=document.activeElement as HTMLElement|null;
  return active&&active!==document.body&&!active.closest('.hud-popover,dialog,.priority-rail,.priority-feedback')?active:fallback;
 };
 const openSavesModal=(fallback:HTMLElement|null=moreTrigger.current)=>{
  savesTrigger.current=captureReturnTrigger(fallback);
  setRadialActorId(null);setActiveBark(null);setHud(null);setSaves(true);void game.refresh();
 };
 const openMetro=()=>{
  if(!hasActiveCity())return;
  setMetroTarget(null);
  metroTrigger.current=mapOpen?mapTrigger.current:commissionReturnFocus();
  setRadialActorId(null);setMapOpen(false);setActiveBark(null);setHud(null);setChatOpen(false);updatePanel(null);setMetro(true);
 };
 const openMapModal=(fallback:HTMLElement|null=moreTrigger.current)=>{
  mapTrigger.current=captureReturnTrigger(fallback);
  setRadialActorId(null);setActiveBark(null);setHud(null);updatePanel(null);setMapOpen(true);
 };
 const openOffice=(ctx?:ReturnContext)=>{
  if(ctx)setReturnTo(ctx);
  officeTrigger.current=panel?managementTrigger.current:moreTrigger.current;
  officeDockIndex.current=Array.from(document.querySelectorAll('.studio-dock button')).findIndex(button=>button===officeTrigger.current);
  setRadialActorId(null);setHoveredSquadActor(null);setHud(null);updatePanel(null);setArranging(true);
 };
 const closeOfficeEditor=()=>{
  setArranging(false);
  setLayoutItems(null);
  cameraDispatch({type:'editor-close'});
  if(returnTo?.panel==='jobs'){const j=returnTo.jobId;setReturnTo(null);setJobId(j);}
 };

 useEffect(()=>{if(arranging||!officeTrigger.current)return;const frame=requestAnimationFrame(()=>{const trigger=officeDockIndex.current>=0?document.querySelectorAll<HTMLButtonElement>('.studio-dock button')[officeDockIndex.current]:officeTrigger.current;trigger?.focus({preventScroll:true});officeTrigger.current=null;});return()=>cancelAnimationFrame(frame);},[arranging]);

 const openHud=(next:'board'|'view'|'more')=>{setRadialActorId(null);setLocationsOpen(false);updatePanel(null);setHud(hud===next?null:next);};
 useEffect(()=>{if(panel){setHud(null);setLocationsOpen(false);}},[panel]);
 useEffect(()=>{if(!hud)return;const previous=document.activeElement as HTMLElement|null;document.querySelector<HTMLButtonElement>(hud==='view'?'.office-camera button':'.hud-popover button,.priority-rail button')?.focus({preventScroll:true});return()=>{if(previous?.isConnected)previous.focus({preventScroll:true});};},[hud]);

 const tr:Tr=(zh,en)=>english?en:zh,p=view.campaign!,catalog=view.catalog!,locked=busy||!!view.pending||view.bankrupt||!!halftime;
 const job=view.jobs.find(j=>j.id===jobId),actor=view.actors.find(a=>a.id===actorId);
 const closeActor=()=>{if(actorId)game.dismissLocalFeedback({surface:'actor',id:actorId});setActorId(null);};
 const closeJob=()=>{if(jobId)game.dismissLocalFeedback({surface:'job',id:jobId});selectCommission(null);};
 const locate=(focus:OfficeFocus)=>{if(!focus)return;setRadialActorId(null);closeActor();closeJob();updatePanel(null);setHud(null);setLocationsOpen(false);cameraDispatch({type:'locate',focus});};
 const resetCamera=()=>cameraDispatch({type:'reset'});
 const cameraMoved=!!(sceneFocus||cameraZone!=='overview'||cameraZoom!==1||Math.abs(cameraPan.x)>=1||Math.abs(cameraPan.y)>=1);
 const stepZoom=(delta:number)=>{
  const stage=document.querySelector<HTMLElement>('.workshop'),w=stage?.clientWidth||innerWidth,h=stage?.clientHeight||innerHeight;
  if(sceneFocus&&cameraZoom===1&&delta<0){cameraDispatch({type:'zoom',zoom:1.3,pan:clampOfficePan(w,h,cameraZone,null,1.3,defaultCameraPan,p.chapter),clearFocus:true});return;}
  const next=zoomOfficeCamera(w,h,cameraZone,sceneFocus,cameraZoom,cameraPan,cameraZoom+delta,undefined,p.chapter);
  cameraDispatch({type:'zoom',zoom:next.zoom,pan:next.pan});
 };

 // UI 3.1: `jobs` opens as the non-blocking 60:40 TacticalDrawer while `<Scene paused={false} />` stays live!
 const tacticalOpen=panel==='jobs'&&!view.pending&&!view.bankrupt;
 const stageHubOpen=!!(panel&&panel!=='jobs'&&!view.pending&&!view.bankrupt);
 const blockingModalOpen=!!(arenaOpen||metro||stageHubOpen||mapOpen||saves||settings||arranging||chatOpen||view.pending||view.bankrupt||ritual||deliveryFeedback||game.pendingSwitch||activeManga||activePolaroid||cinematicScopeOpen||jukeboxOpen||titleOpen||movingCutscene);
 useEffect(()=>{if(inspectTips&&(!tacticalOpen||blockingModalOpen))setInspectTips(false);},[inspectTips,tacticalOpen,blockingModalOpen]);

 const closeLocations=(reason:'escape'|'close'|'modal')=>{const next=dismissPresence(locationsOpen,reason,blockingModalOpen);setLocationsOpen(next.open);if(next.restoreFocus)locationsTrigger.current?.focus({preventScroll:true});};
 useEffect(()=>{if(blockingModalOpen)closeLocations('modal');},[blockingModalOpen]);
 const entering=useRef(true);
 useEffect(()=>{entering.current=true;resetCamera();setLocationsOpen(false);setRadialActorId(null);},[p.scene,game.lineageId]);
 useEffect(()=>{
  if(busy||!entering.current||!view.campaign?.duty)return;
  entering.current=false;
  const pan=enteringPan(view,innerWidth,innerHeight);
  if(pan)cameraDispatch({type:'pan',pan});
 },[view,busy,p.scene,game.lineageId]);

 useEffect(()=>{
  const curActors=view.actors.map(a=>a.id),curQuota=view.quota+view.purchased,curRp=p.research;
  const curVersions=Object.fromEntries(view.actors.map(a=>[a.id,a.version]));
  const curAwakened=p.researchedVersions?[]:(['grok','glm','minimax','seedance'] as const).filter(id=>view.actors.some(a=>a.id===id)&&isFlagshipUnlocked(view,id,null));
  const snap={cash:view.cash,quota:curQuota,rp:curRp,actors:curActors,chapter:p.chapter,versions:curVersions,awakened:curAwakened};
  if(!hydrated.current||loadedLineage.current!==game.lineageId){
   if(busy)return;
   loadedLineage.current=game.lineageId;
   hydrated.current=true;
   prevSnap.current=snap;
   return;
  }
  const prev=prevSnap.current;
  if(prev){
   const nextDeltas:FloatDelta[]=[];
   const dc=view.cash-prev.cash,dq=curQuota-prev.quota,dr=curRp-prev.rp;
   if(Math.abs(dc)>=1)nextDeltas.push({id:++deltaSeq.current,kind:'cash',text:`${dc>0?'+':''}¥${dc.toFixed(0)}`,positive:dc>0});
   if(Math.abs(dq)>=1)nextDeltas.push({id:++deltaSeq.current,kind:'quota',text:`${dq>0?'+':''}${dq.toFixed(0)} T`,positive:dq>0});
   if(dr!==0)nextDeltas.push({id:++deltaSeq.current,kind:'rp',text:`${dr>0?'+':''}${dr} RP`,positive:dr>0});
   if(nextDeltas.length>0&&!still)setDeltas(list=>[...list,...nextDeltas].slice(-3));

   const suppressAutoRituals=import.meta.env.MODE==='visual-review'||!!game.lab||new URLSearchParams(location.search).has('animation-time');
   if(!suppressAutoRituals){
    const addedActor=curActors.find(id=>!prev.actors.includes(id)&&!seenRituals.current.has(`rec:${id}`));
    if(addedActor){
     seenRituals.current.add(`rec:${addedActor}`);
     const pos=characterPosters[addedActor]!;
     setRitual({kind:'recruit',title:names[addedActor]??addedActor,subtitle:pos.tagline[english?1:0],badge:tr('新伙伴入驻','New teammate'),img:resolveBasePortraitArt(rigId(view,addedActor)),themeColor:pos.themeColor,sWord:pos.sWord});
    }else if(p.chapter>prev.chapter&&!seenRituals.current.has(`ch:${p.chapter}`)){
     seenRituals.current.add(`ch:${p.chapter}`);
     const chapterNames=[tr('开源车库联盟','Open-source garage'),tr('第一笔大订单','The first large order'),tr('模型更新之夜','Model release night'),tr('429危机','The 429 crisis'),tr('最后一个Token','The last token')];
     setRitual({kind:'chapter',title:chapterNames[p.chapter]??'',subtitle:tr('工作室迈入全新阶段','Your studio reached a new stage'),badge:`CHAPTER ${p.chapter}`,img:chapterBannerArt(p.chapter),themeColor:'#9a6318'});
     setMovingCutscene({from:prev.chapter,to:p.chapter,title:chapterNames[p.chapter]??''});
    }else{
     const switchedAdv=view.actors.find(a=>prev.versions[a.id]&&prev.versions[a.id]!==a.version&&isFlagshipVersion(a.id,a.version)&&!seenRituals.current.has(`ver:${a.version}`));
     if(switchedAdv){
      seenRituals.current.add(`ver:${switchedAdv.version}`);
      const pos=characterPosters[switchedAdv.id]!;
      const actorDisplay=names[switchedAdv.id]??switchedAdv.id;
      const verDef=(catalog.expansion?campaignContent():content).versions.find((x:{id:string;name:string})=>x.id===switchedAdv.version);
      const verDisplay=verDef?.name??switchedAdv.version;
      const ritualTitle=verDisplay.toLowerCase().startsWith(actorDisplay.toLowerCase())?verDisplay:`${actorDisplay} · ${verDisplay}`;
      setRitual({kind:'version',title:ritualTitle,subtitle:pos.tagline[english?1:0],badge:tr('进阶版本觉醒','Advanced version'),img:resolveCharacterStageArt(rigId(view,switchedAdv.id),{versionId:switchedAdv.version,forceForm:'flagship'}).src,themeColor:pos.themeColor,sWord:pos.sWord});
     }else{
      const awakenedId=curAwakened.find(id=>!prev.awakened.includes(id)&&!seenRituals.current.has(`awk:${id}`));
      const awakenedArt=awakenedId?resolveFlagshipPortraitArt(rigId(view,awakenedId)):null;
      if(awakenedId&&awakenedArt){
       seenRituals.current.add(`awk:${awakenedId}`);
       const pos=characterPosters[awakenedId]!;
       setRitual({kind:'version',title:names[awakenedId]??awakenedId,subtitle:pos.tagline[english?1:0],badge:tr('旗舰共鸣觉醒','Flagship resonance'),img:awakenedArt,themeColor:pos.themeColor,sWord:pos.sWord});
      }
     }
    }
   }
  }
  prevSnap.current=snap;
 },[view,busy,still,game.lineageId]);

 useEffect(()=>{
  if(!ritual){setRitualReady(false);return;}
  if(still){setRitualReady(true);return;}
  const t=setTimeout(()=>setRitualReady(true),350);
  return()=>clearTimeout(t);
 },[ritual,still]);

 useEffect(()=>{
  const onKey=(e:KeyboardEvent)=>{
   if(metro||arenaOpen||activeManga||activePolaroid||cinematicScopeOpen||jukeboxOpen||titleOpen||movingCutscene||document.querySelector('.ui4-cinematic-theater'))return;
   const el=e.target as HTMLElement|null;
   const cmd=resolveGlobalShortcut({key:e.key,ctrlKey:e.ctrlKey,metaKey:e.metaKey,altKey:e.altKey,isComposing:e.isComposing,repeat:e.repeat,targetTag:el?.tagName,targetEditable:el?.isContentEditable},{blockedModal:!!(view.pending||view.bankrupt||arranging||saves||settings||mapOpen||ritual||deliveryFeedback||game.pendingSwitch||cinematicScopeOpen||jukeboxOpen||titleOpen||movingCutscene),actorOpen:panel==='actors'&&!!actorId});
   if(!cmd)return;
   e.preventDefault();
   if(cmd.type==='panel'){setActiveBark(null);setChatOpen(false);setPanel(cmd.panel);}
   else if(cmd.type==='map'){if(!mapOpen)mapTrigger.current=captureReturnTrigger(moreTrigger.current);setActiveBark(null);setHud(null);setChatOpen(false);setMapOpen(m=>!m);}
   else if(cmd.type==='chat'){setActiveBark(null);setHud(null);updatePanel(null);setChatOpen(o=>!o);}
   else if(cmd.type==='actor-step'&&actorId){
    const idx=actorIds.indexOf(actorId);
    const next=actorIds[(idx+cmd.delta+actorIds.length)%actorIds.length]!;
    setActorId(next);
   }
  };
  window.addEventListener('keydown',onKey);
  return()=>window.removeEventListener('keydown',onKey);
 },[metro,arenaOpen,activeManga,activePolaroid,cinematicScopeOpen,view.pending,view.bankrupt,arranging,saves,settings,mapOpen,ritual,deliveryFeedback,game.pendingSwitch,panel,actorId]);

 const multiAgentSw=catalog.software.find(s=>s.id==='multiagent');
 const resolvedMessages:Record<string,[string,string]>=multiAgentSw?{
  ...messages,
  INVALID_TEAM:[
   `至少一位执行者，伙伴不可重复；默认最多4人，研发「${multiAgentSw.name}」后提升至6人。`,
   `Choose at least one worker without duplicates; up to 4 members by default, or 6 after researching ${multiAgentSw.nameEn}.`
  ]
 }:messages;
 const code=game.feedback?.code??'',shownMessage=code.startsWith('REPLAY_')?'HASH_MISMATCH':code;
 const message=shownMessage.startsWith('DELIVERED:')?tr('本阶段已结算，现金变动 ¥','Phase settled. Cash change ¥')+shownMessage.slice(10):shownMessage?(resolvedMessages[shownMessage]?.[english?1:0]??tr('操作提示：','Action: ')+code):tr('读一张委托，再安排合适的伙伴。','Read a commission, then choose the right team.');
 const feedbackChannel=feedbackSurface(game.feedback,{job:job?.id,actor:actorId??undefined,saves,modal:!!(metro||panel||chatOpen||view.pending||view.bankrupt||saves||settings||mapOpen||arranging||ritual||game.pendingSwitch||cinematicScopeOpen)});
 const hideGenericDone=(!!activeBark&&shownMessage==='DONE')||shownMessage==='SlotResolved';
 const notice=useMemo(()=><FeedbackNotice feedback={game.feedback} message={message} english={english} dismiss={game.dismissFeedback}/>,[game.feedback,message,english,game.dismissFeedback]);
 const life=(action:Extract<Command,{type:'campaign'}>['action'],id:string,target?:string)=>void send({type:'campaign',action,id,...(target?{target}:{})});
 const fx=(kind:Parameters<typeof playFoley>[0],speakActor?:string)=>{if(still||!audioPrefs.sfx)return;playFoley(kind,true);if(speakActor)playVoiceBlip(speakActor,3,true);};
 const triggerBark=(bark:BarkPayload)=>{
  unlockAudio();
  const active=document.activeElement as HTMLElement|null;
  if(active&&!active.closest('.ui2-bark-card'))barkTriggerRef.current=active;
  setActiveBark({...bark,id:++barkSeqRef.current});
  fx('tap',bark.actorId);
 };
 const dismissBark=()=>{
  const active=document.activeElement as HTMLElement|null;
  const wasInBark=!!active?.closest('.ui2-bark-card');
  setActiveBark(null);
  if(wasInBark){
   requestAnimationFrame(()=>{
    const prev=barkTriggerRef.current;
    if(prev?.isConnected&&!(prev as HTMLButtonElement).disabled){prev.focus({preventScroll:true});return;}
    document.querySelector<HTMLElement>('dialog[open] .stage-hub-close, dialog[open]')?.focus({preventScroll:true});
   });
  }
 };
 const toggleSfx=()=>{unlockAudio();setAudioPrefs(prev=>{const next={...prev,sfx:!prev.sfx};writeAudioPrefs(next);if(next.sfx)playFoley('tap',true);return next;});};
 const toggleAmbience=()=>{unlockAudio();setAudioPrefs(prev=>{const next={...prev,ambience:!prev.ambience};writeAudioPrefs(next);return next;});};
 const scene=(id:keyof typeof sceneText|'expedition')=>id==='expedition'?tr('远征中','On expedition'):sceneText[id][english?1:0];
 const chapterTitles=[tr('开源车库联盟','Open-source garage'),tr('第一笔大订单','The first large order'),tr('模型更新之夜','Model release night'),tr('429危机','The 429 crisis'),tr('最后一个Token','The last token')];
 const activeHub:HubPanel=panel&&panel!=='jobs'?panel:lastHubRef.current;
 const showPortraits=activeHub==='actors'&&!actorId&&stageHubOpen;
 useEffect(()=>{if(stageHubOpen&&!portraitsWarm)setPortraitsWarm(true);},[stageHubOpen,portraitsWarm]);
 useEffect(()=>secondaryLoader.subscribe(setSecondaryState),[]);
 const needSecondary=!!(tacticalOpen||arenaOpen||metro||arranging||chatOpen||saves||settings||mapOpen||view.pending||view.bankrupt||ritual||deliveryFeedback||(stageHubOpen&&(activeHub!=='actors'||!!actorId)));
 useEffect(()=>{if(needSecondary&&secondaryState.status==='idle')void secondaryLoader.ensure();},[needSecondary,secondaryState.status]);
 useEffect(()=>{
  if(!secondary)return;
  requestAnimationFrame(()=>{
   if(document.activeElement&&document.activeElement!==document.body)return;
   document.querySelector<HTMLElement>('dialog[open] button:not(:disabled),[role="dialog"][aria-modal="true"] button:not(:disabled),dialog[open]')?.focus({preventScroll:true});
  });
 },[secondary]);

 const nextPeriod=useMemo(()=>game.session.previewNextPeriod(),[game.session,view]);
 const experienceView=useMemo(()=>game.session.getExperienceView(),[game.session,view]);
 const needsFinance=stageHubOpen&&(activeHub==='studio'||activeHub==='journal');
 const financeExplanation=useMemo(()=>needsFinance?game.session.explainFinance():null,[game.session,view,needsFinance]);
 const capacityByActor=useMemo(()=>Object.fromEntries(view.actors.map(a=>[a.id,game.session.explainActorCapacity(a.id)])),[game.session,view]);
 const previewAct=(c:Command)=>game.session.previewActivity(c);
 const advanceInfo=useMemo(()=>formatAdvanceDisplay(nextPeriod,busy,arranging,english,view.jobs),[nextPeriod,busy,arranging,english,view.jobs]);
 const livingCatalog=useMemo(()=>getLivingCatalog(view),[view]);
 const livingView=useMemo(()=>getLivingView(view),[view]);
 const unreadThreads=useMemo(()=>countUnreadThreads(livingView.threads,readThreadIds),[livingView.threads,readThreadIds]);
 const chatterBubble=useMemo(()=>pickStageChatter(view,livingCatalog,livingView,english,chatterStep,nextPeriod.stops,capacityByActor),[view,livingCatalog,livingView,english,chatterStep,nextPeriod.stops,capacityByActor]);
 const sceneView=useMemo(()=>layoutItems&&view.office?{...view,office:{...view.office,items:layoutItems}}:view,[view,layoutItems]);

 const posterCards=useMemo(()=>actorIds.filter(id=>actorFilter==='all'||(actorFilter==='recruited')===view.actors.some(a=>a.id===id)).map(id=>{
  const a=view.actors.find(x=>x.id===id),r=catalog.recruits.find(x=>x.character===id),poster=characterPosters[id]!,v=catalog.versions.find(x=>a?x.id===a.version:x.character===id)!,visual=resolveCharacterStageArt(rigId(view,id),{versionId:v.id}),block=r?recruitmentBlock(view,r,locked):null;
  const top=Object.entries(a?.skills??v.skills).filter(([k])=>k!=='recall').sort((x,y)=>y[1]-x[1]).slice(0,2).map(([k])=>k);
  return {id,a,r,poster,v,visual,reason:block?recruitmentReasons[block]:null,top};
 }),[view,catalog,actorFilter,locked]);
 const actorsGallery=useMemo(()=>(
  <div class="ui2-hub-content">
   <div class="poster-grid ui2-poster-grid">
    {posterCards.map(({id,a,r,poster,v,visual,reason,top})=>(
     <button type="button" class="poster-card" key={id} data-character={id} data-recruited={!!a} data-mirror={poster.mirror} style={{'--poster-color':poster.themeColor}} onClick={()=>{setActorEntry('gallery');setActorId(id);}}>
      <span class="poster-title"><strong class="poster-word">{poster.sWord}</strong><b>{names[id]}</b><span>{poster.tagline[english?1:0]}</span><small>{v.name}</small></span>
      <img loading="lazy" class="poster-art" src={showPortraits?visual.src:undefined} alt="" decoding="async"/>
      <span class="poster-check-strip"><span class="poster-stamp">STUDIO O.T.</span>{(['code','write','reason','create','media'] as const).map(k=><span key={k}>{top.includes(k)?'☑':'□'} {skillText[k][english?1:0]}</span>)}</span>
      <span class="poster-status-bar">{a?`${a.location==='expedition'?(english?'On expedition':'远征中'):sceneText[a.location][english?1:0]} · ✦${a.energy} · ♥${a.mood} · ◈${a.load}/${capacityByActor[a.id]?.context??''}`:r?<>{english?'Not recruited':'待招募'} · ¥{r.cost} · {reputationWaived(view,id)?tr('免声望','Waived'):tr('声望 ','Rep ')+r.reputation} · Ch.{r.minChapter??0}<br/>{reason?reason[english?1:0]:(english?'Eligible · View profile':'可招募 · 点击查看档案')}</>:null}</span>
     </button>
    ))}
   </div>
   {view.possibleStops.length>0&&(
    <div class="ui2-card"><small class="ui2-muted-note"><GameGlyph name="warning" size={14}/> {english?'May stall this period':'本时段可能算力受限'}: {view.possibleStops.map(id=>names[id]).join(', ')}</small></div>
   )}
  </div>
 ),[posterCards,english,view.possibleStops,capacityByActor,showPortraits]);

 const saveIncidentKey=saveBannerIncidentKey(game.saveStatus);
 const showSaveBanner=!!saveIncidentKey&&dismissedSaveKey!==saveIncidentKey;
 useEffect(()=>{if(!saveIncidentKey&&dismissedSaveKey!==null)setDismissedSaveKey(null);},[saveIncidentKey,dismissedSaveKey]);
 const imminentBreach=view.jobs.some(j=>['pre-review','hotspot','accepted','working','review'].includes(j.status)&&j.deadline-view.absoluteSlot<=1);
 const urgentPriorityActive=(showSaveBanner&&(game.saveStatus.kind==='paused'||game.saveStatus.kind==='error'))||!!view.pending||imminentBreach;

 const suppressAutoCutscenes=import.meta.env.MODE==='visual-review'||!!game.lab||new URLSearchParams(location.search).has('animation-time');

 const triggerPolaroidSnapshot=(entry:PolaroidSnapshotEntry,shots:[PolaroidShotSpec,PolaroidShotSpec]):boolean=>{
  const nextAlbum=appendPolaroidEntry(uiStore,game.lineageId,entry);
  setPolaroidAlbum(nextAlbum);
  if(!urgentPriorityActive&&!suppressAutoCutscenes){
   setActiveBark(null);
   setActivePolaroid({kind:'polaroid',entryId:entry.id,shots});
   return true;
  }
  return false;
 };

 const playActorSignature=(targetId:string)=>{
  const sig=signatureCutsceneForActor(targetId,view);
  if(sig.manga){
   setActiveManga(sig.manga);
  }else if(sig.cutin){
   setActiveCutIn(sig.cutin);
  }
 };

 // Turn Montage + Deterministic Three-Tier CutsceneDirector transitions (Zero `state.rng` usage!)
 useEffect(()=>{
  if(busy)return;
  if(prevViewRef.current.lineageId!==game.lineageId){
   prevViewRef.current={lineageId:game.lineageId,view};
   return;
  }
  const prevView=prevViewRef.current.view;
  if(prevView===view)return;
  prevViewRef.current={lineageId:game.lineageId,view};

  if(view.absoluteSlot>prevView.absoluteSlot){
   const beats=computeTurnMontage(prevView,view,english);
   if(beats.length>0)setMontageBeats(beats);
   emitTurnCodeParticles(prevView,view,anchors.read(),still);
  }

  if(!urgentPriorityActive&&!suppressAutoCutscenes&&!ritual&&!arenaOpen){
   const decision=deriveCutsceneFromTransition(prevView,view,game.lineageId,seenCutscenes);
   if(decision?.type==='cutin'){
    setActiveCutIn(decision.payload);
   }else if(decision?.type==='manga'){
    const nextSeen=markCutsceneSeen(uiStore,game.lineageId,decision.script.id);
    setSeenCutscenes(new Set(nextSeen));
    setActiveManga(decision.script);
   }else if(decision?.type==='mini-toast'){
    setMiniToast(decision.script);
   }
  }
 },[view,busy,game.lineageId,english,urgentPriorityActive,ritual,seenCutscenes,uiStore]);

 useEffect(()=>{
  if(montageBeats.length===0)return;
  const t=setTimeout(()=>setMontageBeats([]),1380);
  return()=>clearTimeout(t);
 },[montageBeats]);

 useEffect(()=>{
  const unlock=()=>unlockAudio();
  window.addEventListener('pointerdown',unlock,{once:true,passive:true});
  window.addEventListener('keydown',unlock,{once:true,passive:true});
  return()=>{window.removeEventListener('pointerdown',unlock);window.removeEventListener('keydown',unlock);syncAmbience('workshop',false,false);};
 },[]);
 useEffect(()=>still?undefined:prepareFoley(audioPrefs),[audioPrefs,still]);
 useEffect(()=>{syncAmbience(p.scene,view.absoluteSlot%4>=2,audioPrefs.ambience&&!still);},[p.scene,view.absoluteSlot,audioPrefs.ambience,still]);
 useEffect(()=>subscribeBgmState(()=>setBgmTick(n=>n+1)),[]);
 useEffect(()=>{
  const play=()=>syncStudioBgm({
   view,
   preferredTrack:resolveEffectiveVinylTrack(view),
   metroOpen:metro
  });
  // A saved vinyl preference survives reload. A browser's permission to start
  // Web Audio does not. Wait for a real gesture before creating that context.
  if(navigator.userActivation?.hasBeenActive!==false||still){play();return;}
  const clear=()=>{
   window.removeEventListener('pointerup',activate);
   window.removeEventListener('keydown',activate);
   window.removeEventListener('click',activate);
  };
  const activate=()=>{
   if(navigator.userActivation.hasBeenActive){clear();play();}
  };
  window.addEventListener('pointerup',activate);
  window.addEventListener('keydown',activate);
  window.addEventListener('click',activate);
  return clear;
 },[view.absoluteSlot,view.liquidCash,view.crisisSince,view.possibleStops.length,metro,still,ui5WardrobeRev,view.wardrobe?.vinylTrack]);
 useEffect(()=>()=>stopStudioBgm(),[]);
 useEffect(()=>subscribeWorkshopDecorTap(decorId=>{
  if(decorId==='decor-vinyl_player'){
   unlockAudio();
   jukeboxTrigger.current=document.activeElement as HTMLElement|null;
   setRadialActorId(null);
   setActiveBark(null);
   setHud(null);
   setJukeboxOpen(true);
  }
 }),[]);
 useEffect(()=>{
  if(busy)return;
  const prevSlot=lastSlotRef.current;
  lastSlotRef.current=view.absoluteSlot;
  if(prevSlot!==null&&view.absoluteSlot>prevSlot){
   if(!urgentPriorityActive)setPeriodBeat(morningLines(view,english)[0]??pickSlotBeat(livingCatalog,prevSlot,view.absoluteSlot,english));
   fx('advance');
  }
 },[view.absoluteSlot,busy,english]);
 useEffect(()=>{if(!periodBeat)return;const t=setTimeout(()=>setPeriodBeat(null),still?2200:3400);return()=>clearTimeout(t);},[periodBeat,still]);
 useEffect(()=>{if(!activeBark)return;const t=setTimeout(dismissBark,still?4500:5400);return()=>clearTimeout(t);},[activeBark?.id,still]);
 useEffect(()=>{if(ritual)fx('stamp');},[ritual]);
 useEffect(()=>{if(shownMessage.startsWith('DELIVERED:'))fx('coin');},[shownMessage]);
 useEffect(()=>{
  if(blockingModalOpen||arranging||still||visualReviewEnabled)return;
  const timer=setInterval(()=>{setBanterPhase(0);setChatterStep(s=>s+1);},6500);
  return()=>clearInterval(timer);
 },[blockingModalOpen,arranging,still]);
 useEffect(()=>{
  if(blockingModalOpen||arranging||still||visualReviewEnabled||!chatterBubble?.buddyId)return;
  setBanterPhase(0);
  const t=setTimeout(()=>setBanterPhase(1),2600);
  return()=>clearTimeout(t);
 },[chatterBubble?.id,blockingModalOpen,arranging,still]);

 const recordMealPolaroid=(targetActorId:string,quoteZh?:string,quoteEn?:string):boolean=>{
  const targetActor=view.actors.find(a=>a.id===targetActorId);
  const partnerId=view.actors.find(a=>a.id!==targetActorId&&a.location===(targetActor?.location??p.scene)&&!a.busy)?.id;
  const actorName=names[targetActorId]??targetActorId;
  return triggerPolaroidSnapshot(
   {
    id:`meal:${view.absoluteSlot}:${targetActorId}`,
    kind:'meal',
    slot:view.absoluteSlot,
    actorId:targetActorId,
    partnerId,
    stickerZh:'✦ 招牌热餐',
    stickerEn:'✦ Hot Meal',
    tagZh:`${actorName} · 饱餐满血复活`,
    tagEn:`${actorName} · Refueled & happy`
   },
   [
    {
     rot:'-4deg',
     imgSrc:resolveComicExpressionArt(rigId(view,targetActorId),'drool'),
     stickerZh:'✦ 开动啦!',
     stickerEn:'✦ Digging in!',
     tagZh:`${actorName} 两眼放光`,
     tagEn:`${actorName} eyes sparkling`
    },
    {
     rot:'4deg',
     imgSrc:resolveComicExpressionArt(rigId(view,partnerId??targetActorId),'happy'),
     stickerZh:'✦+25 · ♥+10',
     stickerEn:'✦+25 · ♥+10',
     tagZh:partnerId?`${names[partnerId]??partnerId} 拼桌干杯`:'元气满满回工坊！',
     tagEn:partnerId?`${names[partnerId]??partnerId} joins in`:'Ready for the next shift!',
     quoteZh,
     quoteEn
    }
   ]
  );
 };

 const handleQuickChat=async(targetActorId:string)=>{
  unlockAudio();
  const rel=p.relations[targetActorId];
  const ok=await send({type:'campaign',action:'chat',id:targetActorId},{surface:'actor',id:targetActorId});
  if(!ok)return;
  triggerBark({
   id:Date.now(),
   actorId:targetActorId,
   emote:'sparkle',
   label:tr('日常聊天','Chat'),
   text:pickSocialBark(livingCatalog,targetActorId,'chat',rel?.affinity??0,english),
   deltas:[tr('压力 -10','Stress -10'),tr('心情 +5','Mood +5'),tr('好感 +3','Affinity +3')]
  });
 };

 const handleQuickMeal=async(targetActorId:string)=>{
  unlockAudio();
  const rel=p.relations[targetActorId];
  const ok=await send({type:'campaign',action:'meal',id:targetActorId},{surface:'actor',id:targetActorId});
  if(!ok)return;
  const qZh=pickSocialBark(livingCatalog,targetActorId,'meal',rel?.affinity??0,false);
  const qEn=pickSocialBark(livingCatalog,targetActorId,'meal',rel?.affinity??0,true);
  const snapped=recordMealPolaroid(targetActorId,qZh,qEn);
  if(!snapped){
   triggerBark({
    id:Date.now(),
    actorId:targetActorId,
    emote:'rice',
    label:tr('聚餐 / 外卖','Meal / takeaway'),
    text:english?qEn:qZh,
    deltas:[tr('精力 +25','Energy +25'),tr('心情 +10','Mood +10'),tr('饥饿 -60','Hunger -60'),tr('压力 -8','Stress -8')]
   });
  }
 };

 const handleSendGift=async(targetActorId:string,gift:GiftDef,okCb?:()=>void)=>{
  unlockAudio();
  const rel=p.relations[targetActorId];
  const tier=giftReactionTier(gift,targetActorId);
  const ok=await send({type:'campaign',action:'gift',id:targetActorId,target:gift.id},{surface:'actor',id:targetActorId});
  if(!ok)return;
  okCb?.();
  const actorName=names[targetActorId]??targetActorId;
  const qZh=pickSocialBark(livingCatalog,targetActorId,tier==='love'?'giftLove':'giftNormal',rel?.affinity??0,false);
  const qEn=pickSocialBark(livingCatalog,targetActorId,tier==='love'?'giftLove':'giftNormal',rel?.affinity??0,true);
  const snapped=triggerPolaroidSnapshot(
   {
    id:`gift:${view.absoluteSlot}:${targetActorId}:${gift.id}`,
    kind:'gift',
    slot:view.absoluteSlot,
    actorId:targetActorId,
    stickerZh:tier==='love'?'♥ 命中偏爱!':'✦ 心意送达',
    stickerEn:tier==='love'?'♥ Loved Gift!':'✦ Gift Sent',
    tagZh:`${actorName} · ${gift.name}`,
    tagEn:`${actorName} · ${gift.nameEn}`
   },
   [
    {
     rot:'-5deg',
     imgSrc:resolveComicExpressionArt(rigId(view,targetActorId),tier==='love'?'flustered':'happy'),
     stickerZh:'✦ 拆开包装',
     stickerEn:'✦ Unwrapping',
     tagZh:gift.name,
     tagEn:gift.nameEn
    },
    {
     rot:'3deg',
     imgSrc:resolveComicExpressionArt(rigId(view,targetActorId),'happy'),
     stickerZh:tier==='love'?'♥ +10 · ✦ +16':'♥ 心意珍藏',
     stickerEn:tier==='love'?'♥ +10 · ✦ +16':'♥ Treasured',
     tagZh:`${actorName} 妥善摆上桌面`,
     tagEn:`${actorName} puts it right on the desk`,
     quoteZh:qZh,
     quoteEn:qEn
    }
   ]
  );
  if(!snapped){
   triggerBark({
    id:Date.now(),
    actorId:targetActorId,
    emote:tier==='love'?'sparkle':'coffee',
    label:tr(gift.name,gift.nameEn),
    text:english?qEn:qZh,
    deltas:tier==='love'
     ?[tr('偏爱礼物','Loved gift'),tr('心情 +16','Mood +16'),tr('好感 +10','Affinity +10'),tr('压力 -10','Stress -10')]
     :tier==='like'
      ?[tr('喜欢礼物','Liked gift'),tr('心情 +12','Mood +12'),tr('好感 +7','Affinity +7'),tr('压力 -5','Stress -5')]
      :[tr('心意送达','Gift received'),tr('心情 +8','Mood +8'),tr('好感 +4','Affinity +4')]
   });
  }
 };

 const handleTeaBreak=async()=>{
  unlockAudio();
  if(locked||!livingView.teaReady)return;
  const ok=await send({type:'campaign',action:'tea',id:'all'});
  if(!ok)return;
  const here=view.actors.filter(a=>a.location===p.scene);
  const speaker=here[0]?.id??view.actors[0]?.id??'bluewhale';
  const buddy=here[1]?.id;
  const teaQuoteZh='茶歇点心端上桌啦，大家先充会儿电，下半程继续冲刺！';
  const teaQuoteEn='Tea and pastries are served—take a breather before the next sprint!';
  const snapped=triggerPolaroidSnapshot(
   {
    id:`tea:${view.absoluteSlot}:${speaker}`,
    kind:'tea',
    slot:view.absoluteSlot,
    actorId:speaker,
    partnerId:buddy,
    stickerZh:'✦ 工坊茶歇',
    stickerEn:'✦ Tea Break',
    tagZh:'全员茶歇点心时刻',
    tagEn:'Studio pastry & tea break'
   },
   [
    {
     rot:'-3deg',
     imgSrc:resolveComicExpressionArt(rigId(view,speaker),'happy'),
     stickerZh:'✦ 下午茶到!',
     stickerEn:'✦ Tea served!',
     tagZh:`${names[speaker]??speaker} 招呼大家休息`,
     tagEn:`${names[speaker]??speaker} calls everyone over`
    },
    {
     rot:'5deg',
     imgSrc:resolveComicExpressionArt(rigId(view,buddy??speaker),'smug'),
     stickerZh:'✦+12 · ♥+8',
     stickerEn:'✦+12 · ♥+8',
     tagZh:'满电迎接下半场冲刺',
     tagEn:'Recharged for the afternoon sprint',
     quoteZh:teaQuoteZh,
     quoteEn:teaQuoteEn
    }
   ]
  );
  if(!snapped){
   triggerBark({
    id:Date.now(),
    actorId:speaker,
    emote:'coffee',
    label:tr('工坊下午茶','Studio tea break'),
    text:tr(teaQuoteZh,teaQuoteEn),
    deltas:[tr('在场精力 +12','Team Energy +12'),tr('心情 +8','Mood +8'),tr('压力 -8','Stress -8')]
   });
  }
 };

 const handleUnlockDuo=async(duo:DuoDef)=>{
  unlockAudio();
  if(locked)return;
  const ok=await send({type:'campaign',action:'duo',id:duo.id});
  if(!ok)return;
  const first=duo.banter[0],second=duo.banter[1];
  const a1=duo.actors[0]!,a2=duo.actors[1]!;
  const snapped=triggerPolaroidSnapshot(
   {
    id:`duo:${view.absoluteSlot}:${duo.id}`,
    kind:'duo',
    slot:view.absoluteSlot,
    actorId:a1,
    partnerId:a2,
    stickerZh:'★ 默契觉醒',
    stickerEn:'★ Duo Synergy',
    tagZh:duo.title,
    tagEn:duo.titleEn
   },
   [
    {
     rot:'-4deg',
     imgSrc:resolveComicExpressionArt(rigId(view,a1),'happy'),
     stickerZh:'✦ 搭档茶会',
     stickerEn:'✦ Duo Tea',
     tagZh:duo.title,
     tagEn:duo.titleEn,
     quoteZh:first?.zh,
     quoteEn:first?.en
    },
    {
     rot:'4deg',
     imgSrc:resolveComicExpressionArt(rigId(view,a2),'smug'),
     stickerZh:'✦ +2 RP',
     stickerEn:'✦ +2 RP',
     tagZh:`${names[a1]??a1} × ${names[a2]??a2}`,
     tagEn:`${names[a1]??a1} × ${names[a2]??a2}`,
     quoteZh:second?.zh,
     quoteEn:second?.en
    }
   ]
  );
  if(!snapped){
   triggerBark({
    id:Date.now(),
    actorId:first?.speaker??a1,
    partnerId:second?.speaker??a2,
    emote:'sparkle',
    label:tr(duo.title,duo.titleEn),
    text:first?(english?first.en:first.zh):tr(duo.desc,duo.descEn),
    partnerText:second?(english?second.en:second.zh):undefined,
    deltas:[tr('搭档默契已激活','Duo Synergy unlocked'),tr('双方好感 +3 · 心情 +6','+3 Affinity · +6 Mood'),'+2 RP']
   });
  }
 };

 const handleContractSignedPolaroid=(orgId:string,signerId:string)=>{
  const storyKey=CLIENT_ORG_TO_STORY_KEY[orgId]??'bookshop';
  const signerName=names[signerId]??signerId;
  triggerPolaroidSnapshot(
   {
    id:`deal:${view.absoluteSlot}:${orgId}`,
    kind:'deal',
    slot:view.absoluteSlot,
    actorId:signerId,
    clientOrgId:orgId,
    stickerZh:'★ 算力城签约',
    stickerEn:'★ Metro Signed',
    tagZh:`${signerName} · 商业中标握手`,
    tagEn:`${signerName} · Contract sealed`
   },
   [
    {
     rot:'-4deg',
     imgSrc:storyClientArt(storyKey)??resolveComicExpressionArt(rigId(view,signerId),'happy'),
     stickerZh:'★ 中标落印',
     stickerEn:'★ Selected!',
     tagZh:'甲方签署正式委托书',
     tagEn:'Client seals the formal contract',
     quoteZh:'方案很扎实，这期项目就正式交托给你们工坊了。',
     quoteEn:'Solid proposal — we are entrusting this project to your studio.'
    },
    {
     rot:'4deg',
     imgSrc:resolveComicExpressionArt(rigId(view,signerId),'smug'),
     stickerZh:'✦ 履约启动',
     stickerEn:'✦ Deal Live',
     tagZh:`${signerName} 代表工坊揭榜`,
     tagEn:`${signerName} brings the brief home`,
     quoteZh:pickSocialBark(livingCatalog,signerId,'chat',p.relations[signerId]?.affinity??50,false),
     quoteEn:pickSocialBark(livingCatalog,signerId,'chat',p.relations[signerId]?.affinity??50,true)
    }
   ]
  );
 };

 const handleReplyChat=async(threadId:string,replyIndex:number)=>{
  unlockAudio();
  if(locked)return;
  const thread=livingView.threads.find(t=>t.id===threadId);
  const reply=thread?.replies[replyIndex];
  const ok=await send({type:'campaign',action:'chat-reply',id:threadId,target:String(replyIndex)});
  if(!ok)return;
  fx('message',reply?.targetActor);
 };

 const toggleLocale=()=>{
  setEnglish(prev=>{
   const next=!prev;
   if(!visualReviewEnabled){
    try{localStorage.setItem('oot-display-locale',next?'1':'0');}catch{/* Storage denied is harmless. */}
   }
   return next;
  });
 };
 const toggleTheme=()=>{
  setDark(prev=>{
   const next=!prev;
   if(!visualReviewEnabled){
    try{localStorage.setItem('oot-display-theme',next?'1':'0');}catch{/* Storage denied is harmless. */}
   }
   return next;
  });
 };
 const toggleMotion=()=>{
  setStill(prev=>{
   const next=!prev;
   if(!visualReviewEnabled){
    try{localStorage.setItem('oot-display-motion',next?'1':'0');}catch{/* Storage denied is harmless. */}
   }
   return next;
  });
 };
 const toggleAlwaysShowNameplates=()=>{
  setAlwaysShowNameplates(prev=>{
   const next=!prev;
   if(!visualReviewEnabled){
    try{localStorage.setItem('oot-display-nameplates',next?'1':'0');}catch{/* Storage denied is harmless. */}
   }
   return next;
  });
 };

 useEffect(()=>{
  document.documentElement.lang=english?'en':'zh-CN';
  document.title=english?'Out of Tokens · Open Source Studio':'Out of Tokens · 开源万事屋';
 },[english]);
 useEffect(()=>{if(!('serviceWorker'in navigator)||visualReviewEnabled||new URLSearchParams(location.search).has('desktop')||new URLSearchParams(location.search).has('dsh'))return;let live=true;const changed=controllerTracker(navigator.serviceWorker.controller);void navigator.serviceWorker.register('./sw.js').then(reg=>{const observe=()=>{if(live)setUpdate(waitingUpdate(reg,!!navigator.serviceWorker.controller));};observe();reg.waiting?.addEventListener('statechange',observe);reg.addEventListener('updatefound',()=>reg.installing?.addEventListener('statechange',observe));navigator.serviceWorker.addEventListener('controllerchange',()=>{if(live){setUpdate(null);if(changed(navigator.serviceWorker.controller))setReloadReady(true);}});}).catch(()=>{});return()=>{live=false;};},[]);
 useEffect(()=>{
  document.documentElement.dataset.theme=dark?'dark':'light';
  document.documentElement.dataset.motion=still?'still':'full';
 },[dark,still]);
 useEffect(()=>{
  if(typeof window==='undefined'||typeof window.matchMedia!=='function')return;
  const sp=new URLSearchParams(location.search);
  if(sp.has('motion'))return;
  const mq=window.matchMedia('(prefers-reduced-motion: reduce)');
  const onChange=()=>{
   try{
    const saved=localStorage.getItem('oot-display-motion');
    if(saved==='1')return;
   }catch{/* ignore */}
   if(mq.matches)setStill(true);
  };
  if(mq.matches)onChange();
  mq.addEventListener('change',onChange);
  return()=>mq.removeEventListener('change',onChange);
 },[]);

 const hubTitle={actors:actorId&&activeHub==='actors'?`${names[actorId]} · ${tr('伙伴档案','Profile')}`:tr('工作室伙伴','Our teammates'),jobs:tr('委托日志','Commission log'),studio:tr('经营工作室','Studio hub'),journal:tr('事务所手账','Studio journal')}[activeHub];
 const hubBack=activeHub==='actors'&&actorId&&actorEntry==='gallery'?{label:tr('返回画廊','Back to gallery'),onClick:closeActor}:null;
 const rawHubNotice=hideGenericDone?null:activeHub==='actors'&&actorId&&feedbackChannel==='actor'?notice:null;
 const saveAlertNotice=useMemo(()=>showSaveBanner
  ?<SaveAlertBanner status={game.saveStatus} english={english} busy={busy} onExport={()=>void game.exportFile()} onOpenSaves={()=>openSavesModal()} onRetry={()=>{setDismissedSaveKey(null);void game.retrySave();}} onDismiss={()=>setDismissedSaveKey(saveIncidentKey)}/>
  :null,[showSaveBanner,saveIncidentKey,game.saveStatus,english,busy]);
 const hubNotice=(saveAlertNotice||rawHubNotice)?<>{saveAlertNotice}{rawHubNotice}</>:null;
 const tacticalNotice=(saveAlertNotice||(!hideGenericDone&&commissionNotice(game.feedback,jobId)?notice:null))?<>{saveAlertNotice}{!hideGenericDone&&commissionNotice(game.feedback,jobId)?notice:null}</>:null;

 const hubTabs=useMemo(()=>activeHub==='actors'&&!actorId?(
  <div role="tablist" aria-label={tr('伙伴筛选','Filter teammates')}>
   {(['all','recruited','available'] as const).map((f,i)=><button type="button" key={f} role="tab" aria-selected={actorFilter===f} onClick={()=>setActorFilter(f)}>{[tr('全部','All'),tr('已入驻','Joined'),tr('待招募','Open')][i]} ({[actorIds.length,view.actors.length,actorIds.length-view.actors.length][i]})</button>)}
  </div>
 ):activeHub==='studio'?(
  <div role="tablist" aria-label={tr('工作室功能区','Studio sections')}>
   {([['overview',tr('总览','Overview')],['finance',tr('财务','Finance')],['tech',tr('研发','Tech')]] as const).map(([id,label])=><button type="button" key={id} role="tab" aria-selected={studioTab===id} onClick={()=>setStudioTab(id)}>{label}</button>)}
  </div>
 ):activeHub==='journal'?(
  <div role="tablist" class="ui4-cloth-tabs" aria-label={tr('手账栏目','Journal sections')}>
   {([
    ['chronicle',tr('履历','Chronicle')],
    ['ledger',tr('账本','Ledger')],
    ['bids',tr('竞标','Bids')],
    ['expedition',tr('远征','Endings')],
    ['album',tr('纪念册','Album')]
   ] as const).filter(([id])=>id!=='bids'||!cityActive).map(([id,label])=><button type="button" key={id} role="tab" data-tab-id={id} aria-selected={journalTab===id} onClick={()=>setJournalTab(id)}>{label}</button>)}
  </div>
 ):null,[activeHub,actorId,actorFilter,studioTab,journalTab,cityActive,english,view.actors.length]);

 const stableRequestSuggestions=useCallback((id:string,draft:Draft)=>appCbRef.current.game.requestSuggestions(id,draft),[]);

 useEffect(()=>{
  registerOfficeDragContext(view,(droppedActorId,target)=>{
   const actorObj=view.actors.find(a=>a.id===droppedActorId);
   if(!actorObj||locked)return;
   unlockAudio();
   playVoiceBlip(droppedActorId,2,readAudioPrefs().sfx);
   if(target.kind==='workstation'){
    triggerWorkstationSitBounce(target.slot,droppedActorId);
    if(target.slot.startsWith('work-')&&view.campaign?.studio&&view.campaign.relations[droppedActorId]?.preferredSlot!==target.slot){
     void send({type:'campaign',action:'pin',id:droppedActorId,target:target.slot});
    }
   }
   const candidateJob=
    (jobId?view.jobs.find(j=>j.id===jobId&&['posted','accepted','working','hotspot'].includes(j.status)):undefined)??
    view.jobs.find(j=>['accepted','working','hotspot','posted'].includes(j.status));
   if(candidateJob){
    const maxSlots=p.software.includes('multiagent')?6:4;
    const localOnly=cityView?.contracts.find(c=>c.jobId===candidateJob.id)?.localOnly;
    setDraftTeams(prev=>{
     const baseDraft:DraftTeam=prev[candidateJob.id]??Object.fromEntries(view.actors.map(a=>{
      const m=candidateJob.team.find(tm=>tm.character===a.id);
      return [a.id,{role:m?.role??'none',mode:m?.mode??defaultMemberMode(a.modes,localOnly)}];
     }));
     const existing=baseDraft[droppedActorId];
     if(existing&&existing.role!=='none')return prev;
     const activeCount=Object.values(baseDraft).filter(r=>r.role!=='none').length;
     if(activeCount>=maxSlots)return prev;
     const nextRole:Member['role']=target.kind==='workstation'&&target.slot.startsWith('meeting-')
      ?(Object.values(baseDraft).some(r=>r.role==='reviewer')?'planner':'reviewer')
      :'worker';
     return {
      ...prev,
      [candidateJob.id]:{
       ...baseDraft,
       [droppedActorId]:{
        role:nextRole,
        mode:existing?.mode??defaultMemberMode(actorObj.modes,localOnly)
       }
      }
     };
    });
    if(panel!=='jobs'||jobId!==candidateJob.id){
     setJobId(candidateJob.id);
     setPanel('jobs');
    }
   }
  },game.session);
  return()=>registerOfficeDragContext(view,null);
 },[view,locked,jobId,panel,cityView,game.session]);

 const appCbRef=useRef({openOffice,openDirectActor,openSavesModal,openMapModal,setJobId,setHud,setLocationsOpen,setOffscreen,cameraDispatch,closeLocations,stepZoom,resetCamera,setTrackedJobId,setPanel,setJobFilter,setStudioTab,handleReplyChat,handleTeaBreak,dismissBark,updatePanel,setMapOpen,setSaves,setRadialActorId,fx,unlockAudio,send,readThreadIds,uiStore,game,clearTransientState,markThreadRead});
 appCbRef.current={openOffice,openDirectActor,openSavesModal,openMapModal,setJobId,setHud,setLocationsOpen,setOffscreen,cameraDispatch,closeLocations,stepZoom,resetCamera,setTrackedJobId,setPanel,setJobFilter,setStudioTab,handleReplyChat,handleTeaBreak,dismissBark,updatePanel,setMapOpen,setSaves,setRadialActorId,fx,unlockAudio,send,readThreadIds,uiStore,game,clearTransientState,markThreadRead};

 const urgentStageEnvelopeJob=useMemo(
  ()=>!blockingModalOpen&&!arranging&&p.scene==='workshop'
   ?view.jobs.find(j=>['review','pre-review','hotspot'].includes(j.status))
   :undefined,
  [blockingModalOpen,arranging,p.scene,view.jobs]
 );

 const sceneStageLayer=useMemo(()=>(
  <div class="scene-stage" data-period={view.absoluteSlot%4}>
   <Scene
    paused={blockingModalOpen&&!arranging}
    drawerOpen={tacticalOpen}
    highlightActorId={hoveredSquadActor}
    radialActorId={radialActorId}
    alwaysShowNameplates={alwaysShowNameplates}
    camera={arranging?editorFocus:sceneFocus}
    zone={arranging?'overview':cameraZone}
    zoom={arranging?1:cameraZoom}
    pan={arranging?defaultCameraPan:cameraPan}
    capacityByActor={capacityByActor}
    onCamera={next=>appCbRef.current.cameraDispatch({type:'zoom',zoom:next.zoom,pan:next.pan,clearFocus:next.clearFocus})}
    presence={ids=>appCbRef.current.setOffscreen(ids)}
    anchors={anchors.publish}
    stageMeta={setStageMeta}
    view={sceneView}
    english={english}
    select={id=>{
     appCbRef.current.unlockAudio();
     appCbRef.current.fx('tap',id);
     appCbRef.current.setHud(null);
     appCbRef.current.setLocationsOpen(false);
     appCbRef.current.setRadialActorId(cur=>cur===id?null:id);
    }}
    furniture={id=>{
     const linkedJob=furnitureJobId(sceneView,id);
     if(linkedJob){appCbRef.current.setJobId(linkedJob);return;}
     const item=sceneView.office?.items.find(i=>i.id===id);
     if(item&&['coffee','espresso-bar'].includes(item.kind)&&livingView.teaReady&&!locked){
      void appCbRef.current.handleTeaBreak();
      return;
     }
     if(item&&['whiteboard','arch-board'].includes(item.kind)){
      const target=sceneView.jobs.find(j=>['review','pre-review','hotspot','accepted','working','posted'].includes(j.status));
      if(target)appCbRef.current.setJobId(target.id);
      else appCbRef.current.setPanel('jobs');
      return;
     }
     if(item&&['server','mini-node','gpu-rack','liquid-rack','quantum-cluster'].includes(item.kind)){
      appCbRef.current.setStudioTab('tech');
      appCbRef.current.setPanel('studio');
      return;
     }
     if(sceneView.campaign?.scene==='workshop'&&!locked){
      appCbRef.current.openOffice();
     }
    }}
   />
   <DeskTrinketHotspots english={english} hidden={blockingModalOpen}/>
<StageChatterOverlay lineage={game.lineageId} english={english} still={still} bubble={chatterBubble} step={banterPhase} anchors={anchors} view={sceneView} hidden={blockingModalOpen||arranging||urgentPriorityActive||!!radialActorId} onInspectActor={id=>{appCbRef.current.unlockAudio();appCbRef.current.fx('tap',id);appCbRef.current.setRadialActorId(id);}}/>
   <StageTurnMontageOverlay beats={montageBeats} anchors={anchors} still={still}/>
   {!blockingModalOpen&&!arranging&&p.scene==='workshop'&&stageMeta.synergies.length>0&&(
    <div class="ui3-synergy-layer" aria-label={tr('工位与机柜空间协同','Spatial floor synergies')}>
     {stageMeta.synergies.map(syn=>(
      <span
       key={syn.id}
       class={`ui3-synergy-badge is-${syn.kind}${syn.active?' is-active':''}`}
       style={{left:`${syn.x}px`,top:`${syn.y}px`}}
       data-tip={buildTipText({
        title:english?syn.titleEn:syn.titleZh,
        tag:english?syn.labelEn:syn.labelZh,
        lines:[english?syn.detailEn:syn.detailZh]
       })}
      >
       {english?syn.labelEn:syn.labelZh}
      </span>
     ))}
    </div>
   )}
   {!blockingModalOpen&&!arranging&&!radialActorId&&stageMeta.hoveredActor&&(()=>{
    const ha=view.actors.find(a=>a.id===stageMeta.hoveredActor!.id);
    if(!ha)return null;
    const cap=capacityByActor[ha.id];
    const activeJob=view.jobs.find(j=>['working','accepted','hotspot','pre-review'].includes(j.status)&&j.team.some(m=>m.character===ha.id));
    return (
     <div
      class="ui4-stage-actor-card"
      style={{left:`${stageMeta.hoveredActor.x}px`,top:`${Math.max(58,stageMeta.hoveredActor.y-14)}px`}}
      aria-hidden="true"
     >
      <b>{names[ha.id]??ha.id}</b>
      <span>✦{ha.energy} · ♥{ha.mood} · ◈{ha.load}/{cap?.context??'—'}</span>
      {activeJob&&<small>{english?activeJob.titleEn:activeJob.title}</small>}
     </div>
    );
   })()}
   {urgentStageEnvelopeJob&&!tacticalOpen&&(
    <button
     type="button"
     class="ui3-diegetic-envelope"
     style={stageMeta.board?.visible?{left:`${stageMeta.board.x}px`,top:`${stageMeta.board.y}px`}:undefined}
     aria-label={`${tr('待处理委托','Pending commission')}: ${english?urgentStageEnvelopeJob.titleEn:urgentStageEnvelopeJob.title}`}
     data-tip={buildTipText({
      title:english?urgentStageEnvelopeJob.titleEn:urgentStageEnvelopeJob.title,
      tag:urgentStageEnvelopeJob.status==='review'?tr('待盖章验收','Ready to deliver'):urgentStageEnvelopeJob.status==='pre-review'?tr('待封版排雷','Pre-seal scan'):tr('待选热点方案','Hotspot choice'),
      note:tr('点击直接拉开右侧战术抽屉拍板','Click to open tactical drawer right over the live workshop')
     })}
     onClick={()=>appCbRef.current.setJobId(urgentStageEnvelopeJob.id)}
    >
     <GameGlyph name="envelope" size={24}/>
    </button>
   )}
   {hud==='view'&&<nav class="office-camera" aria-label={tr('场景视角','Scene camera')}><div class="camera-zones">{(Object.keys(zoneNames) as CameraZone[]).map(id=><button type="button" key={id} aria-pressed={!sceneFocus&&cameraZone===id&&Math.abs(cameraPan.x)<1&&Math.abs(cameraPan.y)<1} onClick={()=>{appCbRef.current.cameraDispatch({type:'zone',zone:id});}}>{zoneNames[id][english?1:0]}</button>)}</div><div class="camera-zoom-row" role="group" aria-label={tr('镜头缩放','Camera zoom')}><button type="button" aria-label={tr('缩小','Zoom out')} disabled={!sceneFocus&&cameraZoom<=1} onClick={()=>appCbRef.current.stepZoom(-.1)}>−</button><output aria-label={tr('当前缩放','Current zoom')}>{Math.round((sceneFocus?1.6*cameraZoom:cameraZoom)*100)}%</output><button type="button" aria-label={tr('放大','Zoom in')} disabled={cameraZoom>=1.5} onClick={()=>appCbRef.current.stepZoom(.1)}>+</button><button type="button" disabled={!cameraMoved} onClick={()=>appCbRef.current.resetCamera()}>{tr('恢复全景','Reset view')}</button></div><small class="camera-hint">{tr('单指拖动平移 · 双指或滚轮缩放','Drag to pan · Pinch or wheel to zoom')}</small></nav>}
  </div>
 ),[view.absoluteSlot,blockingModalOpen,tacticalOpen,hoveredSquadActor,alwaysShowNameplates,arranging,editorFocus,sceneFocus,cameraZone,cameraZoom,cameraPan,capacityByActor,sceneView,english,chatterBubble,banterPhase,anchors,stageMeta,urgentPriorityActive,radialActorId,montageBeats,urgentStageEnvelopeJob,hud,locked,cameraMoved,livingView.teaReady]);

 const sceneLeftStack=useMemo(()=>(
  <div class="scene-left-stack">
   <div class="scene-tools" hidden={!!(arranging||(hud&&hud!=='view'))}>
    {cameraMoved&&<button type="button" class="reset-view" onClick={()=>appCbRef.current.resetCamera()}>{tr('返回全景','Reset view')}</button>}
    <button type="button" ref={locationsTrigger} aria-expanded={locationsOpen} onClick={()=>{appCbRef.current.setLocationsOpen(!locationsOpen);appCbRef.current.setHud(null);appCbRef.current.updatePanel(null);}}>{tr('伙伴位置','Locations')} · {offscreen.length+view.actors.filter(a=>a.location!==p.scene).length} {tr('画外','out of view')}</button>
   </div>
   {!arranging&&locationsOpen&&(
    <section class="scene-presence" aria-label={tr('伙伴位置','Teammate locations')}>
     <header><b>{tr('伙伴位置','Teammate locations')}</b><button type="button" aria-label={tr('关闭位置列表','Close locations')} onClick={()=>appCbRef.current.closeLocations('close')}><Icon name="close"/></button></header>
     {view.actors.map(a=><div key={a.id}><span><b>{names[a.id]}</b><small>{a.location!==p.scene?scene(a.location):offscreen.includes(a.id)?tr('同场景 · 画外','Here · out of view'):tr('同场景 · 画内','Here · in view')}</small></span><button type="button" onClick={()=>{const focus=actorFocus(view,a.id);if(focus)locate(focus);else{appCbRef.current.setLocationsOpen(false);appCbRef.current.openDirectActor(a.id);}}}>{actorFocus(view,a.id)?tr('定位','Locate'):tr('查看伙伴','View teammate')}</button></div>)}
    </section>
   )}
   <CommissionHudTracker view={view} id={tracked} english={english} open={id=>appCbRef.current.setJobId(id)} track={id=>appCbRef.current.setTrackedJobId(id)} locate={tracked&&jobFocus(view,tracked)?()=>locate(jobFocus(view,tracked)):undefined}/>
   <Onboarding hidden={!!(arranging||locationsOpen||tacticalOpen||radialActorId)} surface="scene" isolated={!!game.lab} view={view} experience={experienceView} lineageId={game.lineageId} uiStore={uiStore} english={english} openJob={id=>appCbRef.current.setJobId(id)} openPanel={id=>{appCbRef.current.setPanel(id);if(id==='jobs')appCbRef.current.setJobFilter('posted');}} openFinance={()=>{appCbRef.current.setStudioTab('finance');appCbRef.current.setPanel('studio');}}/>
  </div>
 ),[arranging,hud,cameraMoved,locationsOpen,offscreen,view,p.scene,english,tracked,tacticalOpen,radialActorId,experienceView,game.lineageId,game.lab,uiStore]);

 const scheduleRisk=useMemo(()=>game.session.weekConflict(),[game.session,view]);
 const activeSla=p.researchedVersions&&p.incidents.filter(i=>!i.resolved&&i.at<=view.absoluteSlot+(p.software.includes('monitor')?1:0)).sort((a,b)=>a.deadline-b.deadline)[0];
 const priorityFeedbackLayer=useMemo(()=>(
  <div class="priority-feedback">
   {showSaveBanner&&(
    <SaveAlertBanner
     status={game.saveStatus}
     english={english}
     busy={busy}
     onExport={()=>void appCbRef.current.game.exportFile()}
     onOpenSaves={()=>appCbRef.current.openSavesModal()}
     onRetry={()=>{setDismissedSaveKey(null);void appCbRef.current.game.retrySave();}}
     onDismiss={()=>setDismissedSaveKey(saveIncidentKey)}
    />
   )}
   {view.arena?.info.open&&!!view.arena.cups.length&&!view.pending&&!view.bankrupt&&(!p.finale?.ending||p.finale.endless)&&<button type="button" data-arena-chip class="m7-monday arena-chip"
    onClick={()=>{setHud(null);setRadialActorId(null);setArenaOpen(true);}}>
    <Icon name="decor"/>{halftime?tr('中场休息 · 选锦囊','Halftime · Pick a tactic'):
     view.arena.info.played?tr('擂台 · 回看录像','Arena · Replay'):tr('喵喵擂台 · 今晚开赛','Meow Arena · Tonight')}
   </button>}
   {p.studio&&!activeSla&&!showSaveBanner&&view.liquidCash>=0&&(scheduleRisk||view.absoluteSlot%28===0&&view.absoluteSlot>0)&&<button type="button" class="m7-monday" data-risk={!!scheduleRisk} onClick={()=>{appCbRef.current.setStudioTab('tech');appCbRef.current.setPanel('studio');}}>
    <Icon name={scheduleRisk?'warning':'decor'}/>{scheduleRisk?tr('周计划 · ','This week · ')+(english?scheduleRisk.titleEn:scheduleRisk.title)+(scheduleRisk.late===null?tr(' · 排期不足',' · overbooked'):` · ${tr('预计晚 ','late by ')}${formatSlotDuration(scheduleRisk.late,english)}`):tr('周一 · 沿用上周计划','Monday · Keeping last week’s plan')}
   </button>}
   {activeSla&&<button type="button" class="crisis-chip" onClick={()=>{appCbRef.current.setStudioTab('overview');appCbRef.current.setPanel('studio');}}>
    <Icon name="warning"/> {activeSla.severity==='high-severity'?tr('高危隐患','Critical risk'):tr('线上告警','Live alert')} · {tr('响应截止 · ','Respond by · ')}{formatCalendarSlot(activeSla.deadline,english,view.absoluteSlot,{compact:true})}
   </button>}
   {view.liquidCash<0&&<button type="button" class="crisis-chip" onClick={()=>{appCbRef.current.setStudioTab('finance');appCbRef.current.setPanel('studio');}}><Icon name="warning"/> {tr('现金流预警 · 净偿付资金','Cash-flow warning · Net solvency')} ¥{view.liquidCash.toFixed(0)} · {view.crises}/3</button>}
   {(update||reloadReady)&&<button type="button" class="update-chip" onClick={()=>appCbRef.current.openSavesModal()}>{tr('新版本可用 · 先保存进度','Update available · Save progress first')}</button>}
  </div>
 ),[showSaveBanner,saveIncidentKey,game.saveStatus,english,busy,view.liquidCash,view.crises,update,reloadReady,activeSla,scheduleRisk,p.studio,view.absoluteSlot,view.arena,view.pending,view.bankrupt,p.finale]);

 const messengerLayer=useMemo(()=>chatOpen?(
  secondary?(
   <secondary.MessengerDrawer
    open={chatOpen}
    close={()=>setChatOpen(false)}
    leadNote={cityView?.lead?{lead:cityView.lead,locked:locked||!!nextPeriod.blocked,respond:async choice=>{
     const lead=cityView.lead!,latest=game.session.getCityView();
     if(!latest||latest.lineageId!==cityView.lineageId||latest.revision!==cityView.revision)return false;
     if(!lead.kept){
      const ok=await send({type:'city',action:'respond-lead',leadId:lead.leadId,expectedVersion:lead.leadVersion,choice});
      game.dismissFeedback();
      if(!ok)return false;
     }
     if(choice==='inspect'&&game.session.lineageId===cityView.lineageId){
      openMetro();metroTrigger.current=chatTrigger.current;
      setMetroTarget({id:lead.tenderId,lineageId:cityView.lineageId});
     }
     return true;
    }}:undefined}
    view={view}
    threads={livingView.threads}
    readIds={readThreadIds}
    onMarkRead={tid=>{const next=appCbRef.current.markThreadRead(uiStore,game.lineageId,tid);setReadThreadIds(new Set(next));}}
    english={english}
    still={still}
    locked={locked}
    previewActivity={previewAct}
    onReply={(tid,idx)=>{void appCbRef.current.handleReplyChat(tid,idx);}}
    returnFocus={()=>chatTrigger.current}
   />
  ):(
   <Dialog english={english} system className="messenger-fallback-dialog" returnFocus={()=>chatTrigger.current} title={tr('工坊群聊','Studio chat')} close={()=>setChatOpen(false)}>
    <SecondaryFallbackSurface status={secondaryState.status} english={english} onRetry={retrySecondary} onCancel={()=>setChatOpen(false)}/>
   </Dialog>
  )
 ):null,[chatOpen,secondary,secondaryState.status,livingView.threads,readThreadIds,english,still,locked,uiStore,game.lineageId,cityView,nextPeriod.blocked]);

 const switchConfirmLayer=useMemo(()=>(
  <SwitchConfirmDialog
   request={game.pendingSwitch}
   english={english}
   busy={busy}
   exportedInModal={game.exportedInSwitchModal}
   onExport={()=>void appCbRef.current.game.exportFromSwitchModal()}
   onConfirm={()=>void appCbRef.current.game.confirmPendingSwitch()}
   onCancel={game.cancelPendingSwitch}
  />
 ),[game.pendingSwitch,english,busy,game.exportedInSwitchModal,game.cancelPendingSwitch]);

 const sendCommissionCommand=async(cmd:Command)=>{
  setActiveBark(null);
  const beforeCash=game.session.view.cash;
  const ok=await send(cmd);
  if(ok&&(cmd.type==='assign'||cmd.type==='reject')){
   setDraftTeams(prev=>{if(!(cmd.job in prev))return prev;const next={...prev};delete next[cmd.job];return next;});
  }
  if(ok&&cmd.type==='assign'){
   writeLastTeamDraft(uiStore,game.lineageId,cmd.team);
   setLastTeam(cmd.team);
   const assignedJob=game.session.view.jobs.find(j=>j.id===cmd.job)??view.jobs.find(j=>j.id===cmd.job);
   if(assignedJob){
    const nextMap=writeLastTeamByCategory(uiStore,game.lineageId,resolveJobCrewCategoryKey(assignedJob),cmd.team);
    setLastTeamByCategory(nextMap);
   }
  }
  if(ok&&secondary&&(cmd.type==='deliver'||cmd.type==='rework')&&!game.session.view.pending&&!game.session.view.bankrupt){
   const afterView=game.session.view;
   const payload=secondary.buildDeliveryFeedbackPayload(beforeCash,afterView,game.session.getExperienceView(),getLivingCatalog(afterView),getLivingView(afterView),cmd.job,cmd.type);
   if(payload)setDeliveryFeedback(payload);
  }
  return ok;
 };

 const dialogOpen=!!(arenaOpen||metro||stageHubOpen||mapOpen||saves||settings||chatOpen||(arranging&&!secondary)||view.pending||view.bankrupt||ritual||deliveryFeedback||game.pendingSwitch||cinematicScopeOpen||jukeboxOpen||titleOpen||movingCutscene);
 return (
  <div class="studio-app" data-outfits-ready={offline.prepared} onKeyDown={e=>{if(e.key==='Escape'&&!blockingModalOpen&&!tacticalOpen){if(radialActorId){setRadialActorId(null);e.preventDefault();e.stopPropagation();}else if(locationsOpen){closeLocations('escape');e.preventDefault();e.stopPropagation();}else if(hud){setHud(null);e.stopPropagation();}}}} data-panel={panel??'closed'} data-tactical={tacticalOpen?'open':'closed'} data-modal={dialogOpen?'open':'closed'} data-view-open={hud==='view'} data-overlay={hud??'closed'} data-mode={arranging&&!!secondary?'layout':'office'}>
   <SmartTooltipHost inspectMode={inspectTips&&tacticalOpen&&!blockingModalOpen}/>
   {game.lab&&<div class="office-lab-badge">LAB · {game.lab} · isolated memory saves</div>}
   {sceneStageLayer}

   {sceneLeftStack}

   <RadialActorRing
    actorId={!blockingModalOpen&&!arranging?radialActorId:null}
    view={view}
    english={english}
    locked={locked}
    anchors={anchors}
    livingCatalog={livingCatalog}
    livingView={livingView}
    previewActivity={previewAct}
    onChat={id=>{void handleQuickChat(id);}}
    onMeal={id=>{void handleQuickMeal(id);}}
    onGift={(id,gift)=>{void handleSendGift(id,gift);}}
    onOpenStage={openDirectActor}
    onClose={()=>setRadialActorId(null)}
   />

   <HudBar
    view={view}
    english={english}
    dark={dark}
    still={still}
    locked={locked||cinematicScopeOpen}
    hud={hud}
    panel={panel}
    dockHidden={!!(dialogOpen||hud||arranging)}
    placeLabel={p.scene==='workshop'?chapterPlaces[p.chapter]![english?1:0]:scene(p.scene)}
    chapterTitle={chapterTitles[p.chapter]??''}
    advance={cinematicScopeOpen?{...advanceInfo,disabled:true}:advanceInfo}
    deltas={deltas}
    unreadThreads={unreadThreads+Number(!!cityView?.lead&&!cityView.lead.kept)}
    teaReady={livingView.teaReady}
    cityAttention={cityAttention}
    polaroidCount={polaroidAlbum.length}
    jukeboxPlaying={peekPlayingBgmTrack()!==null}
    audioPrefs={audioPrefs}
    saveStatus={game.saveStatus}
    onDismissDelta={id=>setDeltas(list=>list.filter(d=>d.id!==id))}
    onOpenHud={openHud}
    onOpenMap={()=>openMapModal()}
    onOpenChat={()=>{unlockAudio();setRadialActorId(null);setActiveBark(null);setHud(null);updatePanel(null);setChatOpen(true);fx('flip');}}
    onTeaBreak={()=>{void handleTeaBreak();}}
    onOpenStudioFinance={()=>{setRadialActorId(null);setActiveBark(null);setStudioTab('finance');setPanel('studio');}}
    onOpenAlbum={()=>{setRadialActorId(null);setActiveBark(null);setJournalTab('album');setPanel('journal');}}
    onOpenJukebox={()=>{
     unlockAudio();
     jukeboxTrigger.current=captureReturnTrigger(moreTrigger.current);
     setRadialActorId(null);
     setActiveBark(null);
     setHud(null);
     setJukeboxOpen(true);
    }}
    onOpenTitleScreen={()=>{
     setRadialActorId(null);
     setActiveBark(null);
     setHud(null);
     setTitleOpen(true);
    }}
    onOpenPanel={id=>{setRadialActorId(null);setActiveBark(null);setChatOpen(false);setPanel(panel===id?null:id);setTimeout(()=>{unlockAudio();fx('flip');},0);}}
    onWarmDock={()=>{if(!portraitsWarm)setPortraitsWarm(true);}}
    onOpenOffice={()=>openOffice()}
    onOpenSaves={()=>openSavesModal()}
    onOpenSettings={()=>{setRadialActorId(null);setActiveBark(null);setHud(null);setSettings(true);}}
    onToggleLocale={toggleLocale}
    onToggleTheme={toggleTheme}
    onToggleSfx={toggleSfx}
    onToggleAmbience={toggleAmbience}
    onAdvance={()=>{
     unlockAudio();
     setRadialActorId(null);
     setInspectTips(false);
     if(panel&&panel!=='jobs')updatePanel(null);
     void send({type:'advance'});
    }}
    onOpenJob={setJobId}
    moreTrigger={moreTrigger}
    boardTrigger={boardTrigger}
    chatTrigger={chatTrigger}
    jobsTrigger={jobsTrigger}
   />

   <PeriodBeatBanner text={periodBeat} hidden={blockingModalOpen||arranging||urgentPriorityActive}/>
   <BarkOverlay bark={stageHubOpen?null:activeBark} view={view} english={english} onClose={dismissBark}/>

   {hud==='board'&&(
    <aside class="priority-rail" aria-label={tr('工作看板','Work board')} onKeyDown={e=>{if(e.key==='Escape')setHud(null);}}>
     <header class="drawer-head"><h2>{tr('工作看板','Work board')}</h2><button type="button" aria-label={tr('关闭面板','Close panel')} onClick={()=>setHud(null)}><Icon name="close"/></button></header>
     <div class="drawer-content">
      <details class="work-board" open>
       <summary>{tr('工作看板','Work board')} · {view.jobs.filter(j=>['pre-review','hotspot','accepted','working','waiting','review'].includes(j.status)).length} {tr('进行中','active')}</summary>
       <p>{tr('空闲伙伴','Available')}: {view.actors.filter(a=>!a.busy&&a.location!=='expedition').map(a=>names[a.id]).join(' · ')||'—'}</p>
       {view.jobs.filter(j=>['pre-review','hotspot','accepted','working','waiting','review'].includes(j.status)).sort((a,b)=>Number(b.status==='review')-Number(a.status==='review')||a.deadline-b.deadline).map(j=><button type="button" key={j.id} onClick={()=>setJobId(j.id)}><b>{english?j.titleEn:j.title}</b><small>{tr(({accepted:'待派遣',working:'执行中',waiting:'等下一期',review:'待验收','pre-review':'待封版',hotspot:'待选热点方案'} as Record<string,string>)[j.status]!,j.status)} · {j.progress}/{j.work} WP</small></button>)}
      </details>
      <Onboarding surface="drawer" isolated={!!game.lab} view={view} experience={experienceView} lineageId={game.lineageId} uiStore={uiStore} english={english} openJob={setJobId} openPanel={id=>{setPanel(id);if(id==='jobs')setJobFilter('posted');}} openFinance={()=>{setHud(null);setStudioTab('finance');setPanel('studio');}}/>
     </div>
    </aside>
   )}

   {priorityFeedbackLayer}
   {feedbackChannel==='global'&&!hideGenericDone&&<div class="status-toast">{notice}</div>}

   {/* UI 3.1 60:40 Non-Blocking Side Tactical Drawer (`panel === 'jobs'`) */}
   <TacticalDrawer
    open={tacticalOpen}
    title={job?(english?job.titleEn:job.title):tr('战术调度板','Tactical Desk')}
    badge={job?`${job.progress}/${job.work} WP`:tr(`${view.jobs.filter(j=>['pre-review','hotspot','accepted','working','review'].includes(j.status)).length} 在途`,`${view.jobs.filter(j=>['pre-review','hotspot','accepted','working','review'].includes(j.status)).length} live`)}
    english={english}
    inspectTips={inspectTips}
    onToggleInspectTips={()=>setInspectTips(v=>!v)}
    onOpenOffice={view.office&&p.scene==='workshop'&&!locked?()=>openOffice(jobId?{panel:'jobs',jobId}:undefined):undefined}
    backAction={jobInDetail?{label:tr('返回委托列表','Back to list'),onClick:()=>selectCommission(null)}:null}
    notice={tacticalNotice}
    close={closeHub}
    returnFocus={commissionReturnFocus}
   >
    {secondary?(
     <secondary.CommissionLog
      openCity={cityActive?openMetro:undefined}
      cityContracts={cityView?.contracts}
      selected={jobId}
      select={selectCommission}
      clearLocal={()=>{if(jobId)game.dismissLocalFeedback({surface:'job',id:jobId});}}
      initialGroup={jobFilter}
      tracked={tracked}
      pinned={tracking.pinned}
      track={setTrackedJobId}
      locateJob={id=>jobFocus(view,id)?()=>locate(jobFocus(view,id)):undefined}
      drafts={draftTeams}
      lastTeam={lastTeam}
      lastTeamByCategory={lastTeamByCategory}
      onSaveDraft={(id,draft)=>setDraftTeams(prev=>({...prev,[id]:draft}))}
      onJumpToOffice={draft=>{if(jobId){setDraftTeams(prev=>({...prev,[jobId]:draft}));openOffice({panel:'jobs',jobId});}}}
      onJumpToFinance={draft=>{if(jobId){setDraftTeams(prev=>({...prev,[jobId]:draft}));setReturnTo({panel:'jobs',jobId});setStudioTab('finance');updatePanel('studio');}}}
      onJumpToActor={(aid,draft)=>{if(jobId){setDraftTeams(prev=>({...prev,[jobId]:draft}));setReturnTo({panel:'jobs',jobId});setActorEntry('direct');setPreferredProfileTab('vitals');setActorId(aid);updatePanel('actors');}}}
      onOpenMap={()=>openMapModal(moreTrigger.current)}
      onDetailStateChange={setJobInDetail}
      onHoverActor={setHoveredSquadActor}
      view={view}
      english={english}
      locked={locked}
      send={sendCommissionCommand}
      previewAssignment={(id,members,route)=>game.session.previewAssignment(id,members,route)}
      explainTeamDuos={(id,draft)=>game.session.explainTeamDuos(id,draft)}
      requestSuggestions={stableRequestSuggestions}
      onCinematicScopeChange={setCinematicScopeOpen}
      experienceView={experienceView}
      close={closeHub}
      closePanel={closeHub}
      messages={resolvedMessages}
      notice={null}
      livingView={livingView}
      livingCatalog={livingCatalog}
      onWorkBark={aid=>{fx('tap',aid);}}
      previewActivity={previewAct}
     />
    ):(
     <SecondaryFallbackSurface status={secondaryState.status} english={english} onRetry={retrySecondary} onCancel={closeHub} cancelLabel={tr('收起抽屉','Close drawer')}/>
    )}
   </TacticalDrawer>

   {/* Full-Stage Management Hub (`actors`, `studio`, `journal`) */}
   {!view.pending&&!view.bankrupt&&(
    <StageHubShell
     open={stageHubOpen}
     hub={activeHub}
     switchHub={next=>{setActiveBark(null);if(next==='studio'&&returnTo?.panel!=='jobs')setReturnTo(null);setPanel(next);}}
     title={hubTitle}
     tabs={hubTabs}
     backAction={hubBack}
     notice={hubNotice}
     view={view}
     cityAttention={cityAttention}
     advance={advanceInfo}
     onAdvance={()=>{setInspectTips(false);updatePanel(null);void send({type:'advance'});}}
     onOpenReview={id=>setJobId(id)}
     english={english}
     close={closeHub}
     returnFocus={()=>managementTrigger.current}
     overlay={stageHubOpen&&activeBark?<BarkOverlay bark={activeBark} view={view} english={english} inModal onClose={dismissBark}/>:null}
     onCancel={()=>{
      if(activeHub==='actors'&&actorId&&actorEntry==='gallery'){closeActor();return true;}
      return false;
     }}
    >
     {activeHub==='actors'&&actorId?(
      secondary?<secondary.PartnerProfile
       key="stage-profile"
       characterId={actorId}
       locate={actor&&actorFocus(view,actor.id)?()=>locate(actorFocus(view,actor.id)):undefined}
       actor={actor}
       view={view}
       english={english}
       locked={locked}
       send={async cmd=>{
        if(cmd.type!=='campaign'||!['chat','gift','meal','study','tea','duo'].includes(cmd.action))setActiveBark(null);
        const ok=await send(cmd,{surface:'actor',id:actorId});
        if(ok&&cmd.type==='campaign'&&cmd.action==='meal'){
         const mRel=p.relations[cmd.id];
         recordMealPolaroid(
          cmd.id,
          pickSocialBark(livingCatalog,cmd.id,'meal',mRel?.affinity??0,false),
          pickSocialBark(livingCatalog,cmd.id,'meal',mRel?.affinity??0,true)
         );
        }
        return ok;
       }}
       close={closeActor}
       closePanel={closeHub}
       openJob={setJobId}
       openMap={()=>openMapModal(moreTrigger.current)}
       selectCharacter={id=>setActorId(id)}
       preferredTab={preferredProfileTab}
       setPreferredTab={setPreferredProfileTab}
       entryMode={actorEntry}
       onOpenGallery={()=>{setActorEntry('gallery');closeActor();}}
       notice={null}
       livingView={livingView}
       livingCatalog={livingCatalog}
       onTriggerBark={triggerBark}
       onSendGift={(targetId,gift,okCb)=>{void handleSendGift(targetId,gift,okCb);}}
       onUnlockDuo={duo=>{void handleUnlockDuo(duo);}}
       onPlaySignature={playActorSignature}
       previewActivity={previewAct}
       capacity={capacityByActor[actorId]}
       experienceView={experienceView}
       suppressVignettes={urgentPriorityActive}
      />:<SecondaryFallbackSurface status={secondaryState.status} english={english} onRetry={retrySecondary} onCancel={closeActor} cancelLabel={tr('返回伙伴列表','Back to teammates')}/>
     ):activeHub==='actors'?(
      actorsGallery
     ):activeHub==='studio'?(
      secondary?<secondary.StudioHub
       view={view}
       english={english}
       locked={locked}
       tab={studioTab}
       setTab={setStudioTab}
       send={cmd=>{setActiveBark(null);return send(cmd);}}
       onOpenOffice={()=>openOffice(returnTo?.panel==='jobs'?returnTo:undefined)}
       onSwitchHub={next=>setPanel(next)}
       onOpenMap={()=>openMapModal(moreTrigger.current)}
       returnBanner={returnTo?.panel==='jobs'?{label:tr('正处理派遣算力/设施缺口','Resolving assignment requirement'),onReturn:()=>{const targetJob=returnTo.jobId;setReturnTo(null);setJobId(targetJob);}}:null}
       hideTabs
       teaReady={livingView.teaReady}
       onTeaBreak={()=>{void handleTeaBreak();}}
       previewActivity={previewAct}
       finance={financeExplanation??game.session.explainFinance()}
      />:<SecondaryFallbackSurface status={secondaryState.status} english={english} onRetry={retrySecondary} onCancel={closeHub} cancelLabel={tr('关闭面板','Close panel')}/>
     ):(
      secondary?<secondary.JournalHub
       cityActive={cityActive}
       view={view}
       english={english}
       locked={locked}
       tab={journalTab}
       setTab={setJournalTab}
       openArena={()=>{closeHub();setArenaOpen(true);}}
       openActor={openDirectActor}
       send={cmd=>cmd.type==='career'?game.requestRestart(()=>{clearTransientState();setJournalTab('chronicle');closeHub();},cmd):
        cmd.type==='campaign'&&cmd.action==='bid'&&hasActiveCity()?Promise.resolve(false):send(cmd)}
       hideTabs
       previewActivity={previewAct}
       finance={financeExplanation??game.session.explainFinance()}
       experienceView={experienceView}
       suppressVignettes={urgentPriorityActive}
       seenCutscenes={seenCutscenes}
       polaroids={polaroidAlbum}
       onReplayManga={script=>{
        setActiveManga(script);
       }}
       onReplayCutIn={kind=>setActiveCutIn(buildStandardCutIn(kind,view))}
      />:<SecondaryFallbackSurface status={secondaryState.status} english={english} onRetry={retrySecondary} onCancel={closeHub} cancelLabel={tr('关闭面板','Close panel')}/>
     )}
    </StageHubShell>
   )}

   {arenaOpen&&!saves&&!game.pendingSwitch&&view.arena&&(secondary?
    <secondary.ArenaHub view={view} key={game.lineageId} english={english} still={still} busy={busy}
     send={send} durable={game.saveStatus.kind==='saved'&&!game.held} message={game.lastError()?message:''} close={()=>setArenaOpen(false)}
     save={()=>{setArenaOpen(false);openSavesModal();}}/>:
    <Dialog system english={english} title={tr('喵喵算法擂台','Meow Arena')} close={()=>setArenaOpen(false)}>
     <SecondaryFallbackSurface status={secondaryState.status} english={english} onRetry={retrySecondary} onCancel={()=>setArenaOpen(false)}/>
    </Dialog>)}
   {metro&&cityView&&(secondary?<secondary.CityDesk initialTenderId={metroTarget?.lineageId===game.lineageId?metroTarget.id:null} key={game.lineageId} api={game.session} city={cityView} view={view} english={english} busy={locked} next={nextPeriod}
    send={async cmd=>{const ok=await send(cmd);if(cmd.type==='city')game.dismissFeedback();return ok;}}
    lastError={game.lastError}
    campus={()=>{mapTrigger.current=metroTrigger.current;setMetro(false);setMapOpen(true);}} close={()=>setMetro(false)} assign={id=>{setMetro(false);setJobFilter('active');setJobId(id);commissionTrigger.current=metroTrigger.current;}}
    toggleLanguage={toggleLocale} returnFocus={()=>metroTrigger.current??moreTrigger.current}
    warning={showSaveBanner?'save':undefined} openSaves={()=>openSavesModal()} onStamp={()=>fx('stamp')}
    onContractSigned={handleContractSignedPolaroid}/>:
    <Dialog system english={english} title={tr('算力城','Silicon Metro')} close={()=>setMetro(false)} returnFocus={()=>metroTrigger.current??moreTrigger.current}>
     <SecondaryFallbackSurface status={secondaryState.status} english={english} onRetry={retrySecondary} onCancel={()=>setMetro(false)}/>
    </Dialog>)}
   {mapOpen&&<Dialog english={english} system className="map-dialog" returnFocus={()=>mapTrigger.current??moreTrigger.current} title={tr('去哪里坐坐？','Where shall we go?')} close={()=>setMapOpen(false)}>
    {cityActive&&<CampusSwitch english={english} open={openMetro}/>}
    {secondary?(
     <>
      <p>{tr('切换场景不推进时段。伙伴按自己的日程活动。','Changing scenes does not advance time. Teammates follow their own schedules.')}</p>
      {locked&&<p class="system-caption">{busy?tr('正在处理操作，请稍候再切换场景。','An operation is in progress. Please wait before travelling.'):tr('请先处理当前事件或经营状态，再切换场景。','Resolve the current event or studio state before travelling.')}</p>}
      {(()=>{
       const townMapSrc=resolveTownMapBackdropArt();
       const night=view.absoluteSlot%4>=2;
       return townMapSrc?(
        <div class="ui2-town-map-stage">
         <img class="ui2-town-map-bg" src={townMapSrc} alt="" decoding="async"/>
         <div class="ui2-town-map-pins">
          {cityActive&&<MetroSign english={english} open={openMetro}/>}
          {(Object.keys(sceneText) as (keyof typeof sceneText)[]).map(id=>{
           const pin=TOWN_MAP_PINS[id];
           const hint=id==='workshop'?(night?tr('加班筹备 · 委托进度','Overtime · Jobs'):tr('接单 · 派遣 · 布置','Jobs · Layout')):id==='canteen'?(night?tr('夜间聚餐 · 聊天','Evening meal · Chat'):tr('吃饭 ¥30 · 聊天','Meals ¥30 · Chat')):(night?tr('晚间共学 +2RP · 微调','Study +2RP · Train'):tr('学习 +2RP · 微调','Study +2RP · Train'));
           const present=view.actors.filter(a=>a.location===id&&(id===p.scene||p.software.includes('messenger')));
           return (
            <button
             key={id}
             type="button"
             class="ui2-map-pin"
             data-scene={id}
             disabled={locked}
             aria-pressed={p.scene===id}
             style={{left:`${(pin.x*100).toFixed(2)}%`,top:`${(pin.y*100).toFixed(2)}%`}}
             onClick={()=>{life('visit',id);setMapOpen(false);}}
            >
             <span class="ui2-map-pin-head">
              <Icon name={id==='workshop'?'briefcase':id==='canteen'?'sun':'book'}/>
              <b>{scene(id)}</b>
              {p.scene===id&&<span class="ui2-here-pill">{tr('在此','Here')}</span>}
             </span>
             <small>{hint}</small>
             {present.length>0&&(
              <span class="map-people">{present.map(a=><span key={a.id} title={names[a.id]}><Portrait id={rigId(view,a.id)} variant="map"/></span>)}</span>
             )}
            </button>
           );
          })}
          <button
           type="button"
           class="ui2-map-pin is-expedition"
           data-locked={p.chapter<3?'true':'false'}
           disabled={locked}
           style={{left:`${(TOWN_MAP_PINS.expedition.x*100).toFixed(2)}%`,top:`${(TOWN_MAP_PINS.expedition.y*100).toFixed(2)}%`}}
           onClick={()=>{setMapOpen(false);setJournalTab('expedition');setPanel('journal');}}
          >
           <span class="ui2-map-pin-head">
            <Icon name={p.chapter<3?'lock':'spark'}/>
            <b>{tr('异世界光门','Expedition gate')}</b>
           </span>
           <small>{p.chapter<3?tr('第 3 章开放远征','Unlocks Ch.3'):tr('派遣远征 · 终局画册','Expeditions & endings')}</small>
          </button>
         </div>
        </div>
       ):(
        <div class="world-map">
         <svg class="map-road" viewBox="0 0 600 350" preserveAspectRatio="none" aria-hidden="true"><path d="M100 70 Q300 50 300 175 T500 280" fill="none" stroke="#b08c63" stroke-width="12" stroke-dasharray="12 8"/></svg>
         {(Object.keys(sceneText) as (keyof typeof sceneText)[]).map(id=>{
          const hint=id==='workshop'?(night?tr('加班筹备 · 查看委托进度','Overtime prep · Check jobs'):tr('接单 · 派遣 · 布置','Jobs · Assign · Layout')):id==='canteen'?(night?tr('夜间聚餐 · 休息聊天','Evening meal · Rest & chat'):tr('吃饭 ¥30 · 休息 · 聊天','Meals ¥30 · Rest · Chat')):(night?tr('晚间共学 +2RP · 微调/访友','Evening study +2RP · Train'):tr('学习 +2RP · 微调 · 访友','Study +2RP · Train · Visit'));
          return <button type="button" key={id} disabled={locked} aria-pressed={p.scene===id} onClick={()=>{life('visit',id);setMapOpen(false);}}>
           <img src={sceneArt(id,p.chapter,night)} alt=""/>
           {p.scene===id&&<span class="ui2-here-pill">{tr('当前所在','Current')}</span>}
           <b>{scene(id)}</b>
           <span class="map-people">{view.actors.filter(a=>a.location===id&&(id===p.scene||p.software.includes('messenger'))).map(a=><span key={a.id} title={names[a.id]}><Portrait id={rigId(view,a.id)} variant="map"/></span>)}</span>
           <span class="ui2-map-hint"><Icon name={id==='workshop'?'briefcase':id==='canteen'?'sun':'book'}/><small>{hint}</small></span>
          </button>;
         })}
        </div>
       );
      })()}
     </>
    ):(
     <SecondaryFallbackSurface status={secondaryState.status} english={english} onRetry={retrySecondary} onCancel={()=>setMapOpen(false)}/>
    )}
   </Dialog>}

   {settings&&<Dialog english={english} system className="settings-dialog" returnFocus={()=>moreTrigger.current} title={tr('让这里更合心意','Make yourself at home')} close={()=>setSettings(false)}>
    {secondary?(
     <>
      <p class="system-intro">{tr('调整界面的语言与显示方式。','Choose the language and appearance of your studio.')}</p>
      <div class="settings-list">
       <button type="button" aria-pressed={english} onClick={toggleLocale}><span>{tr('界面语言','Interface language')}</span><b>{english?'English':'中文'}</b></button>
       <button type="button" aria-pressed={dark} onClick={toggleTheme}><span>{tr('深色界面','Dark interface')}</span><b>{dark?tr('开启','On'):tr('关闭','Off')}</b></button>
       <button type="button" aria-pressed={still} onClick={toggleMotion}><span>{tr('减少动态效果','Reduce motion')}</span><b>{still?tr('开启','On'):tr('关闭','Off')}</b></button>
       <button type="button" data-setting="always-show-nameplates" aria-pressed={alwaysShowNameplates} onClick={toggleAlwaysShowNameplates}><span>{tr('常驻显示角色名牌','Always show character nameplates')}</span><b>{alwaysShowNameplates?tr('开启','On'):tr('关闭','Off')}</b></button>
       <button type="button" aria-pressed={audioPrefs.sfx} onClick={toggleSfx}><span>{tr('界面与气泡音效','UI & voice blips')}</span><b>{audioPrefs.sfx?tr('开启','On'):tr('关闭','Off')}</b></button>
       <button type="button" aria-pressed={audioPrefs.ambience} onClick={toggleAmbience}><span>{tr('场景环境底噪','Scene ambience')}</span><b>{audioPrefs.ambience?tr('开启','On'):tr('关闭','Off')}</b></button>
       <button type="button" onClick={()=>{setSettings(false);openSavesModal(moreTrigger.current);}}>{tr('存档与备份','Saves and backups')}</button>
      </div>
      <OfflineButton state={offline} english={english}/>
      <footer class="system-footer"><p>{tr('独立本机存档 · 无真实模型调用','Local independent saves · No real model calls')}</p><a href="./PAPER-DOLL-LICENSE.txt">PaperDoll · MIT</a> · <a href="./art/ai-village/LICENSE.txt" target="_blank" rel="noreferrer">{tr('AI Village Q版角色','AI Village Chibi Art')}</a></footer>
     </>
    ):(
     <SecondaryFallbackSurface status={secondaryState.status} english={english} onRetry={retrySecondary} onCancel={()=>setSettings(false)}/>
    )}
   </Dialog>}

   {messengerLayer}

   {view.pending&&(()=>{
    const pendingActor=view.actors.find(a=>view.pending!.actors.includes(a.id));
    const taggedId=actorIds.find(id=>view.pending!.id.includes(id));
    const evActor=pendingActor??(taggedId?view.actors.find(a=>a.id===taggedId):undefined)??view.actors.find(a=>a.location===p.scene)??view.actors[0];
    const secondActor=view.actors.find(a=>a.id!==evActor?.id&&(view.pending!.actors.includes(a.id)||a.location===p.scene));
    const coverSrc=eventArt(view.pending.id);
    const pendingTitle=english?view.pending.titleEn??view.pending.title:view.pending.title;
    return secondary?(
     <NegotiationTheater
      view={view}
      english={english}
      variant="cinematic"
      eyebrow={tr('突发事件 · 待拍板','STUDIO EVENT · DECISION REQUIRED')}
      title={pendingTitle}
      backdropSrc={coverSrc}
      leftAvatarSrc={null}
      leftEmblem="event-crest"
      leftSpeakerName={tr('突发事件','Studio Event')}
      leftRoleBadge={tr('待拍板','Decision')}
      leftPromptText={evActor?`“${pickEventQuote(livingCatalog,view.pending.id,evActor.id,english)}”`:pendingTitle}
      primaryActorId={evActor?.id??'qwen'}
      partnerActorId={secondActor?.id??null}
      baseMood="flustered"
      baseMoodLabel={tr('等待决策','Awaiting call')}
      options={view.pending.choices.map((c,index)=>{
       const tags=[
        c.cost!==0?`${tr('现金','Cash')} −¥${c.cost}`:null,
        c.multiplier!==1?`${tr('速度','Speed')} ×${c.multiplier}`:null,
        ...(c.effects?.map(e=>effectLabel(e.kind,e.value,english))??[])
       ].filter((x):x is string=>!!x);
       const hasNegativeImpact=Boolean(
        c.cost>0||
        c.multiplier<1||
        c.effects?.some(e=>
         (e.kind==='quality'&&e.value<0)||
         (e.kind==='mood'&&e.value<0)||
         (e.kind==='cashPercent'&&e.value<0)||
         (e.kind==='defects'&&e.value>0)||
         (e.kind==='tokenRate'&&e.value>0)
        )
       );
       return {
        id:String(index),
        dialogue:english?c.labelEn??c.label:c.label,
        mood:hasNegativeImpact?'focused':c.multiplier>1?'happy':'focused',
        moodLabel:c.cost>0?tr('投入排险','Invest'):hasNegativeImpact&&c.multiplier>1?tr('提速折损','Speed tradeoff'):c.multiplier>1?tr('全力提速','Accelerate'):tr('稳妥处置','Steady'),
        badgeText:tags.slice(0,2).join(' · ')||tr('平稳应对','Steady'),
        badgeTone:hasNegativeImpact?'warn':c.multiplier>1?'good':'info',
        disabled:busy,
        tipTitle:english?c.labelEn??c.label:c.label,
        tipLines:tags.length>0?tags:[tr('无直接数值扣减','No direct stat cost')],
        onSelect:()=>void send({type:'choose',index})
       };
      })}
     />
    ):(
     <Dialog english={english} className="pending-choice ui2-event-dialog" system title={pendingTitle} close={()=>{}} dismissible={false}>
      <SecondaryFallbackSurface
       status={secondaryState.status}
       english={english}
       onRetry={retrySecondary}
       mandatoryNote={tr('当前有待决策事件，恢复加载界面模块后即可查看选项并继续推进。','A pending studio event requires your decision. Retry loading the interface module to view choices and continue.')}
       extraAction={{label:tr('导出当前进度','Export current progress'),disabled:busy,onClick:()=>void game.exportFile()}}
      />
     </Dialog>
    );
   })()}

   {view.bankrupt&&!view.pending&&<Dialog english={english} system className="bankrupt-dialog" title={tr('先喘口气，再重新出发。','Take a breath. Start again.')} close={()=>{}} dismissible={false}>
    {secondary?(
     <>
      <p>{tr('工作室资金已低于破产底线。你可以保留部分创始人经验并开启新的一轮经营，或者载入更早期的手动存档调整策略。','Studio funds dropped below the bankruptcy floor. Restart with founder experience or load an earlier manual save.')}</p>
      {view.career&&<secondary.Graduate view={view} english={english} locked={busy} send={cmd=>game.requestRestart(clearTransientState,cmd)}/>}
      <div class="button-row">
       <button type="button" class="primary" disabled={busy} onClick={()=>void game.requestRestart(clearTransientState)}>{tr('继承经验重开','Restart with founder experience')}</button>
       <button type="button" disabled={busy} onClick={()=>openSavesModal()}>{tr('打开存档列表','Open saves')}</button>
      </div>
     </>
    ):(
     <SecondaryFallbackSurface
      status={secondaryState.status}
      english={english}
      onRetry={retrySecondary}
      mandatoryNote={tr('工作室已触发破产保护，恢复加载界面模块后可选择继承经验重开或载入存档。','Studio bankruptcy triggered. Retry loading the interface module to restart with founder XP or load a save.')}
      extraAction={{label:tr('导出当前进度','Export current progress'),disabled:busy,onClick:()=>void game.exportFile()}}
     />
    )}
   </Dialog>}

   {saves&&<Dialog english={english} system className="saves-dialog" returnFocus={()=>savesTrigger.current??moreTrigger.current} title={tr('存档与备份','Saves and backups')} close={()=>{game.cancelMigration();setSaves(false);}} notice={feedbackChannel==='saves'&&!(game.held&&shownMessage==='INCOMPATIBLE_SAVE'&&game.feedback?.target.surface!=='saves')?notice:null}>
    <SaveAlertBanner
     status={game.saveStatus}
     english={english}
     busy={busy}
     onExport={()=>void game.exportFile()}
     onRetry={()=>{setDismissedSaveKey(null);void game.retrySave();}}
    />
    {secondary?(
     <>
      {(update||reloadReady)&&<p class="system-update"><button type="button" onClick={()=>update?activateUpdate(update,navigator.serviceWorker,()=>location.reload()):location.reload()}>{tr('已保存或导出进度，刷新到新版本','Progress saved or exported — refresh to new version')}</button></p>}
      <OfflineButton state={offline} english={english}/>
      {game.hosted&&<button type="button" disabled={busy} onClick={()=>void game.reconcile()}>{tr('只读核对自动档（保留当前进度）','Reconcile autosave without replacing current progress')}</button>}
      {game.held&&<section class="migration-held"><b>{tr('旧自动档','Legacy autosave')}</b>
       <button type="button" disabled={busy} onClick={()=>void game.exportSlot('auto')}>{tr('导出原档','Export original')}</button>
       <button type="button" disabled={busy} onClick={()=>void game.requestFresh(clearTransientState)}>{tr('放弃旧自动档并新开','Start a new game')}</button>
      </section>}
      <p class="system-intro">{secondary.backupPolicyCopy(english,game.hosted).dialogIntro}</p>
      <secondary.SaveSlots records={game.records} busy={busy||!!game.saveStatus.storageUnavailable} english={english} hosted={game.hosted} held={game.held} save={(id,confirmed)=>void game.save(id,confirmed)} load={id=>void game.requestLoad(id,clearTransientState)} verify={game.canMigrate?game.requestMigrateSlot:undefined} download={id=>void game.exportSlot(id)}/>
      <section class="save-transfer" aria-label={tr('文件备份','File backups')}><h3>{tr('文件备份','File backups')}</h3><button type="button" disabled={busy} onClick={()=>void game.exportFile()}>{tr('导出当前进度','Export current progress')}</button><label>{tr('导入文件','Import file')}<input type="file" accept="application/json,.json" disabled={busy||game.held||!!game.saveStatus.storageUnavailable} onChange={e=>{e.currentTarget.closest('dialog')?.focus({preventScroll:true});const file=e.currentTarget.files?.[0];if(file)game.requestImportFile(file,clearTransientState);e.currentTarget.value='';}}/></label><label hidden={!game.canMigrate}>{tr('跨版本继承导入','Migrate legacy file')}<input type="file" accept="application/json,.json" disabled={busy} onChange={e=>{e.currentTarget.closest('dialog')?.focus({preventScroll:true});const file=e.currentTarget.files?.[0];if(file)game.requestMigrateFile(file);e.currentTarget.value='';}}/></label></section>
     </>
    ):(
     <SecondaryFallbackSurface
      status={secondaryState.status}
      english={english}
      onRetry={retrySecondary}
      onCancel={()=>setSaves(false)}
      extraAction={{label:tr('导出当前进度','Export current progress'),disabled:busy,onClick:()=>void game.exportFile()}}
     />
    )}
   </Dialog>}

   {saves&&game.migration&&<LegacyPanel game={game} english={english}/>}
   {game.protection&&<ProtectOriginal protection={game.protection} english={english}/>}
   {switchConfirmLayer}

   {arranging&&view.office&&(secondary?(
    <secondary.OfficeEditor view={view} session={game.session} english={english} send={send} onPreview={(items,camera)=>{setLayoutItems(items);cameraDispatch({type:'preview',focus:camera});}} close={closeOfficeEditor}/>
   ):(
    <Dialog english={english} system className="office-fallback-dialog" returnFocus={()=>officeTrigger.current??moreTrigger.current} title={tr('布置办公室','Arrange office')} close={closeOfficeEditor}>
     <SecondaryFallbackSurface status={secondaryState.status} english={english} onRetry={retrySecondary} onCancel={closeOfficeEditor}/>
    </Dialog>
   ))}

   {deliveryFeedback&&!view.pending&&!view.bankrupt&&(secondary?(
    <secondary.DeliveryFeedbackModal
     payload={deliveryFeedback}
     view={view}
     english={english}
     still={still}
     returnFocus={()=>jobsTrigger.current??moreTrigger.current}
     close={()=>setDeliveryFeedback(null)}
    />
   ):(
    <Dialog english={english} system className="delivery-fallback-dialog" returnFocus={()=>jobsTrigger.current??moreTrigger.current} title={tr('交付结算','Delivery feedback')} close={()=>setDeliveryFeedback(null)}>
     <SecondaryFallbackSurface status={secondaryState.status} english={english} onRetry={retrySecondary} onCancel={()=>setDeliveryFeedback(null)}/>
    </Dialog>
   ))}

   {ritual&&<Dialog english={english} className="ui2-ritual-dialog" title={ritual.badge} close={()=>{if(ritualReady)setRitual(null);}}>
    <div class="ui2-ritual-stage" style={{'--poster-color':ritual.themeColor}} onClick={()=>{if(ritualReady)setRitual(null);}}>
     <img class="ui2-ritual-backdrop" src={ritualBackdropArt} alt="" aria-hidden="true"/>
     <div class="ui2-ritual-beam" aria-hidden="true"/>
     <img class="ui2-ritual-art" src={ritual.img} alt=""/>
     <div class="ui2-ritual-copy">
      <span class="ui2-eyebrow">{ritual.badge}</span>
      {ritual.sWord&&<strong>{ritual.sWord}</strong>}
      <h2>{ritual.title}</h2>
      <p>{ritual.subtitle}</p>
     </div>
     <button type="button" class="ui2-ritual-skip" onClick={e=>{e.stopPropagation();setRitual(null);}}>{tr('继续','Continue')}</button>
    </div>
   </Dialog>}

   {/* UI 3.1 Three-Tier CutsceneDirector (Slash Cut-In / 3-Panel Halftone Manga / Two-Shot Polaroids / Recall Toast) */}
   <CutsceneDirector
    view={view}
    english={english}
    still={still}
    activeCutIn={activeCutIn}
    activeManga={activeManga}
    activePolaroid={activePolaroid}
    miniToast={miniToast}
    onDismissCutIn={()=>setActiveCutIn(null)}
    onDismissManga={()=>setActiveManga(null)}
    onDismissPolaroid={()=>setActivePolaroid(null)}
    onOpenMangaFromToast={script=>{setMiniToast(null);setActiveManga(script);}}
    onDismissToast={()=>setMiniToast(null)}
   />

   {/* UI 5.0 4-Track Vinyl Jukebox, Moving-Day Montage, Title Screen, Drag Dispatch & Bezier Particles */}
   <VinylJukeboxModal
    open={jukeboxOpen}
    view={view}
    english={english}
    still={still}
    metroOpen={metro}
    send={send}
    close={()=>setJukeboxOpen(false)}
    returnFocus={()=>jukeboxTrigger.current??moreTrigger.current}
   />
   {!ritual&&movingCutscene&&(
    <MovingDayCutscene
     fromChapter={movingCutscene.from}
     toChapter={movingCutscene.to}
     chapterTitle={movingCutscene.title}
     english={english}
     still={still}
     onDone={()=>setMovingCutscene(null)}
    />
   )}
   <TitleScreenOverlay
    open={titleOpen}
    view={view}
    english={english}
    dark={dark}
    still={still}
    onContinue={()=>setTitleOpen(false)}
    onOpenSaves={()=>openSavesModal(moreTrigger.current)}
    onNewRun={()=>void game.requestRestart(clearTransientState)}
    onToggleLocale={toggleLocale}
    onToggleTheme={toggleTheme}
   />
   <OfficeDragGhostOverlay view={view} english={english} still={still}/>
   <ParticleFlyawayOverlay still={still}/>
  </div>
 );
}
