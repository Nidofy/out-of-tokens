import {useState} from 'preact/hooks';
import {isLiquid,kitSlotOpen,levelOf,seasonAt,starsOf} from 'oot-core';
import type {Command,Harness} from 'oot-core';
import type {GameView} from 'oot-platform';
import {rigId} from './art/appearance.js';
import {resolveAvatarArt} from './art/portrait-resolver.js';
import {names} from './presentation.js';
import {GameGlyph} from './game-glyphs.js';
import {buildTipText} from './tooltip-copy.js';
import {StaffPanel} from './staff-panel.js';

type Props={view:GameView;send:(cmd:Command)=>Promise<boolean>;english:boolean;locked:boolean;openOffice:()=>void;initialPanel?:string|undefined};
const name=(id:string)=>names[id]??id;
const icon=(kind:'harness'|'plugin',id:string)=>'./art/m7-expansion/'+(kind==='plugin'?'plugins':'harnesses')+'/'+kind+'-'+id+'.webp';

export function StudioPlanner({view,send,english,locked,openOffice,initialPanel='policy'}:Props){
 const p=view.campaign!,c=view.catalog!,spec=c.studio!,b=p.studio!;
 const tr=(zh:string,en:string)=>english?en:zh,slot=view.absoluteSlot,day=slot%28;
 const [panel,setPanel]=useState(initialPanel),[selected,select]=useState('');
 const label=(h:Harness)=>import.meta.env.MODE==='commercial'?tr(h.alias,h.aliasEn):h.name;
 const blockRepeat=(e:KeyboardEvent)=>{
  if((e.key==='Enter'||e.key===' ')&&e.repeat){
   e.preventDefault();
   e.stopPropagation();
  }
 };
 const handle=(action:Extract<Command,{type:'campaign'}>['action'],id:string,target?:string)=>void send({type:'campaign',action,id,...(target?{target}:{})});
 const recipe=(h:Harness)=>{
  const software=h.requires.map(id=>c.software.find(x=>x.id===id)!).map(d=>tr(d.name,d.nameEn));
  return [h.id==='qoder'?tr('社区书店归档赠首套','First copy from bookshop'):
   h.id==='claude-code'?tr('末班车归档，或','Finish Last Train or'):
   h.id==='opencode'?tr('开源 ★100 星赠首套，或','Free at ★100 GitHub stars or'):'',
   h.chapter?tr('第 '+h.chapter+' 章','Ch. '+h.chapter):'',
   h.reputation?tr('声望 ','Rep ')+h.reputation:'',...software].filter(Boolean).join(' · ');
 };
 const weekend=day>=20&&slot%4>=2;
 const ready=view.actors.filter(a=>(!p.duty||p.duty.front.includes(a.id))&&a.energy>=10&&a.busyUntil<=slot&&!view.office!.reservations[a.id]&&!view.overtime.includes(a.id));
 const maker=ready.find(a=>a.id===selected)?.id??ready[0]?.id;
 const tabs=[['policy',tr('运营法案','Policies')],['gear',tr('工具卡匣','Gear')],['plugin',tr('插件工坊','Plugins')],['grid',tr('机房','Racks')],['duty',tr('值班带教','Duty')]] as const;

 return <section class="m7-week ui2-card">
  <div class="m7-week-title">
   <b>{tr('第 '+(Math.floor(slot/28)+1)+' 周计划','Week '+(Math.floor(slot/28)+1))}</b>
   <span class="ui3-kpi-pill"
    data-tip={buildTipText({
     title:tr('周计划与开源星数','Weekly plan & open-source stars'),
     lines:[
      `${tr('已装备卡匣','Equipped gear')}: ${b.kits.filter(k=>k.actor).length} / ${b.kits.length}`,
      `${tr('插件开源星数','Open-source stars')}: ★ ${starsOf(b)} (${tr('满 100 星解锁 OpenCode','★100 unlocks OpenCode')})`
     ],
     note:day?tr('已装备工具锁定至下周一早会解锁','Equipped gear locks until Monday morning'):tr('周一早会可自由调整法案与全队工具卡匣','Monday morning: freely swap policies and gear')
    })}>
    <GameGlyph name="role-tool" size={14}/> {b.kits.filter(k=>k.actor).length}/{b.kits.length} · ★ {starsOf(b)}
   </span>
  </div>
  <div class="m7-tabs">{tabs.filter(([id])=>id!=='duty'||view.staff).map(([id,text])=><button type="button" key={id} aria-pressed={panel===id} onClick={()=>setPanel(id)}>{text}</button>)}</div>

  {panel==='duty'&&view.staff&&<StaffPanel view={view} send={send} english={english} locked={locked}/>}

  {panel==='policy'&&<>
   {['time','power','review'].map(group=><div class="m7-dual" key={group}>
    {spec.policies.filter(x=>x.pair===group).map(x=>{
     const on=b.policies.includes(x.id);
     const lockedWindow=group==='time'?day>20:day!==0;
     return <button type="button" key={x.id} aria-pressed={on} disabled={locked||lockedWindow}
      data-tip={buildTipText({
       title:tr(x.name,x.nameEn),
       tag:on?tr('生效中','Active'):lockedWindow?tr('下周一可改','Monday only'):tr('可启用','Available'),
       lines:[tr(x.effect,x.effectEn)],
       note:tr('每组二选一，再次点击可取消','Pick at most one per pair; tap again to disable')
      })}
      onKeyDown={blockRepeat}
      onClick={()=>handle('policy',x.id,on?'off':'on')}>
      <b>{on?'✓ ':''}{tr(x.name,x.nameEn)}</b>
      <small>{tr(x.effect,x.effectEn)}</small>
     </button>;
    })}
   </div>)}
  </>}

  {panel==='gear'&&<>
   <div class="m7-equip">
    {view.actors.map(a=>{
     const xp=p.relations[a.id]!.xp,old=b.kits.find(k=>k.actor===a.id);
     const open=kitSlotOpen(xp,a.id,p.career?.origin);
     const availKits=b.kits.filter(k=>k===old||(!k.actor&&k.created>=slot-day)||(day===0&&!k.actor));
     const slotLocked=locked||!open||(day!==0&&!!old);
     return <div key={a.id} class="m7-person"
      data-tip={buildTipText({
       title:`${name(a.id)} · Lv.${levelOf(xp)}`,
       tag:!open?`${xp}/28 XP`:old?tr('已镶嵌','Equipped'):tr('空插槽','Open socket'),
       lines:[
        !open?tr('累计 28 实战 XP 开放工具卡匣插槽','Reach 28 XP to unlock harness socket'):null,
        day!==0&&old?tr('周中已锁装，下周一早会可卸下或换装','Locked midweek — swap on Monday morning'):tr('周中新造工具可直接镶嵌进空插槽','Newly crafted gear can fill empty sockets midweek')
       ]
      })}>
      <img loading="lazy" src={resolveAvatarArt(rigId(view,a.id))} alt=""/>
      <span>
       <b>{a.id==='bluewhale_flash'?'Flash':name(a.id)}</b> · Lv.{levelOf(xp)}
       <small>{!open?`${xp}/28 XP`:old?label(spec.harnesses.find(h=>h.id===old.id)!):tr('空卡槽','Empty socket')}</small>
      </span>
      <div class="ui3-seg-pills" role="group" aria-label={`${name(a.id)} ${tr('工具卡匣','Harness')}`}>
       <button type="button" aria-pressed={!old} disabled={slotLocked||!old}
        data-tip={buildTipText({
         title:tr('卸下工具卡匣','Unequip harness'),
         note:day!==0&&old?tr('周中已锁装，下周一早会可卸下','Locked midweek — swap on Monday morning'):tr('将卡匣放回工坊洞洞板','Returns harness to workshop pegboard')
        })}
        onKeyDown={blockRepeat}
        onClick={()=>handle('equip',a.id,'none')}>
        {!open?'◈':tr('空','None')}
       </button>
       {availKits.map(k=>{
        const h=spec.harnesses.find(item=>item.id===k.id)!;
        const active=old?.serial===k.serial;
        return <button type="button" key={k.serial}
         aria-pressed={active}
         disabled={slotLocked&&!active}
         data-tip={buildTipText({
          title:`${label(h)} #${k.serial.split('-').at(-1)}`,
          lines:[tr(h.effect,h.effectEn)]
         })}
         onKeyDown={blockRepeat}
         onClick={()=>{if(!active)handle('equip',a.id,k.serial);}}>
         <GameGlyph name="role-tool" size={13}/> {label(h)}
        </button>;
       })}
      </div>
     </div>;
    })}
   </div>

   <div class="m7-grid ui4-walnut-pegboard" data-pegboard="harnesses">{spec.harnesses.map(h=>{
    const q=view.harnessQuotes.find(item=>item.id===h.id)!;
    const equippedActors=b.kits.filter(k=>k.id===h.id&&k.actor).map(k=>k.actor!);
    return <article key={h.id}
     class="ui4-pegboard-slot"
     data-harness-slot={h.id}
     data-equipped-count={equippedActors.length}
     data-tip={buildTipText({
      title:label(h),
      tag:`${q.count}/2`,
      lines:[tr(h.effect,h.effectEn),recipe(h)]
     })}>
     <i class="ui4-peg-hook" aria-hidden="true"/>
     <img data-aurora={h.id==='antigravity'&&(view.arena?.prizes.includes('aurora')||p.career?.gallery.trophies.includes('aurora'))} src={icon('harness',h.id)} alt="" width={52} height={52}/>
     <b>{label(h)}</b>
     <small>{tr('库存','Owned')} {q.count}/2</small>
     {equippedActors.length>0&&(
      <div class="ui4-equipped-tags" aria-label={tr('已挂载伙伴','Equipped by')}>
       {equippedActors.map(aid=>(
        <img key={aid} class="ui4-equipped-tag" src={resolveAvatarArt(rigId(view,aid))} alt={name(aid)}/>
       ))}
      </div>
     )}
     <button
      type="button"
      disabled={locked||!!q.error}
      data-tip={buildTipText({
       title:`${tr('锻造卡匣','Forge harness')} · ${label(h)}`,
       tag:q.count===2?tr('库存已满','Max 2/2'):q.price?`¥${q.price} + ${q.rp} RP`:tr('免费首套','Free'),
       lines:[tr(h.effect,h.effectEn),recipe(h)],
       note:q.count===2
        ?tr('每款工具卡匣最多持有 2 套','Maximum 2 copies per harness')
        :q.error
         ?tr('尚未满足解锁/前置条件或资源不足','Prerequisites or resources not met yet')
         :tr('确认锻造并挂上胡桃木洞洞板','Forges harness cartridge onto walnut pegboard')
      })}
      onKeyDown={blockRepeat}
      onClick={()=>handle('craft',h.id)}
     >{q.count===2?tr('已满','Max'):q.price?`¥${q.price} + ${q.rp} RP`:tr('免费领取','Claim')}</button>
    </article>;
   })}</div>
  </>}

  {panel==='plugin'&&<>
   <div class="ui3-avatar-picker" role="group" aria-label={tr('空闲制作者','Free maker')}>
    {ready.length===0&&<span class="ui3-kpi-pill">{tr('当前无空闲伙伴（周末晚间 ≥10 精力可共创）','No free maker (weekend eve/night ≥10 energy)')}</span>}
    {ready.map(a=>(
     <button type="button" key={a.id} class="ui3-actor-chip"
      aria-pressed={maker===a.id}
      data-tip={buildTipText({
       title:name(a.id),
       tag:`✦ ${a.energy}`,
       note:tr('周末晚间/深夜消耗 10 精力推进开源插件','Spends 10 energy on weekend evening/night')
      })}
      onClick={()=>select(a.id)}>
      <img src={resolveAvatarArt(rigId(view,a.id))} alt=""/>
      <span>{a.id==='bluewhale_flash'?'Flash':name(a.id)}</span>
      <small>✦{a.energy}</small>
     </button>
    ))}
   </div>
   {b.latestTips&&<small class="ui3-kpi-pill is-reward"><GameGlyph name="coin" size={13}/> {tr('上周赞赏','Last payout')} ¥{b.latestTips.amount} · ★ +{b.latestTips.stars}</small>}
   <div class="m7-grid">{spec.plugins.map(x=>{
    const r=b.plugins[x.id],on=b.featured===x.id,inSeason=x.season===seasonAt(slot);
    return <article key={x.id}
     data-tip={buildTipText({
      title:tr(x.name,x.nameEn),
      tag:inSeason?tr('应季 ¥240/周','In-season ¥240/wk'):tr('常驻 ¥120/周','¥120/wk'),
      lines:[
       `${tr('开发进度','Progress')}: ${r?.progress??0} / 15 WP (${x.skill})`,
       r?.quality!==undefined?`Q ${r.quality} · ★ ${r.stars} ${tr('开源星数','GitHub stars')}`:null
      ],
      note:tr('需研发「版本控制」；每周仅 1 款精选插件产生赞赏金与开源星','Requires Version Control; 1 featured plugin earns weekly tips & ★ stars')
     })}>
     <img src={icon('plugin',x.id)} alt="" width={48} height={48}/>
     <b>{tr(x.name,x.nameEn)}{inSeason&&' ✦'}</b>
     <small>{r?.progress??0}/15 WP {r?.quality!==undefined?`· ★ ${r.stars}`:''}</small>
     {r?.quality===undefined?<button
      type="button"
      disabled={locked||!maker||!p.software.includes('versioncontrol')||!weekend}
      data-tip={buildTipText({
       title:`${tr('推进插件共创','Co-develop plugin')} · ${tr(x.name,x.nameEn)}`,
       tag:'⚡ -10',
       note:!p.software.includes('versioncontrol')
        ?tr('需先研发「版本控制」软件模块','Requires Version Control software first')
        :!weekend
         ?tr('仅周末晚间/深夜开放开源共创','Available on weekend evening & night')
         :tr('由选中空闲伙伴投入 10 精力推进 +WP','Selected free teammate spends 10 energy to add WP')
      })}
      onKeyDown={blockRepeat}
      onClick={()=>handle('develop',maker!,x.id)}>{tr('共创 +WP','Build')}</button>:
      <button
       type="button"
       aria-pressed={on}
       disabled={locked||on}
       data-tip={buildTipText({
        title:`${tr('设为本周精选插件','Feature plugin')} · ${tr(x.name,x.nameEn)}`,
        note:tr('每周精选插件自动收获开源星数与赞赏金','Featured plugin earns weekly GitHub stars & tips')
       })}
       onKeyDown={blockRepeat}
       onClick={()=>handle('feature',x.id)}>{on?tr('★ 当前精选','★ Featured'):tr('设为精选','Feature')}</button>}
    </article>;
   })}</div>
  </>}

  {panel==='grid'&&<>
   <div class="m7-week-title">
    <h4><GameGlyph name="mode-local" size={16}/> {tr('额定本地算力','Installed capacity')} · {view.localCapacity} U</h4>
    <span class="ui3-kpi-pill"
     data-tip={buildTipText({
      title:tr('机房热噪与 GLM 白噪音机制','Rack noise & GLM flow'),
      lines:[
       tr('风冷四卡机柜对第 4 列工位产生 +3 出勤压力','Air-cooled GPU racks add +3 shift stress to Column 4 desks'),
       tr('GLM 偏爱规律风声：免除热噪压力并反获 +5% 产出！','GLM loves fan hum: stress immune & +5% output bonus!'),
       tr('液冷静音柜可手动开启模拟白噪音保留 GLM 加成','Liquid racks can toggle simulated fan hum for GLM')
      ]
     })}>ⓘ {tr('热噪说明','Noise info')}</span>
   </div>
   {b.batchAt===slot-1&&slot%4===0&&<small>{tr('昨夜谷电批处理完成，今晨可用 ','After night batch, available now ')}{Math.floor(view.localCapacity*.85)} U</small>}
   {view.office!.items.filter(x=>isLiquid(x.kind)&&x.slot).map(i=><button type="button" key={i.id} aria-pressed={b.whiteNoise.includes(i.id)}
    disabled={locked} onClick={()=>handle('fan',i.id,b.whiteNoise.includes(i.id)?'off':'on')}>♪ {tr('液冷柜 ','Liquid rack ')}{i.slot!.slice(-1)} · {tr('白噪音助眠档','White-noise hum')} {b.whiteNoise.includes(i.id)?'✓':'○'}</button>)}
   <button type="button" disabled={locked||p.scene!=='workshop'} onClick={openOffice}>{tr('布置机房与工位','Arrange racks & desks')}</button>
  </>}
 </section>;
}
