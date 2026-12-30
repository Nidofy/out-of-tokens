import {StudioPlanner} from './studio-planner.js';
import {useState} from 'preact/hooks';
import {IncidentCard,morningLines} from './m7-notes.js';
import type {Command} from 'oot-core';
import type {ActivityPreview,FinanceExplanation,GameView} from 'oot-platform';
import {Icon} from './icons.js';
import {describeActivityPreview,formatFactLine} from './experience-adapter.js';
import {financeNetSolvencyNote} from './experience-ui-copy.js';
import {buildTipText} from './tooltip-copy.js';
import {PipTrack} from './ornaments.js';
import {chapterBannerArt,financeArt} from './generated-art.js';
import {ExperienceArtSlot} from './experience-art-slot.js';
import {resolveSoftwareIconArt} from './art/story-expansion-resolver.js';
import {names} from './presentation.js';
import {castIds} from './studio-ui.js';
import {recruitmentBlock} from './character-profiles.js';
import type {HubPanel} from './ui2-logic.js';
import {teaBreakAssetSrc} from './living-adapter.js';
import {formatCalendarSlot} from './tooltip-copy.js';

export type StudioTab='overview'|'finance'|'tech';

type StudioHubProps={
 view:GameView;
 english:boolean;
 locked:boolean;
 tab:StudioTab;
 setTab:(next:StudioTab)=>void;
 send:(cmd:Command)=>Promise<boolean>;
 onOpenOffice:()=>void;
 onSwitchHub:(hub:HubPanel)=>void;
 onOpenMap:()=>void;
 returnBanner?:{label:string;onReturn:()=>void}|null|undefined;
 hideTabs?:boolean;
 teaReady?:boolean;
 onTeaBreak?:()=>void;
 previewActivity?:(cmd:Command)=>ActivityPreview;
 finance:FinanceExplanation;
};

export function StudioHub({view,english,locked,tab,setTab,send,onOpenOffice,onSwitchHub,onOpenMap,returnBanner,hideTabs,teaReady,onTeaBreak,previewActivity,finance}:StudioHubProps){
 const tr=(zh:string,en:string)=>english?en:zh;
 const p=view.campaign!,catalog=view.catalog!;
 const blockRepeat=(e:KeyboardEvent)=>{
  if((e.key==='Enter'||e.key===' ')&&e.repeat){
   e.preventDefault();
   e.stopPropagation();
  }
 };
 const life=(action:Extract<Command,{type:'campaign'}>['action'],id:string,target?:string)=>void send({type:'campaign',action,id,...(target?{target}:{})});
 const chapterTitles=[tr('开源车库联盟','Open-source garage'),tr('第一笔大订单','The first large order'),tr('模型更新之夜','Model release night'),tr('429危机','The 429 crisis'),tr('最后一个Token','The last token')];
 const [confirmProject,confirm]=useState('');
 const [selectedSwId,setSelectedSwId]=useState<string|null>(null);
 const unfinished=view.projects.find(x=>x.chapter===p.chapter&&!x.completed&&!x.closed);
 const chapterProjects=view.projects.filter(x=>x.chapter===p.chapter&&!x.closed);
 const activeIncidents=p.incidents.filter(i=>!i.resolved&&i.at<=view.absoluteSlot+(p.software.includes('monitor')?1:0));
 const eligibleRecruits=catalog.recruits.filter(r=>!recruitmentBlock(view,r,locked)).length;
 const hardwareItems=Object.entries(p.hardware).filter(([id])=>(id!=='office'||!view.office)&&(id!=='compute'||!p.studio));

 return (
  <div class="ui2-hub-content">
   {returnBanner&&(
    <div class="ui2-return-banner">
     <span><Icon name="arrow"/> {returnBanner.label}</span>
     <button class="primary" onClick={returnBanner.onReturn}>{tr('返回刚才的委托派遣','Return to commission assignment')}</button>
    </div>
   )}

   {!hideTabs&&(
    <div class="ui2-hub-inner-tabs" role="tablist" aria-label={tr('工作室功能区','Studio sections')}>
     {([['overview',tr('章节与总览','Chapter & overview')],['finance',tr('算力与财务','Compute & finance')],['tech',tr('软硬研发','Hardware & tech')]] as const).map(([id,label])=>(
      <button key={id} role="tab" aria-selected={tab===id} onClick={()=>setTab(id)}>{label}</button>
     ))}
    </div>
   )}

   {tab==='overview'&&(
    <div class="ui2-studio-overview">
     <section class="ui2-card ui2-chapter-card">
      <img class="ui2-chapter-banner" src={chapterBannerArt(p.chapter)} alt=""/>
      <div class="ui2-card-body">
       <span class="ui2-eyebrow">{tr(`第 ${p.chapter} 章`,`Chapter ${p.chapter}`)}</span>
       <h3>{chapterTitles[p.chapter]}</h3>
       {p.studio&&<button onClick={()=>setTab('tech')}>{tr('周计划 · 工具箱与法案','Weekly plan · Gear & policies')}</button>}
       <ul class="ui2-goal-list">
        {view.chapterGoal.requirements.map(r=><li key={r.label} data-met={r.met}>
         <Icon name={r.met?'check':'star'}/>
         <span>{tr(r.label,r.labelEn)}</span>
         <b>{r.current.toFixed(Number.isInteger(r.current)?0:2)} / {r.target}</b>
        </li>)}
       </ul>
       <p class="ui2-muted-note">{tr('第0章目标','Chapter 0 goal')}: {tr({pending:'待结算',passed:'达成',missed:'可继续经营后补达成'}[p.chapterZero],p.chapterZero)} · {tr('已完成章节','Completed')}: {p.completed.join(', ')||'—'}</p>
       {p.chapter===3&&view.nextFallbackCheckSlot!=null&&<p class="ui2-muted-note">{tr('下次直签检查 · ','Next direct-invitation check · ')}{formatCalendarSlot(view.nextFallbackCheckSlot,english,view.absoluteSlot)}</p>}
       {view.chapterGoal.ready&&(
        <ExperienceArtSlot
         slotId="vignette-chapter-clear"
         variant="vignette"
         state="delivered"
         english={english}
         badgeText={tr('章节达成','Chapter ready')}
         title={tr('本章全部目标已就绪，可以迈向下一阶段','All chapter goals met — ready to advance')}
         subtitle={tr('确认章节目标即可解锁新舞台与后续合作机会','Confirm below to unlock the next stage & opportunities')}
        />
       )}
       {morningLines(view,english).map(line=><p key={line} class="ui2-inline-hint">{line}</p>)}
       {unfinished&&confirmProject===unfinished.id&&<div class="ui2-inline-hint" role="alert">
         <p>{tr('《'+unfinished.title+'》尚未归档。过章后无法再推进，工具图纸仍可通过研发取得。',unfinished.titleEn+' is unfinished. Advancing closes this project. You can still research its tool.')}</p>
         <button onClick={()=>confirm('')}>{tr('留在本章','Stay here')}</button></div>}
       <button class="primary" disabled={locked||!view.chapterGoal.ready}
        data-tip={buildTipText({
         title:p.chapter===1?tr('举行融资路演，进入第2章','Hold pitch and enter chapter 2'):tr('确认达成章节目标','Confirm chapter advancement'),
         note:view.chapterGoal.ready?tr('确认晋级开启下一阶段','Advances studio to next chapter'):tr('请先达成上方全部章节要求','Complete all requirements above first')
        })}
        onKeyDown={blockRepeat}
        onClick={()=>unfinished&&confirmProject!==unfinished.id?confirm(unfinished.id):life('chapter','next')}>
        {unfinished&&confirmProject===unfinished.id?tr('仍然过章','Advance anyway'):null}
        {!(unfinished&&confirmProject===unfinished.id)&&<>
        {p.chapter===1?tr('举行融资路演，进入第2章','Hold pitch and enter chapter 2'):tr('确认章节目标','Complete chapter goal')}</> }
       </button>
       {!view.chapterGoal.ready&&<small class="ui2-muted-note">{tr('达成上方全部目标后即可确认晋级。','Meet every requirement above to advance.')}</small>}
      </div>
     </section>

     <div class="ui2-studio-side">
      {view.office&&(
       <section class="ui2-card">
        <div class="ui2-card-head">
         <img class="art-icon" src="./art/upgrades/hardware-office.webp" alt=""/>
         <div>
          <h4>{tr('办公工位与布置','Stations & office layout')}</h4>
          <small>{tr(`已配置工位 ${view.office.capacity.work} · 会议席 ${view.office.capacity.meeting}`,`Stations ${view.office.capacity.work} · Meeting ${view.office.capacity.meeting}`)}</small>
         </div>
        </div>
        <button class="primary" disabled={locked||p.scene!=='workshop'} onClick={onOpenOffice}><Icon name="decor"/><span>{tr('布置办公室','Arrange office')}</span></button>
        {(locked||p.scene!=='workshop')&&<small class="ui2-muted-note">{p.scene!=='workshop'?tr('请先切换回工作室场景后再布置。','Travel back to the workshop to rearrange furniture.'):tr('请先处理当前经营状态。','Resolve the current studio state first.')}</small>}
       </section>
      )}

      <section class="ui2-card" data-alert={activeIncidents.length>0}>
       <h4><Icon name={activeIncidents.length>0?'warning':'check'}/> {tr('SLA 运维监控','SLA maintenance')}</h4>
       {activeIncidents.length>0&&(
        <ExperienceArtSlot
         slotId="vignette-crisis-429"
         variant="vignette"
         english={english}
         badgeText={tr('线上告警','SLA alert')}
         title={tr(`有 ${activeIncidents.length} 项线上异常等待响应`,`${activeIncidents.length} live incident(s) need response`)}
         subtitle={tr('在截止前派空闲伙伴处理，避免客户口碑与尾款受损','Assign an idle teammate before the deadline')}
        />
       )}
       {activeIncidents.length===0?<p class="ui2-muted-note">{tr('当前线上运行平稳，没有待响应的维护事件。','All services steady; no pending maintenance incidents.')}</p>:activeIncidents.map(i=>p.researchedVersions?
        <IncidentCard key={i.job+'-'+i.hazardId} item={i} view={view} english={english} locked={locked} send={send}/>:(
        <div class="ui2-incident-row" key={i.job}>
         <b>{i.job}</b>
         <small>{tr('响应截止 · ','Respond by ')}{formatCalendarSlot(i.deadline,english,view.absoluteSlot)}</small>
         <div class="button-row">{view.actors.map(a=>{const rp=previewActivity?describeActivityPreview(previewActivity({type:'respond',job:i.job,character:a.id}),english):null;return <button key={a.id} disabled={locked||a.busy||view.absoluteSlot<i.at} title={rp?.compactText} onClick={()=>void send({type:'respond',job:i.job,character:a.id})}>{names[a.id]}{rp?.skipsNightRecovery?` (${tr('占深夜','Night')})`:''}</button>;})}</div>
        </div>
       ))}
      </section>

      <section class="ui2-card" data-ready={!!teaReady&&!locked&&view.cash>=80}>
       <img class="ui2-tea-banner" src={teaBreakAssetSrc()} alt=""/>
       <div class="ui2-card-head">
        <div>
         <h4>{tr('工坊全员下午茶','Studio tea break')}</h4>
         <small>{tr('每日 1 次 · 在场伙伴精力 +12 · 心情 +8 · 压力 -8','Once daily · +12 Energy · +8 Mood · -8 Stress')}</small>
        </div>
       </div>
       {onTeaBreak&&(()=>{
        const teaDoneToday=(p.lastTeaDay??0)>=view.day;
        const teaPreview=previewActivity?describeActivityPreview(previewActivity({type:'campaign',action:'tea',id:'all'}),english):null;
        const teaLabel=teaReady
         ?tr('举办今日工坊茶歇 ¥80','Host studio tea break ¥80')
         :teaDoneToday
          ?tr('今日茶歇已享用','Tea break enjoyed today')
          :p.scene!=='workshop'
           ?tr('回工作室后可举办茶歇','Return to workshop for tea')
           :view.cash<80
            ?tr('举办工坊茶歇（需 ¥80）','Host tea break (needs ¥80)')
            :tr('伙伴忙碌中 · 稍后可办','Teammates busy right now');
        return (
         <>
          <button class="primary" disabled={locked||!teaReady}
           data-tip={buildTipText({
            title:tr('工坊全员下午茶','Studio tea break'),
            tag:'¥80',
            lines:[
             tr('在场伙伴精力 +12 · 心情 +8 · 压力 -8','+12 Energy · +8 Mood · -8 Stress'),
             teaPreview?.compactText??null
            ]
           })}
           onKeyDown={blockRepeat}
           onClick={onTeaBreak}><Icon name="cup"/><span>{teaLabel}</span></button>
          {teaPreview?.legal&&<small class="ui2-muted-note">{teaPreview.compactText}</small>}
         </>
        );
       })()}
      </section>

      <section class="ui2-card">
       <h4>{tr('工作室快捷导览','Studio shortcuts')}</h4>
       <div class="ui2-shortcut-rows">
        <button onClick={()=>onSwitchHub('actors')}><span>{tr('在岗伙伴','Team')} {view.actors.length}/{castIds(view).length} · {tr('可招募','Eligible')} {eligibleRecruits}</span><Icon name="arrow"/></button>
        <button onClick={()=>onSwitchHub('jobs')}><span>{tr('客户大项目与委托中心','Client projects & commissions')} ({view.projects.length})</span><Icon name="arrow"/></button>
        {chapterProjects.map(proj=>{
         const chosenRoute=proj.routes.find(r=>r.id===proj.route);
         const routeSummary=chosenRoute
          ?`${tr(chosenRoute.label,chosenRoute.labelEn)} · ${proj.completed?tr('已归档','Archived'):`#${proj.step+1}/${chosenRoute.steps.length}`}`
          :proj.routes.map(r=>tr(r.label,r.labelEn)).join(' / ');
         return (
          <button key={proj.id} data-flagship-project={proj.id} onClick={()=>onSwitchHub('jobs')}>
           <span>{tr(proj.title,proj.titleEn)} · {routeSummary}</span>
           <Icon name="arrow"/>
          </button>
         );
        })}
       </div>
      </section>
     </div>
    </div>
   )}

   {tab==='finance'&&(
    <div class="ui2-studio-finance">
     <div class="ui2-finance-kpis">
      <div class="ui2-kpi-card"><small>{tr('账面现金','Cash on hand')}</small><b>¥{finance.cash.toFixed(2)}</b></div>
      <div class="ui2-kpi-card" data-crisis={finance.netSolvency<0}
       data-tip={buildTipText({
        title:tr('净偿付资金口径','Net Solvency Note'),
        note:financeNetSolvencyNote(english)
       })}>
       <small>{tr('净偿付资金 ⓘ','Net solvency ⓘ')}</small><b>¥{finance.netSolvency.toFixed(2)}</b>
      </div>
      <div class="ui2-kpi-card"><small>{tr('未完结合同预付款','Unfinished advances')}</small><b>¥{finance.unfinishedAdvances.toFixed(2)}</b></div>
      <div class="ui2-kpi-card"><small>{tr('贷款本金','Loan principal')}</small><b>¥{finance.loan}</b></div>
     </div>
     {finance.bills.length>0&&(
      <section class="ui2-card" aria-label={tr('已知账单拆分','Known bills breakdown')}>
       <h4>{tr('已知待付账单与周结拆解','Known upcoming liabilities')}</h4>
       <ul class="ui2-ledger-list">
        {finance.bills.map((bill,idx)=><li key={idx}><span><b>{formatFactLine(bill,english)}</b></span><b>¥{(bill.amount??0).toFixed(2)}</b></li>)}
       </ul>
      </section>
     )}

     <section class="ui2-card">
      <h4
       data-tip={buildTipText({
        title:tr('算力补给与订阅计费规则','Quota & Subscription Rules'),
        lines:[
         tr('临购算力包 ¥0.5/T 跨日永久保留','Spot pack ¥0.5/T carries over across days'),
         tr('周订阅按日追加配额，升级按本周剩余比例补差','Subscriptions add daily quota; upgrades pro-rate remaining week'),
         tr('本地机房算力免扣云配额，电费 ¥0.1/U 随周一结算','Local racks cost 0 cloud tokens; ¥0.1/U power settles Monday')
        ]
       })}>
       {tr('算力额度补给与周订阅方案 ⓘ','Compute quota & subscriptions ⓘ')}
      </h4>
      <div class="ui2-plan-grid">
       <article class="ui2-plan-card">
        <img class="art-icon" src={financeArt('quota-pack')} alt=""/>
        <b>{tr('临购算力包 100T','Spot pack 100T')}</b>
        <small>{tr('即时到账 · 跨日不清空','Instant · Carries over')}</small>
        <button class="primary" disabled={locked||view.cash<50}
         data-tip={buildTipText({
          title:tr('临购算力包 100T','Spot pack 100T'),
          tag:'¥50',
          note:tr('即时补充 100T 备用云配额，跨日永久保留','Adds 100T reserve cloud tokens that carry over across days')
         })}
         onKeyDown={blockRepeat}
         onClick={()=>void send({type:'buy',amount:100})}>{tr('购买 ¥50','Buy ¥50')}</button>
       </article>
       {[0,1,2].map(n=><article key={n} class="ui2-plan-card" data-active={p.subscription===n}>
        {n===0?<Icon name="chip"/>:<img class="art-icon" src={financeArt(n===2?'plan-pro':'plan-basic')} alt=""/>}
        <b>{tr('订阅方案','Plan')} {n}</b>
        <small>+{[0,120,300][n]} T/{tr('天','day')} · ¥{[0,120,420][n]}/{tr('周','wk')}</small>
        <button aria-pressed={p.subscription===n} disabled={locked||p.subscription===n}
         data-tip={buildTipText({
          title:`${tr('订阅方案','Plan')} ${n}`,
          tag:`¥${[0,120,420][n]}/${tr('周','wk')}`,
          lines:[`+${[0,120,300][n]} T/${tr('天','day')}`],
          note:tr('升级按本周剩余比例补差，周一自动续结','Upgrades pro-rate remaining week; settles Mondays')
         })}
         onKeyDown={blockRepeat}
         onClick={()=>life('subscribe',String(n))}>{p.subscription===n?tr('当前生效','Active'):tr('切换方案','Switch')}</button>
       </article>)}
      </div>
     </section>

     <section class="ui2-card ui2-loan-card">
      <div class="ui2-card-head">
       <img class="art-icon" src={financeArt('ledger-loan')} alt=""/>
       <div
        data-tip={buildTipText({
         title:tr('经营周转信贷规则','Working Loan Terms'),
         note:view.loanLimit===0?tr('铁人挑战已锁定贷款上限为 ¥0','Ironman locks loan limit to ¥0'):tr('每笔借入 ¥1000（周息 5%），可随时分批偿还降低周结利息','Borrow ¥1000 at 5% weekly interest; repay anytime')
        })}>
        <h4>{tr('经营周转信贷 ⓘ','Studio working loan ⓘ')}</h4>
        <small>{view.loanLimit===0?tr('铁人挑战禁贷','Ironman: no loans'):tr('周息 5% · 随借随还','5% weekly · Repay anytime')}</small>
       </div>
      </div>
      <div class="button-row">
       <button disabled={locked||view.loan+1000>view.loanLimit}
        data-tip={buildTipText({
         title:tr('借入经营周转信贷','Borrow working loan'),
         tag:'+¥1000',
         note:tr('周息 5%，随周一账单计息，可随时归还','5% weekly interest billed Mondays; repayable anytime')
        })}
        onKeyDown={blockRepeat}
        onClick={()=>void send({type:'loan',amount:1000})}>{tr('借入 ¥1000','Borrow ¥1000')}</button>
       <button disabled={locked||view.loan<=0}
        data-tip={buildTipText({
         title:tr('偿还贷款本金','Repay loan principal'),
         tag:`-¥${Math.min(1000,view.loan)}`,
         note:tr('立即冲减在贷本金与后续周结利息','Reduces loan principal and upcoming Monday interest')
        })}
        onKeyDown={blockRepeat}
        onClick={()=>void send({type:'repay',amount:Math.min(1000,view.loan)})}>{tr('偿还','Repay')} ¥{Math.min(1000,view.loan)}</button>
      </div>
     </section>
    </div>
   )}

   {tab==='tech'&&(
    <div class="ui2-studio-tech">
     {p.studio&&<StudioPlanner view={view} send={send} english={english} locked={locked} openOffice={onOpenOffice}/>}
     <section class="ui2-tech-section">
      <h4>{tr('算力与基础设施（家具扩展请在布置中调整）','Compute & infrastructure (furniture via Arrange office)')}</h4>
      <div class="ui2-hw-grid">
       {hardwareItems.map(([id,level])=>{
        const price=[600,1800,4500,10000,24000][level]??null;
        const hwLabel=tr(({compute:'算力集群',storage:'高速存储',network:'园区网络',office:'办公空间'} as Record<string,string>)[id]!,({compute:'Compute cluster',storage:'Fast storage',network:'Campus network',office:'Office space'} as Record<string,string>)[id]??id);
        return <article class="ui2-card ui2-hw-card" key={id}>
         <div class="ui2-card-head">
          <img class="art-icon" src={`./art/upgrades/hardware-${id}.webp`} alt=""/>
          <div>
           <b>{hwLabel}</b>
           <small>Lv.{level} / {catalog.maxHardware}</small>
          </div>
         </div>
         <PipTrack used={level} total={catalog.maxHardware} label={tr('升级进度','Level')}/>
         <button
          type="button"
          class="primary"
          disabled={locked||level>=catalog.maxHardware||price===null||view.cash<price}
          data-tip={buildTipText({
           title:`${hwLabel} · Lv.${level}${level<catalog.maxHardware?` -> Lv.${level+1}`:''}`,
           tag:level>=catalog.maxHardware?tr('已满级','Max'):price!==null?`¥${price.toLocaleString('en-US')}`:undefined,
           note:level>=catalog.maxHardware
            ?tr('已达最高基础设施等级','Reached maximum infrastructure level')
            :price!==null&&view.cash<price
             ?tr(`现金不足 ¥${price.toLocaleString('en-US')}`,`Needs ¥${price.toLocaleString('en-US')} cash`)
             :tr('点击升级基础设施并扣除对应现金','Upgrades studio infrastructure immediately')
          })}
          onKeyDown={blockRepeat}
          onClick={()=>life('hardware',id)}
         >
          {level>=catalog.maxHardware?tr('已达最高级','Max level'):`${tr('升级','Upgrade')} ¥${price?.toLocaleString('en-US')}`}
         </button>
        </article>;
       })}
      </div>
     </section>

     <section class="ui2-tech-section">
      <h4>{tr('软件模块与自动化研发','Software modules & tooling')}</h4>
      {catalog.software.length>0&&(()=>{
       const swById=new Map(catalog.software.map(u=>[u.id,u]));
       const memoDepth=new Map<string,number>();
       const depthOf=(id:string,visiting=new Set<string>()):number=>{
        if(memoDepth.has(id))return memoDepth.get(id)!;
        if(visiting.has(id))return 0;
        visiting.add(id);
        const item=swById.get(id);
        const d=!item||item.requires.length===0?0:1+Math.max(...item.requires.map(r=>depthOf(r,visiting)));
        memoDepth.set(id,d);
        return d;
       };
       // Isotropic 1:1 pixel SVG coordinate space with top/bottom staggered labels (0 button overlap & 0 label overlap across all 5 viewports)
       const ordered=[...catalog.software].sort((a,b)=>depthOf(a.id)-depthOf(b.id));
       const cols=Math.max(2,Math.ceil(ordered.length/2));
       const colStep=136;
       const padX=76;
       const staggerX=44;
       const canvasHeight=232;
       const canvasWidth=Math.max(680,padX*2+(cols-1)*colStep+staggerX);
       const coords=Object.fromEntries(ordered.map((u,idx)=>{
        const col=Math.floor(idx/2);
        const isBottom=idx%2===1;
        const x=padX+col*colStep+(isBottom?staggerX:0);
        const y=isBottom?148:82;
        return [u.id,{x,y,isBottom}];
       }));
       return (
        <div
         class="ui4-tech-constellation-scroll"
         onFocusIn={e=>{
          const scroller=e.currentTarget;
          const nodeBtn=(e.target instanceof Element)?e.target.closest<HTMLElement>('[data-sw-node]'):null;
          if(!nodeBtn||!scroller.contains(nodeBtn))return;
          const caption=nodeBtn.querySelector<HTMLElement>('.ui4-node-caption');
          const scrollRect=scroller.getBoundingClientRect();
          const btnRect=nodeBtn.getBoundingClientRect();
          const capRect=caption?.getBoundingClientRect();
          const focusRingPad=12;
          const unionLeft=Math.min(btnRect.left,capRect?.left??btnRect.left)-focusRingPad;
          const unionRight=Math.max(btnRect.right,capRect?.right??btnRect.right)+focusRingPad;
          const safeLeft=scrollRect.left+8;
          const safeRight=scrollRect.right-8;
          if(unionLeft<safeLeft){
           scroller.scrollBy({left:unionLeft-safeLeft,behavior:'auto'});
          }else if(unionRight>safeRight){
           scroller.scrollBy({left:unionRight-safeRight,behavior:'auto'});
          }
         }}
        >
         <div
          class="ui4-tech-constellation"
          style={{width:`${canvasWidth}px`,minWidth:`${canvasWidth}px`,height:`${canvasHeight}px`}}
          aria-label={tr('黄铜软件星轨图','Brass software constellation')}
         >
          <svg
           class="ui4-constellation-rails"
           viewBox={`0 0 ${canvasWidth} ${canvasHeight}`}
           aria-hidden="true"
          >
           {catalog.software.flatMap(u=>u.requires.map(req=>{
            const from=coords[req],to=coords[u.id];
            if(!from||!to)return null;
            const lit=p.software.includes(req);
            return (
             <line
              key={`${req}->${u.id}`}
              x1={from.x}
              y1={from.y}
              x2={to.x}
              y2={to.y}
              class={lit?'is-lit':'is-locked'}
             />
            );
           }))}
          </svg>
          <div class="ui4-constellation-nodes">
           {ordered.map(u=>{
            const pt=coords[u.id]!;
            const owned=p.software.includes(u.id);
            const missingPre=u.requires.filter(req=>!p.software.includes(req));
            const canBuy=!locked&&!owned&&missingPre.length===0&&view.cash>=u.cost&&p.research>=u.research;
            const isSelected=selectedSwId===u.id;
            const fullName=english?u.nameEn:u.name;
            const stateGlyph=owned?'✓':canBuy?'✦':'◇';
            return (
             <button
              key={u.id}
              type="button"
              class={`ui4-constellation-node ${pt.isBottom?'is-row-bottom':'is-row-top'}${owned?' is-owned':canBuy?' is-ready':' is-locked'}${isSelected?' is-selected':''}`}
              style={{left:`${pt.x}px`,top:`${pt.y}px`}}
              aria-label={`${fullName} (${owned?tr('已安装','Installed'):canBuy?tr('可研发','Available'):tr('待解锁','Locked')})`}
              aria-pressed={isSelected}
              data-sw-node={u.id}
              data-tip={buildTipText({
               title:fullName,
               tag:owned?tr('已安装','Installed'):`¥${u.cost} · ${u.research} RP`,
               lines:u.requires.length?[
                `${tr('前置节点','Prerequisites')}: ${u.requires.map(r=>{const sw=catalog.software.find(s=>s.id===r);return sw?(english?sw.nameEn:sw.name):r;}).join(' · ')}`
               ]:[tr('基础根节点 · 无前置依赖','Root module · No prerequisites')],
               note:tr('点击定位至下方研发卡确认详情（查看不扣费）','Click to inspect module card below without spending cash')
              })}
              onKeyDown={blockRepeat}
              onClick={()=>{
               setSelectedSwId(u.id);
               const card=document.querySelector<HTMLElement>(`[data-sw-card="${u.id}"]`);
               card?.scrollIntoView?.({behavior:'smooth',block:'nearest'});
               card?.focus({preventScroll:true});
              }}
             >
              <img src={resolveSoftwareIconArt(u.id)} alt=""/>
              <i class="ui4-node-state" aria-hidden="true">{stateGlyph}</i>
              <span class="ui4-node-caption">{fullName}</span>
             </button>
            );
           })}
          </div>
         </div>
        </div>
       );
      })()}
      <div class="ui2-sw-grid">
       {catalog.software.map(u=>{
        const owned=p.software.includes(u.id),missingPre=u.requires.filter(req=>!p.software.includes(req)),rpShort=Math.max(0,u.research-p.research);
        const localizedRequires=u.requires.map(req=>{const sw=catalog.software.find(s=>s.id===req);return sw?(english?sw.nameEn:sw.name):req;});
        const fullName=english?u.nameEn:u.name;
        return <article
         tabIndex={-1}
         class={`ui2-card ui2-sw-card${selectedSwId===u.id?' is-highlighted':''}`}
         key={u.id}
         data-sw-card={u.id}
         data-owned={owned}
        >
         <div class="ui2-card-head">
          <img class="art-icon" src={resolveSoftwareIconArt(u.id)} alt=""/>
          <div>
           <b>{fullName}</b>
           <small>¥{u.cost} · {u.research} RP</small>
          </div>
         </div>
         <small class="ui2-muted-note">{localizedRequires.length?`${tr('前置','Requires')}: ${localizedRequires.join(' · ')}`:tr('无前置依赖','No prerequisites')}</small>
         <div class="ui2-sw-actions">
          <button
           type="button"
           class={owned?'':'primary'}
           disabled={locked||owned||missingPre.length>0||view.cash<u.cost||p.research<u.research}
           data-tip={buildTipText({
            title:fullName,
            tag:owned?tr('已安装','Installed'):`¥${u.cost} · ${u.research} RP`,
            lines:[
             localizedRequires.length?`${tr('前置模块','Requires')}: ${localizedRequires.join(' · ')}`:tr('基础模块 · 无前置依赖','Root module · No prerequisites')
            ],
            note:owned
             ?tr('该模块已安装生效','Already installed and active')
             :missingPre.length>0
              ?tr('请先研发上方前置软件模块','Research prerequisite modules first')
              :view.cash<u.cost||p.research<u.research
               ?tr('当前现金或研发点不足','Insufficient cash or research points')
               :tr('确认扣除资金与研发点永久安装','Spends cash & RP to permanently install module')
           })}
           onKeyDown={blockRepeat}
           onClick={()=>life('software',u.id)}
          >
           {owned?tr('已安装','Installed'):missingPre.length?tr('前置未满足','Prereq needed'):tr('研发安装','Research')}
          </button>
          {!owned&&rpShort>0&&<button type="button" onKeyDown={blockRepeat} onClick={onOpenMap}><Icon name="map"/><span>{tr(`差 ${rpShort} RP · 图书馆`,`Need ${rpShort} RP`)}</span></button>}
         </div>
        </article>;
       })}
      </div>
     </section>
    </div>
   )}
  </div>
 );
}
