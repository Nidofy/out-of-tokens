import {combos,gridFor,rackUnits,soundSource} from 'oot-core';
import type {Furniture,FurnitureDefinition} from 'oot-core';
import type {GameView,GameSession} from 'oot-platform';
import {names} from './presentation.js';
import {periodText} from './decision-panels.js';

type Quote=ReturnType<GameSession['previewOffice']>;
type Tr=(zh:string,en:string)=>string;
const name=(id:string)=>names[id]??id;
export function facilityHint(def:FurnitureDefinition,t:Tr){
 const units=rackUnits(def.id);
 if(units)return '+'+units+' U · '+(def.id==='gpu-rack'?t('第 4 列压力 +3','Column 4 stress +3'):
   def.id==='mini-node'?t('静音','Silent'):t('电费','Power')+' −'+(units>5000?15:10)+'%');
 const desk=def.zone==='work'?t('产出','Output')+' +'+Math.round((def.efficiency??0)*100)+'% · '+t('耗能','Drain')+' '+(def.energyCost||0):'';
 const hint:Record<string,string>={
  'dual-coder':t('上下文 +1 · 联排 +6% · 本地电费 ×1.1','Context +1 · pair +6% · power ×1.1'),
  'ergo-creative':t('设计、媒体与写作缺陷率 −15%','Creative defects −15%'),
  'focus-pod':t('隔绝热噪','Heat shield'),
  'arch-board':t('3 席 · 统筹 +3% · 修补 −1 WP · 排雷 +10%','3 seats · lead +3% · repair −1 WP · detection +10%'),
  whiteboard:t('2 席','2 seats'),server:t('空壳，算力 +0','Empty bay, 0 units'),
  'rice-cooker':t('睡眠饥饿 −2','Hunger −2 at night'),'cat-tree':t('睡眠压力 −2','Stress −2 at night')
 };
 return [desk,hint[def.id]].filter(Boolean).join(' · ')||t('搭配茶歇或头脑风暴','Tea or brainstorm combo');
}

export function OfficeInspector({items,slot,view,quote,label,english,message}:{
 items:Furniture[];slot:string;view:GameView;quote:Quote;label:string;english:boolean;message:string}){
 const t=(zh:string,en:string)=>english?en:zh,p=view.campaign!,b=p.studio!,o=view.office!;
 const seat=items.find(i=>i.slot===slot);
 const roles=Object.entries(o.reservations).filter(([,r])=>r.item===seat?.id);
 const pins=Object.entries(p.relations).filter(([,r])=>r.preferredSlot===slot).map(([id])=>name(id));
 const def=o.catalog.find(d=>d.id===seat?.kind);
 const source=soundSource(items,slot,b.whiteNoise);
 const quiet=seat?.kind==='focus-pod';
 const glm=roles.some(([id])=>id==='glm');
 const near=source?(source.slot==='server-1'?t('机柜 1','Rack 1'):t('机柜 2','Rack 2'))+
   (quiet?t(' · 专注舱隔音',' · insulated'):glm?t(' · 白噪音 +5% · 压力 +0',' · noise +5% · stress +0'):
     source.kind==='gpu-rack'?t(' · 出勤压力 +3',' · shift stress +3'):t(' · 白噪音开启',' · fan on')):'';
 const combo=combos(items,p.chapter);
 const seats=(zone:string)=>items.reduce((n,i)=>n+(i.slot?.startsWith(zone+'-')?o.catalog.find(d=>d.id===i.kind)?.seats??0:0),0);
 const free=(zone:string)=>Math.max(0,seats(zone)-Object.values(o.reservations).filter(r=>r.zone===zone).length);
 const company=roles.length?roles.map(([id])=>name(id)).join(' / '):t('空闲','Free');
 const selected=quote.moves.filter(x=>roles.some(([,r])=>x.job===r.job)||x.before!==x.after||x.toWP!==x.fromWP);
 const when=(v:number|null)=>v===null?t('无法在宽限期内完成','Beyond grace'):periodText(v,english);
 return <div class="m7-inspector" role="status" aria-live="polite">
  {p.duty&&view.staff&&<span class="m7-inspector-duty" data-duty-seats>
    {t('值班','Duty')} {p.duty.front.length}/{view.staff.limit} · {t('可用电脑桌','Free desks')} {free('work')}/{seats('work')} · {t('会议席','Meeting seats')} {free('meeting')}/{seats('meeting')} · {t('休息室助教','Aides')} {p.duty.aides.length}/3
  </span>}
  {p.duty&&p.chapter>=4&&<b class="m7-inspector-cap-note">{t('值班上限 12 人。第 13–16 张桌可组合专业邻接、避开机柜热噪，值班人数不变。','Duty cap 12. Desks 13–16 allow more pairings and distance from hot, noisy racks. They add no duty slots.')}</b>}
  <b class="m7-inspector-slot">{label} · {company}{pins.length>0&&' · '+t('常驻 ','Pinned ')+pins.join(' / ')}</b>
  <span class="m7-inspector-detail">{def?t(def.name,def.nameEn)+' · '+facilityHint(def,t):t('待布置','Empty slot')} {near}</span>
  <span class="m7-inspector-compute">{t('算力','Compute')} {view.localCapacity} → {gridFor(items,b.garageFloor).capacity} U
   {combo.brainstorm&&t(' · 头脑风暴 +5%',' · brainstorm +5%')}{combo.tea&&t(' · 茶歇心情 +3',' · tea mood +3')}</span>
  {selected.map(m=><span key={m.job} class={`m7-inspector-move${m.improved?' m7-gain':''}`}>
    {english?m.titleEn:m.title} · {t('首个工作槽','First active shift')} {m.fromWP} → {m.toWP} WP · {when(m.before)}
    {m.before===m.after?t('（工期不变）',' (unchanged)'):' → '+when(m.after)}
    {m.desks.some(d=>d.active&&d.pair)&&t(' · 双屏联排已生效',' · pair active')}
  </span>)}
  {message&&<strong>{message}</strong>}
 </div>;
}
