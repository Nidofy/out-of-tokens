import type {Command} from 'oot-core';
import {worlds} from 'oot-core';
import type {ActivityPreview,ExperienceView,FinanceExplanation,GameView} from 'oot-platform';
import {CareerBook,Graduate,endingHint,Reunion} from './career.js';
import {morningLines} from './m7-notes.js';
import {Icon} from './icons.js';
import {GameGlyph} from './game-glyphs.js';
import {downloadShareCardPng, resolveSharePosterAvatarArt} from './share-card-exporter.js';
import {formatFactLine,receiptKey,workLabel} from './experience-adapter.js';
import {resolveCommissionOutcomeSlot,resolveEndingArt,resolveWorldArt} from './art/story-expansion-resolver.js';
import {storyClientArt} from './story-art.js';
import {ExperienceArtSlot} from './experience-art-slot.js';
import {experienceReceiptCopy} from './experience-copy.js';
import {financeNetSolvencyNote} from './experience-ui-copy.js';
import {souvenirIds} from './generated-art.js';
import {ledgerLabel} from './player-labels.js';
import {names} from './presentation.js';
import {periodText} from './decision-panels.js';
import {MANGA_SCRIPTS,resolveComicExpressionArt} from './cutscene-scripts.js';
import type {MangaScriptDef} from './cutscene-scripts.js';
import type {PolaroidSnapshotEntry} from './experience-ui-state.js';
import {buildTipText,formatCalendarSlot,formatSlotDuration} from './tooltip-copy.js';

export type JournalTab='chronicle'|'ledger'|'bids'|'expedition'|'album';

const endings=[
 ['independent','独立上市','Independent studio','净资金12000、声望30','Net funds 12000, reputation 30','伙伴们保留了自己的名字，也保留了决定明天的权利。','Everyone keeps their name, and the right to choose tomorrow.'],
 ['acquired','被大厂收购','Acquired','完成第4章','Complete chapter 4','新的招牌挂起来了。你把旧工牌悄悄放进抽屉。','A new sign goes up. You keep the old badges in a drawer.'],
 ['open-source','开源一切','Open everything','所有开源伙伴好感85','All open-source characters at affinity 85','门没有锁。第一位访客带来了补丁和一袋橘子。','The door stays open. The first visitor brings a patch and oranges.'],
 ['warm-shop','温暖的小店','A warm little shop','招齐12人、全员好感65','Recruit all 12; affinity 65 for everyone','大家投票决定不搬家。晚饭比融资会议更准时。','Everyone votes to stay. Dinner is more punctual than investor meetings.'],
 ['paperclip','回形针彩蛋','Paperclip ending','纸片纪念物、4周内28次交付、全员好感<25','Paper souvenir, 28 deliveries in 4 weeks, all affinity below 25','桌上全是整齐的回形针。没有人再问它们是给谁用的。','Every desk is covered in perfect paperclips. Nobody asks who needs them.']
] as const;

const CUTIN_GALLERY=[
 {kind:'deepseek_aha' as const,actorId:'bluewhale',emotion:'focused' as const,titleZh:'DeepSeek · 深度推理顿悟',titleEn:'DeepSeek · Deep Reasoning Aha!',badge:'✦ Q+4',badgeEn:'✦ Q+4'},
 {kind:'opus_seal' as const,actorId:'claude_opus',emotion:'smug' as const,titleZh:'Opus · 祖传暗雷拆解印',titleEn:'Opus · Legacy Mine Disarmed',badge:'◈ 排雷赏金',badgeEn:'◈ Disarm reward'},
 {kind:'sol_blitz' as const,actorId:'gpt_sol',emotion:'happy' as const,titleZh:'Sol · 火焰图极速突进',titleEn:'Sol · Flame-Graph Blitz',badge:'✦ 提速冲刺',badgeEn:'✦ Speed boost'},
 {kind:'qwen_insight' as const,actorId:'qwen',emotion:'happy' as const,titleZh:'Qwen · 隐藏需求识破',titleEn:'Qwen · Hidden Requirement Revealed',badge:'◈ 迷雾消散',badgeEn:'◈ Fog lifted'}
] as const;

type JournalHubProps={
 view:GameView;
 english:boolean;
 locked:boolean;
 tab:JournalTab;
 cityActive?:boolean;
 setTab:(next:JournalTab)=>void;
 send:(cmd:Command)=>Promise<boolean>;
 hideTabs?:boolean;
 openArena?:()=>void;
 openActor?:((id:string)=>void)|undefined;
 previewActivity?:(cmd:Command)=>ActivityPreview;
 finance:FinanceExplanation;
 experienceView?:ExperienceView|undefined;
 suppressVignettes?:boolean|undefined;
 seenCutscenes?:ReadonlySet<string>|undefined;
 polaroids?:readonly PolaroidSnapshotEntry[]|undefined;
 onReplayManga?:((script:MangaScriptDef)=>void)|undefined;
 onReplayCutIn?:((kind:'deepseek_aha'|'opus_seal'|'sol_blitz'|'qwen_insight')=>void)|undefined;
};

export function JournalHub({
 view,english,locked,openActor,openArena,tab:requested,cityActive=false,setTab,send,
 hideTabs,finance,experienceView,suppressVignettes,seenCutscenes,polaroids=[],
 onReplayManga,onReplayCutIn
}:JournalHubProps){
 const tr=(zh:string,en:string)=>english?en:zh;
 const notes=morningLines(view,english,true);
 const tab=cityActive&&requested==='bids'?'chronicle':requested;
 const p=view.campaign!,f=p.finale!;
 const chapterTitles=[tr('开源车库联盟','Open-source garage'),tr('第一笔大订单','The first large order'),tr('模型更新之夜','Model release night'),tr('429危机','The 429 crisis'),tr('最后一个Token','The last token')];
 const act=(action:'expedition'|'ending'|'endless'|'bid'|'challenge',id:string,target?:string)=>{
  if(cityActive&&action==='bid')return;
  void send({type:'campaign',action,id,...(target?{target}:{})});
 };
 const ledgerSummary=finance.recentLedgerSummary;
 const deliveredCount=view.jobs.filter(j=>j.status==='delivered').length;

 return (
  <div class="ui2-hub-content ui4-leather-cover">
   {!hideTabs&&(
    <div class="ui2-hub-inner-tabs ui4-cloth-tabs" role="tablist" aria-label={tr('手账栏目','Journal sections')}>
     {([
      ['chronicle',tr('履历','Chronicle')],
      ['ledger',tr('账本','Ledger')],
      ['bids',tr('竞标','Bids')],
      ['expedition',tr('远征','Endings')],
      ['album',tr('纪念册','Album')]
     ] as const).filter(([id])=>!cityActive||id!=='bids').map(([id,label])=>(
      <button key={id} type="button" role="tab" data-tab-id={id} aria-selected={tab===id} onClick={()=>setTab(id)}>{label}</button>
     ))}
    </div>
   )}
   <div class="ui4-journal-book-shell" data-two-page={tab==='chronicle'||tab==='ledger'||tab==='expedition'?'true':'false'}>
    <i class="ui4-book-spine" aria-hidden="true"/>
    <div class="ui4-book-spread" data-journal-tab={tab}>

   {tab==='chronicle'&&(
    <div class="ui2-chronicle ui4-chronicle-spread">
     <div class="ui4-book-page is-left">
      {openArena&&view.arena&&<button type="button" class="arena-invite" data-arena-journal onClick={openArena}>
       <strong>{tr('喵喵算法擂台','Meow Arena')}</strong>
       <span>{tr('荣誉柜','Honors')} · {view.arena.rating} BT　›</span>
      </button>}
      <CareerBook view={view} english={english} open={openActor}/>
      {view.campaign?.libraryStamp&&<article class="ui2-card m7-journal ui4-library-stamp-card">
       <img class="ui4-crooked-stamp-art is-stamped" src="./art/m7-expansion/souvenirs/souvenir-crooked_date_stamp.webp" alt=""/>
       <div>
        <b>▧ {tr('盖歪的借书日期章','A crooked date stamp')} · {formatCalendarSlot(view.campaign.libraryStamp.slot,english)}</b>
        <p>{view.campaign.libraryStamp.remedy?tr('补好借阅系统后，孩子终于借到了那本书。','After the repair, the child finally borrowed the book.'):tr('关门前最后一分钟，她借到了人生第一本科幻书。','One minute before closing, she borrowed her first science fiction book.')}</p>
        <small>{tr('店长在回信里夹了一枚盖歪的日期章。','The shopkeeper tucked a crooked date stamp into the thank-you note.')}</small>
       </div>
      </article>}
      {notes.length>0&&<details class="ui2-card m7-journal">
       <summary>{tr('早会手记与灵感便签','Stand-up notes & ideas')} · {notes.length}</summary>
       {notes.map(line=><p key={line}>{line}</p>)}
      </details>}
      <div class="ui2-finance-kpis">
       <div class="ui2-kpi-card"><small>{tr('运营天数','Days active')}</small><b>{view.day}</b></div>
       <div class="ui2-kpi-card"><small>{tr('创始人经验','Founder XP')}</small><b>{view.founderXP} XP</b></div>
       <div class="ui2-kpi-card"><small>{tr('伙伴 / 已研技术','Team / Tech')}</small><b>{view.actors.length} / {p.software.length}</b></div>
       <div class="ui2-kpi-card"><small>{tr('当前已交付','Delivered')}</small><b>{deliveredCount}</b></div>
      </div>
      <section class="ui2-card">
       <h4>{tr('章节编年里程碑','Chapter timeline')}</h4>
       <ol class="ui2-timeline">
        {chapterTitles.map((title,idx)=>{
         const done=p.completed.includes(idx),current=p.chapter===idx;
         return <li key={idx} data-state={done?'done':current?'current':'locked'}>
          <span class="ui2-timeline-badge">{done?<Icon name="check"/>:current?<Icon name="spark"/>:<Icon name="lock"/>}</span>
          <div>
           <b>{tr(`第 ${idx} 章 · ${title}`,`Chapter ${idx} · ${title}`)}</b>
           <small>{done?tr('已达成','Completed'):current?tr('推进中','In progress'):tr('待解锁','Upcoming')}</small>
          </div>
         </li>;
        })}
       </ol>
      </section>
     </div>
     <div class="ui4-book-page is-right">
     {(()=>{
      const receipts=experienceView?.receipts??[];
      const hasPassed=receipts.some(r=>r.facts.some(f=>f.certainty==='certain'&&f.reason==='delivery-passed'));
      return (
       <section class="ui2-card ui2-outcome-wall" aria-label={tr('工作室成果墙','Studio outcome wall')}>
        <div class="ui2-outcome-head">
         <h4><Icon name="award"/> {tr('工作室成果墙','Studio outcome wall')}</h4>
         <span class="ui4-outcome-stamp-slot">
          {!view.campaign?.libraryStamp&&(
           <img
            class={`ui4-crooked-stamp-art ${view.campaign?.career?.gallery.stamp?'is-stamped':'is-watermark'}`}
            src="./art/m7-expansion/souvenirs/souvenir-crooked_date_stamp.webp"
            alt=""
           />
          )}
          <small>{tr(`已归档 ${receipts.length} 条记录`,`${receipts.length} record(s)`)}</small>
         </span>
        </div>
        {hasPassed&&!suppressVignettes&&(
         <ExperienceArtSlot
          slotId="vignette-first-delivery"
          variant="vignette"
          state="delivered"
          english={english}
          badgeText={tr('交付里程碑','Delivery milestone')}
          title={tr('把约定做成作品，稳稳交给客户','Turned commitments into delivered work')}
          subtitle={tr(`累计交付 ${deliveredCount} 项委托`,`${deliveredCount} delivered commissions`)}
         />
        )}
        {receipts.length===0?(
         <ExperienceArtSlot
          slotId="outcome-workshop-display"
          variant="outcome"
          state="neutral"
          english={english}
          badgeText={tr('成果展架','Outcome shelf')}
          title={tr('完成首个交付后成果将陈列在此','Completed settlements will appear on this shelf')}
          subtitle={tr('每一份验收印章与贡献伙伴都会自动入档。','Every seal and contributor team is archived here.')}
         />
        ):(
         <div class="ui2-outcome-grid">
          {[...receipts].reverse().map(r=>{
           const job=view.jobs.find(j=>j.id===r.jobId);
           const copy=experienceReceiptCopy(r,job);
           const linkedProj=job?view.projects.find(pr=>pr.job===job.id)?.id:undefined;
           const slotId=resolveCommissionOutcomeSlot(job?.template,undefined,linkedProj);
           const passed=r.facts.some(f=>f.certainty==='certain'&&f.reason==='delivery-passed');
           const rework=r.facts.some(f=>f.certainty==='certain'&&f.reason==='delivery-rework');
           const badge=passed?tr('验收通过','Accepted'):rework?tr('返工修正','Rework'):tr('未通过','Failed');
           const subtitle=`${tr(`第 ${r.phase+1} 阶段`,`Phase ${r.phase+1}`)} · ${english?copy.en:copy.zh}`;
           return (
            <div key={receiptKey(r)} class="ui2-outcome-card" data-outcome={passed?'passed':rework?'rework':'failed'}>
             <ExperienceArtSlot
              slotId={slotId}
              variant="outcome"
              state={passed?'delivered':'neutral'}
              english={english}
              badgeText={badge}
              title={job?(english?job.titleEn:job.title):r.jobId}
              subtitle={subtitle}
             />
             {copy.participants.length>0&&(
              <div class="ui2-outcome-contributors">
               <span>{copy.participants.map(id=>r.versionNames?.[id]?.join(' / ')||names[id]||id).join(' · ')}</span>
              </div>
             )}
            </div>
           );
          })}
         </div>
        )}
       </section>
      );
     })()}
     </div>
    </div>
   )}

   {tab==='ledger'&&(
    <div class="ui2-ledger-pane ui4-ledger-spread">
     <div class="ui4-book-page is-left">
      <div class="ui2-finance-kpis ui4-book-kpis">
       <div class="ui2-kpi-card"><small>{tr('当前账面现金','Cash balance')}</small><b>¥{finance.cash.toFixed(2)}</b></div>
       <div class="ui2-kpi-card" data-crisis={finance.netSolvency<0}
        data-tip={buildTipText({title:tr('净偿付资金说明','Net Solvency Note'),note:financeNetSolvencyNote(english)})}>
        <small>{tr('净偿付资金 ⓘ','Net solvency ⓘ')}</small><b>¥{finance.netSolvency.toFixed(2)}</b>
       </div>
       <div class="ui2-kpi-card"><small>{tr('在途预付 / 在贷','Advances / Loan')}</small><b>¥{finance.unfinishedAdvances.toFixed(2)} / ¥{finance.loan}</b></div>
       <div class="ui2-kpi-card"><small>{tr(`近 ${ledgerSummary.count} 笔净额`,`Last ${ledgerSummary.count} net`)}</small><b class={ledgerSummary.net>=0?'is-up':'is-down'}>{ledgerSummary.net>=0?'+':''}¥{ledgerSummary.net.toFixed(2)}</b></div>
      </div>
      {finance.bills.length>0&&(
       <section class="ui2-card" aria-label={tr('近期已知账单拆分','Known upcoming liabilities')}>
        <h4>{tr('近期已知待结算账单','Known upcoming bills')}</h4>
        <ul class="ui2-ledger-list">
         {finance.bills.map((bill,idx)=><li key={idx}><span><b>{formatFactLine(bill,english)}</b></span><b>¥{(bill.amount??0).toFixed(2)}</b></li>)}
        </ul>
       </section>
      )}
      <section class="ui2-card">
       <h4>{tr('最近 10 笔收支流水','Recent 10 cash transactions')}</h4>
       {view.ledger.length===0?(
        <div class="ui2-empty-box"><img class="empty-art" src="./art/upgrades/empty-desk.webp" alt=""/><p class="ui2-muted-note">{tr('暂无收支记录。','No cash transactions yet.')}</p></div>
       ):(
        <ul class="ui2-ledger-list">{[...view.ledger].reverse().map((row,i)=><li key={i}><span><b>{ledgerLabel(row.reason,english)}</b><small>{periodText(row.slot,english)}</small></span><b class={row.amount>=0?'is-up':'is-down'}>{row.amount>=0?'+':''}¥{row.amount.toFixed(2)}</b></li>)}</ul>
       )}
      </section>
     </div>

     <div class="ui4-book-page is-right">
      <section class="ui2-card">
       <h4>{tr('最近 10 笔算力消耗','Recent 10 compute entries')}</h4>
       {view.resources.length===0?(
        <p class="ui2-muted-note">{tr('暂无算力消耗记录。','No compute usage recorded yet.')}</p>
       ):(
        <ul class="ui2-ledger-list">{[...view.resources].reverse().map((r,i)=><li key={i} data-kind={r.job.startsWith('demo:')?'demo':'job'}><span><b>{r.job.startsWith('demo:')&&tr('样机 · ','Demo · ')}{r.automatic?tr('谷电批处理','Off-peak batch'):names[r.character]??r.character} · {r.mode==='cloud'?tr('云端','Cloud'):tr('本地','Local')}</b><small>{periodText(r.slot,english)} · {workLabel(view.jobs,r.job,english,r)}</small></span><b>{r.units.toFixed(2)} {r.mode==='cloud'?'T':'U'}</b></li>)}</ul>
       )}
      </section>
     </div>
    </div>
   )}

   {!cityActive&&tab==='bids'&&(
    <div class="ui2-bids-pane">
     {p.chapter<2&&(
      <section class="ui2-card ui2-lock-preview">
       <Icon name="lock"/>
       <h4>{tr('对手工作室竞标 · 第 2 章开放','Rival studio bids · Unlocks in Chapter 2')}</h4>
      </section>
     )}
     <div class="ui2-rival-grid">
      {([['budget',tr('卷王工作室','Budget rival'),tr('无隐藏需求且声望 ≥10 · 报酬 85%','No hidden needs, rep >=10 · 85% pay')],['boutique',tr('精品工作室','Boutique studio'),tr('声望 ≥20 且研发 ≥10 · 报酬 115%','Rep >=20 & 10 RP · 115% pay')],['wrapper',tr('套壳救援','Wrapper rescue'),tr('小白客户且无隐藏需求 · 报酬 150%','Novice client, no hidden needs · 150% pay')]] as const).map(([id,name,desc])=>(
       <article class="ui2-card ui2-rival-card" key={id}>
        <img class="rival-art" src={`./art/cards/rival-${id}.webp`} alt=""/>
        <div><b>{name}</b><small>{desc}</small></div>
       </article>
      ))}
     </div>
     {p.chapter>=2&&(
      <section class="ui2-card">
       <h4>{tr('待接委托竞标（投标费 ¥60）','Available contracts to bid (Fee ¥60)')}</h4>
       {view.jobs.filter(j=>j.status==='posted').length===0?<p class="ui2-muted-note">{tr('暂无待接委托。','No posted commissions available.')}</p>:view.jobs.filter(j=>j.status==='posted').map(j=>(
        <div class="ui2-bid-row" key={j.id}>
         <b>{english?j.titleEn:j.title}</b>
         <div class="button-row">{(['budget','boutique','wrapper'] as const).map((r,i)=><button key={r} type="button" disabled={locked||f.bids.some(b=>b.job===j.id)||(!!f.ending&&!f.endless)} onClick={()=>act('bid',j.id,r)}><img class="rival-art" src={`./art/cards/rival-${r}.webp`} alt=""/>{[tr('卷王','Budget'),tr('精品','Boutique'),tr('套壳救援','Wrapper')][i]}</button>)}</div>
        </div>
       ))}
       {f.bids.length>0&&<div class="ui2-bid-history"><h5>{tr('近期竞标','Recent bids')}</h5>{f.bids.slice(-5).map((b,i)=><span key={i}>{b.job} · {b.rival} · {b.won?tr('胜出','Won'):tr('落标','Lost')}</span>)}</div>}
      </section>
     )}
    </div>
   )}

   {tab==='expedition'&&(
    <div class="ui2-expedition-pane ui4-expedition-spread">
     <div class="ui4-book-page is-left career-left" data-ending-active={!!f.ending}>
      {p.chapter<3&&(
       <section class="ui2-card ui2-lock-preview">
        <Icon name="lock"/>
        <h4>{tr('异世界远征与终局画册 · 第 3–4 章开放','Expeditions & Endings · Chapters 3–4')}</h4>
       </section>
      )}
      {f.ending&&<section class="ui2-card career-finish">
       <small>{tr('第 '+(view.career?.run??1)+' 周目 · 第 '+view.day+' 天','Run '+(view.career?.run??1)+' · Day '+view.day)}</small>
       <img class="ending-art" src={resolveEndingArt(f.ending)} alt=""/>
       <b>{endings.find(e=>e[0]===f.ending)?.[english?2:1]}</b>
       <p>{endings.find(e=>e[0]===f.ending)?.[english?6:5]}</p>
       {view.campaign?.career?.iron&&<span class="career-gold">{tr('铁人金匾','Ironman gold')}</span>}
       {view.career?.reunion&&<Reunion english={english}/>}
       <div class="career-score">
        <span>{tr('最高声望','Peak reputation')} <b>{view.career?.record?.peak??view.reputation}</b></span>
        <span>{tr('伙伴','Team')} <b>{view.actors.length}</b></span>
        <span>{tr('净资金','Net funds')} <b>¥{Math.floor(view.liquidCash)}</b></span>
       </div>
      </section>}
      {(!f.ending||f.endless)&&<section class="ui2-card">
       <h4>{tr('异世界远征','Otherworld expeditions')}</h4>
       <div class="ui2-world-list">
        {worlds.map(w=><article class="ui2-world-item" key={w.id}>
         <img src={resolveWorldArt(w.id)} alt=""/>
         <div>
          <b>{english?w.en:w.zh}</b>
          <small>¥{w.cost} · {formatSlotDuration(w.slots,english)} · +{w.research} RP</small>
          <div class="button-row">{view.actors.map(a=>(
           <button
            key={a.id}
            type="button"
            disabled={locked||a.busy||p.chapter<3||(!!f.ending&&!f.endless)}
            data-tip={buildTipText({
             title:`${names[a.id]??a.id} → ${english?w.en:w.zh}`,
             tag:`¥${w.cost}`,
             lines:[
              `${tr('远征时长','Duration')}: ${formatSlotDuration(w.slots,english)}`,
              `${tr('预计返程','Returns')}: ${formatCalendarSlot(view.absoluteSlot+w.slots,english,view.absoluteSlot,{compact:true})}`,
              `+${w.research} RP · ⚡ -20`
             ]
            })}
            onClick={()=>act('expedition',a.id,w.id)}
           >
            {names[a.id]??a.id}
           </button>
          ))}</div>
         </div>
        </article>)}
       </div>
       {f.expeditions.filter(x=>!x.claimed).map((x,i)=>(
        <p class="ui2-inline-hint" key={i}>
         <Icon name="spark"/> {names[x.actor]??x.actor} → {worlds.find(w=>w.id===x.world)?.[english?'en':'zh']??x.world} · {tr('返程 · ','Returns · ')}{formatCalendarSlot(x.until,english,view.absoluteSlot,{compact:true})}
        </p>
       ))}
      </section>}
     </div>

     <div class="ui4-book-page is-right">
      <section class="ui2-card">
       <h4>{tr('羊皮纸纪念物陈列架','Souvenir shelf')}</h4>
       <ul class="ui2-souvenir-shelf">
        {souvenirIds.map(id=>{
         const owned=f.souvenirs.includes(id),world=worlds.find(w=>w.id===id);
         return <li key={id} data-owned={owned}>
          <img class="art-icon" src={`./art/cards/souvenir-${id}.webp`} alt=""/>
          <span>{world?.[english?'en':'zh']??id}</span>
          <small>{owned?tr('已收藏','Collected'):tr('远征掉落','Expedition drop')}</small>
         </li>;
        })}
       </ul>

       <h4>{f.ending?tr('下一步','Your next step'):tr('事务所终局画册','Studio endings gallery')}</h4>
       {f.ending&&(
        <div class="ui2-ending-active">
         <button type="button" class="primary" data-endless disabled={locked||f.endless} onClick={()=>act('endless','continue')}>{tr('继续无尽经营','Continue in endless mode')}</button>
         <Graduate view={view} english={english} locked={locked} send={send}/>
        </div>
       )}
       {f.endless&&(
        <div class="ui2-challenge-card">
         <b>{tr('本周挑战','Weekly challenge')}</b>
         <p>{[tr('仅单价≤8的版本','Versions <=8 T/WP'),tr('全员本地部署','Local deployment only'),tr('仅基础上下文≤6的版本','Base context <=6')][Math.floor(view.absoluteSlot/28)%3]} · {tr('交付 3 单质量 ≥75 领 5 RP','3 new deliveries >=75 for 5 RP')}</p>
         <button type="button" class="primary" disabled={locked} onClick={()=>act('challenge','claim')}>{tr('领取周挑战奖励','Claim challenge')}</button>
        </div>
       )}
       {!f.ending&&(
        <div class="ui2-endings-grid">
         {endings.map(e=><div class="ui2-ending-card" key={e[0]}>
          <img src={resolveEndingArt(e[0])} alt=""/>
          <div>
           <b>{e[english?2:1]}</b>
           <small>{endingHint(view,e[0],english,e[english?4:3])}</small>
           <button type="button" data-ending={e[0]} disabled={locked||!view.endingChoices.includes(e[0])} onClick={()=>act('ending',e[0])}>{tr('选定结局','Select')}</button>
          </div>
         </div>)}
        </div>
       )}
      </section>
     </div>
    </div>
   )}

   {tab==='album'&&(
    <div class="ui2-chronicle" data-journal-album="true">
     <section class="ui2-card">
      <div class="ui2-outcome-head ui5-album-head">
       <div>
        <h4><GameGlyph name="camera" size={16}/> {tr('工坊拍立得纪念相册','Studio Polaroid Snapshots')} · {polaroids.length}</h4>
        <small>{tr('请客聚餐、赠送好礼、茶歇、默契茶会与算力城签约自动定格','Captured automatically on meals, gifts, tea breaks, duo tea & Metro contracts')}</small>
       </div>
       <button
        type="button"
        class="ui5-share-poster-btn"
        data-share-poster="polaroid"
        onClick={()=>{
         const latestSnap=polaroids[0];
         const leadActors=latestSnap
          ?[latestSnap.actorId,...(latestSnap.partnerId?[latestSnap.partnerId]:[])]
          :view.actors.slice(0,4).map(a=>a.id);
         void downloadShareCardPng({
          kind:'polaroid',
          english,
          badgeText:latestSnap?tr(latestSnap.stickerZh,latestSnap.stickerEn):tr('工坊纪念画报','Studio Commemorative'),
          headline:latestSnap?tr(latestSnap.tagZh,latestSnap.tagEn):tr(`第 ${p.chapter} 章 · ${chapterTitles[p.chapter]??''}`,`Chapter ${p.chapter} · ${chapterTitles[p.chapter]??''}`),
          subtitle:tr(`累计交付 ${deliveredCount} 单 · 声望 ${view.reputation} · 伙伴 ${view.actors.length} 人`,`${deliveredCount} Delivered · Rep ${view.reputation} · ${view.actors.length} Teammates`),
          quote:notes[0]??tr('从开源车库出发，每一份约定都算数。','From an open-source garage onward, every commitment counts.'),
          dayLabel:tr(`第 ${view.day} 天`,`Day ${view.day}`),
          sealText:`DAY ${view.day}`,
          filenameSlug:latestSnap?`polaroid-${latestSnap.slot}`:`studio-day${view.day}`,
          avatarUrls:leadActors.map(id=>resolveSharePosterAvatarArt(view,id,resolveComicExpressionArt(id,'happy'))),
          metrics:[
           {label:tr('运营天数','Days Active'),value:`${view.day}`},
           {label:tr('工作室声望','Reputation'),value:`${view.reputation}`},
           {label:tr('累计交付','Delivered'),value:`${deliveredCount}`},
           {label:tr('在籍伙伴','Teammates'),value:`${view.actors.length}`}
          ]
         });
        }}
       >
        <GameGlyph name="share-poster" size={15}/> <span>{tr('导出纪念海报','Export Poster')}</span>
       </button>
      </div>
      {polaroids.length===0?(
       <p class="ui2-muted-note">{tr('还没有拍立得纪念照——在场景中点选伙伴请吃饭、送心意礼或举办工坊下午茶即可拍下第一张合照！','No Polaroids yet — treat a teammate to a meal, send a gift, or host a tea break to snap your first photo!')}</p>
      ):(
       <div class="ui3-album-grid">
        {polaroids.map(entry=>{
         const primaryImg=resolveSharePosterAvatarArt(
          view,
          entry.actorId,
          resolveComicExpressionArt(entry.actorId,entry.kind==='deal'?'smug':'happy')
         );
         const secondaryImg=entry.partnerId
          ?resolveSharePosterAvatarArt(view,entry.partnerId,resolveComicExpressionArt(entry.partnerId,'happy'))
          :entry.clientOrgId
           ?storyClientArt(({
              'book-house':'book-zhou',
              'tea-chain':'tea-lin',
              museum:'curator-su',
              infra:'tech-yan',
              commons:'oss-zhe',
              launch:'vc-lu'
             } as Record<string,Parameters<typeof storyClientArt>[0]>)[entry.clientOrgId]??'book-zhou')
           :null;
         return (
          <article key={entry.id} class="ui3-album-card ui4-polaroid-pin" data-seen="true">
           <i class="ui4-washi-tape" aria-hidden="true"/>
           <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',gap:'8px'}}>
            <div class="ui3-album-avatars">
             <img src={primaryImg} alt={names[entry.actorId]??entry.actorId}/>
             {secondaryImg&&<img src={secondaryImg} alt=""/>}
            </div>
            <span class="ui3-kpi-pill is-reward">{tr(entry.stickerZh,entry.stickerEn)}</span>
           </div>
           <div>
            <b>{tr(entry.tagZh,entry.tagEn)}</b>
            <small style={{display:'block',opacity:0.75}}>{formatCalendarSlot(entry.slot,english)}</small>
           </div>
          </article>
         );
        })}
       </div>
      )}
     </section>

     <section class="ui2-card">
      <div class="ui2-outcome-head">
       <h4><GameGlyph name="clapper" size={16}/> {tr('三格动态漫画剧场','3-Panel Halftone Manga Theater')} · {seenCutscenes?.size??0}/{MANGA_SCRIPTS.length}</h4>
       <small>{tr('跨血统同台、429 封号倒置、深夜饭团、白噪音心流与擂台扣铁盆全收录','All 12 character & Meow Arena comic strips — click any card to replay')}</small>
      </div>
      <div class="ui3-album-grid">
       {MANGA_SCRIPTS.map(script=>{
        const seen=seenCutscenes?.has(script.id)??false;
        return (
         <article key={script.id} class="ui3-album-card ui4-manga-pin" data-seen={seen?'true':'false'}>
          <i class="ui4-washi-tape" aria-hidden="true"/>
          <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',gap:'6px'}}>
           <div class="ui3-album-avatars">
            {script.featuredActors.map(aid=>(
             <img key={aid} src={resolveComicExpressionArt(aid,script.id==='iron_basin_bridge'?'iron_basin':'happy')} alt={names[aid]??aid}/>
            ))}
           </div>
           <span class={`ui3-kpi-pill ${seen?'is-safe':''}`}>
            {seen?tr('★ 已收录','★ Collected'):tr('◇ 可预览','◇ Preview')}
           </span>
          </div>
          <div>
           <small style={{display:'block',fontWeight:800,color:'#b45309'}}>{tr(script.tagZh,script.tagEn)}</small>
           <b>{tr(script.titleZh,script.titleEn)}</b>
          </div>
          {onReplayManga&&(
           <button type="button" onClick={()=>onReplayManga(script)}>
            ▶ {seen?tr('重温三格漫画','Replay 3-Panel Manga'):tr('预演三格分镜','Preview 3-Panel Manga')}
           </button>
          )}
         </article>
        );
       })}
      </div>
     </section>

     {onReplayCutIn&&(
      <section class="ui2-card">
       <div class="ui2-outcome-head">
        <h4><GameGlyph name="bolt" size={16}/> {tr('高光斜切必杀特写（Slash Cut-In）','Signature Slash Cut-Ins')}</h4>
       </div>
       <div class="ui3-album-grid">
        {CUTIN_GALLERY.map(item=>(
         <article key={item.kind} class="ui3-album-card" data-seen="true">
          <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',gap:'6px'}}>
           <div class="ui3-album-avatars">
            <img src={resolveComicExpressionArt(item.actorId,item.emotion)} alt={names[item.actorId]??item.actorId}/>
           </div>
           <span class="ui3-kpi-pill is-reward">{tr(item.badge,item.badgeEn)}</span>
          </div>
          <b>{tr(item.titleZh,item.titleEn)}</b>
          <button type="button" onClick={()=>onReplayCutIn(item.kind)}>
           <GameGlyph name="bolt" size={14}/> {tr('播放斜切特写','Play Cut-In')}
          </button>
         </article>
        ))}
       </div>
      </section>
     )}
    </div>
   )}
    </div>
   </div>
  </div>
 );
}
