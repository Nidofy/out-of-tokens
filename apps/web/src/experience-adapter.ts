import type {Member} from 'oot-core';
import type {ActivityPreview,AssignmentSuggestion,Condition,DuoExplanation,ExperienceView,Fact,GameSession,GameView,NextPeriodPreview} from 'oot-platform';
import {resolveReasonCopy} from './experience-ui-copy.js';
import type {DuoDef,LivingContent,LivingDuoView} from './living-adapter.js';
import {names} from './presentation.js';
import {sceneText} from './ui-labels.js';

export interface AdvanceInfo {
 label:string;
 subtitle:string;
 disabled:boolean;
 disabledReason:string|null;
 urgentReviewIds:string[];
}

export interface AdvanceFactRow {
 text:string;
 certainty:Fact['certainty'];
 conditions?:readonly Condition[];
}

export interface FormattedAdvanceInfo extends AdvanceInfo {
 slot:number;
 nextSlot:number;
 blocked:NextPeriodPreview['blocked'];
 nightNoOvertime:boolean;
 conditionalNote:string|null;
 working:AdvanceFactRow[];
 resting:AdvanceFactRow[];
 recoverySkipped:AdvanceFactRow[];
 waiting:AdvanceFactRow[];
 stops:AdvanceFactRow[];
 deadlines:AdvanceFactRow[];
 bills:AdvanceFactRow[];
}

function actorName(id:string|undefined):string{
 if(!id)return '';
 return names[id]??id;
}

export function workLabel(jobs:GameView['jobs'],id:string|undefined,english:boolean,labels?:{title?:string;titleEn?:string}):string{
 if(!id)return '';
 if(id.startsWith('demo:')){
  const name=english?labels?.titleEn:labels?.title;
  return (english?'Demo':'样机')+(name?' · '+name:'');
 }
 const job=jobs.find(j=>j.id===id);
 return job?(english?job.titleEn:job.title):(english?'Commission':'委托');
}

function toFactRow(fact:Fact,text:string):AdvanceFactRow{
 return fact.certainty==='conditional'
  ?{text,certainty:'conditional',conditions:fact.conditions}
  :{text,certainty:'certain'};
}

/** Formats GameSession.previewNextPeriod() into shared HUD / StageHub summary & popover lines without re-deriving rules. */
export function formatAdvanceDisplay(
 preview:NextPeriodPreview,
 busy:boolean,
 arranging:boolean,
 english:boolean,
 jobs:GameView['jobs']
):FormattedAdvanceInfo{
 const tr=(zh:string,en:string)=>english?en:zh;
 const isNightEnd=preview.slot%4===3;
 const label=isNightEnd?tr('迎来新一天','Start new day'):tr('下一时段','Next period');

 const reviewPendingIds=new Set(
  preview.waiting.filter(w=>w.reason==='review-pending'&&w.jobId).map(w=>w.jobId!)
 );
 const dueNowIds=new Set(
  preview.deadlines.filter(d=>d.reason==='due-this-slot'&&d.jobId).map(d=>d.jobId!)
 );
 const urgentReviewIds=jobs
  .filter(j=>reviewPendingIds.has(j.id)&&(dueNowIds.has(j.id)||j.deadline<=preview.slot))
  .map(j=>j.id);

 let disabled=false;
 let disabledReason:string|null=null;
 if(busy){
  disabled=true;
  disabledReason=tr('操作进行中','Operation in progress');
 }else if(arranging){
  disabled=true;
  disabledReason=resolveReasonCopy('arranging',english);
 }else if(preview.blocked){
  disabled=true;
  disabledReason=resolveReasonCopy(preview.blocked,english);
 }

 const working=preview.working.map(f=>{
  if(f.reason==='night-batch')return toFactRow(f,workLabel(jobs,f.jobId!,english,f)+' · '+resolveReasonCopy(f.reason,english)+' '+f.amount+' U · ¥'+f.electricity!.toFixed(2));
  const who=actorName(f.actorId);
  const j=f.jobId?` · ${workLabel(jobs,f.jobId,english,f)}`:'';
  return toFactRow(f,`${who}${j} · ${resolveReasonCopy(f.reason,english)}`);
 });

 const resting=preview.resting.map(f=>{
  const who=actorName(f.actorId);
  const amt=f.amount!==undefined?` (+${f.amount} ${tr('精力','E')})`:'';
  return toFactRow(f,`${who}${amt} · ${resolveReasonCopy(f.reason,english)}`);
 });

 const recoverySkipped=preview.recoverySkipped.map(f=>
  toFactRow(f,`${actorName(f.actorId)} · ${resolveReasonCopy(f.reason,english)}`)
 );

 const waiting=preview.waiting.map(f=>{
  const j=workLabel(jobs,f.jobId,english,f);
  return toFactRow(f,j?`${j} · ${resolveReasonCopy(f.reason,english)}`:resolveReasonCopy(f.reason,english));
 });

 const stops=preview.stops.map(f=>{
  const who=actorName(f.actorId);
  const amount=f.amount===undefined?'':tr(' · 缺 '+f.amount,' · Short by '+f.amount)+(f.unit==='quota'?' T':' U');
  const until=f.until===undefined?'':tr(' · 最晚槽位 '+f.until,' · Last slot '+f.until);
  const j=f.jobId?` (${workLabel(jobs,f.jobId,english,f)})`:'';
  return toFactRow(f,`${who}${j} · ${resolveReasonCopy(f.reason,english)}${amount}${until}`);
 });

 const deadlines=preview.deadlines.map(f=>
  toFactRow(f,`${workLabel(jobs,f.jobId,english,f)} · ${resolveReasonCopy(f.reason,english)}`)
 );

 const bills=preview.bills.map(f=>{
  const amt=f.amount!==undefined?` ¥${f.amount.toFixed(0)}`:'';
  return toFactRow(f,`${resolveReasonCopy(f.reason,english)}${amt}`);
 });

 const allFacts:Fact[]=[
  ...preview.working,
  ...preview.resting,
  ...preview.recoverySkipped,
  ...preview.waiting,
  ...preview.stops,
  ...preview.deadlines,
  ...preview.bills
 ];
 const firstConditional=allFacts.find(f=>f.certainty==='conditional');
 const conditionalNote=firstConditional?.certainty==='conditional'
  ?resolveReasonCopy(firstConditional.conditions[0],english)
  :null;

 const nightNoOvertime=preview.slot%4>=2&&preview.working.length===0&&!preview.blocked;

 let subtitle:string;
 if(busy){
  subtitle=tr('正在处理操作…','Processing action…');
 }else if(arranging){
  subtitle=tr('先完成办公室布置','Finish office layout first');
 }else if(preview.blocked==='bankrupt'){
  subtitle=tr('工作室待重整','Studio requires restart');
 }else if(preview.blocked==='arena-halftime'){
  subtitle=resolveReasonCopy(preview.blocked,english);
 }else if(preview.blocked==='pending-choice'){
  subtitle=tr('待处理事件抉择','Resolve pending event');
 }else if(preview.blocked==='ending'){
  subtitle=tr('本周目已终局','Run completed');
 }else if(urgentReviewIds.length>0){
  subtitle=tr(`${urgentReviewIds.length} 单待验收且即将逾期`,`${urgentReviewIds.length} review due now`);
 }else if(preview.stops.length>0){
  subtitle=tr(`${preview.stops.length} 处算力预警停工`,`${preview.stops.length} capacity/quota stall`);
 }else if(reviewPendingIds.size>0){
  subtitle=tr(`${reviewPendingIds.size} 单待验收结算`,`${reviewPendingIds.size} ready for review`);
 }else if(preview.working.some(f=>f.reason==='night-batch')){
  subtitle=tr('机房深夜批处理','Off-peak batch');
 }else if(preview.working.length>0){
  subtitle=tr(`${preview.working.length} 项执行推进中`,`${preview.working.length} active worker pass`);
 }else if(preview.slot%4>=2){
  subtitle=tr('晚间无加班 · 休整时段','Evening rest · no work');
 }else if(preview.waiting.length>0){
  subtitle=tr(`${preview.waiting.length} 项等待安排`,`${preview.waiting.length} waiting action`);
 }else{
  subtitle=tr('全员休整 · 可接单或安排','All idle · Ready for briefs');
 }

 return {
  label,
  subtitle,
  disabled,
  disabledReason,
  urgentReviewIds,
  slot:preview.slot,
  nextSlot:preview.nextSlot,
  blocked:preview.blocked,
  nightNoOvertime,
  conditionalNote,
  working,
  resting,
  recoverySkipped,
  waiting,
  stops,
  deadlines,
  bills
 };
}

export interface ActivityPreviewSummary {
 legal:boolean;
 errorText:string|null;
 tags:string[];
 compactText:string;
 occupiedSlots:number;
 skipsNightRecovery:boolean;
 joinsOvertime:boolean;
 relocatesTo:string|null;
}

function sceneLabel(scene:string,english:boolean):string{
 if(scene==='expedition')return english?'Expedition':'远征中';
 const entry=sceneText[scene as keyof typeof sceneText];
 return entry?entry[english?1:0]:scene;
}

/** Pure formatter over GameSession.previewActivity(Command) without local rule calculation. */
export function describeActivityPreview(preview:ActivityPreview,english:boolean):ActivityPreviewSummary{
 const tr=(zh:string,en:string)=>english?en:zh;
 const tags:string[]=[];
 if(preview.cash!==0)tags.push(`${preview.cash>0?'−':'+'}¥${Math.abs(preview.cash)}`);
 if(preview.research!==0)tags.push(`${preview.research>0?'−':'+'}${Math.abs(preview.research)} RP`);

 let maxOccupied=0;
 let skipsNight=false;
 let joinsOvertime=false;
 let relocatesTo:string|null=null;

 for(const a of preview.actors){
  if(a.occupiedSlots>maxOccupied)maxOccupied=a.occupiedSlots;
  if(a.skipsNightRecovery)skipsNight=true;
  if(a.joinsOvertime)joinsOvertime=true;
  if(a.relocatesTo&&!relocatesTo)relocatesTo=a.relocatesTo;
 }

 if(!preview.legal){
  const errMsg=preview.error?resolveReasonCopy(preview.error,english):tr('当前条件未满足','Action unavailable');
  return {
   legal:false,
   errorText:errMsg,
   tags,
   compactText:errMsg,
   occupiedSlots:maxOccupied,
   skipsNightRecovery:skipsNight,
   joinsOvertime,
   relocatesTo
  };
 }

 const firstOccupied=preview.actors.find(a=>a.occupiedSlots>0);
 if(firstOccupied){
  tags.push(
   firstOccupied.occupiesUntil!==null
    ?tr(`占用 ${firstOccupied.occupiedSlots} 时段（至槽位 ${firstOccupied.occupiesUntil}）`,`Occupies ${firstOccupied.occupiedSlots} slots (until slot ${firstOccupied.occupiesUntil})`)
    :tr(`占用 ${firstOccupied.occupiedSlots} 时段`,`Occupies ${firstOccupied.occupiedSlots} slots`)
  );
 }else if(joinsOvertime){
  tags.push(tr('加入本槽夜间加班','Joins overtime this slot'));
 }else{
  tags.push(tr('0 槽 · 不占用个人时段','0 slots · Free action'));
 }

 if(relocatesTo){
  const dest=sceneLabel(relocatesTo,english);
  tags.push(tr(`移至${dest}`,`Moves to ${dest}`));
 }

 if(skipsNight){
  tags.push(resolveReasonCopy('sleep-skipped-by-activity',english));
 }

 for(const [effects,sign] of [[preview.gains,'+'],[preview.losses,'−']] as const){
  const counts=new Map<string,number>();
  for(const {amount,unit} of effects){
   if(!unit||amount===undefined)continue;
   const label=unit==='energy'?tr('精力','Energy'):unit==='mood'?tr('心情','Mood'):unit==='affinity'?tr('好感','Affinity'):unit;
   const text=label+' '+sign+amount;
   counts.set(text,(counts.get(text)??0)+1);
  }
  for(const [text,count] of counts)tags.push(count===1?text:text+tr('（'+count+' 人）',' ('+count+' teammates)'));
 }

 return {
  legal:true,
  errorText:null,
  tags,
  compactText:tags.join(' · '),
  occupiedSlots:maxOccupied,
  skipsNightRecovery:skipsNight,
  joinsOvertime,
  relocatesTo
 };
}

export function actorStopKindFromPreview(stops:NextPeriodPreview['stops']|undefined,actorId:string):'cloud'|'local'|null{
 const stop=stops?.find(s=>s.actorId===actorId);
 if(!stop)return null;
 return stop.reason==='local-capacity'?'local':'cloud';
}

export function stableDraftKey(jobId:string,members:readonly Member[]):string{
 const sorted=[...members].sort((a,b)=>a.character<b.character?-1:a.character>b.character?1:0);
 return `${jobId}:${sorted.map(m=>`${m.character}:${m.role}:${m.mode}`).join('|')}`;
}

export function formatFactLine(fact:Fact,english:boolean):string{
 const label=resolveReasonCopy(fact.reason,english);
 if(fact.amount===undefined)return label;
 const amountText=fact.unit==='cash'
  ?`¥${fact.amount.toFixed(fact.amount%1===0?0:2)}`
  :fact.unit==='quota'
   ?`${fact.amount} T`
   :fact.unit==='capacity'
    ?`${fact.amount} ${english?'local':'本地'}`
    :`${fact.amount}`;
 return `${label} · ${amountText}`;
}

export interface CandidateDelta {
 workSlotsDelta:number|null;
 cloudDelta:number|null;
 localDelta:number|null;
 qualityFloorDelta:number|null;
 qualityCeilingDelta:number|null;
}

type AssignmentForecastValue=NonNullable<ReturnType<GameSession['previewAssignment']>['forecast']>;

/** Computes display deltas between a suggested plan and the player's current valid draft forecast. */
export function computeCandidateDelta(
 candidate:AssignmentSuggestion,
 draftForecast:AssignmentForecastValue|null
):CandidateDelta{
 if(!draftForecast){
  return {workSlotsDelta:null,cloudDelta:null,localDelta:null,qualityFloorDelta:null,qualityCeilingDelta:null};
 }
 const cq=candidate.forecast.quality;
 const dq=draftForecast.quality;
 return {
  workSlotsDelta:candidate.forecast.workSlots-draftForecast.workSlots,
  cloudDelta:Number((candidate.forecast.cloud-draftForecast.cloud).toFixed(2)),
  localDelta:Number((candidate.forecast.local-draftForecast.local).toFixed(2)),
  qualityFloorDelta:cq?.[0]!==undefined&&dq?.[0]!==undefined?cq[0]-dq[0]:null,
  qualityCeilingDelta:cq?.[1]!==undefined&&dq?.[1]!==undefined?cq[1]-dq[1]:null
 };
}

export interface TeamDuoDisplay {
 duo:LivingDuoView;
 def:DuoDef;
 state:'locked'|'inactive'|'active';
 reason:string;
 statusZh:string;
 statusEn:string;
 reasonZh:string;
 reasonEn:string;
}

/** Formats core GameSession.explainTeamDuos() output without duplicating any duo rule logic in UI. */
export function formatDuoEvaluations(
 explanation:DuoExplanation,
 view:GameView,
 catalog:LivingContent,
 teamActorIds?:ReadonlySet<string>
):TeamDuoDisplay[]{
 const out:TeamDuoDisplay[]=[];
 for(const item of explanation.duos){
  if(item.reason==='duo-team-missing'&&!teamActorIds)continue;
  const duo=view.living.duos.find(d=>d.id===item.duoId);
  const def=catalog.duos.find(d=>d.id===item.duoId);
  if(!duo||!def)continue;
  if(teamActorIds&&!duo.actors.every(id=>teamActorIds.has(id)))continue;

  if(item.state==='locked'){
   const rem=Math.max(0,def.minDeliveries-duo.sharedDeliveries);
   out.push({
    duo,
    def,
    state:'locked',
    reason:item.reason,
    statusZh:'未解锁',
    statusEn:'Locked',
    reasonZh:rem===0?'同队交付已达标，前往伙伴档案召开搭档茶会解锁':`还差 ${rem} 次同队交付可召开茶会解锁`,
    reasonEn:rem===0?'Co-deliveries met; host duo tea in Partner Profile to unlock':`${rem} more co-delivery needed for duo tea`
   });
   continue;
  }

  if(item.state==='active'){
   out.push({
    duo,
    def,
    state:'active',
    reason:item.reason,
    statusZh:'当前生效',
    statusEn:'Active',
    reasonZh:duo.desc,
    reasonEn:duo.descEn
   });
   continue;
  }

  const clarifyOnly=item.reason==='duo-clarification-only';
  out.push({
   duo,
   def,
   state:'inactive',
   reason:item.reason,
   statusZh:clarifyOnly?'仅澄清生效':'当前不生效',
   statusEn:clarifyOnly?'Clarify only':'Inactive',
   reasonZh:clarifyOnly||item.reason==='duo-conditions-unmet'||item.reason==='duo-mode-mismatch'
    ?`${resolveReasonCopy(item.reason,false)}（${duo.desc}）`
    :resolveReasonCopy(item.reason,false),
   reasonEn:clarifyOnly||item.reason==='duo-conditions-unmet'||item.reason==='duo-mode-mismatch'
    ?`${resolveReasonCopy(item.reason,true)} (${duo.descEn})`
    :resolveReasonCopy(item.reason,true)
  });
 }
 return out;
}

const JOB_TEMPLATE_ART_SLOTS:Readonly<Record<string,string>>={
 menu:'outcome-tea-menu',
 translation:'outcome-cafe-sign',
 website:'outcome-community-web',
 'website-small':'outcome-community-web',
 'website-phased':'outcome-community-web',
 signup:'outcome-community-web',
 'incubator-build':'outcome-bookshop-system',
 'incubator-guide':'outcome-bookshop-guide'
};

/** Maps a commission template to its frozen Art-Batch 7 outcome slot ID, falling back to workshop-display. */
export function artSlotForJobTemplate(template:string|undefined):string{
 if(!template)return 'outcome-workshop-display';
 return JOB_TEMPLATE_ART_SLOTS[template]??'outcome-workshop-display';
}

export function receiptKey(
 receipt:Pick<ExperienceView['receipts'][number],'jobId'|'phase'|'occurrence'>
):string{
 return `${receipt.jobId}:${receipt.phase}:${receipt.occurrence}`;
}

export function findLatestJobReceipt(
 receipts:readonly ExperienceView['receipts'][number][],
 jobId:string,
 phase?:number
):ExperienceView['receipts'][number]|undefined{
 for(let i=receipts.length-1;i>=0;i--){
  const r=receipts[i]!;
  if(r.jobId!==jobId)continue;
  if(phase!==undefined&&r.phase!==phase)continue;
  return r;
 }
 return undefined;
}
