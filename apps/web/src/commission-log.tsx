import {useEffect,useState,useRef} from 'preact/hooks';
import {CommissionEmblem} from './commission-tracker.js';
import {CommissionWorkbench,filterJobs,jobMatchesGroup} from './commission-workbench.js';
import type {WorkbenchProps,JobFilter,DraftTeam} from './commission-workbench.js';
import {ProjectPanel} from './project-panel.js';
import {commissionCategory,commissionGroup,trackableStatuses} from './commission-tracking.js';
import {resolveReasonCopy} from './experience-ui-copy.js';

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
 const labels:Record<string,string>={'pre-review':tr('检查隐患','Check hazards'),hotspot:tr('分析热点','See bottleneck'),review:tr('待验收结算','Ready for review'),accepted:tr('待派遣团队','Needs a team'),working:tr('执行与推进中','In progress'),ready:tr('可直接接取','Ready to accept'),unclear:tr('待澄清或待定范围','Clarify or scope'),delivered:tr('已交付','Delivered'),breached:tr('已违约','Breached')};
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
 const categoryNames={active:tr('进行中','Active'),posted:tr('待接委托','Available'),projects:tr('客户项目','Projects'),history:tr('历史归档','History')};
 const count=(id:typeof category)=>id==='projects'?`${view.projects.filter(p=>!p.closed&&!p.completed).length}/${view.projects.length}`:view.jobs.filter(j=>jobMatchesGroup(j.status,id)).length;

 const tracking=(id:string)=><button aria-pressed={tracked===id} title={tracked===id&&props.pinned?tr('解除锁定，恢复自动追踪','Release pin and resume automatic tracking'):tr('锁定此目标','Pin this target')} onClick={()=>track(tracked===id&&props.pinned?null:id)}>{tracked===id?'◈':'◇'} {tracked===id?(props.pinned?tr('已锁定 · 解除','Pinned · Release'):tr('自动追踪 · 锁定','Auto · Pin')):tr('设为追踪','Track')}</button>;

 return (
  <div class="commission-log ui2-commission-pane">
   <div class="ui2-hub-inner-tabs commission-tabs" role="tablist" aria-label={tr('委托分类','Commission categories')}>
    {(['active','posted','projects','history'] as const).map(id=>(
     <button key={id} role="tab" aria-selected={category===id} aria-pressed={category===id} onClick={()=>{props.clearLocal();setCategory(id);select(null);setDetail(false);props.onDetailStateChange?.(false);setSearch('');}}>
      <CommissionEmblem kind={id==='projects'?'project':id}/>
      <span>{categoryNames[id]} <small>{count(id)}</small></span>
      {id==='active'&&view.jobs.some(j=>['pre-review','hotspot','accepted','review'].includes(j.status))&&<i class="commission-attention" aria-label={tr('需要处理','Needs attention')}/>}
     </button>
    ))}
   </div>

   <div class="commission-columns" data-detail={detail}>
    <aside class="commission-directory">
     {props.openCity&&<button class="metro-entry" data-open-city onClick={props.openCity}>{tr('算力城 · 机构名册','Silicon Metro · Directory')} ›</button>}
     {offer?<section class="metro-invite">
      <h3>{offer.legal?tr('直签邀请','Direct invitation'):tr(`暂不可接 · 合计 ${offer.totalWP} WP`,`Currently unavailable · ${offer.totalWP} WP total`)}</h3>
      <p>{offer.phaseCount} {tr('期','phases')} · {offer.totalWP} WP · {tr('截止槽 ','Before slot ')}{offer.offerUntil}</p>
      {!offer.legal&&<p>{resolveReasonCopy(offer.reason??'FALLBACK_UNAVAILABLE',english)}</p>}
      <button data-fallback="accept" disabled={props.locked||!offer.legal} onClick={()=>void props.send({type:'campaign',action:'accept-fallback',id:offer.id}).then(ok=>{
       if(ok){setCategory('active');setSearch('');choose('job:'+offer.id)}
      })}>{tr('接受直签','Accept invitation')}</button>
      <button data-fallback="decline" disabled={props.locked||!offer.legal} onClick={()=>void props.send({type:'campaign',action:'decline-fallback',id:offer.id})}>{tr('婉拒','Decline')}</button>
     </section>:view.nextFallbackCheckSlot!=null&&<small>{tr('下次直签检查槽 ','Next invitation check at slot ')}{view.nextFallbackCheckSlot}</small>}
     {(category!=='projects'||view.projects.length>2)&&<label>{tr('搜索委托','Search commissions')}<input type="search" value={search} onInput={e=>setSearch(e.currentTarget.value)}/></label>}
     {category==='projects'?view.projects.filter(p=>tr(p.title,p.titleEn).toLowerCase().includes(search.toLowerCase())).map(p=>(
      <button key={p.id} class="commission-card" data-selected={selected===`project:${p.id}`} aria-current={selected===`project:${p.id}`} data-tone={p.completed?'delivered':'review'} onClick={()=>choose(`project:${p.id}`,true)}>
       <b>{selected===`project:${p.id}`?'▸ ':''}{tr(p.title,p.titleEn)} {tracked===`project:${p.id}`?'◈':''}</b>
       <small>{tr('章节','Chapter')} {p.chapter} · {p.completed?'✓':p.closed?tr('已结束','Closed'):p.step+1}</small>
      </button>
     )):Object.entries(labels).map(([group,label])=>{
      const rows=jobs.filter(j=>commissionGroup(j)===group);
      return rows.length>0&&<details open key={group}>
       <summary>◇ {label} ({rows.length})</summary>
       {rows.map(j=>{
        const pct=Math.min(100,Math.round((j.progress/Math.max(1,j.work))*100));
        return <button key={j.id} class="commission-card" data-job={j.id} data-selected={selected===j.id} aria-current={selected===j.id} data-tone={j.status} onClick={()=>choose(j.id,true)}>
         <b>{selected===j.id?'▸ ':''}{j.handover&&(j.handover.kind==='legacy'?tr('✦ 排雷 · ','✦ Audit · '):tr('✦ 抢救 · ','✦ Rescue · '))}{tr(j.title,j.titleEn)} {tracked===j.id?'◈':''}</b>
         <small>{['delivered','breached'].includes(j.status)?`${j.status==='delivered'?tr('已交付','Delivered'):tr('已违约','Breached')} · ${tr('评分','Score')} ${j.quality} · ¥${j.reward}`:j.status==='posted'?`¥${j.reward} · ${j.work} WP · ${j.hidden} ${tr('待澄清','unclear')}`:`${j.progress}/${j.work} WP · ${tr('剩余','Remaining')} ${Math.max(0,j.deadline-view.absoluteSlot)}`}</small>
         {['working','waiting'].includes(j.status)&&<span class="ui2-card-progress" aria-hidden="true"><i style={{width:`${pct}%`}}/></span>}
        </button>;
       })}
      </details>;
     })}
     {category!=='projects'&&!jobs.length&&<div><img class="empty-art" src="./art/upgrades/empty-desk.webp" alt=""/><p>{tr('暂无匹配委托，试试其他分类。','No matching commissions. Try another category.')}</p></div>}
    </aside>

    <main class="commission-detail">
     <button class="commission-back" onClick={back}>← {tr('返回列表','Back to list')}</button>
     {job?(
      <CommissionWorkbench {...props} savedDraft={drafts[job.id]} notice={null} key={job.id} job={job} locate={props.locateJob(job.id)} onAccepted={()=>{setCategory('active');track(job.id);}} onRejected={()=>{setCategory('posted');setSearch('');const next=view.jobs.find(j=>j.status==='posted'&&j.id!==job.id);select(next?.id??null);setDetail(!!next);}} trackControl={trackableStatuses.includes(job.status)?tracking(job.id):null}/>
     ):project&&category==='projects'?(
      <div class="commission-project">{!project.completed&&!project.closed&&tracking(`project:${project.id}`)}<ProjectPanel {...props} view={{...view,projects:[project]}} busy={props.locked} openJob={id=>{setSearch('');setCategory(commissionCategory(view,id,'active'));choose(id);}}/></div>
     ):(
      <div class="commission-empty"><img class="empty-art" src="./art/upgrades/empty-desk.webp" alt=""/><CommissionEmblem/><h2>{tr('每一份委托，都是新的可能','A new possibility in every commission')}</h2><p>{tr('从左侧选择委托，阅读简报并安排伙伴。','Select a commission to read its brief and build a team.')}</p></div>
     )}
    </main>
   </div>
  </div>
 );
}
