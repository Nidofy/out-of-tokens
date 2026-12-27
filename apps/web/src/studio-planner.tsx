import {useState} from 'preact/hooks';
import {isLiquid,kitSlotOpen,levelOf,seasonAt,starsOf} from 'oot-core';
import type {Command,Harness} from 'oot-core';
import type {GameView} from 'oot-platform';
import {names} from './presentation.js';

import {StaffPanel} from './staff-panel.js';
type Props={view:GameView;send:(cmd:Command)=>Promise<boolean>;english:boolean;locked:boolean;openOffice:()=>void};
const name=(id:string)=>names[id]??id;
const icon=(kind:'harness'|'plugin',id:string)=>'./art/m7-expansion/'+(kind==='plugin'?'plugins':'harnesses')+'/'+kind+'-'+id+'.webp';
export function StudioPlanner({view,send,english,locked,openOffice}:Props){
 const p=view.campaign!,c=view.catalog!,spec=c.studio!,b=p.studio!;
 const tr=(zh:string,en:string)=>english?en:zh,slot=view.absoluteSlot,day=slot%28;
 const [panel,setPanel]=useState('policy'),[selected,select]=useState('');
 const label=(h:Harness)=>import.meta.env.MODE==='commercial'?tr(h.alias,h.aliasEn):h.name;
 const handle=(action:Extract<Command,{type:'campaign'}>['action'],id:string,target?:string)=>void send({type:'campaign',action,id,...(target?{target}:{})});
 const recipe=(h:Harness)=>{
  const software=h.requires.map(id=>c.software.find(x=>x.id===id)!).map(d=>tr(d.name,d.nameEn));
  return [h.id==='qoder'?tr('社区书店归档赠首套','First copy from the bookshop'):
   h.id==='claude-code'?tr('末班车归档，或','Finish Last Train or'):
   h.id==='opencode'?tr('100 星赠首套，或','Free at 100 stars or'):'',
   h.chapter?tr('第 '+h.chapter+' 章','Ch. '+h.chapter):'',
   h.reputation?tr('声望 ','Rep ')+h.reputation:'',...software].filter(Boolean).join(' · ');
 };
 const weekend=day>=20&&slot%4>=2;
 const ready=view.actors.filter(a=>(!p.duty||p.duty.front.includes(a.id))&&a.energy>=10&&a.busyUntil<=slot&&!view.office!.reservations[a.id]&&!view.overtime.includes(a.id));
 const maker=ready.find(a=>a.id===selected)?.id??ready[0]?.id;
 const tabs=[['policy',tr('运营法案','Policies')],['gear',tr('制作与配装','Gear')],['plugin',tr('插件工坊','Plugins')],['grid',tr('机房','Racks')],['duty',tr('值班与带教','Duty & mentors')]] as const;
 return <section class="m7-week ui2-card">
  <div class="m7-week-title"><b>{tr('第 '+(Math.floor(slot/28)+1)+' 周计划','Week '+(Math.floor(slot/28)+1))}</b>
   <small>{day?tr('下周一可换装','Re-equip Monday'):tr('已沿用 · 可直接开工','Carried over · ready to work')}</small>
   <small>{b.kits.filter(k=>k.actor).length} / {b.kits.length} {tr('已装备','equipped')} · ★ {starsOf(b)}</small>
  </div>
  <div class="m7-tabs">{tabs.filter(([id])=>id!=='duty'||view.staff).map(([id,text])=><button key={id} aria-pressed={panel===id} onClick={()=>setPanel(id)}>{text}</button>)}</div>
  {panel==='duty'&&view.staff&&<StaffPanel view={view} send={send} english={english} locked={locked}/>}
  {panel==='policy'&&<>
    <p>{tr('每组最多选一条，再点取消。周一可调整全部，作息可调至周六上午。','Choose one per pair. Tap again to remove. Changes on Monday, work hours through Saturday morning.')}</p>
    {['time','power','review'].map(group=><div class="m7-dual" key={group}>
     {spec.policies.filter(x=>x.pair===group).map(x=>{
      const on=b.policies.includes(x.id);
      return <button key={x.id} aria-pressed={on} disabled={locked||(group==='time'?day>20:day!==0)} onClick={()=>handle('policy',x.id,on?'off':'on')}>
       <b>{on?'✓ ':''}{tr(x.name,x.nameEn)}</b><small>{tr(x.effect,x.effectEn)}</small>
      </button>;
     })}
    </div>)}
  </>}
  {panel==='gear'&&<>
   <p>{tr('28 XP 开放插槽。周中仅可将本周新造的工具箱装入空槽。第 3 章可造第 2 套。','Sockets open at 28 XP. Only newly built gear can fill empty slots midweek. Copies from Ch. 3.')}</p>
   <div class="m7-equip">{view.actors.map(a=>{
     const xp=p.relations[a.id]!.xp,old=b.kits.find(k=>k.actor===a.id);
     const open=kitSlotOpen(xp,a.id,p.career?.origin);
     return <label key={a.id}><b>{name(a.id)} · Lv.{levelOf(xp)} {open&&xp<28&&tr('· 起源插槽','· Origin slot')}</b>
       <select value={old?.serial??'none'} disabled={locked||!open||day!==0&&!!old} onChange={e=>handle('equip',a.id,e.currentTarget.value)}>
        <option value="none">{!open?xp+' / 28 XP':tr('空槽','Empty')}</option>
        {b.kits.filter(k=>k===old||!k.actor&&k.created>=slot-day||day===0&&!k.actor).map(k=>{
         const h=spec.harnesses.find(h=>h.id===k.id)!;
         return <option key={k.serial} value={k.serial}>{label(h)} #{k.serial.split('-').at(-1)} · {tr(h.effect,h.effectEn)}</option>;
        })}
       </select>
     </label>;
   })}</div>
   <div class="m7-grid">{spec.harnesses.map(h=>{
     const q=view.harnessQuotes.find(q=>q.id===h.id)!;
     return <article key={h.id}>
      <img data-aurora={h.id==='antigravity'&&(view.arena?.prizes.includes('aurora')||p.career?.gallery.trophies.includes('aurora'))} src={icon('harness',h.id)} alt="" width={52} height={52}/>
      <b>{label(h)} · {tr(h.effect,h.effectEn)}</b>
      <small>{recipe(h)} · {tr('已有 ','Owned ')}{q.count}/2</small>
      <button disabled={locked||!!q.error} onClick={()=>handle('craft',h.id)}>{q.count===2?tr('已造满','Complete'):q.price?tr('制作 ','Build ')+'¥'+q.price+' + '+q.rp+' RP':tr('领取','Claim')}</button>
     </article>;
   })}</div>
  </>}
  {panel==='plugin'&&<>
   <p>{tr('版本控制解锁。周末晚间或深夜，每人花 10 精力共创。满 15 WP 发布。每周只奖励一款精选，应季赞赏 ¥240，其他 ¥120。','Requires Version Control. Spend 10 energy on weekend evenings or nights. Publish at 15 WP. One featured plugin earns ¥240 in season, ¥120 otherwise.')}</p>
   <label>{tr('空闲制作者','Free maker')} <select value={maker??''} disabled={!maker} onChange={e=>select(e.currentTarget.value)}>
    {!maker&&<option value="">{tr('无人空闲','No one free')}</option>}
    {ready.map(a=><option key={a.id} value={a.id}>{name(a.id)} · {a.energy}</option>)}
   </select></label>
   {b.latestTips&&<p>{tr('上周精选赞赏','Last payout')} ¥{b.latestTips.amount} · ★ {b.latestTips.stars}</p>}
   <div class="m7-grid">{spec.plugins.map(x=>{
    const r=b.plugins[x.id],on=b.featured===x.id;
    return <article key={x.id}>
     <img src={icon('plugin',x.id)} alt="" width={48} height={48}/>
     <b>{tr(x.name,x.nameEn)}{x.season===seasonAt(slot)&&tr(' · 应季',' · In season')}</b>
     <small>{r?.progress??0}/15 WP · {r?.quality!==undefined?'Q '+r.quality+' · ★ '+r.stars:x.skill}</small>
     {r?.quality===undefined?<button disabled={locked||!maker||!p.software.includes('versioncontrol')||!weekend} onClick={()=>handle('develop',maker!,x.id)}>{tr('共同制作','Build')}</button>:
      <button aria-pressed={on} disabled={locked||on} onClick={()=>handle('feature',x.id)}>{on?tr('当前精选','Featured'):tr('设为精选','Feature')}</button>}
    </article>;
   })}</div>
  </>}
  {panel==='grid'&&<>
    <h4>{tr('额定算力','Installed capacity')} · {view.localCapacity} U</h4>
    {b.batchAt===slot-1&&slot%4===0&&<p>{tr('昨夜已批处理，今晨可用 ','After night processing, available now ')}{Math.floor(view.localCapacity*.85)} U</p>}
    <p>{tr('安装机柜提高本地容量。第 4 列邻近风冷柜，出勤压力 +3。GLM 喜欢风声，压力免除且产出 +5%。','Install racks for more compute. Air cooling adds 3 stress in column four. GLM enjoys the hum and gains 5% output instead.')}</p>
    {view.office!.items.filter(x=>isLiquid(x.kind)&&x.slot).map(i=><button key={i.id} aria-pressed={b.whiteNoise.includes(i.id)}
     disabled={locked} onClick={()=>handle('fan',i.id,b.whiteNoise.includes(i.id)?'off':'on')}>{tr('机柜 ','Rack ')}{i.slot!.slice(-1)} · {tr('模拟白噪音','Simulate fan noise')} {b.whiteNoise.includes(i.id)?'✓':'○'}</button>)}
    <button disabled={locked||p.scene!=='workshop'} onClick={openOffice}>{tr('布置办公室','Arrange office')}</button>
  </>}
 </section>;
}
