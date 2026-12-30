import {rigId} from './art/appearance.js';
import {HandoverPanel,RoutePicker} from './handover-panel.js';
import type {CityContractSummary} from 'oot-platform';
import {useState,useEffect,useRef} from 'preact/hooks';
import type {ComponentChildren} from 'preact';
import type {Command,Member} from 'oot-core';
import type {ActivityPreview,Draft,DuoExplanation,ExperienceView,GameSession,GameView,SuggestResult} from 'oot-platform';
import {showSettlement,waitingText} from './commission-tracking.js';
import {computeCandidateDelta,findLatestJobReceipt,formatDuoEvaluations,formatFactLine,stableDraftKey} from './experience-adapter.js';
import type {SuggestionTimingSample} from './experience-worker-host.js';
import {ExperienceArtSlot} from './experience-art-slot.js';
import {resolveAvatarArt,resolveExpressionAvatarArt} from './art/portrait-resolver.js';
import {resolveClientAvatarArt,resolveCommissionOutcomeSlot} from './art/story-expansion-resolver.js';
import {DeliverySummary} from './decision-panels.js';
import {names} from './presentation.js';
import {skillText} from './ui-labels.js';
import {Icon} from './icons.js';
import {GameGlyph} from './game-glyphs.js';
import type {GameGlyphName} from './game-glyphs.js';
import {OrnamentDivider,QualitySealSvg,formatSealScore} from './ornaments.js';
import {topJobSkillWeights} from './ui2-logic.js';
import {resolveReasonCopy} from './experience-ui-copy.js';
import {filterValidLastTeamMembers, resolveJobCrewCategoryKey} from './experience-ui-state.js';
import {getLivingCatalog,pickWorkBark,resolveClientPersona} from './living-adapter.js';
import type {CharacterBarkSet,LivingContent,LivingView} from './living-adapter.js';
import {SquadSlotsGrid, computeAutoPickSquadDraft} from './squad-slots.js';
import {QualityForecastBar} from './quality-forecast-bar.js';
import {NegotiationTheater} from './negotiation-theater.js';
import {buildTipText,formatCalendarSlot,formatSlotDuration,isDebugUiEnabled} from './tooltip-copy.js';

export type JobFilter='active'|'posted'|'history';
export type DraftTeam=Record<string,{role:'none'|Member['role'];mode:Member['mode']}>;

export function defaultMemberMode(actorModes:readonly Member['mode'][],localOnly?:boolean):Member['mode']{
 if(localOnly&&actorModes.includes('local'))return 'local';
 if(actorModes.includes('cloud'))return 'cloud';
 return actorModes[0]??'local';
}

export function jobMatchesGroup(status:string,filter:JobFilter){return (filter==='active'?['pre-review','hotspot','accepted','working','waiting','review']:filter==='posted'?['posted']:['delivered','breached']).includes(status);}
export function filterJobs<T extends {status:string;title:string;titleEn:string}>(jobs:T[],filter:JobFilter,search:string,english:boolean){return jobs.filter(j=>jobMatchesGroup(j.status,filter)&&(english?j.titleEn:j.title).toLowerCase().includes(search.trim().toLowerCase()));}
export function clarificationWait(job:{status:string;clarifyingUntil:number},slot:number){return job.status==='posted'&&job.clarifyingUntil>slot;}

export type WorkbenchProps={
 cityContracts?:readonly CityContractSummary[]|undefined;
 trackControl?:ComponentChildren;
 onAccepted?:()=>void;
 onRejected?:()=>void;
 locate:(()=>void)|undefined;
 view:GameView;
 job:GameView['jobs'][number];
 english:boolean;
 locked:boolean;
 send:(cmd:Command)=>Promise<boolean>;
 previewAssignment:GameSession['previewAssignment'];
 close:()=>void;
 closePanel:()=>void;
 messages:Record<string,[string,string]>;
 notice:ComponentChildren;
 savedDraft?:DraftTeam|undefined;
 lastTeam?:readonly Member[]|undefined;
 lastTeamByCategory?:Readonly<Record<string,readonly Member[]>>|undefined;
 onSaveDraft?:(jobId:string,draft:DraftTeam)=>void;
 onJumpToOffice?:(draft:DraftTeam)=>void;
 onJumpToFinance?:(draft:DraftTeam)=>void;
 onJumpToActor?:(actorId:string,draft:DraftTeam)=>void;
 onOpenMap?:()=>void;
 livingView?:LivingView|undefined;
 livingCatalog?:LivingContent|undefined;
 onWorkBark?:((actorId:string,key:keyof CharacterBarkSet['work'])=>void)|undefined;
 onHoverActor?:((actorId:string|null)=>void)|undefined;
 previewActivity?:(cmd:Command)=>ActivityPreview;
 explainTeamDuos?:(jobId:string,draft:Draft)=>DuoExplanation;
 requestSuggestions?:(jobId:string,draft:Draft)=>Promise<{result:SuggestResult;timing:SuggestionTimingSample}|null>;
 experienceView?:ExperienceView|undefined;
 onCinematicScopeChange?:((open:boolean)=>void)|undefined;
};

export function CommissionWorkbench({view,job,cityContracts,english,locked,send,previewAssignment,close,closePanel,messages,notice,locate,trackControl,onAccepted,onRejected,savedDraft,lastTeam,lastTeamByCategory,onSaveDraft,onJumpToOffice,onJumpToFinance,onJumpToActor,onOpenMap,livingView,livingCatalog,onWorkBark,onHoverActor,explainTeamDuos,requestSuggestions,experienceView,onCinematicScopeChange}:WorkbenchProps){
 const tr=(zh:string,en:string)=>english?en:zh,p=view.campaign!,skill=(id:keyof typeof skillText)=>skillText[id][english?1:0];
 const [route,choose]=useState<'audit'|'rewrite'>();
 const dispatchRoute=job.handover?.kind==='legacy'&&!job.handover.route&&route?{route}:{};
 const handoverProps={view,job,english,locked,send,close,closePanel,route,choose,messages};
 const contract=cityContracts?.find(c=>c.jobId===job.id);
 const localOnly=contract?.localOnly;
 const [team,setTeam]=useState<DraftTeam>(()=>savedDraft??Object.fromEntries(view.actors.map(a=>{const m=job.team.find(m=>m.character===a.id);return[a.id,{role:m?.role??'none',mode:m?.mode??defaultMemberMode(a.modes,localOnly)}];})));
 const [workBark,setWorkBark]=useState<{actorId:string;text:string}|null>(null);
 const [cinematicScope,setCinematicScope]=useState(false);
 const [reviewBreakdownOpen,setReviewBreakdownOpen]=useState(false);
 const hasScopeProposals=job.status==='posted'&&job.proposals.length>0;
 const activeCinematicScope=cinematicScope&&hasScopeProposals;
 const wasCinematicScopeRef=useRef(false);
 useEffect(()=>{setCinematicScope(false);setReviewBreakdownOpen(false);wasCinematicScopeRef.current=false;},[job.id]);
 useEffect(()=>{if(cinematicScope&&!hasScopeProposals)setCinematicScope(false);},[cinematicScope,hasScopeProposals]);
 useEffect(()=>{
  const wasOpen=wasCinematicScopeRef.current;
  wasCinematicScopeRef.current=activeCinematicScope;
  onCinematicScopeChange?.(activeCinematicScope);
  if(wasOpen&&!activeCinematicScope){
   requestAnimationFrame(()=>{
    const root=workbenchRef.current;
    if(!root?.isConnected)return;
    const expandBtn=root.querySelector<HTMLButtonElement>('.ui4-theater-expand-btn:not(:disabled)');
    const fallbackBtn=root.querySelector<HTMLButtonElement>('button:not(:disabled)');
    (expandBtn??fallbackBtn??root).focus({preventScroll:true});
   });
  }
  return()=>{onCinematicScopeChange?.(false);};
 },[activeCinematicScope]);
 const [candidateState,setCandidateState]=useState<{status:'idle'|'loading'|'ready'|'error';result?:SuggestResult;timing?:SuggestionTimingSample;error?:string}>({status:'idle'});
 const clarifyAttemptRef=useRef<{actorId:string;hidden:number;until:number}|null>(null);
 const workbenchRef=useRef<HTMLDivElement>(null);
 const activeCatalog=livingCatalog??getLivingCatalog(view);
 const roleBarkKey:Record<Member['role'],keyof CharacterBarkSet['work']>={worker:'assignWorker',planner:'assignPlanner',reviewer:'assignReviewer',tool:'assignTool'};
 const emitWorkBark=(actorId:string,key:keyof CharacterBarkSet['work'])=>{
  setWorkBark({actorId,text:pickWorkBark(activeCatalog,actorId,key,english)});
  onWorkBark?.(actorId,key);
 };
 useEffect(()=>{
  const pending=clarifyAttemptRef.current;
  if(!pending)return;
  if(job.hidden<pending.hidden){clarifyAttemptRef.current=null;emitWorkBark(pending.actorId,'clarifyHit');}
  else if(job.clarifyingUntil!==pending.until){clarifyAttemptRef.current=null;emitWorkBark(pending.actorId,'clarifyMiss');}
 },[job.hidden,job.clarifyingUntil]);

 const teamRef=useRef(team);
 teamRef.current=team;
 const updateTeam=(updater:(prev:DraftTeam)=>DraftTeam)=>{
  const prev=teamRef.current;
  const next=updater(prev);
  if(contract)for(const [id,row] of Object.entries(next)){
   if(prev[id]?.role==='none'&&row.role!=='none'){delete next[id];next[id]=row;}
  }
  teamRef.current=next;
  setTeam(next);
  onSaveDraft?.(job.id,next);
 };

 const workLayout=(['posted','accepted','hotspot'].includes(job.status)||job.status==='working'&&!job.handover)?'tri':'single';
 const members=Object.entries(team).filter(([,v])=>v.role!=='none').map(([character,v])=>({character,role:v.role as Member['role'],mode:v.mode}));
 const draftKey=stableDraftKey(job.id,members)+(route?'/'+route:'');
 const draftObj:Draft={team:members,draftKey,...dispatchRoute};
 const preview=workLayout==='tri'?previewAssignment(job.id,members,dispatchRoute.route):null;
 const topSkills=topJobSkillWeights(job.weights,2);
 const hasMultiAgent=p.software.includes('multiagent');
 const maxTeamSlots=hasMultiAgent?6:4;

 const sealTier=job.quality>=(job.qualityLines[2]??90)?'excellent':job.quality>=(job.qualityLines[1]??75)?'good':job.quality>=job.passQuality?'pass':'fail';
 const settledEntry=[...view.ledger].reverse().find(r=>r.reason===`${job.status==='breached'?'breach':'delivery'}:${job.id}`);
 const netCash=(['delivered','breached'].includes(job.status)?settledEntry?.amount:job.settlement.net)??null;
 const stationError=preview?.error==='NO_WORKSTATION'||preview?.error==='NO_MEETING_SEAT';
 const cloudRisk=!!preview?.forecast?.risks.cloud;
 const capacityRisk=!!preview?.forecast?.risks.capacity||stationError;
 const conditionRisk=!!preview?.forecast?.risks.condition||!!preview?.forecast?.risks.noProgress;
 const canJumpOffice=!!view.office&&p.scene==='workshop'&&!locked;
 const canOfferCandidates=workLayout==='tri'&&(job.handover?.kind!=='legacy'||!!route)&&job.status!=='hotspot';

 const hasRequestSuggestions=!!requestSuggestions;
 const requestSuggestionsRef=useRef(requestSuggestions);
 requestSuggestionsRef.current=requestSuggestions;
 const searchSignature=`${job.id}:${view.absoluteSlot}:${job.status}:${job.hidden}:${job.work}:${view.cash}:${view.quota+view.purchased}:${view.localCapacity}:${view.actors.map(a=>`${a.id}@${a.version}:${a.energy}:${a.busy?1:0}`).join(',')}:${draftKey}`;
 useEffect(()=>{
  const suggestFn=requestSuggestionsRef.current;
  if(!canOfferCandidates||!suggestFn){setCandidateState({status:'idle'});return;}
  let cancelled=false;
  setCandidateState(prev=>prev.result?{...prev,status:'loading'}:{status:'loading'});
  void suggestFn(job.id,draftObj).then(res=>{
   if(cancelled||!res)return;
   if(res.result.draftKey!==draftKey)return;
   setCandidateState({status:'ready',result:res.result,timing:res.timing});
  }).catch(err=>{
   if(cancelled)return;
   setCandidateState({status:'error',error:err instanceof Error?err.message:String(err)});
  });
  return()=>{cancelled=true;};
 },[canOfferCandidates,searchSignature,hasRequestSuggestions]);

 const applySuggestedDraft=(suggestedMembers:readonly Member[])=>{
  updateTeam(()=>{
   const blank:DraftTeam=Object.fromEntries(view.actors.map(a=>[a.id,{role:'none',mode:defaultMemberMode(a.modes,localOnly)}]));
   for(const m of suggestedMembers)blank[m.character]={role:m.role,mode:m.mode};
   return blank;
  });
 };

 const currentJobActors=new Set(job.team.map(m=>m.character));
 const categoryKey=resolveJobCrewCategoryKey(job);
 const categorySavedCrew=lastTeamByCategory?.[categoryKey];
 const rawLastCrew=categorySavedCrew&&categorySavedCrew.length>0?categorySavedCrew:lastTeam;
 const validLastCrew=rawLastCrew&&rawLastCrew.length>0
  ?filterValidLastTeamMembers(rawLastCrew,view,!!localOnly,currentJobActors).valid
  :[];

 const applyAutoPickDraft=()=>{
  if(job.handover?.kind==='legacy'&&!job.handover.route&&!route)choose('audit');
  const effectiveRoute=job.handover?.kind==='legacy'&&!job.handover.route?(route??'audit'):dispatchRoute.route;
  const recommended=computeAutoPickSquadDraft({
   view,
   job,
   maxSlots:maxTeamSlots,
   localOnly,
   minTeamSize:contract?.minTeamSize,
   route:effectiveRoute,
   previewAssignment
  });
  if(recommended.length===0)return;
  applySuggestedDraft(recommended);
 };

 const applyLastTeamDraft=()=>{
  if(validLastCrew.length===0)return;
  updateTeam(()=>{
   const blank:DraftTeam=Object.fromEntries(view.actors.map(a=>[a.id,{role:'none',mode:defaultMemberMode(a.modes,localOnly)}]));
   for(const m of validLastCrew)blank[m.character]={role:m.role,mode:m.mode};
   return blank;
  });
 };

 const clearSampleDraft=()=>{
  updateTeam(prev=>Object.fromEntries(Object.entries(prev).map(([id,v])=>[id,{role:'none',mode:v.mode}])));
 };

 const persona=resolveClientPersona(activeCatalog,job);
 const debugMode=isDebugUiEnabled();

 return (
  <div class="commission-workspace">
   <div class="commission-scroll">
    {/* Single-row zero-prose KPI icon header (replaces 4× duplicated brief summary blocks) */}
    <header class="commission-heading ui4-perforated-ticket">
     <div class="ui3-job-kpi-bar">
      <span class="ui3-kpi-pill is-reward"
       tabIndex={0}
       data-tip={buildTipText({
        title:english?job.titleEn:job.title,
        tag:job.phases>1?`${Math.min(job.phase+1,job.phases)}/${job.phases}`:tr('单期','1-phase'),
        lines:[
         `${tr('基础报酬','Base reward')}: ¥${job.reward}`,
         english?job.descriptionEn:job.description,
         contract?.localOnly?tr('🔒 要求全程本地算力部署','🔒 Requires local deployment'):null,
         contract?`${tr('最少人数','Min crew')}: ${contract.minTeamSize}`:null
        ]
       })}>
       <GameGlyph name="coin" size={14}/> ¥{job.reward}
      </span>

      <span class="ui3-kpi-pill"
       tabIndex={0}
       data-tip={buildTipText({
        title:tr('工作量与技术权重','Workload & skill weights'),
        tag:`${job.work} WP`,
        lines:[
         ...Object.entries(job.weights).filter(([,v])=>v>0).map(([k,v])=>`${skill(k as keyof typeof skillText)}: ${Math.round(v*100)}%`),
         ...job.revealedRequirements.map(r=>`+ ${english?r.labelEn:r.label} (+${r.work} WP)`)
        ]
       })}>
       <GameGlyph name="ruler" size={14}/> {job.status==='posted'?`${job.work} WP`:`${job.progress}/${job.work} WP`}
      </span>

      <span class="ui3-kpi-pill"
       tabIndex={0}
       data-tip={buildTipText({
        title:tr('交付窗口与验收门槛','Window & quality gates'),
        lines:[
         job.status==='posted'
          ?`${tr('工期窗口','Work window')}: ${formatSlotDuration(job.workSlots,english)}`
          :`${tr('截止时点','Deadline')}: ${formatCalendarSlot(job.deadline,english,view.absoluteSlot,{includeDelta:true})}`,
         `${tr('及格 / 优良 / 出色','Pass / Good / Exc')}: ${job.passQuality} / ${job.qualityLines[1]??75} / ${job.qualityLines[2]??90}`
        ]
       })}>
       <GameGlyph name="clock" size={14}/> {job.status==='posted'?formatSlotDuration(job.workSlots,english):formatCalendarSlot(job.deadline,english,view.absoluteSlot,{compact:true})} · <GameGlyph name="target" size={14}/>≥{job.passQuality}
      </span>

      {job.hidden>0&&(
       <span class="ui3-kpi-pill is-mine"
        tabIndex={0}
        data-tip={buildTipText({
         title:tr('待澄清隐藏需求','Unclear requirements'),
         tag:`×${job.hidden}`,
         lines:[
          tr('未澄清直接交付将扣除验收质量分','Unclarified items penalize delivery quality'),
          tr('白天派空闲伙伴澄清：耗 1 个人时段与 15 精力（知识越高越易命中）','Daytime clarify: costs 1 personal period & 15 energy (scales with Recall/Knowledge)')
         ]
        })}>
        <GameGlyph name="question" size={14}/> ×{job.hidden}
       </span>
      )}

      {locate&&(
       <button type="button" class="ui3-drawer-icon-btn"
        aria-label={tr('定位工位','Locate workstation')}
        data-tip={buildTipText({title:tr('镜头定位至在岗工位','Focus camera on workstation')})}
        onClick={locate}>
        <GameGlyph name="pin" size={16}/>
       </button>
      )}
     </div>
    </header>

    <div ref={workbenchRef} tabIndex={-1} class="workbench" data-layout={workLayout}>
     <section class="work-brief">
      {job.handover&&job.handover.kind!=='legacy'&&job.status!=='hotspot'&&<HandoverPanel {...handoverProps} draftWorkSlots={preview?.forecast?.workSlots??null}/>}
      {job.handover?.kind==='legacy'&&!!job.handover.route&&<HandoverPanel {...handoverProps} draftWorkSlots={preview?.forecast?.workSlots??null}/>}

      {job.status==='waiting'&&<p class="waiting-notice">{waitingText(job,english)}</p>}

      {showSettlement(job.status)&&(()=>{
       const latestReceipt=experienceView?findLatestJobReceipt(experienceView.receipts,job.id):undefined;
       const histAssessment=job.status==='review'?null:(latestReceipt?.assessment??null);
       const displayQuality=job.status==='review'?job.quality:histAssessment?.quality??null;
       const displayPass=job.status==='review'?job.passQuality:histAssessment?.passQuality??null;
       const displayQualityLines=job.status==='review'?job.qualityLines:histAssessment?.qualityLines??job.qualityLines;
       const displayBreakdown=job.status==='review'?job.qualityBreakdown:histAssessment?.qualityBreakdown??null;
       const displayTier=job.handover?job.settlement.tier:job.status==='review'
        ?sealTier
        :histAssessment
         ?(histAssessment.quality>=(histAssessment.qualityLines[2]??90)?'excellent':histAssessment.quality>=(histAssessment.qualityLines[1]??75)?'good':histAssessment.quality>=histAssessment.passQuality?'pass':'fail')
         :'pass';
       const residualMod=displayQuality!==null&&displayBreakdown
        ?Math.round((displayQuality-(displayBreakdown.base+displayBreakdown.review+displayBreakdown.event-displayBreakdown.hiddenPenalty-displayBreakdown.defectPenalty))*100)/100
        :0;
       return job.status==='review'?(
        <div class="commission-settlement ui2-settlement ui3-review-seal-card"
         tabIndex={0}
         data-tip={buildTipText({
          title:tr('待盖章验收明细','Delivery seal breakdown'),
          tag:displayQuality!==null?`Q ${displayQuality}`:undefined,
          lines:displayBreakdown?[
           `${tr('基础产出','Base')}: ${displayBreakdown.base}`,
           `${tr('审校加成','Review')}: +${displayBreakdown.review}`,
           `${tr('事件修正','Events')}: ${displayBreakdown.event>0?`+${displayBreakdown.event}`:displayBreakdown.event<0?`−${Math.abs(displayBreakdown.event)}`:'0'}`,
           Math.abs(residualMod)>=0.05?`${tr('协同/交接修正','Modifiers')}: ${residualMod>0?`+${residualMod}`:`−${Math.abs(residualMod)}`}`:null,
           `${tr('隐藏未清扣分','Unclear')}: -${displayBreakdown.hiddenPenalty}`,
           `${tr('缺陷扣分','Defects')}: -${displayBreakdown.defectPenalty}`,
           `${tr('预计净回款','Net settlement')}: ${netCash!==null?`${netCash>=0?'+':''}¥${netCash.toFixed(2)}`:'—'}`
          ]:undefined,
          note:tr('点击下方「盖章验收」立即完成交付结算并展示火漆回执卡','Click Deliver below to stamp & settle this commission')
         })}>
         {displayQuality!==null&&displayPass!==null&&<QualitySealSvg score={displayQuality} passLine={displayPass} qualityLines={displayQualityLines} tier={displayTier} english={english}/>}
         <div class="ui3-review-seal-meta">
          <div class="ui3-review-client-chip">
           <img src={resolveClientAvatarArt(persona.id)} alt=""/>
           <span>{english?persona.nameEn:persona.name}</span>
          </div>
          <b class="ui3-review-payout ui4-display-numeral is-gold">
           <GameGlyph name="coin" size={16}/> {netCash!==null?`${netCash>=0?'+':''}¥${netCash.toFixed(2)}`:'—'}
          </b>
          {displayBreakdown&&(
           <button
            type="button"
            class="ui3-forecast-detail-btn"
            aria-expanded={reviewBreakdownOpen}
            onClick={()=>setReviewBreakdownOpen(v=>!v)}
           >
            ⓘ {tr('评分构成','Score details')}
           </button>
          )}
          {reviewBreakdownOpen&&displayBreakdown&&(
           <div class="ui3-inline-breakdown" role="region" aria-label={tr('验收评分构成','Quality score breakdown')}>
            <span>{tr('基础','Base')} {displayBreakdown.base}</span>
            <span>{tr('审校','Review')} +{displayBreakdown.review}</span>
            {displayBreakdown.event!==0&&(
             <span class={displayBreakdown.event<0?'is-risk':undefined}>
              {tr('事件','Events')} {displayBreakdown.event>0?`+${displayBreakdown.event}`:`−${Math.abs(displayBreakdown.event)}`}
             </span>
            )}
            {Math.abs(residualMod)>=0.05&&(
             <span>
              {tr('修正','Mod')} {residualMod>0?`+${residualMod}`:`−${Math.abs(residualMod)}`}
             </span>
            )}
            {displayBreakdown.hiddenPenalty>0&&<span class="is-risk">{tr('盲点','Unclear')} −{displayBreakdown.hiddenPenalty}</span>}
            {displayBreakdown.defectPenalty>0&&<span class="is-risk">{tr('缺陷','Defects')} −{displayBreakdown.defectPenalty}</span>}
            {displayQuality!==null&&<span>= {displayQuality}</span>}
           </div>
          )}
          {job.team.length>0&&(
           <div class="ui3-review-crew">
            {job.team.map(m=>(
             <img
              key={m.character}
              src={resolveExpressionAvatarArt(rigId(view,m.character),displayTier==='fail'?'flustered':'happy')}
              alt={names[m.character]??m.character}
              data-tip={buildTipText({title:names[m.character]??m.character})}
             />
            ))}
           </div>
          )}
         </div>
        </div>
       ):(
        <div class="commission-settlement ui2-settlement"
         data-tip={displayBreakdown?buildTipText({
          title:tr('验收质量构成明细','Quality score breakdown'),
          tag:`${displayQuality??'—'}`,
          lines:[
           `${tr('基础产出','Base')}: ${displayBreakdown.base}`,
           `${tr('审校加成','Review')}: +${displayBreakdown.review}`,
           `${tr('事件修正','Events')}: ${displayBreakdown.event>0?`+${displayBreakdown.event}`:displayBreakdown.event<0?`−${Math.abs(displayBreakdown.event)}`:'0'}`,
           Math.abs(residualMod)>=0.05?`${tr('协同/交接修正','Modifiers')}: ${residualMod>0?`+${residualMod}`:`−${Math.abs(residualMod)}`}`:null,
           `${tr('隐藏未清扣分','Unclear')}: -${displayBreakdown.hiddenPenalty}`,
           `${tr('缺陷扣分','Defects')}: -${displayBreakdown.defectPenalty}`
          ]
         }):undefined}>
         {displayQuality!==null&&displayPass!==null&&<QualitySealSvg score={displayQuality} passLine={displayPass} qualityLines={displayQualityLines} tier={displayTier} english={english}/>}
         <div class="commission-payment">
          <b><GameGlyph name="coin" size={15}/> {netCash!==null?`${netCash>=0?'+':''}¥${netCash.toFixed(2)}`:'—'}</b>
          <DeliverySummary job={job} english={english} settled={settledEntry} persona={persona} view={view} receipt={latestReceipt}/>
         </div>
        </div>
       );
      })()}

      {/* Dual-Portrait Scope Negotiation Theater when proposals exist */}
      {job.status==='posted'&&job.proposals.length>0&&(()=>{
       const leadId=members[0]?.character??view.actors[0]?.id??'qwen';
       const partnerId=members[1]?.character??view.actors.find(a=>a.id!==leadId)?.id??null;
       const scopeBlocked=locked||job.hidden>0||job.clarifyingUntil>view.absoluteSlot;
       const scopeDisabledReason=!scopeBlocked
        ?undefined
        :locked
         ?tr('正在执行操作，请稍候','Action in progress — please wait')
         :job.hidden>0
          ?tr('仍有未查明的隐藏需求，请先点击下方头像派人澄清需求后再敲定范围','Unclear requirements remain — assign a teammate below to clarify hidden scope first')
          :tr('刚完成需求澄清，推进至下一时段后即可敲定新合同条款','Clarification just finished — advance one period to finalize contract scope');
       return (
        <NegotiationTheater
         view={view}
         english={english}
         variant={activeCinematicScope?'cinematic':'embedded'}
         eyebrow={tr('范围磋商 · 合同定案','SCOPE NEGOTIATION')}
         title={english?job.titleEn:job.title}
         onExpandCinematic={()=>setCinematicScope(true)}
         onClose={activeCinematicScope?()=>setCinematicScope(false):undefined}
         closeLabel={tr('返回工作台 (Esc)','Back to workbench (Esc)')}
         leftAvatarSrc={resolveClientAvatarArt(persona.id)}
         leftSpeakerName={english?persona.nameEn:persona.name}
         leftRoleBadge={english?persona.roleEn:persona.role}
         leftPromptText={english?job.descriptionEn:job.description}
         primaryActorId={leadId}
         partnerActorId={partnerId}
         baseMood={job.hidden>0?'focused':'happy'}
         baseMoodLabel={job.hidden>0?tr('待问清','Clarify first'):tr('定案就绪','Ready')}
         options={job.proposals.map((o,idx)=>({
          id:o.id,
          dialogue:`「${english?o.labelEn:o.label}」`,
          mood:idx===0?'happy':'focused',
          moodLabel:idx===0?tr('稳健推荐','Recommended'):tr('专业规划','Scoped'),
          badgeText:`¥${(o.reward*o.phases).toFixed(0)} · ${o.phases}×${o.work}WP`,
          badgeTone:idx===0?'good':'info',
          disabled:scopeBlocked,
          disabledReason:scopeDisabledReason,
          tipTitle:english?o.labelEn:o.label,
          tipTag:scopeBlocked?tr('待先澄清','Clarify first'):`¥${(o.reward*o.phases).toFixed(0)}`,
          tipLines:[
           `${tr('期数与工作量','Scope')}: ${o.phases} × ${o.work} WP`,
           `${tr('每期窗口','Window/phase')}: ${formatSlotDuration(o.workSlots,english)}`,
           `${tr('验收线','Pass line')}: ≥ ${o.pass} (${o.pass>=job.passQuality?'+':''}${o.pass-job.passQuality})`
          ],
          tipNote:job.hidden>0
           ?tr('请先澄清全部隐藏需求，下一时段即可敲定范围','Clarify all hidden needs first, then lock scope next period')
           :clarificationWait(job,view.absoluteSlot)
            ?tr('刚完成澄清，推进至下一时段即可定案','Advance one period after clarifying to finalize scope')
            :tr('点击敲定新合同条款（无需再次澄清）','Click to lock revised contract terms'),
          onSelect:()=>{
           void send({type:'scope',job:job.id,option:o.id}).then(ok=>{
            if(ok){
             wasCinematicScopeRef.current=false;
             setCinematicScope(false);
             onCinematicScopeChange?.(false);
             requestAnimationFrame(()=>workbenchRef.current?.focus({preventScroll:true}));
            }
           });
          }
         }))}
        />
       );
      })()}

      {/* Compact avatar clarify chips (zero rule paragraphs on surface) */}
      {job.status==='posted'&&job.hidden>0&&(
       <div class="ui3-avatar-picker" role="group" aria-label={tr('派伙伴澄清盲点','Clarify hidden requirements')}>
        {view.actors.map(a=>{
         const nightNow=view.absoluteSlot%4>=2;
         const waitNow=clarificationWait(job,view.absoluteSlot);
         const disabled=locked||a.busy||a.location==='expedition'||a.energy<15||waitNow||nightNow;
         return (
          <button
           type="button"
           key={a.id}
           class="ui3-actor-chip"
           disabled={disabled}
           data-tip={buildTipText({
            title:`🔍 ${names[a.id]??a.id} · ${tr('澄清盲点','Clarify')}`,
            tag:`${Math.round(a.clarifyChance*100)}%`,
            lines:[
             `${tr('单次揭示概率','Hit chance')}: ${Math.round(a.clarifyChance*100)}%`,
             `⚡ ${tr('消耗精力','Energy cost')}: 15 (${tr('当前','Now')} ${a.energy})`
            ],
            note:nightNow
             ?tr('夜晚无法联系甲方澄清，请等白天工作时段','Unavailable at night — wait for daytime')
             :waitNow
              ?tr('本时段正在等待甲方回复','Awaiting client response this period')
              :a.busy
               ?tr('伙伴当前忙碌中','Teammate is busy')
               :tr('占用该伙伴 1 个白天时段','Occupies 1 daytime period')
           })}
           onClick={()=>{
            clarifyAttemptRef.current={actorId:a.id,hidden:job.hidden,until:job.clarifyingUntil};
            void send({type:'clarify',job:job.id,character:a.id}).then(ok=>{
             if(ok)requestAnimationFrame(()=>workbenchRef.current?.focus({preventScroll:true}));
             else clarifyAttemptRef.current=null;
            });
           }}
          >
           <img src={resolveAvatarArt(rigId(view,a.id))} alt=""/>
           <span><GameGlyph name="role-reviewer" size={14}/> {Math.round(a.clarifyChance*100)}%</span>
          </button>
         );
        })}
       </div>
      )}

      {(job.status==='posted'||job.status==='delivered')&&job.proposals.length===0&&!job.handover&&(()=>{
       const histQual=job.status==='delivered'&&experienceView
        ?findLatestJobReceipt(experienceView.receipts,job.id)?.assessment?.quality??null
        :null;
       const linkedProjId=view.projects.find(pr=>pr.job===job.id)?.id;
       return (
        <ExperienceArtSlot
         slotId={resolveCommissionOutcomeSlot(job.template,undefined,linkedProjId)}
         variant="outcome"
         english={english}
         state={job.status==='delivered'?'delivered':'preview'}
         badgeText={job.status==='delivered'?tr('已归档','Delivered'):'✦'}
         title={english?job.titleEn:job.title}
         subtitle={job.status==='delivered'&&histQual!==null?`${histQual}`:''}
        />
       );
      })()}
     </section>

     {workLayout==='tri'&&(
      <div class="work-deployment">
       {job.handover?.kind==='legacy'&&!job.handover.route&&<RoutePicker {...handoverProps}/>}
       {job.status==='hotspot'&&<HandoverPanel {...handoverProps} draftWorkSlots={preview?.forecast?.workSlots??null}/>}

       {/* Compact 1-tap candidate preset chips with side-by-side ETA, compute & quality comparison (#08) */}
       {canOfferCandidates&&(
        <div class="ui4-preset-strip" role="group" aria-label={tr('一键方案草稿对比','Preset team drafts comparison')}>
         {candidateState.status==='loading'&&!candidateState.result&&(
          <span class="ui3-kpi-pill" aria-live="polite">
           <GameGlyph name="bulb" size={13}/> {tr('推算编队…','Computing…')}
          </span>
         )}
         {candidateState.result&&candidateState.result.suggestions.length>0&&(
          <div class="ui4-preset-compare-grid">
           {candidateState.result.suggestions.map(cand=>{
            const glyphName:GameGlyphName=cand.kind==='save-resources'?'bulb':cand.kind==='stable-quality'?'shield':'bolt';
            const kindTitle=cand.kind==='save-resources'?tr('省流','Thrifty'):cand.kind==='stable-quality'?tr('稳质','Quality'):tr('极速','Fast');
            const delta=computeCandidateDelta(cand,preview?.forecast??null);
            const qRange=cand.forecast.quality?`${cand.forecast.quality[0]}–${cand.forecast.quality[1]}`:'—';
            const sameAsDraft=stableDraftKey(job.id,cand.team)===draftKey;
            const costBrief=[
             cand.forecast.cloud>0?`${cand.forecast.cloud}T`:null,
             cand.forecast.local>0?`${cand.forecast.local}U`:null
            ].filter(Boolean).join('+')||'0T';
            const slotBrief=english?`${cand.forecast.workSlots}p`:formatSlotDuration(cand.forecast.workSlots,false);
            return (
             <button
              key={cand.id}
              type="button"
              class="ui3-drawer-icon-btn ui4-preset-card-btn"
              aria-pressed={sameAsDraft}
              disabled={locked}
              data-kind={cand.kind}
              data-tip={buildTipText({
               title:`${kindTitle} (${cand.team.map(m=>names[m.character]??m.character).join(' + ')})`,
               tag:`Q ${qRange}`,
               lines:[
                `${tr('预计工期','Periods')}: ${formatSlotDuration(cand.forecast.workSlots,english)}`,
                ...cand.costs.map(c=>formatFactLine(c,english)),
                delta.cloudDelta!==null?`${tr('对比当前','Vs draft')}: ${delta.workSlotsDelta!>=0?`+${delta.workSlotsDelta}`:delta.workSlotsDelta}p · ${delta.cloudDelta>=0?`+${delta.cloudDelta}`:delta.cloudDelta}T`:null
               ],
               note:sameAsDraft
                ?tr('当前草稿已采用此方案','Current draft matches this preset')
                :tr('点击填入可编辑草稿，不会自动派单或扣费','Loads editable draft only — never auto-dispatches')
              })}
              onClick={()=>{if(!sameAsDraft)applySuggestedDraft(cand.team);}}
             >
              <span class="ui4-preset-head">
               <GameGlyph name={glyphName} size={14}/>
               <b>{kindTitle}</b>
              </span>
              <small class="ui4-preset-meta">
               <span>{slotBrief} · {costBrief}</span>
               <em>Q{qRange}</em>
              </small>
             </button>
            );
           })}
          </div>
         )}
         {((lastTeam&&lastTeam.length>0)||members.length>0||(debugMode&&candidateState.timing))&&(
          <div class="ui3-job-kpi-bar">
           {lastTeam&&lastTeam.length>0&&(
            <button
             type="button"
             class="ui3-drawer-icon-btn"
             data-tip={buildTipText({
              title:tr('沿用上次派遣阵容','Reuse previous squad'),
              lines:[lastTeam.map(m=>names[m.character]??m.character).join(' + ')],
              note:tr('自动过滤忙碌或不兼容成员后填入草稿','Filters busy/incompatible members into editable draft')
             })}
             onClick={applyLastTeamDraft}
            >
             ↻ {tr('上次','Last')}
            </button>
           )}
           {members.length>0&&(
            <button
             type="button"
             class="ui3-drawer-icon-btn"
             data-tip={buildTipText({title:tr('清空当前草稿','Clear squad draft')})}
             onClick={clearSampleDraft}
            >
             ✕
            </button>
           )}
           {debugMode&&candidateState.timing&&(
            <small class="ui2-muted-note">
             {`[debug] eval=${candidateState.timing.evaluated} ${candidateState.timing.mainThreadBlockingMs.toFixed(1)}ms`}
            </small>
           )}
          </div>
         )}
        </div>
       )}

       {/* Zero-<select> Squad Slots + Teammate Roster Chips */}
       <OrnamentDivider/>
       <section class="work-team">
        <SquadSlotsGrid
         view={view}
         job={job}
         team={team}
         maxSlots={maxTeamSlots}
         multiAgentLocked={!hasMultiAgent}
         localOnly={localOnly}
         english={english}
         locked={locked}
         topSkills={topSkills}
         defaultModeFor={defaultMemberMode}
         onAutoPick={applyAutoPickDraft}
         onApplyLastCrew={applyLastTeamDraft}
         lastCrewNames={validLastCrew.map(m=>names[m.character]??m.character)}
         onHoverActor={onHoverActor}
         onUpdateMember={(actorId,next,triggeredRole)=>{
          updateTeam(prev=>({...prev,[actorId]:next}));
          if(triggeredRole)emitWorkBark(actorId,roleBarkKey[triggeredRole]);
         }}
        />

        {(()=>{
         const duoExplanation=explainTeamDuos?explainTeamDuos(job.id,draftObj):null;
         const teamActorIds=new Set(members.map(m=>m.character));
         const teamDuos=livingView&&duoExplanation?formatDuoEvaluations(duoExplanation,view,activeCatalog,teamActorIds):[];
         return teamDuos.length>0?(
          <div class="ui3-job-kpi-bar" aria-label={tr('搭档默契','Duo synergies')}>
           {teamDuos.map(item=>(
            <span
             key={item.duo.id}
             class={`ui3-kpi-pill ${item.state==='active'?'is-safe':''}`}
             data-duo-state={item.state}
             data-tip={buildTipText({
              title:tr(item.duo.title,item.duo.titleEn),
              tag:tr(item.statusZh,item.statusEn),
              lines:[tr(item.reasonZh,item.reasonEn)]
             })}
            >
             <GameGlyph name="link" size={13}/> {tr(item.duo.title,item.duo.titleEn)}
            </span>
           ))}
          </div>
         ):null;
        })()}

        {workBark&&(
         <div class="ui2-work-bark" role="status">
          <img src={resolveExpressionAvatarArt(rigId(view,workBark.actorId),'focused')} alt=""/>
          <span><b>{names[workBark.actorId]??workBark.actorId}:</b> “{workBark.text}”</span>
         </div>
        )}
       </section>

       {/* Fire Emblem Segmented Quality Forecast Bar + Compact Remedy Icon Pills */}
       <OrnamentDivider/>
       <section class="work-result">
        <QualityForecastBar job={job} view={view} forecast={preview?.forecast} draftMembers={members} english={english}/>

        {preview?.error&&!(job.status==='posted'&&members.length===0)&&(
         <div class="ui2-error-box">
          <p role="alert" class="assignment-error">{tr(...(messages[preview.error]??[resolveReasonCopy(preview.error,false),resolveReasonCopy(preview.error,true)]))}</p>
         </div>
        )}

        {(capacityRisk||cloudRisk||conditionRisk)&&(
         <div class="ui3-job-kpi-bar" aria-label={tr('快捷调整','Quick remedies')}>
          {capacityRisk&&canJumpOffice&&onJumpToOffice&&(
           <button type="button" class="ui3-drawer-icon-btn"
            data-tip={buildTipText({title:tr('布置工位或扩容机柜（保留当前草稿）','Arrange desks / racks (keeps draft)')})}
            onClick={()=>onJumpToOffice(team)}>
            <Icon name="decor"/> <span>{tr('补工位','Desks')}</span>
           </button>
          )}
          {stationError&&p.scene!=='workshop'&&onOpenMap&&(
           <button type="button" class="ui3-drawer-icon-btn" onClick={onOpenMap}>
            <Icon name="map"/> <span>{tr('回工坊','Workshop')}</span>
           </button>
          )}
          {cloudRisk&&onJumpToFinance&&(
           <button type="button" class="ui3-drawer-icon-btn"
            data-tip={buildTipText({title:tr('补充云端算力额度（保留草稿）','Top up cloud quota (keeps draft)')})}
            onClick={()=>onJumpToFinance(team)}>
            <Icon name="bolt"/> <span>{tr('补配额','Quota')}</span>
           </button>
          )}
          {conditionRisk&&onJumpToActor&&(members[0]?.character??view.actors[0]?.id)&&(
           <button type="button" class="ui3-drawer-icon-btn"
            data-tip={buildTipText({title:tr('照料伙伴精力与负载（保留草稿）','Rest or feed teammate (keeps draft)')})}
            onClick={()=>onJumpToActor(members[0]?.character??view.actors[0]!.id,team)}>
            <Icon name="cup"/> <span>{tr('休整','Rest')}</span>
           </button>
          )}
         </div>
        )}
       </section>
      </div>
     )}
    </div>
   </div>

   <footer class="work-confirm">
    {trackControl}
    {job.status==='posted'?(
     <>
      {notice}
      <button type="button" disabled={locked}
       data-tip={buildTipText({title:tr('婉拒并移除此待接委托','Decline & remove commission')})}
       onClick={()=>{void send({type:'reject',job:job.id}).then(ok=>{if(ok)onRejected?.();});}}>
       {tr('婉拒','Decline')}
      </button>
      <button type="button" class="primary" disabled={locked||job.clarifyingUntil>view.absoluteSlot}
       data-tip={buildTipText({
        title:tr('正式接取委托','Accept commission'),
        tag:`¥${job.reward}`,
        note:clarificationWait(job,view.absoluteSlot)
         ?tr('刚澄清过，请推进至下一时段后再接单','Just clarified — advance 1 period before accepting')
         :tr('接单后即可锁定上方试算编队开工','Accept to assign your previewed squad and begin work')
       })}
       onClick={()=>{void send({type:'accept',job:job.id}).then(ok=>{if(ok)onAccepted?.();});}}>
       {tr('接取委托','Accept')}
      </button>
     </>
    ):workLayout==='tri'?(
     <>
      {notice}
      <button type="button" class="primary" disabled={locked||!!preview?.error}
       data-tip={buildTipText({
        title:tr('确认派遣编队开工','Confirm & dispatch squad'),
        tag:`${members.length} ${tr('人','crew')}`,
        note:preview?.error?tr(...(messages[preview.error]??[resolveReasonCopy(preview.error,false),resolveReasonCopy(preview.error,true)])):undefined
       })}
       onClick={()=>{void send({type:'assign',job:job.id,team:members,...dispatchRoute}).then(ok=>{if(ok){close();closePanel();}});}}>
       ▷ {tr('确认派遣','Dispatch')} ({members.length})
      </button>
     </>
    ):(
     <>
      {notice}
      {['working','pre-review'].includes(job.status)&&(
       <button
        type="button"
        data-tip={buildTipText({
         title:tr('收起委托回到工坊','Return to workshop'),
         note:tr('不修改当前在途执行阵容','Keeps active squad running')
        })}
        onClick={()=>{close();closePanel();}}
       >
        {tr('回工坊','Studio')}
       </button>
      )}
      {job.status==='review'&&(
       <>
        <button type="button" disabled={locked||!job.settlement.canRework}
         data-tip={buildTipText({
          title:tr('打回返工修正','Return for rework'),
          note:!job.settlement.canRework
           ?(job.settlement.tier!=='fail'?tr('已达验收线，无需返工','Already meets pass line'):tr('已逾期或已用过返工机会','Past deadline or rework already used'))
           :tr('暂缓交单，补充工作量修复质量','Hold delivery and fix defects')
         })}
         onClick={()=>{void send({type:'rework',job:job.id});}}>
         {tr('返工','Rework')}
        </button>
        {job.settlement.tier!=='fail'&&view.staff?.practical.filter(x=>x.job===job.id).map(({mentor,student})=>(
         <button type="button" key={mentor+student} data-practical={student}
          disabled={locked||!job.settlement.canDeliver||view.actors.find(a=>a.id===mentor)!.energy<3}
          data-tip={buildTipText({
           title:tr('师徒实战带教交付','Mentor practical delivery'),
           lines:[
            `${names[mentor]}: ⚡-3 · ${names[student]}: +6 XP`,
            `${tr('质量分','Quality')}: ${formatSealScore(job.quality,job.passQuality,job.qualityLines).text} (${tr('及格线','Pass')} ${job.passQuality})`,
            `${tr('净入账','Net payout')}: ${job.settlement.net>=0?'+':'−'}¥${Math.abs(job.settlement.net).toFixed(2)}`
           ]
          })}
          onClick={()=>void send({type:'deliver',job:job.id,lesson:{mentor,student}}).then(ok=>{if(ok){close();closePanel();}})}>
          <GameGlyph name="mentor" size={15}/> {names[student]} +6XP
         </button>
        ))}
        <button type="button" class="primary" disabled={locked||!job.settlement.canDeliver}
         data-tip={buildTipText({
          title:job.settlement.tier==='fail'?tr('违约结案（正式结算）','Settle breach (final)'):tr('盖章验收（正式结算）','Stamp & deliver (final)'),
          tag:`Q ${formatSealScore(job.quality,job.passQuality,job.qualityLines).text} / ≥${job.passQuality}`,
          lines:[
           `${tr('当前质量分','Quality score')}: ${job.quality} (${tr('及格线','Pass line')} ${job.passQuality})`,
           `${tr('预计净入账','Net settlement')}: ${job.settlement.net>=0?'+':'−'}¥${Math.abs(job.settlement.net).toFixed(2)}`
          ],
          note:job.settlement.tier==='fail'
           ?tr('确认按违约条款结案并扣减口碑或违约金','Finalizes contract under breach terms')
           :tr('确认盖章完结本阶段合同并正式结算回款','Finalizes delivery and books net settlement')
         })}
         onClick={()=>{void send({type:'deliver',job:job.id}).then(ok=>{if(ok){close();closePanel();}});}}>
         <GameGlyph name="seal" size={16}/> {job.settlement.tier==='fail'?tr('违约结案','Settle breach'):tr('盖章验收','Deliver')}
        </button>
       </>
      )}
     </>
    )}
   </footer>
  </div>
 );
}
