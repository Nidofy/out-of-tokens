import type {RefObject} from 'preact';
import {useLayoutEffect,useMemo,useRef,useState} from 'preact/hooks';
import type {GameView} from 'oot-platform';
import {Icon} from './icons.js';
import {PeriodClockIcon,PeriodDots} from './ornaments.js';
import type {HubPanel} from './ui2-logic.js';
import type {FormattedAdvanceInfo} from './experience-adapter.js';
import {AdvancePreviewPopover} from './advance-preview-ui.js';

import type {AudioPrefs} from './audio-foley.js';
import {SaveStatusPill} from './save-status-ui.js';
import type {UiSaveStatus} from './save-status-ui.js';

export interface FloatDelta {
 id:number;
 kind:'cash'|'quota'|'rp';
 text:string;
 positive:boolean;
}

type HudBarProps={
 view:GameView;
 english:boolean;
 dark:boolean;
 still:boolean;
 locked:boolean;
 hud:'board'|'view'|'more'|null;
 panel:HubPanel|null;
 dockHidden?:boolean;
 placeLabel:string;
 chapterTitle:string;
 advance:FormattedAdvanceInfo;
 deltas:FloatDelta[];
 unreadThreads:number;
 teaReady:boolean;
 cityAttention?:boolean;
 audioPrefs:AudioPrefs;
 saveStatus:UiSaveStatus;
 onDismissDelta:(id:number)=>void;
 onOpenHud:(next:'board'|'view'|'more')=>void;
 onOpenMap:()=>void;
 onOpenChat:()=>void;
 onTeaBreak:()=>void;
 onOpenStudioFinance:()=>void;
 onOpenPanel:(next:HubPanel)=>void;
 onWarmDock?:()=>void;
 onOpenOffice:()=>void;
 onOpenSaves:()=>void;
 onOpenSettings:()=>void;
 onToggleLocale:()=>void;
 onToggleTheme:()=>void;
 onToggleSfx:()=>void;
 onToggleAmbience:()=>void;
 onAdvance:()=>void;
 onOpenJob:(id:string)=>void;
 moreTrigger:RefObject<HTMLButtonElement|null>;
 boardTrigger:RefObject<HTMLButtonElement|null>;
 chatTrigger:RefObject<HTMLButtonElement|null>;
 jobsTrigger:RefObject<HTMLButtonElement|null>;
};

export function HudBar(props:HudBarProps){
 const {view,english,dark,still,locked,hud,panel,dockHidden=false,placeLabel,chapterTitle,advance,deltas,unreadThreads,teaReady,cityAttention=false,audioPrefs,saveStatus,jobsTrigger}=props;
 const dockRef=useRef<HTMLElement>(null);
 useLayoutEffect(()=>{if(dockRef.current)dockRef.current.inert=dockHidden;},[dockHidden]);
 const cbRef=useRef(props);
 cbRef.current=props;
 const tr=(zh:string,en:string)=>english?en:zh;
 const p=view.campaign!;
 const [confirmAdvance,setConfirmAdvance]=useState(false);
 const [previewOpen,setPreviewOpen]=useState(false);
 const previewTriggerRef=useRef<HTMLButtonElement>(null);
 const slotInWeek=view.absoluteSlot%28,daysToWeekly=Math.max(1,Math.ceil((28-slotInWeek)/4));
 const periodNames=[tr('上午','Morning'),tr('下午','Afternoon'),tr('晚上','Evening'),tr('深夜','Night')];
 const reviewCount=view.jobs.filter(j=>j.status==='review').length;
 const alertCount=reviewCount+(view.liquidCash<0?1:0)+(view.debtDue>0&&view.absoluteSlot<view.debtSlot?1:0);

 const handleAdvance=()=>{
  if(cbRef.current.advance.disabled)return;
  if(cbRef.current.advance.urgentReviewIds.length>0&&!confirmAdvance){
   setConfirmAdvance(true);
   return;
  }
  setConfirmAdvance(false);
  cbRef.current.onAdvance();
 };

 const headerAndPopover=useMemo(()=>(
  <>
   <header class="studio-hud ui2-hud">
    <div class="ui2-clock-pill" title={tr(`第${view.day}天 · 距周结约 ${daysToWeekly} 天`,`Day ${view.day} · Weekly bill in ~${daysToWeekly}d`)}>
     <PeriodClockIcon slot={view.absoluteSlot}/>
     <span class="village-time">{tr('第','Day ')}{view.day}{tr('天','')} · {periodNames[view.absoluteSlot%4]}</span>
     <PeriodDots slot={view.absoluteSlot}/>
     <small class="ui2-week-countdown">{tr(`周结${daysToWeekly}d`,`Bill ${daysToWeekly}d`)}</small>
    </div>
    <button class="hud-place" title={`${chapterTitle} · ${cityAttention?tr('算力城有待答辩或待签约事项','Silicon Metro has a hearing or offer waiting'):tr('打开园区地图','Open studio map')}`} onClick={()=>cbRef.current.onOpenMap()}>
     <Icon name="pin"/><span>{placeLabel}</span>{cityAttention&&<i class="hud-badge" aria-label={tr('算力城待处理','City action needed')}/>}
    </button>
    <div class="hud-resources ui2-resources">
     <button class={view.liquidCash<0?'is-crisis':''} aria-label={tr(`账面现金 ¥${view.cash.toFixed(0)}，净偿付资金 ¥${view.liquidCash.toFixed(0)}`,`Cash ¥${view.cash.toFixed(0)}, net solvency ¥${view.liquidCash.toFixed(0)}`)} title={tr(`账面现金 ¥${view.cash.toFixed(0)} · 净偿付资金 ¥${view.liquidCash.toFixed(0)}`,`Cash ¥${view.cash.toFixed(0)} · Net solvency ¥${view.liquidCash.toFixed(0)}`)} onClick={()=>cbRef.current.onOpenStudioFinance()}>
      {view.liquidCash<0?<Icon name="warning"/>:<Icon name="wallet"/>}
      <span>¥{view.cash.toFixed(0)}</span>
     </button>
     <button aria-label={tr('云端额度','Cloud quota')} title={tr('云端算力额度 · 点击管理','Cloud compute quota · Manage')} onClick={()=>cbRef.current.onOpenStudioFinance()}>
      <Icon name="bolt"/>
      <span>{(view.quota+view.purchased).toFixed(0)} T</span>
     </button>
     <button class="hud-local-cap" aria-label={tr('单槽本地算力上限','Local capacity per slot')} title={tr('单槽本地算力上限','Local compute capacity')} onClick={()=>cbRef.current.onOpenStudioFinance()}>
      <Icon name="chip"/>
      <span>{view.localCapacity}</span>
     </button>
     <button class="hud-rep-rp" aria-label={tr(`声望 ${view.reputation}，研发点 ${p.research} RP`,`Reputation ${view.reputation}, ${p.research} RP`)} title={tr(`声望 ${view.reputation} · 研发点 ${p.research} RP`,`Reputation ${view.reputation} · ${p.research} RP`)} onClick={()=>cbRef.current.onOpenPanel('studio')}>
      <Icon name="star"/>
      <span>{view.reputation} · {p.research} RP</span>
     </button>
     {!still&&deltas.length>0&&(
      <div class="ui2-delta-layer" aria-hidden="true">
       {deltas.map(d=><span key={d.id} class={`ui2-delta-pop ${d.positive?'is-up':'is-down'}`} onAnimationEnd={()=>cbRef.current.onDismissDelta(d.id)}>{d.text}</span>)}
      </div>
     )}
    </div>
    <span class="hud-spacer"/>
    <SaveStatusPill status={saveStatus} english={english} onClick={()=>cbRef.current.onOpenSaves()}/>
    <button ref={cbRef.current.chatTrigger} class="ui2-hud-icon" title={tr('工坊群聊 (C)','Team chat (C)')} aria-label={tr('工坊群聊 (C)','Team chat (C)')} onClick={()=>cbRef.current.onOpenChat()}>
     <Icon name="chat"/>{unreadThreads>0&&<i class="hud-badge"/>}
    </button>
    <button ref={cbRef.current.boardTrigger} class="ui2-hud-icon" title={tr('工作看板与待办','Work board & notices')} aria-label={tr('工作看板与待办','Work board & notices')} aria-expanded={hud==='board'} onClick={()=>cbRef.current.onOpenHud('board')}>
     <Icon name="notifications"/>{alertCount>0&&<i class="hud-badge"/>}
    </button>
    <button class="ui2-hud-icon" title={tr('视角控制','Scene camera')} aria-label={tr('视角控制','Scene camera')} aria-expanded={hud==='view'} onClick={()=>cbRef.current.onOpenHud('view')}>
     <Icon name="view"/>
    </button>
    <button ref={cbRef.current.moreTrigger} class="ui2-hud-icon" title={tr('工作室终端','Studio terminal')} aria-label={tr('工作室终端','Studio terminal')} aria-expanded={hud==='more'} onClick={()=>cbRef.current.onOpenHud('more')}>
     <Icon name="terminal"/>
    </button>
   </header>

   {hud==='more'&&(
    <section class="hud-popover ui2-terminal" aria-label={tr('工作室终端','Studio terminal')} onKeyDown={e=>{if(e.key==='Escape')cbRef.current.onOpenHud('more');}}>
     <header class="drawer-head">
      <h2><Icon name="terminal"/> {tr('工作室终端','Studio terminal')}</h2>
      <button aria-label={tr('关闭面板','Close panel')} onClick={()=>cbRef.current.onOpenHud('more')}><Icon name="close"/></button>
     </header>
     <div class="drawer-content ui2-terminal-body">
      <div class="ui2-terminal-card">
       <small>{tr(`第 ${p.chapter} 章 · ${chapterTitle}`,`Chapter ${p.chapter} · ${chapterTitle}`)}</small>
       <div class="ui2-terminal-stats">
        <span>{tr('净偿付资金','Net solvency')} <b>¥{view.liquidCash.toFixed(0)}</b></span>
        <span>{tr('声望','Reputation')} <b>{view.reputation}</b></span>
        <span>{tr('研发点','Research')} <b>{p.research} RP</b></span>
       </div>
      </div>
      <div class="ui2-terminal-grid">
       {view.office&&<button disabled={locked||p.scene!=='workshop'} title={p.scene!=='workshop'?tr('仅在工作室场景可布置','Available in workshop scene'):''} onClick={()=>cbRef.current.onOpenOffice()}><Icon name="decor"/><span>{tr('布置办公室','Arrange office')}</span></button>}
       <button disabled={locked||!teaReady} title={!teaReady&&p.scene!=='workshop'?tr('需在工作室场景举办','Available in workshop scene'):''} onClick={()=>{cbRef.current.onOpenHud('more');cbRef.current.onTeaBreak();}}><Icon name="cup"/><span>{(p.lastTeaDay??0)>=view.day?tr('今日已茶歇','Tea used'):tr('工坊茶歇 ¥80','Tea break ¥80')}</span></button>
       <button onClick={()=>cbRef.current.onOpenHud('board')}><Icon name="notifications"/><span>{tr('工作看板','Work board')}</span></button>
       <button onClick={()=>cbRef.current.onOpenMap()}><Icon name="map"/><span>{tr('园区地图','Studio map')}</span></button>
       <button onClick={()=>cbRef.current.onOpenSaves()}><Icon name="save"/><span>{tr('存档与备份','Saves')}</span></button>
       <button onClick={()=>cbRef.current.onOpenSettings()}><Icon name="settings"/><span>{tr('系统设置','Settings')}</span></button>
       <button onClick={()=>cbRef.current.onOpenPanel('journal')}><Icon name="book"/><span>{tr('事务所履历','Chronicle')}</span></button>
      </div>
      <div class="ui2-terminal-toggles">
       <button aria-pressed={english} onClick={()=>cbRef.current.onToggleLocale()}><Icon name="locale"/><span>{english?'English':'中文'}</span></button>
       <button aria-pressed={dark} onClick={()=>cbRef.current.onToggleTheme()}><Icon name={dark?'moon':'sun'}/><span>{dark?tr('深色模式','Dark mode'):tr('浅色模式','Light mode')}</span></button>
       <button aria-pressed={audioPrefs.sfx} onClick={()=>cbRef.current.onToggleSfx()}><Icon name={audioPrefs.sfx?'volume':'mute'}/><span>{audioPrefs.sfx?tr('音效 开','SFX on'):tr('音效 关','SFX off')}</span></button>
       <button aria-pressed={audioPrefs.ambience} onClick={()=>cbRef.current.onToggleAmbience()}><Icon name={audioPrefs.ambience?'volume':'mute'}/><span>{audioPrefs.ambience?tr('底噪 开','Ambience on'):tr('底噪 关','Ambience off')}</span></button>
      </div>
     </div>
    </section>
   )}
  </>
 ),[view,english,dark,still,locked,hud,placeLabel,chapterTitle,deltas,unreadThreads,teaReady,cityAttention,audioPrefs,saveStatus]);

 const advanceWrap=useMemo(()=>(
  <div class="ui2-advance-wrap">
   <AdvancePreviewPopover
    display={advance}
    open={previewOpen}
    english={english}
    onClose={()=>{setPreviewOpen(false);requestAnimationFrame(()=>previewTriggerRef.current?.focus({preventScroll:true}));}}
   />
   {confirmAdvance&&advance.urgentReviewIds[0]&&(
    <div class="ui2-advance-confirm" role="alert">
     <p><Icon name="warning"/> {tr('有待验收委托即将逾期，直接推进将按违约结算。','A commission awaiting review is due now. Advancing settles it as breached.')}</p>
     <div class="button-row">
      <button onClick={()=>{setConfirmAdvance(false);cbRef.current.onOpenJob(advance.urgentReviewIds[0]!);}}>{tr('先去验收','Review first')}</button>
      <button class="primary" onClick={()=>{setConfirmAdvance(false);cbRef.current.onAdvance();}}>{tr('仍推进','Proceed')}</button>
      <button onClick={()=>setConfirmAdvance(false)}>{tr('取消','Cancel')}</button>
     </div>
    </div>
   )}
   <div class="ui2-advance-row">
    <button
     ref={previewTriggerRef}
     type="button"
     class="ui2-advance-info-btn"
     aria-expanded={previewOpen}
     aria-label={tr('查看下一时段推进预览','Preview next period')}
     title={tr('展开下一时段预览（不推进）','Expand next period preview (does not advance)')}
     onClick={()=>setPreviewOpen(v=>!v)}
    >
     <Icon name="info"/>
    </button>
    <button class="advance-period ui2-advance-btn" disabled={advance.disabled} title={advance.disabledReason??advance.subtitle} onClick={handleAdvance} data-urgent={advance.urgentReviewIds.length>0}>
     <span class="ui2-advance-icon"><Icon name="play"/></span>
     <span class="ui2-advance-copy">
      <b>{advance.label}</b>
      <small>{advance.disabledReason??advance.subtitle}</small>
     </span>
    </button>
   </div>
  </div>
 ),[advance,previewOpen,confirmAdvance,english]);

 const dockNav=useMemo(()=>(
  <nav ref={dockRef} class="studio-dock ui2-dock" aria-hidden={dockHidden?'true':undefined} aria-label={tr('工作室导航','Studio navigation')} onPointerEnter={()=>cbRef.current.onWarmDock?.()}>
   {(['actors','jobs','studio','journal'] as const).map((id,i)=><button key={id} ref={id==='jobs'?jobsTrigger:null} aria-pressed={panel===id} onClick={()=>cbRef.current.onOpenPanel(id)}>
    <Icon name={['people','briefcase','home','book'][i]!}/>
    <span>{[tr('伙伴','Team'),tr('委托','Jobs'),tr('工作室','Studio'),tr('手账','Journal')][i]}</span>
    {id==='jobs'&&(reviewCount>0||cityAttention)&&<i class="dock-dot" aria-label={cityAttention?tr('算力城有待答辩或待签约事项','City hearing or signing due'):tr('有待验收委托','Review pending')}/>}
    {id==='studio'&&view.chapterGoal.ready&&<i class="dock-dot is-ready"/>}
   </button>)}
  </nav>
 ),[panel,dockHidden,english,reviewCount,cityAttention,view.chapterGoal.ready,jobsTrigger]);

 return (
  <>
   {headerAndPopover}

   {dockNav}

   {advanceWrap}
  </>
 );
}
