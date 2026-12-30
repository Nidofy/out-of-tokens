import {OfficeInspector,facilityHint} from './office-inspector.js';
import {useState,useEffect,useRef,useMemo} from 'preact/hooks';
import {officeCommand,officeCost,slotZone,upgradeAllowed} from 'oot-core';
import type {OfficeFocus} from './office-scene-spec.js';
import type {Command,Furniture} from 'oot-core';
import type {GameView,GameSession} from 'oot-platform';
import {slotPoint,officeCamera} from './office-scene-spec.js';
import {loadUi5ArtCatalog} from './art/ui5-art-loader.js';
import {resolveFurniturePreviewUrl} from './art/furniture-rig.js';
import {Icon} from './icons.js';
import {GameGlyph} from './game-glyphs.js';
import {officeErrors} from './experience-ui-copy.js';
import {buildTipText,formatCalendarSlot} from './tooltip-copy.js';
import {
 resolveEffectiveFurnitureEra,
 FURNITURE_ERA_THEMES,
 dispatchDecorTheme,
 readEffectiveWardrobe,
 useUi5WardrobeRevision,
 type FurnitureEraTheme
} from './ui5-domain-bridge.js';

export function readableSlotLabel(slot:string,english:boolean):string{
 const match=/^(work|meeting|lounge|server)-(\d+)$/.exec(slot);
 if(!match)return slot;
 const labels:Record<string,[string,string]>={work:['工位','Station'],meeting:['会议席','Meeting'],lounge:['休闲位','Lounge'],server:['机柜位','Server']};
 return `${labels[match[1]!]![english?1:0]} ${match[2]}`;
}

export function OfficeEditor({view,session,english,send,onPreview,close}:{view:GameView;session:GameSession;english:boolean;send:(c:Command)=>Promise<boolean>;onPreview:(items:Furniture[],camera:OfficeFocus)=>void;close:()=>void}){
 useUi5WardrobeRevision();
 const original=view.office!,tr=(zh:string,en:string)=>english?en:zh;
 const era=resolveEffectiveFurnitureEra(view);
 const [,setReady]=useState(false);
 useEffect(()=>{let live=true;void loadUi5ArtCatalog().then(()=>{if(live)setReady(true);});return()=>{live=false;};},[]);
 const preview=(kind:string)=>resolveFurniturePreviewUrl(kind,era);
 const activeEraSetting=readEffectiveWardrobe(view).furnitureEra;
 const [items,setItems]=useState(()=>original.items.map(i=>({...i})));
 const [selected,setSelected]=useState(original.items[0]?.id??'');
 const [drawerTab,setDrawerTab]=useState<'owned'|'catalog'>('owned');
 const [zone,setZone]=useState('work'),[saving,setSaving]=useState(false),[error,setError]=useState(''),[toolsOpen,setToolsOpen]=useState(true);
 const root=useRef<HTMLElement>(null),[viewport,setViewport]=useState({width:innerWidth,height:innerHeight});
 useEffect(()=>{const observer=new ResizeObserver(entries=>{const r=entries[0]?.contentRect;if(r)setViewport({width:r.width,height:r.height});});if(root.current)observer.observe(root.current);return()=>observer.disconnect();},[]);
 const [inspecting,inspect]=useState('');
 const focusSlot=inspecting||items.find(i=>i.id===selected)?.slot||'work-1',camera=viewport.width>=900?null:slotPoint(focusSlot,view.campaign!.chapter),cam=officeCamera(viewport.width,viewport.height,'overview',camera);
 useEffect(()=>{const previous=document.activeElement as HTMLElement|null;root.current?.querySelector<HTMLButtonElement>('button')?.focus();return()=>previous?.isConnected&&previous.focus();},[]);
 const quote=useMemo(()=>session.previewOffice(officeCommand(items,original.revision)),[session,items,original.revision,view.absoluteSlot]),cost=officeCost(items,original.items,original.catalog),item=items.find(i=>i.id===selected),def=original.catalog.find(d=>d.id===item?.kind),reserved=(id:string)=>Object.values(original.reservations).some(r=>r.item===id);
 useEffect(()=>onPreview(items,camera),[items,focusSlot,viewport.width]);

 const move=(slot:string|null)=>{if(!item)return;if(reserved(item.id)&&!(view.campaign?.studio&&slot?.startsWith('work-')&&item.slot)){setError('FURNITURE_IN_USE');return;}const other=items.find(i=>i.slot===slot&&slot!==null);if(other&&reserved(other.id)&&!(view.campaign?.studio&&item.slot?.startsWith('work-')&&slot?.startsWith('work-'))){setError('FURNITURE_IN_USE');return;}if(slot&&slotZone(slot)!==def?.zone){setError('INVALID_OFFICE_SLOT');return;}inspect(slot??'');setError('');setItems(prev=>prev.map(i=>i.id===item.id?{...i,slot}:i.id===other?.id?{...i,slot:item.slot}:i));};
 const preset=(reverse:boolean)=>{const next=items.map(i=>({...i}));for(const z of ['work','meeting','lounge','server']){const free=original.slots.filter(s=>slotZone(s)===z&&!items.some(i=>i.slot===s&&reserved(i.id)));if(reverse)free.reverse();let n=0;for(const i of next.filter(i=>!reserved(i.id)&&i.slot&&original.catalog.find(d=>d.id===i.kind)?.zone===z))i.slot=free[n++]??null;}setItems(next);setError('');};

 const workCount=items.filter(i=>i.slot?.startsWith('work')).length,workMax=original.slots.filter(s=>s.startsWith('work')).length;
 const meetCount=items.filter(i=>i.slot?.startsWith('meeting')).length,meetMax=original.slots.filter(s=>s.startsWith('meeting')).length;
 const kindBadge=(kind:string)=>({
  'dual-coder':tr('✦ 联排+6%','✦ Pair+6%'),
  'focus-pod':tr('✦ 隔音舱','✦ Focus'),
  'ergo-creative':tr('✦ 人体工学','✦ Ergo'),
  standard:tr('✦ 标准+10%','✦ +10%'),
  basic:tr('Ⅰ 基础','Ⅰ Base'),
  whiteboard:tr('会议','Meeting'),
  'arch-board':tr('✦ 架构板','✦ Arch'),
  coffee:tr('咖啡','Coffee'),
  sofa:tr('休闲','Lounge'),
  server:tr('机柜','Server rack'),
  'gpu-rack':tr('✦ GPU机架','✦ GPU rack'),
  'liquid-rack':tr('✦ 液冷机架','✦ Liquid')
 } as Record<string,string>)[kind]??tr('设施','Facility');

 const compatibleSlots=original.slots.filter(s=>slotZone(s)===def?.zone);

 return (
  <section ref={root} class="office-editor ui2-office-editor" role="dialog" aria-modal="true" aria-label={tr('布置办公室','Arrange office')} onKeyDown={e=>{if(e.key==='Escape'&&!saving)close();if(e.key==='Tab'){const nodes=Array.from(root.current!.querySelectorAll<HTMLElement>('button:not(:disabled),[tabindex="0"]')).filter(n=>n.getClientRects().length>0),first=nodes[0],last=nodes.at(-1);if(e.shiftKey&&document.activeElement===first){e.preventDefault();last?.focus();}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first?.focus();}}}}>
   <header class="ui2-editor-head">
    <div>
     <h2><Icon name="decor"/> {tr('布置办公室','Arrange office')}</h2>
    </div>
    <div class="ui2-editor-meters">
     <span><GameGlyph name="mode-local" size={15}/> {workCount}/{workMax}</span>
     <span><GameGlyph name="board" size={15}/> {meetCount}/{meetMax}</span>
     <strong>¥{view.cash} − ¥{cost} = ¥{view.cash-cost}</strong>
    </div>
    <div class="button-row">
     <button type="button" aria-expanded={toolsOpen} onClick={()=>setToolsOpen(!toolsOpen)}>{toolsOpen?tr('收起抽屉','Hide'):tr('展开抽屉','Tools')}</button>
     <button type="button" disabled={saving} onClick={close}>{tr('取消','Cancel')}</button>
     <button type="button" class="primary" disabled={saving||!!quote.error} onClick={()=>{setSaving(true);void send(officeCommand(items,original.revision)).then(ok=>{setSaving(false);if(ok)close();else setError('OFFICE_CONFLICT');});}}>{tr('保存布置','Save layout')}</button>
    </div>
   </header>

   <div class="office-plan">
    <div class="office-plan-toolbar">
     <button type="button" onClick={()=>preset(false)}>{tr('标准预设','Standard')}</button>
     <button type="button" onClick={()=>preset(true)}>{tr('镜像预设','Mirrored')}</button>
     {FURNITURE_ERA_THEMES.map(era=>{
      const eraLabel=({
       auto:tr('时代:自动','Era:Auto'),
       garage:tr('车库原木','Garage'),
       studio:tr('胡桃黄铜','Walnut'),
       agi:tr('AGI全息','AGI')
      } as Record<FurnitureEraTheme,string>)[era];
      return (
       <button
        key={era}
        type="button"
        data-era-theme={era}
        aria-pressed={activeEraSetting===era}
        onClick={()=>void dispatchDecorTheme(view,send,{era})}
       >
        {eraLabel}
       </button>
      );
     })}
    </div>
    <svg viewBox={`${-cam.x/cam.scale} ${-cam.y/cam.scale} ${viewport.width/cam.scale} ${viewport.height/cam.scale}`} role="group" aria-label={tr('办公室平面图','Office layout map')}>
     {original.slots.map(slot=>{
      const p=slotPoint(slot,view.campaign!.chapter),occupant=items.find(i=>i.slot===slot),d=original.catalog.find(d=>d.id===occupant?.kind),active=occupant?.id===selected;
      const compatible=!def||slotZone(slot)===def.zone;
      const tier=occupant?.kind==='dual-coder'?' ✦+6%':occupant?.kind==='standard'?' ✦+10%':occupant?.kind==='basic'?' · Ⅰ':'';
      const jumpMove=quote.moves.find(x=>x.improved&&x.before!==null&&x.after!==null&&x.after<x.before&&x.desks.some(dk=>dk.slot===slot));
      return <g key={slot} class={quote.moves.some(x=>x.improved&&x.desks.some(dk=>dk.slot===slot))?'m7-gain-seat':''} onFocus={()=>inspect(slot)} role="button" {...{tabindex:0}} opacity={compatible?1:0.32} aria-label={`${readableSlotLabel(slot,english)} ${d?tr(d.name,d.nameEn):tr('空位','Empty')}`} onClick={e=>{e.currentTarget.focus();if(compatible)move(slot);else inspect(slot);}} onKeyDown={e=>{
       if(e.key===' '&&occupant){e.preventDefault();setSelected(occupant.id);setToolsOpen(true);setError('');
        requestAnimationFrame(()=>root.current?.querySelector<HTMLButtonElement>('.m7-selected-item')?.focus());}
       else if(e.key==='Enter'||e.key===' '){e.preventDefault();if(compatible)move(slot);}
      }}>
       <rect x={p.x-98} y={p.y-102} width="196" height="100" rx="14" fill={active?'#f7d58e66':compatible?'#fff4dc33':'#2b211a18'} stroke={active?'#f5cf82':compatible?'#e2b96e':'#7a6854'} stroke-width={active?'3.2':'2'} stroke-dasharray={occupant?'none':'7 5'}/>
       {jumpMove&&jumpMove.after!==null&&(
        <g>
         <rect x={p.x-92} y={p.y-134} width="184" height="24" rx="12" fill="#065f46" stroke="#6ee7b7" stroke-width="1.5"/>
         <text x={p.x} y={p.y-117} text-anchor="middle" font-size="13" font-weight="800" fill="#ecfdf5">✦ {formatCalendarSlot(jumpMove.after,english,view.absoluteSlot,{compact:true})}</text>
        </g>
       )}
       <rect x={p.x-95} y={p.y-28} width="190" height="24" rx="12" fill="#2e231be6" stroke={active?'#f5cf82':'#b8955e'} stroke-width="1.2"/>
       <text x={p.x} y={p.y-11} text-anchor="middle" font-size="14" font-weight="600" fill="#fff7ea">{readableSlotLabel(slot,english)}{tier}{occupant&&reserved(occupant.id)?tr(' [锁]',' [Lock]'):''}</text>
      </g>;
     })}
    </svg>
   </div>

   <footer class="ui2-editor-drawer" data-open={toolsOpen}>
    {view.campaign?.studio&&<OfficeInspector view={view} quote={quote} items={items} slot={focusSlot} label={readableSlotLabel(focusSlot,english)} english={english}
       message={error||quote.error&&quote.error!=='OFFICE_NO_CHANGES'?tr(...(officeErrors[error||quote.error!]??[error||quote.error!,error||quote.error!])):''}/>}
    <div hidden={!toolsOpen} class="m7-drawer-content">
    <div class="ui2-editor-tabs">
     <div class="ui2-hub-inner-tabs" role="tablist">
      <button type="button" role="tab" aria-selected={drawerTab==='owned'} onClick={()=>setDrawerTab('owned')}>{tr(`库存 (${items.length})`,`Owned (${items.length})`)}</button>
      <button type="button" role="tab" aria-selected={drawerTab==='catalog'} onClick={()=>setDrawerTab('catalog')}>{tr('添购设施','Catalog')}</button>
     </div>
     <div class="button-row">
      {item&&<button type="button" class="m7-selected-item" onClick={()=>inspect(item.slot??'')}>{item.slot?readableSlotLabel(item.slot,english):tr('仓库中','Stored')}</button>}
      {inspecting&&items.some(i=>i.slot===inspecting&&i.id!==selected)&&<button type="button" onClick={()=>setSelected(items.find(i=>i.slot===inspecting)!.id)}>{tr('选中 ','Select ')}{readableSlotLabel(inspecting,english)}</button>}
      <button type="button" disabled={!item||reserved(item.id)} onClick={()=>move(null)}>{tr('收回仓库','Store')}</button>
      {item&&original.catalog.filter(d=>upgradeAllowed(d,item.kind)&&upgradeAllowed(d,original.items.find(x=>x.id===item.id)?.kind??item.kind)).map(d=><button type="button" key={d.id} class="primary" disabled={(reserved(item.id)&&!(view.campaign?.studio&&d.zone==='work'))||view.campaign!.chapter<(d.minChapter??0)} onClick={()=>{
         setItems(prev=>prev.map(i=>i.id===item.id?{...i,kind:d.id}:i));
         inspect(item.slot??'');
         requestAnimationFrame(()=>root.current?.querySelector<HTMLButtonElement>('.m7-selected-item')?.focus());
        }}>▲ {tr(d.name,d.nameEn)} +¥{d.price-def!.price}</button>)}
      {item?.id.startsWith('new:')&&<button type="button" onClick={()=>{setItems(prev=>prev.filter(i=>i.id!==item.id));setSelected(original.items[0]!.id);requestAnimationFrame(()=>root.current?.querySelector<HTMLButtonElement>('.office-inventory button')?.focus({preventScroll:true}));}}>{tr('撤销','Remove')}</button>}
     </div>
    </div>

    {item&&compatibleSlots.length>0&&(
     <div class="ui3-desk-pills" role="group" aria-label={tr('快捷放置位置','Quick placement')}>
      {compatibleSlots.map(s=>(
       <button type="button" key={s}
        aria-pressed={item.slot===s}
        onFocus={()=>inspect(s)}
        onClick={()=>move(s)}>
        {readableSlotLabel(s,english)}
       </button>
      ))}
     </div>
    )}

    {drawerTab==='owned'?(
     <div class="office-inventory ui2-thumb-strip">
      {items.map(i=>{
       const cat=original.catalog.find(d=>d.id===i.kind)!;
       return <button type="button" key={i.id} class="ui2-furn-card" aria-pressed={selected===i.id}
        data-tip={buildTipText({title:tr(cat.name,cat.nameEn),lines:[facilityHint(cat,tr)]})}
        onClick={()=>{inspect('');setSelected(i.id);setError('');}}>
        <img src={preview(i.kind)} alt=""/>
        <span class="ui2-furn-badge">{kindBadge(i.kind)}</span>
        <b>{tr(cat.name,cat.nameEn)}</b>
        <small>{i.slot?readableSlotLabel(i.slot,english):tr('仓库中','Stored')}{reserved(i.id)?tr(' · 占用',' · In use'):''}</small>
       </button>;
      })}
     </div>
    ):(
     <div class="ui2-catalog-row">
      <div class="ui3-seg-pills" role="tablist" aria-label={tr('家具分类','Furniture category')}>
       {(['work','meeting','lounge','server'] as const).map((z,i)=>(
        <button type="button" key={z} role="tab" aria-selected={zone===z} aria-pressed={zone===z} onClick={()=>setZone(z)}>
         {tr(['工位','会议','休闲','机柜'][i]!,['Desks','Meeting','Lounge','Racks'][i]!)}
        </button>
       ))}
      </div>
      <div class="office-inventory ui2-thumb-strip">
       {original.catalog.filter(d=>d.zone===zone).map(d=><button type="button" key={d.id} class="ui2-furn-card" disabled={view.campaign!.chapter<(d.minChapter??0)}
        data-tip={buildTipText({
         title:tr(d.name,d.nameEn),
         tag:`¥${d.price}`,
         lines:[facilityHint(d,tr),d.minChapter?`${tr('开放章节','Unlocks Ch.')} ${d.minChapter}`:null]
        })}
        onClick={()=>{const id=`new:${Math.max(-1,...items.filter(i=>i.id.startsWith('new:')).map(i=>Number(i.id.slice(4))))+1}`;const slot=original.slots.find(s=>slotZone(s)===d.zone&&!items.some(i=>i.slot===s))??null;setItems(prev=>[...prev,{id,kind:d.id,slot}]);inspect('');setSelected(id);setDrawerTab('owned');setError('');}}>
        <img src={preview(d.id)} alt=""/>
        <span class="ui2-furn-badge">¥{d.price}</span>
        <b>+ {tr(d.name,d.nameEn)}</b>
       </button>)}
      </div>
     </div>
    )}
    {!view.campaign?.studio&&<p class="ui2-editor-note" role="status">{error||quote.error?tr(...(officeErrors[error||quote.error!]??[error||quote.error!,error||quote.error!])):def&&facilityHint(def,tr)}</p>}
    </div>
   </footer>
  </section>
 );
}
