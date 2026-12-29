import type {RefObject} from 'preact';
import {useLayoutEffect,useMemo,useRef,useState} from 'preact/hooks';
import type {GameView} from 'oot-platform';
import {Icon} from './icons.js';
import {GameGlyph} from './game-glyphs.js';
import {GameNumeral} from './game-numerals.js';
import {PeriodClockIcon,PeriodDots} from './ornaments.js';
import type {HubPanel} from './ui2-logic.js';
import type {FormattedAdvanceInfo} from './experience-adapter.js';
import {AdvancePreviewPopover} from './advance-preview-ui.js';
import type {AudioPrefs} from './audio-foley.js';
import {SaveStatusPill} from './save-status-ui.js';
import type {UiSaveStatus} from './save-status-ui.js';
import {buildTipText} from './tooltip-copy.js';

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
 polaroidCount?:number|undefined;
 jukeboxPlaying?:boolean|undefined;
 audioPrefs:AudioPrefs;
 saveStatus:UiSaveStatus;
 onDismissDelta:(id:number)=>void;
 onOpenHud:(next:'board'|'view'|'more')=>void;
 onOpenMap:()=>void;
 onOpenChat:()=>void;
 onTeaBreak:()=>void;
 onOpenStudioFinance:()=>void;
 onOpenAlbum?:(()=>void)|undefined;
 onOpenJukebox?:(()=>void)|undefined;
 onOpenTitleScreen?:(()=>void)|undefined;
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
 const {
  view,english,dark,still,locked,hud,panel,dockHidden=false,placeLabel,chapterTitle,
  advance,deltas,unreadThreads,teaReady,cityAttention=false,polaroidCount=0,jukeboxPlaying=false,
  audioPrefs,saveStatus,jobsTrigger
 }=props;
 const hudRef=useRef<HTMLElement>(null);
 const dockRef=useRef<HTMLElement>(null);
 useLayoutEffect(()=>{if(dockRef.current)dockRef.current.inert=dockHidden;},[dockHidden]);
 useLayoutEffect(()=>{
  const el=hudRef.current;
  if(!el)return;
  const syncHudBottom=()=>{
   const rect=el.getBoundingClientRect();
   const bottomPx=Math.max(48,Math.ceil(rect.bottom));
   const appRoot=el.closest<HTMLElement>('.studio-app');
   appRoot?.style.setProperty('--hud-bottom',`${bottomPx}px`);
  };
  syncHudBottom();
  const ro=typeof ResizeObserver!=='undefined'?new ResizeObserver(()=>syncHudBottom()):null;
  ro?.observe(el);
  window.addEventListener('resize',syncHudBottom);
  return()=>{
   ro?.disconnect();
   window.removeEventListener('resize',syncHudBottom);
  };
 },[]);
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
 const workingCount=view.jobs.filter(j=>j.status==='working'||j.status==='pre-review').length;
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
   <header ref={hudRef} class="studio-hud ui2-hud">
    <div
     class="ui2-clock-pill"
     data-tip={buildTipText({
      title:`${tr(`第 ${view.day} 天`,`Day ${view.day}`)} · ${periodNames[view.absoluteSlot%4]}`,
      tag:tr(`周结 ${daysToWeekly}d`,`Bill ${daysToWeekly}d`),
      lines:[
       tr(`距下周一账单与电费结算约 ${daysToWeekly} 天`,`Weekly electricity & bill settlement in ~${daysToWeekly} day(s)`),
       view.absoluteSlot%4>=2?tr('夜间默认暂停合同推进；深夜空闲自动睡眠恢复','Contracts pause at night unless overtime; free Night restores energy'):tr('白天工作时段自动推进已派队的在途合同','Daytime periods advance assigned commissions')
      ]
     })}
    >
     <PeriodClockIcon slot={view.absoluteSlot}/>
     <span class="village-time">{tr('第','Day ')}{view.day}{tr('天','')} · {periodNames[view.absoluteSlot%4]}</span>
     <PeriodDots slot={view.absoluteSlot}/>
     <small class="ui2-week-countdown">{tr(`周结${daysToWeekly}d`,`Bill ${daysToWeekly}d`)}</small>
    </div>

    <button
     type="button"
     class="hud-place"
     data-tip={buildTipText({
      title:`${placeLabel} · ${chapterTitle}`,
      tag:cityAttention?tr('算力城待办','Metro due'):tr('切换场景','Map'),
      note:cityAttention?tr('算力城有待答辩或待签约招标书，点击打开地图前往','Silicon Metro has a hearing or contract offer waiting'):tr('切换工坊 / 食堂 / 图书馆 / 算力城不消耗时段','Travelling between scenes costs 0 time')
     })}
     onClick={()=>cbRef.current.onOpenMap()}
    >
     <Icon name="pin"/><span>{placeLabel}</span>{cityAttention&&<i class="hud-badge" aria-label={tr('算力城待处理','City action needed')}/>}
    </button>

    <div class="hud-resources ui2-resources">
     <button
      type="button"
      class={view.liquidCash<0?'is-crisis':''}
      aria-label={tr(`账面现金 ¥${view.cash.toFixed(0)}，净偿付资金 ¥${view.liquidCash.toFixed(0)}`,`Cash ¥${view.cash.toFixed(0)}, net solvency ¥${view.liquidCash.toFixed(0)}`)}
      data-tip={buildTipText({
       title:tr('工作室资金与净偿付','Cash & Net Solvency'),
       tag:`¥${view.cash.toFixed(0)}`,
       lines:[
        `${tr('账面现金','Cash balance')}: ¥${view.cash.toFixed(2)}`,
        `${tr('净偿付资金','Net solvency')}: ¥${view.liquidCash.toFixed(2)}`
       ],
       note:view.liquidCash<0?tr('⚠️ 净偿付为负！周结前请尽快交付回款或控费','⚠️ Negative net solvency — complete deliveries before weekly settlement'):tr('点击查看算力包采购、电费与收支管理','Click to manage compute packs, bills & loans')
      })}
      onClick={()=>cbRef.current.onOpenStudioFinance()}
     >
      {view.liquidCash<0?<Icon name="warning"/>:<Icon name="wallet"/>}
      <GameNumeral value={view.cash} prefix="¥" decimals={0} tone="gold" roll still={still}/>
     </button>

     <button
      type="button"
      aria-label={tr('云端额度','Cloud quota')}
      data-tip={buildTipText({
       title:tr('云端 Token 配额','Cloud Token Quota'),
       tag:`${(view.quota+view.purchased).toFixed(0)} T`,
       lines:[
        `${tr('今日免费刷新','Daily free quota')}: ${view.quota.toFixed(1)} T`,
        `${tr('应急储备加油包','Purchased reserve')}: ${view.purchased.toFixed(1)} T`
       ]
      })}
      onClick={()=>cbRef.current.onOpenStudioFinance()}
     >
      <Icon name="bolt"/>
      <span>{(view.quota+view.purchased).toFixed(0)} T</span>
     </button>

     <button
      type="button"
      class="hud-local-cap"
      aria-label={tr('本地算力上限','Local compute capacity')}
      data-tip={buildTipText({
       title:tr('本地机柜额定算力','Installed Local Rack Capacity'),
       tag:`${view.localCapacity} U`,
       note:tr('本地部署免扣云端 Token，仅在周一统一结算机房电费','Local mode spends 0 cloud tokens; power bills settle weekly')
      })}
      onClick={()=>cbRef.current.onOpenStudioFinance()}
     >
      <Icon name="chip"/>
      <span>{view.localCapacity}</span>
     </button>

     <button
      type="button"
      class="hud-rep-rp"
      aria-label={tr(`声望 ${view.reputation}，研发点 ${p.research} RP`,`Reputation ${view.reputation}, ${p.research} RP`)}
      data-tip={buildTipText({
       title:tr('声望与研发点','Reputation & Research'),
       lines:[
        `★ ${tr('工作室声望','Reputation')}: ${view.reputation}`,
        `🧪 ${tr('研发点','Research points')}: ${p.research} RP`
       ],
       note:tr('用于招募新伙伴、解锁模型进阶版本与打造 Agent 工具卡匣','Used for recruiting, researching model upgrades & crafting harnesses')
      })}
      onClick={()=>cbRef.current.onOpenPanel('studio')}
     >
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
    {cbRef.current.onOpenJukebox&&(
     <button
      type="button"
      class={`ui2-hud-icon ui5-hud-jukebox${jukeboxPlaying&&!still?' is-playing':''}`}
      data-open-jukebox
      aria-label={tr('工坊黑胶点唱机','Lo-Fi Vinyl Jukebox')}
      data-tip={buildTipText({
       title:tr('工坊角落 · 黑胶点唱机','Studio Lo-Fi Vinyl Jukebox'),
       tag:jukeboxPlaying?tr('♪ 播放中','♪ Spinning'):tr('4 张唱片','4 Records'),
       note:tr('切换四轨分层 Lo-Fi / 水乡五声 / 深夜电钢 / 429 脉冲','Switch 4-track WebAudio Lo-Fi, Jade Canal, Nocturne & 429 Pulse')
      })}
      onClick={()=>cbRef.current.onOpenJukebox?.()}
     >
      <GameGlyph name="vinyl" size={20}/>
     </button>
    )}
    {cbRef.current.onOpenAlbum&&(
     <button
      type="button"
      class="ui2-hud-icon ui2-hud-album"
      aria-label={tr('名场面漫画与拍立得纪念册','Manga & Polaroid Album')}
      data-tip={buildTipText({
       title:tr('名场面漫画 & 拍立得纪念册','Manga & Polaroid Album'),
       tag:`◈ ${polaroidCount}`,
       note:tr('重温 12 幕角色三格漫画、必杀特写与工坊拍立得合照','Replay 12 3-panel manga strips, slash cut-ins & Polaroid snapshots')
      })}
      onClick={()=>cbRef.current.onOpenAlbum?.()}
     >
      <GameGlyph name="camera" size={20}/>
     </button>
    )}
    <button ref={cbRef.current.chatTrigger} type="button" class="ui2-hud-icon" aria-label={tr('工坊群聊 (C)','Team chat (C)')}
     data-tip={buildTipText({title:tr('工坊群聊 (C)','Studio Chat (C)'),tag:unreadThreads>0?`${unreadThreads}`:undefined})}
     onClick={()=>cbRef.current.onOpenChat()}>
     <Icon name="chat"/>{unreadThreads>0&&<i class="hud-badge"/>}
    </button>
    <button ref={cbRef.current.boardTrigger} type="button" class="ui2-hud-icon" aria-label={tr('工作看板与待办','Work board & notices')} aria-expanded={hud==='board'}
     data-tip={buildTipText({title:tr('工作看板','Work Board'),tag:alertCount>0?`${alertCount}`:undefined})}
     onClick={()=>cbRef.current.onOpenHud('board')}>
     <Icon name="notifications"/>{alertCount>0&&<i class="hud-badge"/>}
    </button>
    <button type="button" class="ui2-hud-icon ui2-hud-view" aria-label={tr('视角控制','Scene camera')} aria-expanded={hud==='view'}
     data-tip={buildTipText({title:tr('镜头与区域视角','Camera & Zones')})}
     onClick={()=>cbRef.current.onOpenHud('view')}>
     <Icon name="view"/>
    </button>
    <button ref={cbRef.current.moreTrigger} type="button" class="ui2-hud-icon" aria-label={tr('工作室终端','Studio terminal')} aria-expanded={hud==='more'}
     data-tip={buildTipText({title:tr('工作室快捷终端','Studio Terminal')})}
     onClick={()=>cbRef.current.onOpenHud('more')}>
     <Icon name="terminal"/>
    </button>
   </header>

   {hud==='more'&&(
    <section class="hud-popover ui2-terminal" aria-label={tr('工作室终端','Studio terminal')} onKeyDown={e=>{if(e.key==='Escape')cbRef.current.onOpenHud('more');}}>
     <header class="drawer-head">
      <h2><Icon name="terminal"/> {tr('工作室终端','Studio terminal')}</h2>
      <button type="button" aria-label={tr('关闭面板','Close panel')} onClick={()=>cbRef.current.onOpenHud('more')}><Icon name="close"/></button>
     </header>
     <div class="drawer-content ui2-terminal-body">
      <div class="ui2-terminal-card">
       <small>{tr(`第 ${p.chapter} 章 · ${chapterTitle}`,`Chapter ${p.chapter} · ${chapterTitle}`)}</small>
       <div class="ui2-terminal-stats">
        <span>{tr('净偿付','Net solvency')} <b>¥{view.liquidCash.toFixed(0)}</b></span>
        <span>{tr('声望','Reputation')} <b>{view.reputation}</b></span>
        <span>{tr('研发','Research')} <b>{p.research} RP</b></span>
       </div>
      </div>
      <div class="ui2-terminal-grid">
       {view.office&&<button type="button" disabled={locked||p.scene!=='workshop'} onClick={()=>cbRef.current.onOpenOffice()}><Icon name="decor"/><span>{tr('布置办公室','Arrange office')}</span></button>}
       <button type="button" disabled={locked||!teaReady} onClick={()=>{cbRef.current.onOpenHud('more');cbRef.current.onTeaBreak();}}><Icon name="cup"/><span>{(p.lastTeaDay??0)>=view.day?tr('今日已茶歇','Tea used'):tr('工坊茶歇 ¥80','Tea break ¥80')}</span></button>
       <button type="button" onClick={()=>cbRef.current.onOpenHud('board')}><Icon name="notifications"/><span>{tr('工作看板','Work board')}</span></button>
       <button type="button" onClick={()=>cbRef.current.onOpenMap()}><Icon name="map"/><span>{tr('园区地图','Studio map')}</span></button>
       <button type="button" onClick={()=>cbRef.current.onOpenSaves()}><Icon name="save"/><span>{tr('存档与备份','Saves')}</span></button>
       <button type="button" onClick={()=>cbRef.current.onOpenSettings()}><Icon name="settings"/><span>{tr('系统设置','Settings')}</span></button>
       <button type="button" onClick={()=>cbRef.current.onOpenPanel('journal')}><Icon name="book"/><span>{tr('事务所手账','Journal')}</span></button>
       {cbRef.current.onOpenAlbum&&<button type="button" onClick={()=>{cbRef.current.onOpenHud('more');cbRef.current.onOpenAlbum?.();}}><GameGlyph name="camera" size={18}/><span>{tr('漫画纪念册','Manga Album')}</span></button>}
       {cbRef.current.onOpenJukebox&&<button type="button" data-terminal-jukebox onClick={()=>{cbRef.current.onOpenHud('more');cbRef.current.onOpenJukebox?.();}}><GameGlyph name="vinyl" size={18}/><span>{tr('黑胶点唱机','Vinyl Jukebox')}</span></button>}
       {cbRef.current.onOpenTitleScreen&&<button type="button" data-terminal-title onClick={()=>{cbRef.current.onOpenHud('more');cbRef.current.onOpenTitleScreen?.();}}><GameGlyph name="home" size={18}/><span>{tr('开屏主菜单','Title Screen')}</span></button>}
      </div>
      <div class="ui2-terminal-toggles">
       <button type="button" aria-pressed={english} onClick={()=>cbRef.current.onToggleLocale()}><Icon name="locale"/><span>{english?'English':'中文'}</span></button>
       <button type="button" aria-pressed={dark} onClick={()=>cbRef.current.onToggleTheme()}><Icon name={dark?'moon':'sun'}/><span>{dark?tr('深色模式','Dark mode'):tr('浅色模式','Light mode')}</span></button>
       <button type="button" aria-pressed={audioPrefs.sfx} onClick={()=>cbRef.current.onToggleSfx()}><Icon name={audioPrefs.sfx?'volume':'mute'}/><span>{audioPrefs.sfx?tr('音效 开','SFX on'):tr('音效 关','SFX off')}</span></button>
       <button type="button" aria-pressed={audioPrefs.ambience} onClick={()=>cbRef.current.onToggleAmbience()}><Icon name={audioPrefs.ambience?'volume':'mute'}/><span>{audioPrefs.ambience?tr('底噪 开','Ambience on'):tr('底噪 关','Ambience off')}</span></button>
      </div>
     </div>
    </section>
   )}
  </>
 ),[view,english,dark,still,locked,hud,placeLabel,chapterTitle,deltas,unreadThreads,teaReady,cityAttention,polaroidCount,jukeboxPlaying,audioPrefs,saveStatus]);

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
      <button type="button" onClick={()=>{setConfirmAdvance(false);cbRef.current.onOpenJob(advance.urgentReviewIds[0]!);}}>{tr('先去验收','Review first')}</button>
      <button type="button" class="primary" onClick={()=>{setConfirmAdvance(false);cbRef.current.onAdvance();}}>{tr('仍推进','Proceed')}</button>
      <button type="button" onClick={()=>setConfirmAdvance(false)}>{tr('取消','Cancel')}</button>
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
     data-tip={buildTipText({
      title:tr('展开推进结算预览','Next-Period Forecast'),
      note:tr('查看预计 WP 产出、Token/电费消耗与即将到期的节点（不推进时间）','Preview expected WP progress, compute spend & deadlines without advancing')
     })}
     onClick={()=>setPreviewOpen(v=>!v)}
    >
     <Icon name="info"/>
    </button>
    <button
     type="button"
     class="advance-period ui2-advance-btn"
     disabled={advance.disabled}
     data-urgent={advance.urgentReviewIds.length>0}
     data-tip={buildTipText({
      title:advance.label,
      tag:reviewCount>0?tr(`待验收 ${reviewCount}`,`Review ${reviewCount}`):workingCount>0?tr(`在途 ${workingCount}`,`Active ${workingCount}`):undefined,
      lines:[advance.disabledReason??advance.subtitle]
     })}
     onClick={handleAdvance}
    >
     <span class="ui2-advance-icon"><Icon name="play"/></span>
     <span class="ui2-advance-copy">
      <b>{advance.label}</b>
      {(reviewCount>0||workingCount>0)&&(
       <small>{reviewCount>0?<><GameGlyph name="envelope" size={13}/> {reviewCount}</>:<><GameGlyph name="role-worker" size={13}/> {workingCount}</>}</small>
      )}
     </span>
    </button>
   </div>
  </div>
 ),[advance,previewOpen,confirmAdvance,english,reviewCount,workingCount]);

 const dockNav=useMemo(()=>(
  <nav ref={dockRef} class="studio-dock ui2-dock" aria-hidden={dockHidden?'true':undefined} aria-label={tr('工作室导航','Studio navigation')} onPointerEnter={()=>cbRef.current.onWarmDock?.()}>
   {(['actors','jobs','studio','journal'] as const).map((id,i)=><button type="button" key={id} ref={id==='jobs'?jobsTrigger:null} aria-pressed={panel===id} onClick={()=>cbRef.current.onOpenPanel(id)}>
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
