import {useEffect,useRef,useLayoutEffect,useState} from 'preact/hooks';
import type {createActorAnchors} from './office-scene-spec.js';
import {Icon} from './icons.js';
import {castPosters as characterPosters} from './character-profiles.js';
import {names} from './presentation.js';
import type {EmoteKind,StageBubbleItem} from './living-adapter.js';
import {emoteAssetSrc} from './living-adapter.js';
import type {GameView} from 'oot-platform';


export function EmoteBadge({emote}:{emote:EmoteKind;view?:GameView}){
 return <img class="ui2-emote-img" src={emoteAssetSrc(emote)} alt=""/>;
}

export function StageChatterOverlay({
 lineage,english,still,
 bubble,
 step,
 anchors,
 view,
 hidden,
 onInspectActor
}:{
 lineage?:string;
 english?:boolean;
 still?:boolean;
 bubble:StageBubbleItem|null;
 step:0|1;
 anchors:ReturnType<typeof createActorAnchors>;
 view:GameView;
 hidden:boolean;
 onInspectActor:(id:string)=>void;
}){
 const [positions,setPositions]=useState(anchors.read);
 useLayoutEffect(()=>anchors.subscribe(setPositions),[anchors]);
 const sister=view.campaign?.duty?.dragonChat,played=useRef(new Set<string>());
 const [duet,phase]=useState<0|1|2>(0);
 const key=lineage??'scene';
 const ok=!!(sister&&view.campaign?.duty?.dragon&&positions[sister]?.visible&&positions.gpt?.visible&&
    view.campaign.scene==='workshop'&&!still&&!hidden&&!view.jobs.some(j=>j.status==='review')&&view.liquidCash>=0);
 useEffect(()=>{
  if(!ok||played.current.has(key))return;
  played.current.add(key);
  phase(1);
  const t=setTimeout(()=>phase(2),2350),end=setTimeout(()=>phase(0),4850);
  return ()=>{clearTimeout(t);clearTimeout(end);phase(0);};
 },[key,ok]);
 if(ok&&sister&&duet){
  bubble={id:'jade',actorId:sister,buddyId:'gpt',text:english?'New horns, sis?':'大姐今天长龙角啦！',buddyText:english?'Want a pair?':'下季也给你订一对！',emote:'sparkle'};
  step=duet===1?0:1;
 }
 if(!bubble)return null;
 const activeId=step===1&&bubble.buddyId?bubble.buddyId:bubble.actorId;
 const text=step===1&&bubble.buddyText?bubble.buddyText:bubble.text;
 const anchor=positions[activeId];
 if(!anchor||!anchor.visible)return null;

 const vw=typeof window!=='undefined'?window.innerWidth:1280;
 const vh=typeof window!=='undefined'?window.innerHeight:720;
 const halfW=Math.min(136,Math.floor((vw-24)/2));
 const left=Math.max(halfW+12,Math.min(vw-halfW-12,anchor.x));
 const top=Math.max(76,Math.min(vh-124,anchor.y));
 const accent=characterPosters[activeId]?.themeColor??'#8b673c';

 return (
  <div data-bubble={bubble.id} class="ui2-stage-chatter" style={{left:`${left}px`,top:`${top}px`,'--poster-color':accent,visibility:hidden?'hidden':'visible',pointerEvents:hidden?'none':undefined}}>
   <button class="ui2-stage-bubble" aria-label={`${names[activeId]??activeId}: ${text}`} onClick={()=>onInspectActor(activeId)}>
    <EmoteBadge emote={bubble.emote} view={view}/>
    <span class="ui2-bubble-copy">
     <b>{names[activeId]??activeId}{bubble.buddyId&&<i class="ui2-banter-tag">{step===0?' · 1/2':' · 2/2'}</i>}</b>
     <small>{text}</small>
    </span>
   </button>
  </div>
 );
}

export function PeriodBeatBanner({text,hidden}:{text:string|null;hidden:boolean}){
 if(!text)return null;
 return (
  <div class="ui2-period-beat" role="status" aria-live="polite" style={hidden?{visibility:'hidden',pointerEvents:'none'}:undefined}>
   <Icon name="spark"/>
   <span>{text}</span>
  </div>
 );
}
