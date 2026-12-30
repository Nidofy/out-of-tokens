import {ensureArt} from './offline.js';
import {kitSlotOpen,levelOf} from 'oot-core';
import type {Command,Harness} from 'oot-core';
import type {ComponentChildren} from 'preact';
import type {ActivityPreview,CapacityExplanation,ExperienceView,GameView} from 'oot-platform';
import {useEffect,useState,useRef} from 'preact/hooks';
import {describeActivityPreview} from './experience-adapter.js';
import {ExperienceArtSlot} from './experience-art-slot.js';
import {experienceDuoCopy} from './experience-copy.js';
import {campaignContent,content} from './content.js';
import {FlavorPanel} from './flavor-panel.js';
import {characterProfiles,castPosters as characterPosters,versionDelta,recruitmentBlock,recruitmentReasons,reputationWaived} from './character-profiles.js';
import {
 FLAGSHIP_VERSION_BY_CHARACTER as stageBMap,
 isFlagshipVersion,
 resolveAvatarArt,
 resolveCharacterStageArt,
 resolveFlagshipPortraitArt
} from './art/portrait-resolver.js';
import {names} from './presentation.js';
import {resolveActorOutfitSeries} from './ui5-domain-bridge.js';
import {sceneText,skillText} from './ui-labels.js';
import {partnerAvailability} from './partner-state.js';
import {AppearanceStrip} from './appearance-strip.js';
import {rigId,appearanceId} from './art/appearance.js';
import {CharacterStageActor} from './art/character-stage-actor.js';
import {castIds} from './studio-ui.js';
import {Icon} from './icons.js';
import {GameGlyph} from './game-glyphs.js';
import {OrnamentDivider,RhythmChart,PipTrack} from './ornaments.js';
import {isFlagshipUnlocked,resolveProfileTab} from './ui2-logic.js';
import type {ProfileTab} from './ui2-logic.js';
import {GiftPickerGrid} from './bark-overlay.js';
import type {BarkPayload} from './bark-overlay.js';
import type {DuoDef,GiftDef,LivingContent,LivingView} from './living-adapter.js';
import {pickSocialBark} from './living-adapter.js';
import {buildTipText,formatCalendarSlot,formatSlotDuration} from './tooltip-copy.js';

type Props={
 locate:(()=>void)|undefined;
 view:GameView;
 characterId:string;
 actor:GameView['actors'][number]|undefined;
 english:boolean;
 locked:boolean;
 send:(cmd:Command)=>Promise<boolean>;
 close:()=>void;
 closePanel:()=>void;
 openJob:(id:string)=>void;
 openMap:()=>void;
 selectCharacter:(id:string)=>void;
 preferredTab:ProfileTab;
 setPreferredTab:(next:ProfileTab)=>void;
 entryMode:'gallery'|'direct';
 onOpenGallery?:()=>void;
 notice:ComponentChildren;
 livingView:LivingView;
 livingCatalog:LivingContent;
 onTriggerBark:(bark:BarkPayload)=>void;
 onSendGift:(actorId:string,gift:GiftDef,okCb?:()=>void)=>void;
 onUnlockDuo:(duo:DuoDef)=>void;
 onPlaySignature?:((actorId:string)=>void)|undefined;
 previewActivity?:(cmd:Command)=>ActivityPreview;
 capacity?:CapacityExplanation|undefined;
 experienceView?:ExperienceView|undefined;
 suppressVignettes?:boolean|undefined;
};

const harnessIcon=(id:string)=>`./art/m7-expansion/harnesses/harness-${id}.webp`;

export function PartnerProfile(props:Props){
 const {
  view,actor,characterId,english,locked,send,close,closePanel,openJob,openMap,
  selectCharacter,preferredTab,setPreferredTab,entryMode,onOpenGallery,notice,
  locate,livingView,livingCatalog,onTriggerBark,onSendGift,onUnlockDuo,
  onPlaySignature,previewActivity,capacity,experienceView,suppressVignettes
 }=props;
 const tr=(zh:string,en:string)=>english?en:zh,p=view.campaign!,catalog=view.catalog!;
 const {sameScene,onExpedition,activeJobs,lifeBusy,canRecall,status}=actor?partnerAvailability(view,actor,locked):{sameScene:false,onExpedition:false,activeJobs:[],lifeBusy:false,canRecall:false,status:null};
 const scene=(id:keyof typeof sceneText|'expedition')=>id==='expedition'?tr('远征中','On expedition'):sceneText[id][english?1:0];
 const skill=(id:keyof typeof skillText)=>skillText[id][english?1:0];
 const life=(action:Extract<Command,{type:'campaign'}>['action'],id:string,target?:string)=>send({type:'campaign',action,id,...(target?{target}:{})});
 const versions=(catalog.expansion?campaignContent():content).versions.filter(v=>v.character===characterId),base=versions.find(v=>v.id===actor?.version)??versions[0]!;
 const [previewVersionId,setPreviewVersionId]=useState(base.id),[inverted,setInverted]=useState(false),[stageForm,setStageForm]=useState<'auto'|'standard'|'flagship'>('auto'),[giftOpen,setGiftOpen]=useState(false);
 const [fitting,setFitting]=useState(false);
 const stageRef=useRef<HTMLDivElement>(null);
 const versionKeyLatchRef=useRef<string|null>(null);
 const blockRepeat=(e:KeyboardEvent)=>{
  if((e.key==='Enter'||e.key===' ')&&e.repeat){
   e.preventDefault();
   e.stopPropagation();
  }
 };
 useEffect(()=>{setPreviewVersionId(base.id);setInverted(false);setStageForm('auto');setGiftOpen(false);versionKeyLatchRef.current=null;},[characterId,actor?.version,base.id]);

 const activeTab=resolveProfileTab(preferredTab,!!actor);
 const v=versions.find(item=>item.id===previewVersionId)??base;
 const actorIds=castIds(view),artId=rigId(view,characterId);
 const stageBId=p.duty?versions[1]?.id??null:stageBMap[characterId]??null;
 const flagshipSrc=resolveFlagshipPortraitArt(artId);
 const flagshipReady=isFlagshipUnlocked(view,characterId,stageBId);
 const wantsFlagship=!!flagshipSrc&&(stageForm==='auto'?(stageBId?v.id===stageBId:flagshipReady):stageForm==='flagship');
 const activeOutfit=resolveActorOutfitSeries(view,characterId);
 const requested=resolveCharacterStageArt(artId,{
  versionId:v.id,
  forceForm:wantsFlagship?'flagship':'base',
  explicitFormToggle:stageForm!=='auto',
  outfitSeries:activeOutfit
 });
 const [shown,setShown]=useState<{id:string;flagship:boolean}|null>(null);
 const [artUnavailable,explainArt]=useState(false);
 const [attempt,retry]=useState(0);
 const isFlagshipShown=shown?.id===characterId?shown.flagship:wantsFlagship;
 const stageVisual=resolveCharacterStageArt(artId,{
  versionId:v.id,
  forceForm:isFlagshipShown?'flagship':'base',
  explicitFormToggle:stageForm!=='auto',
  outfitSeries:activeOutfit
 });
 const tryForm=(form:'standard'|'flagship'|'auto',versionId=v.id)=>{
  setPreviewVersionId(versionId);setStageForm(form);retry(n=>n+1);
 };
 useEffect(()=>{
  let live=true;
  const refresh=()=>retry(n=>n+1);
  const request=async()=>{
   const ok=await ensureArt(requested.src);
   if(!live)return;
   if(ok)setShown({id:characterId,flagship:wantsFlagship});
   else if(shown?.id!==characterId&&(wantsFlagship||flagshipReady)){
    const fallback=resolveCharacterStageArt(artId,{forceForm:wantsFlagship?'base':'flagship'});
    if(await ensureArt(fallback.src)&&live)setShown({id:characterId,flagship:!wantsFlagship});
   }
   if(live)explainArt(!ok);
  };
  void request();
  window.addEventListener('online',refresh);
  return ()=>{live=false;window.removeEventListener('online',refresh);};
 },[characterId,requested.src,wantsFlagship,attempt,flagshipReady]);

 const stageArtSrc=stageVisual.src;
 const stageWatermark=stageVisual.versionBadge;
 const silhouetteLock=isFlagshipShown&&!flagshipReady;
 const delta=versionDelta(v,base),recruit=catalog.recruits.find(r=>r.character===characterId),block=recruit?recruitmentBlock(view,recruit,locked):null;
 const diff=(n:number)=>`${n>0?'▲ +':n<0?'▼ ':'— '}${n}`;
 const different=v.id!==base.id;
 const poster=characterPosters[characterId]!;
 const rel=actor?p.relations[actor.id]:undefined;

 const versionBonuses=actor&&rel?rel.bonuses[actor.version]??{}:{};
 const trainUsed=Object.entries(versionBonuses).filter(([k])=>k!=='alignment').reduce((n,[,x])=>n+(x??0),0);
 const alignUsed=versionBonuses.alignment?1:0;
 const isLocalVersion=base.modes.includes('local');
 const resting=!!actor&&!!p.duty&&!p.duty.front.includes(actor.id);
 const rpNeeded=Math.max(0,10-p.research);
 const trainRpNeeded=Math.max(0,5-p.research);

 const studioSpec=catalog.studio;
 const studioState=p.studio;
 const harnessLabel=(h:Harness)=>import.meta.env.MODE==='commercial'?tr(h.alias,h.aliasEn):h.name;
 const equippedKit=actor&&studioState?studioState.kits.find(k=>k.actor===actor.id):undefined;
 const equippedDef=equippedKit&&studioSpec?studioSpec.harnesses.find(h=>h.id===equippedKit.id):undefined;
 const socketOpen=!!actor&&!!rel&&kitSlotOpen(rel.xp,characterId,p.career?.origin);
 const dayInWeek=view.absoluteSlot%28;
 const socketSwapLocked=locked||!socketOpen||(dayInWeek!==0&&!!equippedKit);
 const availKits=actor&&studioState?studioState.kits.filter(k=>k===equippedKit||(!k.actor&&k.created>=view.absoluteSlot-dayInWeek)||(dayInWeek===0&&!k.actor)):[];

 const effCtx=capacity?.context??v.context;
 const overloaded=actor?(capacity?.overloaded??actor.load>effCtx):false;
 const affinityTitles=[
  tr('陌生 API','New API'),
  tr('熟悉 Prompt','Familiar prompt'),
  tr('默契搭档','In sync'),
  tr('深度信任','Deep trust'),
  tr('灵魂羁绊','Soulmates')
 ];
 const affinityPerks=[
  tr('初次见面，今天从哪张单开始？','Nice to meet you. Which brief is first?'),
  tr('记住第一次请客、救火和缩范围，次晨来信。','Remembers meals, incidents and smaller briefs at the next stand-up.'),
  tr('远程召回只扣 2 心情。','Remote recall only costs 2 mood.'),
  tr('个人低谷节律从 0.8 提至 0.95。','Personal low rhythm rises from 0.8 to 0.95.'),
  tr('周一心情 ≥75 留灵感便签，研发 +1 RP。','Leaves a Monday note worth +1 RP at mood ≥75.')
 ];

 return (
  <div class="ui2-profile-shell" data-character={characterId}>
   <div class="ui2-avatar-rail" role="tablist" aria-label={tr('快速切换伙伴','Quick-switch teammates')}>
    {[...actorIds].sort((a,b)=>Number(view.actors.some(x=>x.id===b))-Number(view.actors.some(x=>x.id===a))).map(id=>{
     const member=view.actors.find(x=>x.id===id),rec=catalog.recruits.find(r=>r.character===id);
     const canRec=!!rec&&!recruitmentBlock(view,rec,locked);
     return <button key={id} type="button" class="ui2-rail-avatar" role="tab" aria-selected={id===characterId} data-recruited={!!member} style={{'--poster-color':characterPosters[id]!.themeColor}}
      data-tip={buildTipText({
       title:names[id]??id,
       tag:member?`⚡ ${member.energy}`:canRec?tr('可招募','Eligible'):tr('待解锁','Locked'),
       lines:member?[`😊 ${tr('心情','Mood')}: ${member.mood}`,`📍 ${scene(member.location)}`]:undefined
      })}
      onClick={()=>selectCharacter(id)}>
      <img loading="lazy" class="m7-avatar" data-appearance={appearanceId(view,id)} data-advanced={isFlagshipVersion(id,member?.version)} src={resolveAvatarArt(rigId(view,id))} alt=""/>
      <span class="ui2-rail-name">{id==='bluewhale_flash'?'Flash':names[id]}</span>
      {member?<i class="ui2-rail-energy" data-low={member.energy<35} style={{width:`${Math.min(100,member.energy)}%`}}/>:<i class="ui2-rail-badge" data-ready={canRec}><Icon name={canRec?'spark':'lock'}/></i>}
     </button>;
    })}
   </div>

   <div class="ui2-profile-columns ui3-breakframe-columns" data-fitting={fitting&&!!actor}>
    <aside ref={stageRef} class="ui2-profile-stage ui3-profile-stage-hero" style={{'--poster-color':poster.themeColor}}>
     <span class="ui2-stage-watermark" aria-hidden="true">{stageWatermark}</span>

     {actor&&rel&&studioState&&studioSpec&&(
      <div
       class="ui3-floating-harness-socket"
       data-tip={buildTipText({
        title:equippedDef?`🧰 ${harnessLabel(equippedDef)}`:socketOpen?tr('工具卡槽 · 空插槽','Open Harness Socket'):tr('工具卡槽 · 待解锁','Harness Socket Locked'),
        tag:!socketOpen?`${rel.xp}/28 XP`:equippedDef?tr('已镶嵌','Equipped'):tr('可镶嵌','Ready'),
        lines:[
         equippedDef?tr(equippedDef.effect,equippedDef.effectEn):socketOpen?tr('右侧点选已打造的工具卡匣即可镶嵌','Pick a crafted cartridge on the right to equip'):tr('累计 28 实战 XP 后开放专属工具卡槽','Reach 28 XP to unlock harness cartridge socket'),
         dayInWeek!==0&&equippedKit?tr('周中锁定装备，下周一早会可拆卸换装','Locked midweek — swap on Monday morning'):null
        ]
       })}
      >
       <div style={{display:'flex',alignItems:'center',gap:'7px'}}>
        {equippedDef&&(
         <img src={harnessIcon(equippedDef.id)} alt="" width={28} height={28} style={{borderRadius:'6px',flexShrink:0}}/>
        )}
        <div style={{minWidth:0}}>
         <small style={{display:'block',color:'#fde68a',opacity:0.95,fontSize:'12px',fontWeight:700}}>{tr('工具卡槽','Agent Harness')}</small>
         <b style={{display:'block',whiteSpace:'nowrap',overflow:'hidden',textOverflow:'ellipsis'}}>
          {!socketOpen?`◈ ${rel.xp}/28 XP`:equippedDef?harnessLabel(equippedDef):tr('◇ 空插槽','◇ Empty')}
         </b>
        </div>
       </div>
      </div>
     )}

     <CharacterStageActor
      view={view}
      characterId={characterId}
      portraitSrc={stageArtSrc}
      tier={stageVisual.tier}
      emotion={!actor?'default':actor.energy<35?'flustered':actor.mood>=72?'happy':'focused'}
      speakingKey={`${characterId}:${activeTab}:${v.id}`}
      inverted={inverted}
      lockedSilhouette={silhouetteLock}
      className="ui2-stage-art ui5-stage-actor"
      dataAppearance={appearanceId(view,characterId)}
      dataArtTier={stageVisual.tier}
     >
      {silhouetteLock&&(
       <div class="ui2-silhouette-lock">
        <Icon name="lock"/>
        <small>{stageBId?tr('研发并切换高阶版本解锁','Research & equip advanced version'):tr('好感 60 或首段故事觉醒','Affinity 60 or first story')}</small>
       </div>
      )}
     </CharacterStageActor>

     <div class="ui2-stage-meta">
      <div class="ui2-stage-title">
       <strong>{poster.sWord}</strong>
       <h3>{names[characterId]}</h3>
       <span class="ui2-version-chip">{v.name}</span>
       <span
        class="ui3-kpi-pill"
        data-tip={buildTipText({
         title:`${names[characterId]} · ${poster.tagline[english?1:0]}`,
         lines:[characterProfiles[characterId]?.[english?1:0]??''],
         note:resting?tr('当前在休息室轮休（工作室值班页可换班）','Currently resting in lounge (change duty in Studio)'):undefined
        })}
       >
        ⓘ {tr('人设','Bio')}
       </span>
       {resting&&<span class="ui3-kpi-pill">{tr('◇ 轮休中','◇ Lounge')}</span>}
      </div>
      <OrnamentDivider/>
      {actor&&p.duty&&<AppearanceStrip drawerOpen={fitting} setDrawerOpen={setFitting} key={characterId} view={view} id={characterId} english={english} send={send} locked={locked}/>}
      {artUnavailable&&<small role="status" class="ui3-kpi-pill">{tr('离线待缓存新立绘','Portrait cached on reconnect')}</small>}
      <div class="ui2-stage-controls">
       {onPlaySignature&&(
        <button
         type="button"
         data-tip={buildTipText({
          title:tr('放映角色专属名场面演出','Play signature comic cutscene'),
          note:tr('零随机消耗，随时观赏三格漫画或必杀特写','Zero RNG cost — preview 3-panel manga or slash cut-in')
         })}
         onClick={()=>onPlaySignature(characterId)}
        >
         <GameGlyph name="clapper" size={16}/> <span>{tr('专属演出','Signature')}</span>
        </button>
       )}
       {flagshipSrc&&<button type="button" aria-pressed={isFlagshipShown} onClick={()=>void tryForm(isFlagshipShown?'standard':'flagship')}><Icon name="spark"/><span>{isFlagshipShown?tr('标准形态','Standard'):tr('旗舰形态','Flagship')}</span></button>}
       {characterId==='claude'&&<button type="button" aria-pressed={inverted} onClick={()=>setInverted(!inverted)}><Icon name="refresh"/><span>{tr('倒置视角','Invert')}</span></button>}
       {actor&&locate&&!resting&&<button type="button" onClick={locate}><Icon name="pin"/><span>{tr('定位工位','Locate')}</span></button>}
       {actor&&!sameScene&&!onExpedition&&<button type="button" class="primary" disabled={locked} onClick={()=>{void send({type:'campaign',action:'visit',id:actor.location}).then(ok=>{if(ok){close();closePanel();}});}}><Icon name="map"/><span>{tr(`去${scene(actor.location)}`,`Go ${scene(actor.location)}`)}</span></button>}
       {entryMode==='direct'&&onOpenGallery&&<button type="button" onClick={onOpenGallery}><Icon name="people"/><span>{tr('伙伴画廊','Gallery')}</span></button>}
      </div>
     </div>
    </aside>

    <section class="ui2-profile-detail">
     <nav class="ui2-subtabs" onClick={()=>setFitting(false)} role="tablist" aria-label={tr('伙伴档案分页','Profile sections')}>
      {actor&&<button type="button" role="tab" aria-selected={activeTab==='vitals'} onClick={()=>setPreferredTab('vitals')}>{tr('状态互动','Status')}</button>}
      <button type="button" role="tab" aria-selected={activeTab==='model'} onClick={()=>setPreferredTab('model')}>{tr('模型算力','Model')}</button>
      {actor&&<button type="button" role="tab" aria-selected={activeTab==='training'} onClick={()=>setPreferredTab('training')}>{tr('开源微调','Tune')}</button>}
      <button type="button" role="tab" aria-selected={activeTab==='stories'} onClick={()=>setPreferredTab('stories')}>{tr('故事回忆','Stories')}</button>
     </nav>

     {notice&&<div class="ui2-profile-notice">{notice}</div>}

     <div class="ui2-profile-scroll">
      {activeTab==='vitals'&&actor&&rel&&(
       <div class="ui2-tab-pane">
        {/* Compact 4-Stat Vitals Capsule Bar */}
        <div class="ui3-vitals-capsule-bar">
         <div
          data-warn={actor.energy<35?'true':'false'}
          data-tip={buildTipText({
           title:tr('精力值','Energy'),
           tag:`${actor.energy} / 100`,
           lines:[
            actor.energy<35?tr('⚠️ 精力偏低，建议请吃饭或夜间睡眠恢复','⚠️ Low energy — treat to a meal or let sleep restore'):tr('精力充沛，可稳定出勤与共创','Healthy energy for shifts & co-creation'),
            tr('深夜空闲将自动睡眠回血并清空上下文负载','Free night period restores energy & clears context load')
           ]
          })}
         >
          <span><GameGlyph name="bolt" size={13}/> {tr('精力','Energy')}</span>
          <b>{actor.energy}</b>
         </div>
         <div
          data-warn={actor.mood<40?'true':'false'}
          data-tip={buildTipText({
           title:tr('心情状态','Mood'),
           tag:`${actor.mood} / 100`,
           lines:[
            actor.mood<40?tr('⚠️ 心情偏低会拖慢产出；睡眠 +10，聊天/好礼立涨','⚠️ Low mood slows output; sleep +10, chat/gifts boost immediately'):tr('心情愉悦，维持高稳定度','Positive mood'),
            tr('晚间加班扣 10 心情，深夜加班扣 20 心情','Evening overtime -10 mood; night overtime -20 mood')
           ]
          })}
         >
          <span>♥ {tr('心情','Mood')}</span>
          <b>{actor.mood}</b>
         </div>
         <div
          data-warn={overloaded?'true':'false'}
          data-tip={buildTipText({
           title:tr('上下文负载','Context Load'),
           tag:`${actor.load} / ${effCtx}`,
           lines:[
            `${tr('压力','Stress')}: ${rel.stress} · ${tr('饥饿','Hunger')}: ${rel.hunger}`,
            overloaded?tr('⚠️ 上下文过载：产出降低且更容易带入隐藏缺陷','⚠️ Context overloaded: lower output & higher defect risk'):tr('负载处于安全窗口内','Within safe context window')
           ]
          })}
         >
          <span>◈ {tr('负载','Load')}</span>
          <b>{actor.load}/{effCtx}</b>
         </div>
         <div
          data-tip={buildTipText({
           title:`Lv.${levelOf(rel.xp)} · ${affinityTitles[Math.max(0,actor.affinityStage-1)]??''}`,
           tag:`${rel.xp} XP`,
           lines:[
            `♥ ${tr('好感','Affinity')}: ${rel.affinity} (${actor.affinityStage}/5)`,
            `◈ ${tr('当前位置','Location')}: ${scene(actor.location)}`,
            affinityPerks[Math.max(0,actor.affinityStage-1)]??null,
            rel.xp<28?`${rel.xp}/28 XP ${tr('解锁工具卡槽','for harness socket')}`:rel.xp<80?`${rel.xp}/80 XP ${tr('解锁永久专精','for specialty')}`:null
           ]
          })}
         >
          <span>★ Lv.{levelOf(rel.xp)}</span>
          <b>♥ {rel.affinity}</b>
         </div>
        </div>

        {/* Zero-<select> Preferred Desk Pills + Permanent Specialty + Quick M7 Cartridge Bar */}
        {studioState&&studioSpec&&(
         <section class="ui2-card m7-profile" style={{display:'grid',gap:'8px'}}>
          <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',gap:'6px',flexWrap:'wrap'}}>
           <b
            data-tip={buildTipText({
             title:tr('常驻工位绑定','Preferred Desk Pin'),
             note:tr('下次派遣自动落座该桌；在途委托与会议席位不受影响','Applies on next assignment; active jobs & meeting seats stay put')
            })}
           >
            <GameGlyph name="pin" size={14}/> {tr('常驻工位','Desk Pin')}
           </b>
           {rel.xp>=80&&(
            <div class="ui3-seg-pills" role="group" aria-label={tr('永久专精','Permanent specialty')}>
             {(['builder','editor'] as const).map((id,i)=>(
              <button
               key={id}
               type="button"
               aria-pressed={id===rel.expertise}
               disabled={locked||!!rel.expertise}
               data-tip={buildTipText({
                title:i?tr('审校专精','Editor Specialty'):tr('执行专精','Builder Specialty'),
                note:tr('80 XP 永久二选一加成','Permanent Lv.80 specialty choice')
               })}
               onClick={()=>void life('expertise',actor.id,id)}
              >
               <GameGlyph name={i?'role-reviewer':'role-worker'} size={14}/> {i?tr('审校+5%','Review+5%'):tr('执行+5%','Build+5%')}
              </button>
             ))}
            </div>
           )}
          </div>

          <div class="ui3-desk-pills" role="group" aria-label={tr('常驻电脑桌','Preferred desk')}>
           <button
            type="button"
            aria-pressed={!rel.preferredSlot||rel.preferredSlot==='none'}
            disabled={locked}
            data-tip={buildTipText({title:tr('自动分配空闲工位','Auto-seat at best free desk')})}
            onClick={()=>void life('pin',actor.id,'none')}
           >
            {tr('自动','Auto')}
           </button>
           {view.office!.slots.filter(x=>x.startsWith('work-')).map(x=>(
            <button
             key={x}
             type="button"
             aria-pressed={rel.preferredSlot===x}
             disabled={locked}
             data-tip={buildTipText({title:`${tr('固定工位','Pin desk')} #${x.slice(5)}`})}
             onClick={()=>void life('pin',actor.id,x)}
            >
             #{x.slice(5)}
            </button>
           ))}
          </div>

          <div class="ui3-cartridge-grid" role="group" aria-label={tr('工具卡匣快捷镶嵌','Harness cartridges')}>
           <button
            type="button"
            class="ui3-cartridge-btn"
            aria-pressed={!equippedKit}
            disabled={socketSwapLocked||!equippedKit}
            data-tip={buildTipText({
             title:tr('卸下工具卡匣','Unequip cartridge'),
             note:dayInWeek!==0&&equippedKit?tr('周中已锁装，周一早会可卸下','Locked midweek — unequip Monday morning'):undefined
            })}
            onClick={()=>void life('equip',actor.id,'none')}
           >
            <span>{!socketOpen?'◈':tr('◇ 空槽','◇ Empty')}</span>
            <small>{!socketOpen?`${rel.xp}/28`:tr('卸下','Off')}</small>
           </button>
           {availKits.map(k=>{
            const h=studioSpec.harnesses.find(item=>item.id===k.id)!;
            const active=equippedKit?.serial===k.serial;
            return (
             <button
              key={k.serial}
              type="button"
              class="ui3-cartridge-btn"
              aria-pressed={active}
              disabled={socketSwapLocked&&!active}
              data-tip={buildTipText({
               title:`${harnessLabel(h)} #${k.serial.split('-').at(-1)}`,
               lines:[tr(h.effect,h.effectEn)]
              })}
              onClick={()=>{if(!active)void life('equip',actor.id,k.serial);}}
             >
              <span style={{display:'inline-flex',alignItems:'center',gap:'5px',minWidth:0}}>
               <img src={harnessIcon(h.id)} alt="" width={20} height={20} style={{borderRadius:'4px'}}/>
               <span style={{overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap'}}>{harnessLabel(h)}</span>
              </span>
              <small>{active?'✓':'+'}</small>
             </button>
            );
           })}
          </div>
         </section>
        )}

        {(onExpedition||!sameScene||lifeBusy)&&(
         <div class="ui3-job-kpi-bar">
          <span class="ui3-kpi-pill">
           <Icon name="warning"/>
           {onExpedition?tr('远征途经中','On expedition'):status==='elsewhere'?tr(`位于${scene(actor.location)}`,`At ${scene(actor.location)}`):status==='work'?tr('执勤推进中','On shift'):tr('本时段已安排','Scheduled')}
          </span>
         </div>
        )}

        {(()=>{
         const actNote=(cmd:Command)=>previewActivity?describeActivityPreview(previewActivity(cmd),english):null;
         const chatP=actNote({type:'campaign',action:'chat',id:actor.id});
         const mealP=actNote({type:'campaign',action:'meal',id:actor.id});
         const study=previewActivity?.({type:'campaign',action:'study',id:actor.id});
         const studyP=study?describeActivityPreview(study,english):null;
         const rp=study?.legal?-study.research:actor.studyRP;
         const otP=actNote({type:'overtime',character:actor.id});
         return (
          <div class="ui2-actions-grid">
           <button
            type="button"
            class="ui2-action-card"
            disabled={locked||lifeBusy||!sameScene}
            data-tip={buildTipText({
             title:tr('日常聊天','Daily Chat'),
             tag:tr('免费','Free'),
             lines:[
              tr('压力 -10 · 心情 +5 · 好感 +3','Stress -10 · Mood +5 · Affinity +3'),
              chatP?.skipsNightRecovery?tr('⚠️ 深夜互动将跳过今晚睡眠恢复','⚠️ Night action skips sleep recovery'):null
             ]
            })}
            onClick={()=>{void life('chat',actor.id).then(ok=>{if(ok)onTriggerBark({id:Date.now(),actorId:actor.id,emote:'sparkle',label:tr('日常聊天','Chat'),text:pickSocialBark(livingCatalog,actor.id,'chat',rel.affinity,english),deltas:[tr('压力 -10','Stress -10'),tr('心情 +5','Mood +5'),tr('好感 +3','Affinity +3')]});});}}
           >
            <b><GameGlyph name="chat-letter" size={15}/> {tr('日常聊天','Chat')}</b>
            <small>♥+5 · ★+3</small>
           </button>

           <button
            type="button"
            class="ui2-action-card"
            aria-expanded={giftOpen}
            disabled={locked||lifeBusy||!sameScene}
            data-tip={buildTipText({
             title:tr('赠送专属心意好礼','Send Signature Gift'),
             lines:[
              tr('6 款心意礼，命中偏爱款享双倍好感与拍立得纪念照','6 gifts; loved items grant bonus affinity & Polaroid snapshot')
             ]
            })}
            onClick={()=>setGiftOpen(val=>!val)}
           >
            <b><GameGlyph name="gift" size={15}/> {giftOpen?tr('收起好礼','Hide gifts'):tr('心意好礼','Send gift')}</b>
            <small><GameGlyph name="camera" size={12}/> {tr('6 款可选','6 items')}</small>
           </button>

           <button
            type="button"
            class="ui2-action-card"
            disabled={locked||lifeBusy||!sameScene||!['canteen','library'].includes(p.scene)||view.cash<30}
            data-tip={buildTipText({
             title:tr('聚餐 / 招牌外卖','Meal / Takeaway'),
             tag:'¥30',
             lines:[
              tr('精力 +25 · 心情 +10 · 饥饿 -60 · 压力 -8','Energy +25 · Mood +10 · Hunger -60 · Stress -8'),
              !['canteen','library'].includes(p.scene)?tr('需前往食堂或图书馆场景','Visit Canteen or Library scene'):null,
              mealP?.skipsNightRecovery?tr('⚠️ 深夜聚餐将跳过睡眠恢复','⚠️ Night meal skips sleep'):null
             ]
            })}
            onKeyDown={blockRepeat}
            onClick={()=>{void life('meal',actor.id);}}
           >
            <b><GameGlyph name="bento" size={15}/> {tr('请客聚餐','Treat meal')}</b>
            <small>¥30 · ✦+25</small>
           </button>

           <button
            type="button"
            class="ui2-action-card"
            disabled={resting||locked||lifeBusy||!sameScene||p.scene!=='library'||actor.energy<10}
            data-tip={buildTipText({
             title:tr('图书馆共同研习','Library Co-study'),
             tag:`+${rp} RP`,
             lines:[
              tr('消耗 10 精力 · 仅限图书馆场景','Costs 10 energy · Library scene only'),
              studyP?.skipsNightRecovery?tr('⚠️ 深夜共学将跳过睡眠恢复','⚠️ Night study skips sleep'):null
             ]
            })}
            onClick={()=>{void life('study',actor.id).then(ok=>{if(ok)onTriggerBark({id:Date.now(),actorId:actor.id,emote:'idea',label:tr('共同学习','Study together'),text:pickSocialBark(livingCatalog,actor.id,'study',rel.affinity,english),deltas:[tr('研发 +','+')+rp+' RP',tr('精力 -10','Energy -10')]});});}}
           >
            <b><GameGlyph name="book" size={15}/> {tr('共同研习','Co-study')}</b>
            <small>+{rp} RP · ✦-10</small>
           </button>

           <button
            type="button"
            class="ui2-action-card"
            disabled={!canRecall}
            data-tip={buildTipText({
             title:tr('召回工作室','Recall to Workshop'),
             lines:[
              p.software.includes('remote')?tr('已装远程协作，支持跨场景呼叫','Remote software active: recall across scenes'):tr('需位于同一非工作室场景当面邀请','Must be in the same non-workshop scene')
             ]
            })}
            onClick={()=>void life('recall',actor.id)}
           >
            <b><GameGlyph name="home" size={15}/> {tr('请回工坊','Recall')}</b>
            <small>{p.software.includes('remote')?tr('远程就绪','Remote'):tr('同场当面','In person')}</small>
           </button>

           <button
            type="button"
            class="ui2-action-card"
            disabled={locked||!(otP?.legal??(view.absoluteSlot%4>=2&&!onExpedition&&!view.overtime.includes(actor.id)&&actor.energy>=10&&actor.busyUntil<=view.absoluteSlot&&activeJobs.some(j=>j.status==='working'||j.status==='pre-review')))}
            data-tip={buildTipText({
             title:tr('安排夜间加班','Schedule Overtime'),
             lines:[
              tr('需在岗负责进行中委托且精力 ≥10','Requires active assignment & energy ≥10'),
              tr('晚间扣 10 心情，深夜扣 20 心情且次晨节律 ×0.8','Evening -10 mood; Night -20 mood & next morning ×0.8')
             ]
            })}
            onClick={()=>void send({type:'overtime',character:actor.id})}
           >
            <b><GameGlyph name="moon" size={15}/> {tr('夜间加班','Overtime')}</b>
            <small>{view.absoluteSlot%4===3?'♥-20':'♥-10'}</small>
           </button>
          </div>
         );
        })()}

        {giftOpen&&(
         <GiftPickerGrid actorId={actor.id} gifts={livingCatalog.gifts} giftedIds={livingView.gifted[actor.id]??[]} view={view} cash={view.cash} disabled={locked||lifeBusy||!sameScene} english={english} {...(previewActivity?{previewActivity}:{})} onSelectGift={gift=>onSendGift(actor.id,gift,()=>setGiftOpen(false))}/>
        )}

        {livingView.duos.some(d=>d.actors.includes(actor.id))&&(
         <div class="ui2-duo-section">
          <h4><Icon name="link"/> {tr('搭档默契','Duo Synergy')}</h4>
          {!suppressVignettes&&livingView.duos.some(d=>d.actors.includes(actor.id)&&!d.unlocked&&d.canUnlock)&&(
           <ExperienceArtSlot
            slotId="vignette-duo-tea"
            variant="vignette"
            english={english}
            badgeText={tr('茶会就绪','Duo tea ready')}
            title={tr('并肩交付已满，可召开搭档茶会','Shared deliveries reached — host duo tea')}
            subtitle={tr('激活永久默契加成并获 +2 RP','Unlock permanent duo synergy & +2 RP')}
           />
          )}
          <div class="ui2-duo-grid">
           {livingView.duos.filter(d=>d.actors.includes(actor.id)).map(d=>{
            const partnerId=d.actors[0]===actor.id?d.actors[1]:d.actors[0];
            const def=livingCatalog.duos.find(x=>x.id===d.id);
            const minDel=def?.minDeliveries??2;
            const recruitedPartner=view.actors.some(a=>a.id===partnerId);
            return (
             <article key={d.id} class="ui2-duo-card" data-unlocked={d.unlocked}
              data-tip={buildTipText({
               title:`${tr(d.title,d.titleEn)} · ${names[partnerId]??partnerId}`,
               lines:[tr(d.desc,d.descEn)]
              })}>
              <div class="ui2-duo-head">
               <img src={resolveAvatarArt(rigId(view,partnerId))} alt=""/>
               <div>
                <b>{tr(d.title,d.titleEn)} · {names[partnerId]??partnerId}</b>
                <small>{Math.min(d.sharedDeliveries,minDel)}/{minDel} · {d.unlocked?tr('已激活','Active'):!recruitedPartner?tr('待招募','Unrecruited'):d.canUnlock?tr('可开茶会','Tea ready'):tr('并肩累积中','In progress')}</small>
               </div>
              </div>
              {experienceView&&(()=>{
               const teaCopy=experienceDuoCopy('tea-ready',d,experienceView);
               const sharedCopy=experienceDuoCopy('first-shared-delivery',d,experienceView,{jobs:view.jobs});
               const lines=teaCopy.lines.length>0?teaCopy.lines:sharedCopy.lines;
               return lines.length>0?(
                <div class="ui2-duo-story-box" data-duo-stage={teaCopy.lines.length>0?'tea-ready':'first-shared-delivery'}>
                 {lines.map((line,li)=><p key={li}><b>{names[line.speaker]??line.speaker}:</b> “{english?line.en:line.zh}”</p>)}
                </div>
               ):null;
              })()}
              {!d.unlocked&&d.sharedDeliveries>=minDel&&def&&(
               <button
                type="button"
                class="primary"
                disabled={locked||!d.canUnlock}
                data-tip={buildTipText({
                 title:`${tr('召开搭档茶会','Host Duo Tea')} · ${names[partnerId]??partnerId}`,
                 tag:'+2 RP',
                 lines:[tr(d.desc,d.descEn)],
                 note:tr('激活永久搭档默契词条并获得 +2 RP','Unlocks permanent duo synergy perk and grants +2 RP')
                })}
                onKeyDown={blockRepeat}
                onClick={()=>onUnlockDuo(def)}
               >
                <Icon name="cup"/><span>{tr('召开搭档茶会 · +2 RP','Host duo tea · +2 RP')}</span>
               </button>
              )}
             </article>
            );
           })}
          </div>
         </div>
        )}

        {activeJobs.length>0&&(
         <div class="ui2-linked-jobs">
          <h4>{tr('当前负责委托','Active assignments')}</h4>
          <div class="button-row">{activeJobs.map(j=><button key={j.id} type="button" class="primary" onClick={()=>{close();openJob(j.id);}}>{tr(j.title,j.titleEn)} · {j.progress}/{j.work} WP</button>)}</div>
         </div>
        )}
       </div>
      )}

      {activeTab==='model'&&(
       <div class="ui2-tab-pane">
        {!actor&&recruit&&(
         <div class="ui2-recruit-banner">
          <div class="ui2-recruit-reqs">
           <span>{tr('开放章节','Chapter')}: <b>{recruit.minChapter??0}</b></span>
           <span>{tr('所需声望','Reputation')}: <b>{reputationWaived(view,characterId)?tr('免声望','Waived'):recruit.reputation}</b></span>
           <span>{tr('招募费用','Fee')}: <b>¥{recruit.cost}</b></span>
           <span>{tr('状态','Status')}: <b>{block?recruitmentReasons[block][english?1:0]:tr('可招募','Eligible')}</b></span>
          </div>
          <button
           type="button"
           class="primary"
           disabled={!!block}
           data-tip={buildTipText({
            title:`${tr('招募入驻','Recruit')} · ${names[characterId]??characterId}`,
            tag:`¥${recruit.cost}`,
            lines:[
             `${tr('开放章节','Chapter')}: ${recruit.minChapter??0}`,
             `${tr('所需声望','Reputation')}: ${reputationWaived(view,characterId)?tr('免声望','Waived'):recruit.reputation}`
            ],
            note:block?recruitmentReasons[block][english?1:0]:tr('点击支付招募费用并立即邀请入驻工坊','Click to pay recruitment fee and invite into the studio')
           })}
           onKeyDown={blockRepeat}
           onClick={()=>{void send({type:'campaign',action:'recruit',id:characterId}).then(ok=>{if(ok)requestAnimationFrame(()=>stageRef.current?.querySelector<HTMLButtonElement>('button')?.focus({preventScroll:true}));});}}
          >
           {tr('立即招募入驻','Recruit now')} (¥{recruit.cost})
          </button>
         </div>
        )}

        <div class="ui2-version-tabs" role="tablist" aria-label={tr('模型版本','Model versions')}>
         {versions.map((item,i)=><button type="button" key={item.id} role="tab" aria-selected={v.id===item.id} onClick={()=>void tryForm('auto',item.id)}>
          <b>{item.name}</b>
          <small>{actor?.version===item.id?tr('当前启用','Current'):p.unlocked.includes(item.id)?tr('已解锁','Unlocked'):i===0?tr('初始版本','Base'):tr('待研发','Research')}</small>
         </button>)}
        </div>

        <div class="ui2-specs-grid">
         <div><small>{tr('算力单价','Token cost')}</small><b>{v.price} T/WP</b>{different&&<span class={`ui2-delta ${delta.price<=0?'is-up':'is-down'}`}>{diff(delta.price)}</span>}</div>
         <div><small>{tr('推理速度','Speed')}</small><b>×{v.speed}</b>{different&&<span class={`ui2-delta ${delta.speed>=0?'is-up':'is-down'}`}>{diff(delta.speed)}</span>}</div>
         <div><small>{tr('稳定 / 上下文','Stability / Ctx')}</small><b>{v.stability} / {v.context}</b>{different&&<span class={`ui2-delta ${delta.stability+delta.context>=0?'is-up':'is-down'}`}>{diff(delta.stability)} / {diff(delta.context)}</span>}</div>
         <div><small>{tr('部署支持','Deployment')}</small><b>{v.modes.map(m=>m==='cloud'?tr('云端','Cloud'):tr('本地','Local')).join(' · ')}</b></div>
        </div>

        <div class="ui2-skills-rhythm">
         <div class="ui2-skill-bars">
          {(Object.keys(skillText) as (keyof typeof skillText)[]).map(k=>{
           const liveVal=actor&&v.id===actor.version?actor.skills[k]:v.skills[k],trainDiff=actor?actor.skills[k]-base.skills[k]:0;
           return <div class="ui2-skill-row" key={k}>
            <span>{skill(k)}</span>
            <div class="ui2-shear-track"><i style={{width:`${Math.min(100,liveVal*10)}%`}}/></div>
            <b>{liveVal}{different&&delta.skills[k]!==0?<em class={`ui2-delta ${delta.skills[k]>0?'is-up':'is-down'}`}>{delta.skills[k]>0?`+${delta.skills[k]}`:delta.skills[k]}</em>:actor&&trainDiff>0&&v.id===actor.version?<em class="ui2-delta is-up">+{trainDiff}</em>:null}</b>
           </div>;
          })}
         </div>
         <RhythmChart rhythm={actor?.morningTrough?[0.8,...v.rhythm.slice(1)]:v.rhythm} english={english}/>
         {actor?.morningTrough&&<small>{tr('昨夜加班，今晨低谷 ×0.8','Night overtime: morning ×0.8')}</small>}
        </div>

        {actor?(
         <div class="ui2-version-footer">
          {(()=>{
           const isUnlockedVer=p.unlocked.includes(v.id);
           const isCurrentVer=actor.version===v.id;
           const actionKind=isUnlockedVer?`switch:${v.id}`:`unlock:${v.id}`;
           return (
            <button
             type="button"
             class="primary"
             disabled={locked||actor.busy||isCurrentVer||(!isUnlockedVer&&(view.cash<600||p.research<10))}
             data-tip={buildTipText({
              title:isCurrentVer
               ?`${v.name} · ${tr('当前启用','Currently active')}`
               :isUnlockedVer
                ?`${tr('切换模型版本','Switch model version')} · ${v.name}`
                :`${tr('研发解锁新版本','Research model version')} · ${v.name}`,
              tag:isCurrentVer?tr('启用中','Active'):isUnlockedVer?tr('免费切换','Free'):'¥600 + 10 RP',
              lines:[
               `${tr('单价','Cost')}: ${v.price} T/WP · ${tr('速度','Speed')}: ×${v.speed}`,
               `${tr('稳定 / 上下文','Stability / Ctx')}: ${v.stability} / ${v.context}`
              ],
              note:!isUnlockedVer&&(view.cash<600||p.research<10)
               ?tr('需要 ¥600 现金与 10 RP 研发点方可解锁','Requires ¥600 cash and 10 RP to research')
               :isUnlockedVer
                ?tr('研发解锁后可随时免费切换','Unlocked versions can be switched at no cost')
                :tr('点击扣除 ¥600 与 10 RP 解锁该版本（需再次确认方可切换启用）','Spends ¥600 & 10 RP to unlock; press again after releasing to equip')
             })}
             onKeyDown={e=>{
              if(e.key==='Enter'||e.key===' '){
               if(e.repeat||(versionKeyLatchRef.current!==null&&versionKeyLatchRef.current!==actionKind)){
                e.preventDefault();
                e.stopPropagation();
                return;
               }
               versionKeyLatchRef.current=actionKind;
              }
             }}
             onKeyUp={e=>{
              if(e.key==='Enter'||e.key===' '){
               versionKeyLatchRef.current=null;
              }
             }}
             onBlur={()=>{versionKeyLatchRef.current=null;}}
             onClick={e=>{
              if(versionKeyLatchRef.current!==null&&versionKeyLatchRef.current!==actionKind){
               e.preventDefault();
               e.stopPropagation();
               return;
              }
              void (isUnlockedVer?life('switch',actor.id,v.id):life('unlock',v.id));
             }}
            >
             {isCurrentVer?tr('已是当前版本','Currently active'):isUnlockedVer?tr('切换至此版本','Switch to version'):tr('研发解锁 ¥600 / 10 RP','Research ¥600 / 10 RP')}
            </button>
           );
          })()}
          {!p.unlocked.includes(v.id)&&rpNeeded>0&&<button type="button" onClick={openMap}><Icon name="map"/><span>{tr(`还差 ${rpNeeded} RP · 去图书馆`,`Need ${rpNeeded} RP · Library`)}</span></button>}
         </div>
        ):(
         <p class="ui2-inline-hint"><Icon name="lock"/> {tr('招募该伙伴后可研发或切换版本。','Recruit this teammate to research or switch versions.')}</p>
        )}
       </div>
      )}

      {activeTab==='training'&&actor&&rel&&(
       <div class="ui2-tab-pane">
        {!isLocalVersion?(
         <div
          class="ui2-closed-model-card"
          data-tip={buildTipText({
           title:tr('云端闭源模型架构','Cloud-only proprietary model'),
           note:tr('切换至支持本地部署的版本后即可开放开源微调与安全对齐','Switch to a local-capable model version to unlock fine-tuning')
          })}
         >
          <Icon name="chip"/>
          <h4>{tr(`「${base.name}」为云端闭源架构`,`"${base.name}" is cloud-only`)}</h4>
         </div>
        ):(
         <>
          <div class="ui2-pip-group">
           <PipTrack used={trainUsed} total={2} label={tr(`技能微调（${formatSlotDuration(8,english)}）`,`Skill fine-tune (${formatSlotDuration(8,english)})`)}/>
           <PipTrack used={alignUsed} total={1} label={tr(`安全对齐（${formatSlotDuration(4,english)}）`,`Alignment (${formatSlotDuration(4,english)})`)}/>
          </div>
          {rel.training&&(
           <p class="ui2-inline-hint">
            <Icon name="spark"/> {tr(`图书馆训练中：${rel.training.skill} · 预计出关 `,`Training in library: ${rel.training.skill} · completes `)}
            <b>{formatCalendarSlot(rel.training.until,english,view.absoluteSlot,{compact:true})}</b>
           </p>
          )}
          <div class="ui2-actions-grid">
           {(Object.keys(skillText) as (keyof typeof skillText)[]).map(k=>(
            <button
             key={k}
             type="button"
             class="ui2-action-card"
             disabled={locked||actor.busy||trainUsed>=2||view.cash<300||p.research<5}
             data-tip={buildTipText({
              title:`${skill(k)} +1`,
              tag:'¥300 + 5 RP',
              lines:[tr(`前往图书馆闭关 ${formatSlotDuration(8,english)}`,`Trains in Library for ${formatSlotDuration(8,english)}`)]
             })}
             onKeyDown={blockRepeat}
             onClick={()=>life('train',actor.id,k)}
            >
             <b>{skill(k)} +1</b>
             <small>¥300 · 5 RP · {formatSlotDuration(8,english)}</small>
            </button>
           ))}
           <button
            type="button"
            class="ui2-action-card"
            disabled={locked||actor.busy||alignUsed>=1||view.cash<300||p.research<5}
            data-tip={buildTipText({
             title:tr('安全与输出对齐','Safety & Alignment'),
             tag:'¥300 + 5 RP',
             lines:[tr(`闭关 ${formatSlotDuration(4,english)} · 稳定性 +1 并降低缺陷风险`,`${formatSlotDuration(4,english)} in Library · Stability +1 & lower defects`)]
            })}
            onKeyDown={blockRepeat}
            onClick={()=>life('align',actor.id)}
           >
            <b><GameGlyph name="shield" size={15}/> {tr('安全对齐','Alignment')}</b>
            <small>¥300 · 5 RP · {formatSlotDuration(4,english)}</small>
           </button>
          </div>
          {trainRpNeeded>0&&<button type="button" onClick={openMap}><Icon name="map"/><span>{tr(`差 ${trainRpNeeded} RP · 去图书馆`,`Need ${trainRpNeeded} RP · Library`)}</span></button>}
         </>
        )}
       </div>
      )}

      {activeTab==='stories'&&(
       <div class="ui2-tab-pane">
        {actor&&<FlavorPanel context={{actor:actor.id,scene:actor.location,slot:view.absoluteSlot,language:english?'en':'zh',mood:actor.mood,version:actor.version}}/>}
        {!actor&&<p class="ui2-inline-hint"><Icon name="lock"/> {tr('招募伙伴并提升好感后解锁专属回忆。','Recruit this teammate and build affinity to unlock personal stories.')}</p>}
        <div class="ui2-story-list">
         {catalog.stories.filter(st=>st.character===characterId).map(st=>{
          const done=!!rel?.stories.includes(st.id),unlockedStory=!!actor&&!!rel&&rel.affinity>=st.affinity;
          return <article key={st.id} class="ui2-story-card" data-unlocked={unlockedStory} data-done={done}>
           <header>
            <b>♥ {st.affinity}</b>
            <span>{done?tr('已阅完','Completed'):unlockedStory?tr('可阅读','Unlocked'):tr(`差 ${Math.max(0,st.affinity-(rel?.affinity??0))} 好感`,`Need ${Math.max(0,st.affinity-(rel?.affinity??0))} affinity`)}</span>
           </header>
           {unlockedStory?(
            <>
             <p>{english?st.textEn:st.text}</p>
             <div class="button-row">{st.choices.map((c,i)=>{
              const sp=previewActivity?describeActivityPreview(previewActivity({type:'campaign',action:'story',id:st.id,target:String(i)}),english):null;
              return <button key={i} type="button" disabled={locked||done}
               data-tip={buildTipText({
                title:english?c.labelEn:c.label,
                lines:[
                 `♥ +${c.affinity} · 😊 ${c.mood>=0?`+${c.mood}`:c.mood} · +${c.research} RP`,
                 sp?.skipsNightRecovery?tr('⚠️ 深夜阅读互动将跳过今晚睡眠','⚠️ Night story skips sleep'):null
                ]
               })}
               onClick={()=>life('story',st.id,String(i))}>
               {english?c.labelEn:c.label} · ♥+{c.affinity} / +{c.research} RP
              </button>;
             })}</div>
            </>
           ):<p class="ui2-story-locked">{tr('聊天、送礼或并肩交付以解锁回忆。','Chat, gift, or deliver together to unlock.')}</p>}
          </article>;
         })}
        </div>
       </div>
      )}
     </div>
    </section>
   </div>
  </div>
 );
}
