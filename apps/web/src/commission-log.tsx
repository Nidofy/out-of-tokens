import {useEffect,useState,useRef} from 'preact/hooks';
import {rigId} from './art/appearance.js';
import {resolveAvatarArt} from './art/portrait-resolver.js';
import {resolveClientAvatarArt} from './art/story-expansion-resolver.js';
import {CommissionEmblem} from './commission-tracker.js';
import {GameGlyph} from './game-glyphs.js';
import {CommissionWorkbench,filterJobs,jobMatchesGroup} from './commission-workbench.js';
import type {WorkbenchProps,JobFilter,DraftTeam} from './commission-workbench.js';
import {ProjectPanel} from './project-panel.js';
import {commissionCategory,commissionGroup,trackableStatuses} from './commission-tracking.js';
import {resolveReasonCopy} from './experience-ui-copy.js';
import {getLivingCatalog,resolveClientPersona} from './living-adapter.js';
import {buildTipText,formatCalendarSlot} from './tooltip-copy.js';

type Props=Omit<WorkbenchProps,'job'|'locate'|'savedDraft'>&{
 openCity?:(()=>void)|undefined;
 selected:string|null;
 select:(id:string|null)=>void;
 initialGroup:JobFilter;
 clearLocal:()=>void;
 tracked:string|null;
 pinned:boolean;
 track:(id:string|null)=>void;
 locateJob:(id:string)=>undefined|(()=>void);
 drafts:Record<string,DraftTeam>;
 onDetailStateChange?:(inDetail:boolean)=>void;
};

export function CommissionLog(props:Props){
 const {view,english,selected,select,tracked,track,drafts}=props,tr=(zh:string,en:string)=>english?en:zh;
 const offer=view.fallbackOffer;
 const [category,setCategory]=useState<JobFilter|'projects'>(commissionCategory(view,selected,props.initialGroup)),[search,setSearch]=useState(''),[detail,setDetail]=useState(!!selected);
 const jobs=category==='projects'?[]:filterJobs(view.jobs,category,search,english),job=view.jobs.find(j=>j.id===selected&&category!=='projects'),project=view.projects.find(p=>`project:${p.id}`===selected);
 const labels:Record<string,string>={'pre-review':tr('封版排雷','Pre-seal'),'hotspot':tr('热点诊断','Hotspot'),review:tr('待验收','Review'),accepted:tr('待派队','Assign'),working:tr('推进中','Working'),ready:tr('可直签','Ready'),unclear:tr('待澄清','Clarify'),delivered:tr('已交付','Delivered'),breached:tr('已违约','Breached')};
 const lastCard=useRef<HTMLButtonElement|null>(null);

 useEffect(()=>{
  if(!selected){
   setDetail(false);
   props.onDetailStateChange?.(false);
   return;
  }
  const nextCategory=commissionCategory(view,selected,category==='projects'?'active':category);
  if(nextCategory!==category)setCategory(nextCategory);
  setDetail(true);
  props.onDetailStateChange?.(true);
 },[selected]);

 const back=()=>{props.clearLocal();select(null);setDetail(false);props.onDetailStateChange?.(false);requestAnimationFrame(()=>lastCard.current?.focus({preventScroll:true}));};
 const choose=(id:string,fromList=false)=>{props.clearLocal();if(fromList)lastCard.current=document.activeElement as HTMLButtonElement;select(id);setDetail(true);props.onDetailStateChange?.(true);};
 const categoryNames={active:tr('进行中','Active'),posted:tr('待接','Open'),projects:tr('项目','Projects'),history:tr('归档','Archive')};
 const count=(id:typeof category)=>id==='projects'?`${view.projects.filter(p=>!p.closed&&!p.completed).length}/${view.projects.length}`:view.jobs.filter(j=>jobMatchesGroup(j.status,id)).length;

 const tracking=(id:string)=><button type="button" class="ui3-track-pin-btn" aria-pressed={tracked===id}
  aria-label={tracked===id&&props.pinned?tr('解除追踪锁定','Unpin tracker'):tr('锁定在左上角追踪条','Pin to HUD tracker')}
  data-tip={buildTipText({
   title:tracked===id&&props.pinned?tr('解除追踪锁定','Unpin tracker'):tr('锁定在左上角追踪条','Pin to HUD tracker')
  })}
  onClick={()=>track(tracked===id&&props.pinned?null:id)}>
  {tracked===id?'◈':'◇'}
 </button>;

 return (
  <div class="commission-log ui2-commission-pane" data-in-detail={detail?'true':'false'}>
   <div class="ui2-hub-inner-tabs commission-tabs" role="tablist" aria-label={tr('委托分类','Commission categories')}>
    {(['active','posted','projects','history'] as const).map(id=>(
     <button type="button" key={id} role="tab" aria-selected={category===id} aria-pressed={category===id} onClick={()=>{props.clearLocal();setCategory(id);select(null);setDetail(false);props.onDetailStateChange?.(false);setSearch('');}}>
      <CommissionEmblem kind={id==='projects'?'project':id}/>
      <span>{categoryNames[id]} <small>{count(id)}</small></span>
      {id==='active'&&view.jobs.some(j=>['pre-review','hotspot','accepted','review'].includes(j.status))&&<i class="commission-attention" aria-label={tr('需要处理','Needs attention')}/>}
     </button>
    ))}
   </div>

   <div class="commission-columns" data-detail={detail}>
    <aside class="commission-directory">
     {props.openCity&&<button type="button" class="metro-entry" data-open-city onClick={props.openCity}><GameGlyph name="map" size={16}/> {tr('算力城街区','Silicon Metro')} ›</button>}
     {offer?<section class="metro-invite">
      <h3>{offer.legal?tr('直签邀请','Direct invite'):`${tr('暂不可接','Unavailable')} · ${offer.totalWP} WP`}</h3>
      <p>{offer.phaseCount} {tr('期','ph')} · {offer.totalWP} WP · {formatCalendarSlot(offer.offerUntil,english,view.absoluteSlot,{compact:true})}</p>
      {!offer.legal&&<small>{resolveReasonCopy(offer.reason??'FALLBACK_UNAVAILABLE',english)}</small>}
      <div class="button-row">
       <button type="button" data-fallback="accept" disabled={props.locked||!offer.legal} onClick={()=>void props.send({type:'campaign',action:'accept-fallback',id:offer.id}).then(ok=>{
        if(ok){setCategory('active');setSearch('');choose('job:'+offer.id);}
       })}>{tr('接取','Accept')}</button>
       <button type="button" data-fallback="decline" disabled={props.locked||!offer.legal} onClick={()=>void props.send({type:'campaign',action:'decline-fallback',id:offer.id})}>{tr('婉拒','Decline')}</button>
      </div>
     </section>:view.nextFallbackCheckSlot!=null&&<small class="ui3-kpi-pill" data-tip={buildTipText({title:tr('下次直签评估窗口','Next direct-invite window')})}><GameGlyph name="envelope" size={13}/> {formatCalendarSlot(view.nextFallbackCheckSlot,english,view.absoluteSlot,{compact:true})}</small>}
     {jobs.length>4&&<input type="search" aria-label={tr('搜索委托','Search commissions')} placeholder={tr('搜索…','Search…')} value={search} onInput={e=>setSearch(e.currentTarget.value)}/>}
     {category==='projects'?view.projects.filter(p=>tr(p.title,p.titleEn).toLowerCase().includes(search.toLowerCase())).map(p=>(
      <button type="button" key={p.id} class="commission-card" data-selected={selected===`project:${p.id}`} aria-current={selected===`project:${p.id}`} data-tone={p.completed?'delivered':'review'} onClick={()=>choose(`project:${p.id}`,true)}>
       <b>{selected===`project:${p.id}`?'▸ ':''}{tr(p.title,p.titleEn)} {tracked===`project:${p.id}`?'◈':''}</b>
       <small>Ch.{p.chapter} · {p.completed?'✓':p.closed?tr('已结束','Closed'):`#${p.step+1}`}</small>
      </button>
     )):Object.entries(labels).map(([group,label])=>{
      const rows=jobs.filter(j=>commissionGroup(j)===group);
      const livCat=props.livingCatalog??getLivingCatalog(view);
      const stampText=(st:string)=>({
       review:tr('待盖章','SEAL'),
       'pre-review':tr('排雷','AUDIT'),
       hotspot:tr('热点','HOT'),
       accepted:tr('待派','DRAFT'),
       working:tr('执行中','LIVE'),
       waiting:tr('下期','NEXT'),
       posted:tr('招标','OPEN'),
       delivered:tr('已结案','DONE'),
       breached:tr('违约','FAIL'),
       rejected:tr('拒签','SKIP'),
       expired:tr('逾期','LATE')
      } as Record<string,string>)[st]??st.toUpperCase();
      return rows.length>0&&<details open key={group}>
       <summary>◇ {label} ({rows.length})</summary>
       {rows.map(j=>{
        const pct=Math.min(100,Math.round((j.progress/Math.max(1,j.work))*100));
        const persona=resolveClientPersona(livCat,j);
        const passMark=Math.max(20,Math.min(95,j.passQuality||60));
        const qScore=Math.max(0,Math.min(100,Math.round(j.quality)));
        const showQualityCursor=['working','waiting','review','pre-review','delivered','breached'].includes(j.status);
        return <button type="button" key={j.id} class="commission-card ui5-kraft-dossier" data-job={j.id} data-selected={selected===j.id} aria-current={selected===j.id} data-tone={j.status} onClick={()=>choose(j.id,true)}>
         <span class="ui5-dossier-top">
          <span class="ui5-dossier-clip">
           <GameGlyph name="paperclip" size={12}/>
           <img src={resolveClientAvatarArt(persona.id)} alt=""/>
           <em>{english?persona.nameEn:persona.name}</em>
          </span>
          <span class={`ui5-dossier-stamp is-${j.status}`}>{stampText(j.status)}</span>
         </span>
         <b>{selected===j.id?'▸ ':''}{j.handover&&<><GameGlyph name={j.handover.kind==='legacy'?'hazard':'flame'} size={14}/> </>}{tr(j.title,j.titleEn)} {tracked===j.id?'◈':''}</b>
         <span class="ui5-dossier-meta">
          <small>{['delivered','breached'].includes(j.status)?`${j.status==='delivered'?'✓':'✕'} Q${j.quality} · ¥${j.reward}`:j.status==='posted'?`¥${j.reward} · ${j.work} WP${j.hidden>0?` · ?×${j.hidden}`:''}`:`${j.progress}/${j.work} WP · ${formatCalendarSlot(j.deadline,english,view.absoluteSlot,{compact:true})}`}</small>
          {j.team.length>0&&(
           <span class="ui5-dossier-crew" aria-hidden="true">
            {j.team.slice(0,4).map(m=><img key={m.character} src={resolveAvatarArt(rigId(view,m.character))} alt=""/>)}
           </span>
          )}
         </span>
         <span class="ui5-vernier-ruler" aria-hidden="true" data-pass-line={passMark}>
          <span class="ui5-vernier-track">
           <i class="ui5-vernier-fill" style={{width:`${showQualityCursor?Math.max(pct,qScore):pct}%`}}/>
           <u class="ui5-vernier-pass" style={{left:`${passMark}%`}}><em>{passMark}</em></u>
           {showQualityCursor&&<b class={`ui5-vernier-cursor${qScore>=passMark?' is-pass':' is-low'}`} style={{left:`${qScore}%`}}/>}
          </span>
         </span>
         {['working','waiting'].includes(j.status)&&<span class="ui2-card-progress" aria-hidden="true"><i style={{width:`${pct}%`}}/></span>}
        </button>;
       })}
      </details>;
     })}
     {category!=='projects'&&!jobs.length&&<div class="ui2-empty-box"><img class="empty-art" src="./art/upgrades/empty-desk.webp" alt=""/></div>}
    </aside>

    <main class="commission-detail">
     <button type="button" class="commission-back" onClick={back}>← {tr('列表','List')}</button>
     {job?(
      <CommissionWorkbench {...props} savedDraft={drafts[job.id]} notice={null} key={job.id} job={job} locate={props.locateJob(job.id)} onAccepted={()=>{setCategory('active');track(job.id);}} onRejected={()=>{setCategory('posted');setSearch('');const next=view.jobs.find(j=>j.status==='posted'&&j.id!==job.id);select(next?.id??null);setDetail(!!next);}} trackControl={trackableStatuses.includes(job.status)?tracking(job.id):null}/>
     ):project&&category==='projects'?(
      <div class="commission-project">{!project.completed&&!project.closed&&tracking(`project:${project.id}`)}<ProjectPanel {...props} view={{...view,projects:[project]}} busy={props.locked} openJob={id=>{setSearch('');setCategory(commissionCategory(view,id,'active'));choose(id);}}/></div>
     ):(
      <div class="commission-empty"><img class="empty-art" src="./art/upgrades/empty-desk.webp" alt=""/><CommissionEmblem/></div>
     )}
    </main>
   </div>
  </div>
 );
}
