import {Icon} from './icons.js';
import {stampSealCrestArt} from './generated-art.js';

export function PeriodClockIcon({slot}:{slot:number}){
 const kinds=['dawn','noon','dusk','moon'] as const;
 return <span class="ui2-period-icon" data-period={slot%4}><Icon name={kinds[slot%4]??'dawn'}/></span>;
}

export function PeriodDots({slot}:{slot:number}){
 const current=slot%4;
 return <span class="ui2-period-dots" aria-hidden="true">{[0,1,2,3].map(i=><i class={i===current?'is-active':i<current?'is-passed':''}/>)}</span>;
}

export function OrnamentDivider({label}:{label?:string}){
 return <div class="ui2-divider ui4-ornament-divider" aria-hidden={!label}><span/><svg viewBox="0 0 20 20" width="14" height="14" aria-hidden="true"><path d="M10 2 18 10 10 18 2 10Z" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M10 6 14 10 10 14 6 10Z" fill="currentColor"/></svg>{label&&<b>{label}</b>}<span/></div>;
}

export function BrassCornerOrnament({position}:{position:'tl'|'tr'|'bl'|'br'}){
 const path=
  position==='tl'?'M1 15V1h14M4 7V4h3'
  :position==='tr'?'M15 15V1H1M12 7V4H9'
  :position==='bl'?'M1 1v14h14M4 9v3h3'
  :'M15 1v14H1M12 9v3H9';
 return (
  <svg class={`ui4-brass-corner is-${position}`} viewBox="0 0 16 16" width="15" height="15" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round">
   <path d={path}/>
  </svg>
 );
}

export function BrassCornerFrame(){
 return (
  <>
   <BrassCornerOrnament position="tl"/>
   <BrassCornerOrnament position="tr"/>
   <BrassCornerOrnament position="bl"/>
   <BrassCornerOrnament position="br"/>
  </>
 );
}

export function RhythmChart({rhythm,english}:{rhythm:readonly number[];english:boolean}){
 const labels=english?['AM','PM','EVE','NT']:['上午','下午','晚上','深夜'],peak=Math.max(...rhythm);
 return <div class="ui2-rhythm" role="group" aria-label={english?'Time-of-day rhythm':'四时段效率节律'}>{rhythm.map((v,i)=><div class={v>=peak?'is-peak':''} key={i}><small>×{v}</small><div class="ui2-rhythm-track"><i style={{height:`${Math.max(18,Math.min(100,Math.round((v/1.5)*100)))}%`}}/></div><span>{labels[i]}</span></div>)}</div>;
}

export function PipTrack({used,total,label}:{used:number;total:number;label:string}){
 return <div class="ui2-pip-track" aria-label={label}><span>{label}</span><div class="ui2-pips" aria-hidden="true">{Array.from({length:total},(_,i)=><i class={i<used?'is-filled':''} key={i}/>)}</div><b>{used}/{total}</b></div>;
}

export function formatSealScore(
 score:number,
 passLine:number,
 extraLines?:readonly number[]
):{value:number;decimals:number;text:string}{
 if(!Number.isFinite(score))return {value:0,decimals:0,text:'0'};
 if(Number.isInteger(score))return {value:score,decimals:0,text:String(score)};
 const thresholds=[passLine,...(extraLines??[])];
 const crossesGate=thresholds.some(line=>score<line&&Math.round(score)>=line);
 const nearPass=Math.abs(score-passLine)<1;
 if(crossesGate||nearPass){
  const safeVal=score<passLine
   ?Math.min(Math.max(0,passLine-0.01),Math.floor(score*100)/100)
   :Math.round(score*100)/100;
  const fixed2=safeVal.toFixed(2);
  const trimmed=fixed2.endsWith('0')?safeVal.toFixed(1):fixed2;
  const decimals=trimmed.includes('.')?(trimmed.split('.')[1]?.length??1):0;
  return {value:Number(trimmed),decimals,text:trimmed};
 }
 const rounded=Math.round(score);
 return {value:rounded,decimals:0,text:String(rounded)};
}

export function QualitySealSvg({score,passLine,qualityLines,tier,english}:{score:number;passLine:number;qualityLines?:readonly number[]|undefined;tier:'excellent'|'good'|'pass'|'fail';english:boolean}){
 const titles={excellent:english?'EXCELLENT':'出色',good:english?'GOOD':'优良',pass:english?'ACCEPTED':'达标',fail:english?'REWORK':'待返工'};
 const formatted=formatSealScore(score,passLine,qualityLines);
 return <div class="ui2-seal" data-tier={tier}><img class="ui2-seal-bg" src={stampSealCrestArt} alt=""/><svg class="ui2-seal-ring" viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="54" fill="none" stroke="currentColor" stroke-width="2" stroke-dasharray="6 4"/><circle cx="60" cy="60" r="46" fill="none" stroke="currentColor" stroke-width="1.4"/><path d="M60 4 63 11 60 15 57 11ZM60 116 63 109 60 105 57 109ZM4 60 11 63 15 60 11 57ZM116 60 109 63 105 60 109 57Z" fill="currentColor"/></svg><div class="ui2-seal-core"><small>{titles[tier]}</small><strong {...(formatted.decimals>0?{'data-decimal':'true'}:{})}>{formatted.text}</strong><span>{english?'Pass':'及格'} {passLine}</span></div></div>;
}
