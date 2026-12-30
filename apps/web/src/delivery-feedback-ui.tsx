import {useEffect,useRef,useState} from 'preact/hooks';
import type {ExperienceView,GameView} from 'oot-platform';
import {findLatestJobReceipt} from './experience-adapter.js';
import {ExperienceArtSlot} from './experience-art-slot.js';
import {experienceDuoCopy,experienceReceiptCopy} from './experience-copy.js';
import {Dialog} from './dialog.js';
import {GameGlyph} from './game-glyphs.js';
import {Icon} from './icons.js';
import {BrassCornerFrame,formatSealScore} from './ornaments.js';
import {GameNumeral,WaxStarBurst} from './game-numerals.js';
import {playFoley,readAudioPrefs} from './audio-foley.js';
import {emitDeliveryCoinFlyaway} from './particle-flyaway.js';
import {downloadShareCardPng, resolveSharePosterAvatarArt} from './share-card-exporter.js';
import {resolveClientPersona} from './living-adapter.js';
import type {ClientPersonaDef,LivingContent,LivingView} from './living-adapter.js';
import {rigId} from './art/appearance.js';
import {resolveExpressionAvatarArt} from './art/portrait-resolver.js';
import {resolveClientAvatarArt,resolveCommissionOutcomeSlot} from './art/story-expansion-resolver.js';
import {stampSealCrestArt} from './generated-art.js';
import {scopeReply} from './m7-notes.js';
import {names} from './presentation.js';
import {buildTipText} from './tooltip-copy.js';

export interface DeliveryDuoStageNote {
 duoId:string;
 titleZh:string;
 titleEn:string;
 lines:{speaker:string;zh:string;en:string}[];
}

export type ReceiptAssessment=NonNullable<ExperienceView['receipts'][number]['assessment']>;

export interface DeliveryFeedbackPayload {
 job:GameView['jobs'][number];
 assessment:ReceiptAssessment|null;
 cashDelta:number;
 action:'deliver'|'rework';
 outcome:'passed'|'rework'|'failed';
 persona?:ClientPersonaDef|undefined;
 receipt?:ExperienceView['receipts'][number]|undefined;
 projectId?:string|undefined;
 duoStages:DeliveryDuoStageNote[];
}

export function buildDeliveryFeedbackPayload(
 beforeCash:number,
 afterView:GameView,
 expView:ExperienceView,
 livingCatalog:LivingContent,
 livingView:LivingView,
 jobId:string,
 action:'deliver'|'rework'
):DeliveryFeedbackPayload|null{
 const rawJob=afterView.jobs.find(j=>j.id===jobId);
 if(!rawJob)return null;
 const receipt=findLatestJobReceipt(expView.receipts,jobId);
 const assessment:ReceiptAssessment|null=receipt?.assessment
  ?{
    quality:receipt.assessment.quality,
    passQuality:receipt.assessment.passQuality,
    qualityLines:[...receipt.assessment.qualityLines] as typeof rawJob.qualityLines,
    qualityBreakdown:{...receipt.assessment.qualityBreakdown}
   }
  :null;
 const job:GameView['jobs'][number]=assessment
  ?{
    ...rawJob,
    quality:assessment.quality,
    passQuality:assessment.passQuality,
    qualityLines:assessment.qualityLines,
    qualityBreakdown:assessment.qualityBreakdown
   }
  :rawJob;
 const hasPassed=!!receipt?.facts.some(f=>f.certainty==='certain'&&f.reason==='delivery-passed');
 const hasRework=action==='rework'||!!receipt?.facts.some(f=>f.certainty==='certain'&&f.reason==='delivery-rework');
 const outcome:DeliveryFeedbackPayload['outcome']=hasRework?'rework':(hasPassed||rawJob.status==='delivered'||rawJob.status==='waiting')?'passed':'failed';
 const receiptCopy=experienceReceiptCopy(receipt,job);
 const duoStages:DeliveryDuoStageNote[]=[];
 if(outcome==='passed'){
  for(const duo of livingView.duos){
   if(!duo.actors.every(id=>receiptCopy.participants.includes(id)))continue;
   const copy=experienceDuoCopy('first-shared-delivery',duo,expView,{jobs:afterView.jobs});
   if(copy.lines.length>0){
    duoStages.push({
     duoId:duo.id,
     titleZh:duo.title,
     titleEn:duo.titleEn,
     lines:copy.lines
    });
   }
  }
 }
 const linkedProject=afterView.projects.find(p=>p.job===jobId)?.id;
 return {
  job,
  assessment,
  cashDelta:afterView.cash-beforeCash,
  action,
  outcome,
  persona:resolveClientPersona(livingCatalog,job),
  receipt,
  ...(linkedProject?{projectId:linkedProject}:{}),
  duoStages
 };
}

function prefersReducedMotionNow():boolean{
 if(typeof document!=='undefined'&&document.documentElement.dataset.motion==='still')return true;
 if(typeof window==='undefined'||typeof window.matchMedia!=='function')return false;
 return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function DeliveryFeedbackModal({
 payload,
 view,
 english,
 still,
 returnFocus,
 close
}:{
 payload:DeliveryFeedbackPayload;
 view?:GameView|undefined;
 english:boolean;
 still:boolean;
 returnFocus?:()=>HTMLElement|null;
 close:()=>void;
}){
 const tr=(zh:string,en:string)=>english?en:zh;
 const instantStatic=still||prefersReducedMotionNow();
 const continueBtnRef=useRef<HTMLButtonElement>(null);
 const [hitStopPhase,setHitStopPhase]=useState<'slam'|'freeze'|'burst'>(instantStatic?'burst':'slam');

 useEffect(()=>{
  if(typeof window==='undefined')return;
  requestAnimationFrame(()=>continueBtnRef.current?.focus({preventScroll:true}));
  if(instantStatic){
   setHitStopPhase('burst');
   return;
  }
  setHitStopPhase('slam');
  // 140ms wax-seal impact -> 45ms Hit-Stop freeze -> radial star burst & card micro-shake
  const tFreeze=globalThis.setTimeout(()=>{
   setHitStopPhase('freeze');
   playFoley('stamp',readAudioPrefs().sfx);
  },140);
  const tBurst=globalThis.setTimeout(()=>{
   setHitStopPhase('burst');
   if(payload.outcome==='passed'&&payload.cashDelta>0){
    emitDeliveryCoinFlyaway(payload.cashDelta,null,instantStatic);
   }
  },185);
  return()=>{
   globalThis.clearTimeout(tFreeze);
   globalThis.clearTimeout(tBurst);
  };
 },[payload,instantStatic]);

 const {job,assessment,cashDelta,action,outcome,persona,receipt,projectId,duoStages}=payload;
 const receiptCopy=experienceReceiptCopy(receipt,job);
 const linkedProjId=projectId??view?.projects.find(p=>p.job===job.id)?.id;
 const slotId=resolveCommissionOutcomeSlot(job.template,undefined,linkedProjId);
 const gradeTier:'excellent'|'good'|'pass'|'fail'=outcome==='rework'||outcome==='failed'
  ?'fail'
  :assessment===null
   ?'pass'
   :assessment.quality>=(assessment.qualityLines[2]??90)
    ?'excellent'
    :assessment.quality>=(assessment.qualityLines[1]??75)
     ?'good'
     :'pass';
 const sealBadge=outcome==='rework'
  ?tr('返工修正','Rework')
  :outcome==='failed'
   ?tr('违约结案','Breached')
   :gradeTier==='excellent'
    ?tr('出色评级','Excellent')
    :gradeTier==='good'
     ?tr('优良评级','Good')
     :tr('达标验收','Accepted');
 const outcomeTitle=outcome==='rework'
  ?tr('打回返工修正','Returned for rework')
  :outcome==='failed'
   ?tr('未通过验收','Contract breached')
   :gradeTier==='excellent'
    ?tr('出色交付 · 客户盛赞','Excellent delivery')
    :gradeTier==='good'
     ?tr('优良交付 · 顺利验收','Good delivery')
     :tr('达标交付 · 验收盖章','Delivery accepted');
 const sealScore=assessment!==null
  ?formatSealScore(assessment.quality,assessment.passQuality,assessment.qualityLines)
  :null;
 const scoreSummaryText=assessment!==null
  ?tr(`Q ${assessment.quality} / 验收线 ${assessment.passQuality}`,`Q ${assessment.quality} / Pass ${assessment.passQuality}`)
  :sealBadge;
 const cashSigned=`${cashDelta>=0?'+':'−'}¥${Math.abs(cashDelta).toFixed(2)}`;
 const avatarSrc=persona?resolveClientAvatarArt(persona.id):null;
 const crewEmotion=outcome==='passed'?'happy':'flustered';
 const showStars=!instantStatic&&outcome==='passed'&&hitStopPhase==='burst';
 const shakingCard=!instantStatic&&hitStopPhase==='burst';

 return (
  <Dialog
   english={english}
   system
   className="ui2-delivery-dialog"
   title={english?job.titleEn:job.title}
   close={close}
   {...(returnFocus?{returnFocus}:{})}
  >
   <div
    class={`ui3-payoff-card ui4-cold-press-paper${shakingCard?' is-hitstop-shake':''}`}
    data-still={instantStatic?'true':'false'}
    data-hitstop={hitStopPhase}
    data-outcome={outcome}
   >
    <BrassCornerFrame/>
    <div class="ui3-payoff-art-frame">
     <ExperienceArtSlot
      slotId={slotId}
      variant="outcome"
      english={english}
      state={outcome==='passed'?'delivered':'neutral'}
      badgeText={sealBadge}
      title={outcomeTitle}
      subtitle={scoreSummaryText}
     />
     <div class="ui4-wax-seal-anchor">
      <WaxStarBurst active={showStars}/>
      <div
       class={`ui3-wax-seal-stamp ${gradeTier==='fail'?'is-fail':''}${hitStopPhase==='freeze'&&!instantStatic?' is-hitstop-freeze':''}`}
       data-tip={buildTipText({
        title:`${sealBadge} · ${scoreSummaryText}`,
        lines:[
         english?receiptCopy.en:receiptCopy.zh,
         receiptCopy.review?(english?receiptCopy.review.en:receiptCopy.review.zh):null,
         assessment&&assessment.qualityBreakdown.event!==0
          ?`${tr('事件修正','Events')}: ${assessment.qualityBreakdown.event>0?`+${assessment.qualityBreakdown.event}`:`−${Math.abs(assessment.qualityBreakdown.event)}`}`
          :null,
         assessment?`${tr('未澄清扣分','Hidden penalty')}: -${assessment.qualityBreakdown.hiddenPenalty} · ${tr('缺陷扣分','Defect penalty')}: -${assessment.qualityBreakdown.defectPenalty}`:null
        ]
       })}
      >
       <img src={stampSealCrestArt} alt="" aria-hidden="true"/>
       <span>{sealBadge}</span>
       <strong {...(sealScore&&sealScore.decimals>0?{'data-decimal':'true'}:{})}>
        {assessment!==null&&sealScore!==null?(
         <GameNumeral value={sealScore.value} decimals={sealScore.decimals} tone="gold" roll still={instantStatic}/>
        ):(
         outcome==='passed'?'✓':'!'
        )}
       </strong>
      </div>
     </div>
    </div>

    {persona&&(
     <div class="ui2-client-card">
      <div class="ui2-client-avatar">{avatarSrc&&<img src={avatarSrc} alt=""/>}</div>
      <div>
       <b>{english?persona.nameEn:persona.name} · <small>{english?persona.roleEn:persona.role}</small></b>
       <p>“{(outcome==='passed'&&scopeReply(job,english))||persona.quotes[gradeTier][english?1:0]}”</p>
      </div>
     </div>
    )}

    {duoStages.length>0&&(
     <div class="ui3-job-kpi-bar">
      {duoStages.map(duo=>(
       <span
        key={duo.duoId}
        class="ui3-kpi-pill is-reward"
        data-duo-id={duo.duoId}
        data-tip={buildTipText({
         title:tr(duo.titleZh,duo.titleEn),
         lines:duo.lines.map(l=>`${names[l.speaker]??l.speaker}: “${english?l.en:l.zh}”`)
        })}
       >
        <Icon name="link"/> {tr(duo.titleZh,duo.titleEn)}
       </span>
      ))}
     </div>
    )}

    <footer class="ui3-payoff-bottom">
     <div class="ui3-payoff-crew">
      {receiptCopy.participants.map(id=>(
       <img
        key={id}
        src={resolveExpressionAvatarArt(view?rigId(view,id):id,crewEmotion)}
        alt={names[id]??id}
        data-tip={buildTipText({
         title:names[id]??id,
         tag:outcome==='passed'?tr('参与交付','Delivered'):tr('待修正','Rework')
        })}
       />
      ))}
      <b
       class={`ui3-payoff-cash ${cashDelta<0?'is-down':''}`}
       data-tip={buildTipText({
        title:tr('本单合同净现金变动','Net Contract Cash Delta'),
        tag:cashSigned,
        note:action==='rework'
         ?tr('返工阶段现金变动 ¥0.00，当前不扣违约金','¥0.00 cash change on rework; no breach penalty charged')
         :tr('入账为合同尾款净额（非经营利润）；已消耗云配额与周结电费不重复扣款','Net contract settlement (not operating profit); prior quota & electricity are not double-charged')
       })}
      >
       <GameNumeral
        value={Math.abs(cashDelta)}
        prefix={cashDelta>=0?'+¥':'−¥'}
        decimals={2}
        tone={cashDelta>=0?'emerald':'crimson'}
        roll
        still={instantStatic}
       />
      </b>
     </div>
     <div class="ui5-payoff-actions">
      <button
       type="button"
       class="ui5-share-poster-btn"
       data-share-poster="delivery"
       onClick={()=>{
        const quoteText=persona?((outcome==='passed'&&scopeReply(job,english))||persona.quotes[gradeTier][english?1:0]):(english?receiptCopy.en:receiptCopy.zh);
        void downloadShareCardPng({
         kind:'delivery',
         english,
         badgeText:sealBadge,
         headline:english?job.titleEn:job.title,
         subtitle:outcomeTitle,
         quote:quoteText,
         dayLabel:scoreSummaryText,
         sealText:sealScore?String(sealScore.value):sealBadge.slice(0,4),
         filenameSlug:`delivery-${job.id}`,
         avatarUrls:receiptCopy.participants.map(id=>
          resolveSharePosterAvatarArt(view,id,resolveExpressionAvatarArt(view?rigId(view,id):id,crewEmotion))
         ),
         metrics:[
          {label:tr('最终质量','Quality'),value:assessment?`${assessment.quality}`:'—'},
          {label:tr('验收标准','Pass Line'),value:assessment?`${assessment.passQuality}`:`${job.passQuality}`},
          {label:tr('净现金变动','Net Cash'),value:cashSigned},
          {label:tr('交付班底','Crew'),value:`${receiptCopy.participants.length}`}
         ]
        });
       }}
      >
       <GameGlyph name="share-poster" size={15}/> <span>{tr('保存海报','Save Poster')}</span>
      </button>
      <button
       ref={continueBtnRef}
       type="button"
       class="primary ui2-delivery-close"
       onClick={close}
      >
       {tr('盖章归档','Continue')}
      </button>
     </div>
    </footer>
   </div>
  </Dialog>
 );
}
