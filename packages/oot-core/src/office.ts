import {candidates,activeJob,jobById} from './job-directory.js';
import {exact} from './staff.js';
import {furnitureEras,vinylTracks} from './model.js';
import type {FurnitureEraTheme,StudioWardrobeState} from './model.js';
import {afternoon,gridFor,isLiquid,syncGrid} from './studio.js';
import { activeDemos } from './city/model.js';
import type {Content,Member,State} from './model.js';
export type OfficeZone='work'|'meeting'|'lounge'|'server';
export interface FurnitureDefinition {id:string;name:string;nameEn:string;zone:OfficeZone;price:number;seats:number;upgradeFrom?:string|string[];minChapter?:number;efficiency?:number;energyCost?:number;}
export interface OfficeDefinition {catalog:FurnitureDefinition[];computerVersions:string[];computerTemplates:string[];}
export interface Furniture {id:string;kind:string;slot:string|null;}
export interface Reservation {item:string;seat:number;job:string;zone:OfficeZone;until?:number;}
export interface OfficeState {revision:number;nextId:number;items:Furniture[];reservations:Record<string,Reservation>;}
export type LayoutCommand={type:'office';revision:number;items:Furniture[];action?:never};
export type OfficeCommand=LayoutCommand|
    {type:'office';action:'decorTheme';era:FurnitureEraTheme;vinylTrack:StudioWardrobeState['vinylTrack']};
export const officeLimit=(chapter:number)=>[4,6,9,12,16][Math.min(4,chapter)]!;
export function officeSlots(chapter:number){return [ ...Array.from({length:officeLimit(chapter)},(_,i)=>`work-${i+1}`),'meeting-1','meeting-2','lounge-1','lounge-2','lounge-3','server-1','server-2'];}
export const slotZone=(slot:string)=>slot.split('-')[0] as OfficeZone;
const check=(ok:unknown,error:string):void=>{if(!ok)throw Error(error);};
export function initialOffice():OfficeState{return {revision:0,nextId:6,items:[{id:'f1',kind:'basic',slot:'work-1'},{id:'f2',kind:'basic',slot:'work-2'},{id:'f3',kind:'basic',slot:'work-3'},{id:'f4',kind:'whiteboard',slot:'meeting-1'},{id:'f5',kind:'coffee',slot:'lounge-1'}],reservations:{}};}
export function cloneOffice(o:OfficeState):OfficeState{return {...o,items:o.items.map(i=>({...i})),reservations:Object.fromEntries(Object.entries(o.reservations).map(([id,r])=>[id,{...r}]))};}
export function requiredFacility(c:Content,version:string,role:Member['role'],template:string):OfficeZone{
 return role==='worker'||role==='tool'||c.campaign?.office?.computerVersions.includes(version)||c.campaign?.office?.computerTemplates.includes(template)?'work':'meeting';
}
type Request={actor:string;job:string;zone:OfficeZone;until?:number};
export function planOffice(s:State,c:Content,additional:Request[]=[]):OfficeState['reservations'] {
 const o=s.campaign?.office,d=c.campaign?.office;if(!o||!d)throw Error('NO_OFFICE');
 const wanted:Request[]=[];
 for(const j of candidates(s))if(activeJob(j))for(const m of j.team){const a=s.actors.find(a=>a.id===m.character)!;wanted.push({actor:m.character,job:j.id,zone:requiredFacility(c,a.version,m.role,j.template)});}
 for(const j of candidates(s)){
  const scan=j.status==='pre-review'&&j.handover?.kind==='legacy'&&j.handover.pendingDeepScan;
  if(scan&&!j.team.some(m=>m.character===scan.character))wanted.push({actor:scan.character,job:j.id,zone:'work'});
 }
 for(const {demo} of activeDemos(s))for(const m of demo.team)wanted.push({actor:m.character,job:demo.id,zone:'work'});
 if(additional.length)wanted.push(...additional);
 for(let i=1;i<wanted.length;i++)for(let j=0;j<i;j++)
  check(wanted[i]!.actor!==wanted[j]!.actor,'ACTOR_BUSY');
 for(const actor in o.reservations){
  const r=o.reservations[actor]!;
  if(r.until!==undefined&&r.until>s.absoluteSlot&&!wanted.some(w=>w.actor===actor))
   wanted.push({actor,job:r.job,zone:r.zone,until:r.until});
 }
 if(!wanted.length)return {};
 // Keep the qualified old seats without constructing the entire room or
 // ranking free desks. Fall through on any layout or ownership change.
 const reuse:OfficeState['reservations']={};
 let valid=true;
 for(const w of wanted){
  const old=o.reservations[w.actor];
  const item=old&&o.items.find(i=>i.id===old.item);
  const def=item?.slot&&d.catalog.find(x=>x.id===item.kind);
  if(!old||!def||old.job!==w.job||old.zone!==w.zone||def.zone!==w.zone||
      old.until!==w.until||old.seat<0||!Number.isInteger(old.seat)||old.seat>=def.seats){valid=false;break;}
  for(const id in reuse)if(reuse[id]!.item===old.item&&reuse[id]!.seat===old.seat){valid=false;break;}
  if(!valid)break;
  reuse[w.actor]={item:old.item,seat:old.seat,zone:w.zone,job:w.job,...(w.until===undefined?{}:{until:w.until})};
 }
 if(valid)return reuse;
 const seats:{item:string;seat:number;zone:OfficeZone;location:Furniture}[]=[];
 for(const location of o.items)if(location.slot!==null){
  const def=d.catalog.find(x=>x.id===location.kind)!;
  for(let seat=0;seat<def.seats;seat++)seats.push({item:location.id,seat,zone:def.zone,location});
 }
 const next:OfficeState['reservations']={},used=new Set<string>();
 const claim=(w:typeof wanted[number],seat:typeof seats[number])=>{next[w.actor]={item:seat.item,seat:seat.seat,zone:seat.zone,job:w.job,...(w.until===undefined?{}:{until:w.until})};used.add(`${seat.item}:${seat.seat}`);};
 for(const w of wanted){const old=o.reservations[w.actor],seat=seats.find(x=>x.item===old?.item&&x.seat===old?.seat&&x.zone===w.zone);if(seat&&(!s.campaign?.studio||old?.job===w.job)&&!used.has(`${seat.item}:${seat.seat}`))claim(w,seat);}
 if(s.campaign?.studio){
  const free=(seat:typeof seats[number])=>!used.has(seat.item+':'+seat.seat);
  const preferred=(w:Request)=>w.zone==='work'?s.campaign!.relations[w.actor]?.preferredSlot:undefined;
  const unseated=()=>wanted.filter(w=>!next[w.actor]);
  for(const w of unseated()){
   const slot=preferred(w);
   if(!slot)continue;
   const seat=seats.find(x=>x.zone==='work'&&free(x)&&x.location.slot===slot);
   if(seat)claim(w,seat);
  }
  for(const w of unseated()){
   const rank=(seat:typeof seats[number])=>{
    const item=seat.location,slot=item.slot!,index=orderOf(slot);
    const high=['dual-coder','ergo-creative','focus-pod'].includes(item.kind);
    const near=high&&Object.values(next).some(r=>r.job===w.job&&r.zone==='work'&&
        adjacent(slot,o.items.find(x=>x.id===r.item)!.slot!));
    const source=soundSource(o.items,slot,s.campaign!.studio!.whiteNoise);
    const noise=source&&item.kind!=='focus-pod'?(w.actor==='glm'?-1:source.kind==='gpu-rack'?1:0):0;
    return (noise*4-(near?2:0))*1000+index*10+seat.seat;
   };
   let seat:typeof seats[number]|undefined,best=Infinity;
   for(const candidate of seats){
    if(candidate.zone!==w.zone||!free(candidate))continue;
    const score=rank(candidate);
    if(!seat||score<best){seat=candidate;best=score;}
   }
   check(seat,w.zone==='work'?'NO_WORKSTATION':'NO_MEETING_SEAT');claim(w,seat!);
  }
  return next;
 }
 for(const w of wanted.filter(w=>!next[w.actor])){const seat=seats.find(x=>x.zone===w.zone&&!used.has(`${x.item}:${x.seat}`));check(seat,w.zone==='work'?'NO_WORKSTATION':'NO_MEETING_SEAT');claim(w,seat!);}
 return next;
}
export function reserveOffice(s:State,c:Content){
 const o=s.campaign?.office;
 if(o && c.campaign?.office)o.reservations=planOffice(s,c);
}
export function reserveClarification(s:State,c:Content,actor:string,job:string){
 const o=s.campaign?.office;if(!o)return;
 const a=s.actors.find(x=>x.id===actor)!,j=jobById(s,job)!;
 o.reservations[actor]={item:'',seat:0,zone:requiredFacility(c,a.version,'planner',j.template),job:`clarify:${job}`,until:s.absoluteSlot+1};reserveOffice(s,c);
}
export function parseOffice(v:Record<string,unknown>):OfficeCommand{
 if(Object.hasOwn(v,'action')){
  exact(v,['type','action','era','vinylTrack'],'INVALID_OFFICE');
  const era=v.era as FurnitureEraTheme,vinylTrack=v.vinylTrack as StudioWardrobeState['vinylTrack'];
  check(v.action==='decorTheme'&&furnitureEras.includes(era)&&vinylTracks.includes(vinylTrack),'INVALID_OFFICE');
  return {type:'office',action:'decorTheme',era,vinylTrack};
 }
 check(Number.isSafeInteger(v.revision)&&Number(v.revision)>=0&&Array.isArray(v.items)&&v.items.length<=66,'INVALID_OFFICE');
 const items=(v.items as unknown[]).map(x=>{check(x&&typeof x==='object','INVALID_OFFICE');const i=x as Record<string,unknown>;check(typeof i.id==='string'&&/^(f[1-9]\d*|new:[0-9]+)$/.test(i.id)&&typeof i.kind==='string'&&(i.slot===null||typeof i.slot==='string'),'INVALID_OFFICE');return {id:i.id as string,kind:i.kind as string,slot:i.slot as string|null};});
 return {type:'office',revision:v.revision as number,items};
}
export function applyOffice(s:State,c:Content,cmd:OfficeCommand){
 const p=s.campaign,o=p?.office,d=c.campaign?.office;check(o&&p&&d,'NO_OFFICE');
 if(cmd.action==='decorTheme'){
  if(!p?.wardrobe)throw Error('WARDROBE_LOCKED');
  p.wardrobe.furnitureEra=cmd.era;
  p.wardrobe.vinylTrack=cmd.vinylTrack;
  return;
 }
 check(cmd.items.length<=Math.max(64,o!.items.length),'INVALID_OFFICE');
 check(o!.revision===cmd.revision,'OFFICE_CONFLICT');check(new Set(cmd.items.map(i=>i.id)).size===cmd.items.length,'DUPLICATE_FURNITURE');
 check(o!.items.every(old=>cmd.items.some(i=>i.id===old.id)),'FURNITURE_MISSING');
 const slots=officeSlots(p!.chapter),occupied=new Set<string>();let cost=0;
 for(const i of cmd.items){
  const def=d!.catalog.find(x=>x.id===i.kind);check(def,'UNKNOWN_FURNITURE');
  check(p!.chapter>=(def!.minChapter??0)||o!.items.some(old=>old.id===i.id&&old.kind===i.kind),'FACILITY_CHAPTER');
  if(i.slot!==null){check(slots.includes(i.slot)&&slotZone(i.slot)===def!.zone,'INVALID_OFFICE_SLOT');check(!occupied.has(i.slot),'SLOT_OCCUPIED');occupied.add(i.slot);}
  const old=o!.items.find(x=>x.id===i.id);
  if(old){if(old.kind!==i.kind){check(upgradeAllowed(def!,old.kind),'INVALID_FURNITURE_UPGRADE');cost+=def!.price-d!.catalog.find(x=>x.id===old.kind)!.price;}
   if(Object.values(o!.reservations).some(r=>r.item===old.id))check(old.slot===i.slot&&old.kind===i.kind||p!.studio&&!!old.slot&&!!i.slot&&def!.zone==='work','FURNITURE_IN_USE');
  }else{check(i.id.startsWith('new:'),'UNKNOWN_FURNITURE');cost+=def!.price;}
 }
 check(cost>=0&&s.cash>=cost,'INSUFFICIENT_CASH');check(cmd.items.length!==o!.items.length||cmd.items.some(i=>!o!.items.some(j=>j.id===i.id&&j.kind===i.kind&&j.slot===i.slot)),'OFFICE_NO_CHANGES');
 o!.items=cmd.items.map(i=>({...i,id:i.id.startsWith('new:')?`f${o!.nextId++}`:i.id}));o!.revision++;
 if(cost){s.cash-=cost;s.ledger.push({slot:s.absoluteSlot,reason:'office:purchase',amount:-cost});}
 syncGrid(s);
 reserveOffice(s,c);
}
export function officeView(s:State,c:Content){const o=s.campaign?.office,d=c.campaign?.office;if(!o||!d)return null;return {...cloneOffice(o),catalog:d.catalog.map(x=>({...x,...(Array.isArray(x.upgradeFrom)?{upgradeFrom:[...x.upgradeFrom]}:{})})),slots:officeSlots(s.campaign!.chapter),capacity:{work:o.items.filter(i=>i.slot&&slotZone(i.slot)==='work').length,meeting:o.items.filter(i=>i.slot&&slotZone(i.slot)==='meeting').reduce((n,i)=>n+d.catalog.find(x=>x.id===i.kind)!.seats,0)},requirements:s.actors.map(a=>({actor:a.id,computerSupport:d.computerVersions.includes(a.version)})),computerTemplates:[...d.computerTemplates]};}
export function officeCost(items:Furniture[],original:Furniture[],catalog:FurnitureDefinition[]){return items.reduce((sum,i)=>sum+(catalog.find(d=>d.id===i.kind)?.price??0)-(catalog.find(d=>d.id===original.find(o=>o.id===i.id)?.kind)?.price??0),0);}
export function officeCommand(items:Furniture[],revision:number):LayoutCommand{return {type:'office',items:items.map(i=>({...i})),revision};}

const orderOf=(slot:string)=>Number(slot.slice(slot.indexOf('-')+1));
export const adjacent=(a:string,b:string)=>a.startsWith('work-')&&b.startsWith('work-')&&
 Math.floor((orderOf(a)-1)/4)===Math.floor((orderOf(b)-1)/4)&&Math.abs(orderOf(a)-orderOf(b))===1;
export function soundSource(items:Furniture[],slot:string,whiteNoise:string[]){
 if(!slot.startsWith('work-')||orderOf(slot)%4!==0)return;
 const server=orderOf(slot)<=8?'server-1':'server-2';
 return items.find(x=>x.slot===server&&(x.kind==='gpu-rack'||isLiquid(x.kind)&&whiteNoise.includes(x.id)));
}
export function combos(items:Furniture[],chapter:number){
 const has=(slot:string,kinds:string[])=>items.some(i=>i.slot===slot&&kinds.includes(i.kind));
 const coffee=['coffee','espresso-bar'],sofa=['sofa','nap-pod'];
 return {
  brainstorm:chapter>0&&[1,2].some(i=>has('meeting-'+i,['whiteboard','arch-board'])&&has('lounge-'+i,coffee)),
  tea:[[1,2],[1,3]].some(([a,b])=>has('lounge-'+a,coffee)&&has('lounge-'+b,sofa)||has('lounge-'+b,coffee)&&has('lounge-'+a,sofa)),
  rice:items.some(i=>i.slot&&i.kind==='rice-cooker'),cat:items.some(i=>i.slot&&i.kind==='cat-tree')
 };
}
export const upgradeAllowed=(d:FurnitureDefinition,kind:string)=>Array.isArray(d.upgradeFrom)?d.upgradeFrom.includes(kind):d.upgradeFrom===kind;
export function seating(s:State){
 const p=s.campaign,o=p?.office;if(!o||!p?.studio)return [];
 return Object.entries(o.reservations).map(([id,r])=>{
  const slot=o.items.find(i=>i.id===r.item)?.slot??null;
  const preferred=r.zone==='work'?p.relations[id]?.preferredSlot:undefined;
  const wanted=o.items.find(i=>i.slot===preferred);
  const fallback=preferred&&slot!==preferred?(!wanted?'empty':Object.values(o.reservations).some(x=>x.item===wanted.id)?'reserved':'locked'):null;
  return {id,job:r.job,slot,preferred,fallback};
 });
}
/** Only a reserved, installed item can affect actual production. */
export function stationDetail(s:State,c:Content,actor:string,job:string,role:Member['role'],working?:Set<string>){
 const p=s.campaign,o=p?.office,r=o?.reservations[actor],item=o?.items.find(i=>i.id===r?.item);
 const d=r?.job===job&&r.zone==='work'&&item?.slot?.startsWith('work-')?c.campaign?.office?.catalog.find(d=>d.id===item.kind):undefined;
 const studio=p?.studio,cabinet=d&&studio&&item!.slot?soundSource(o!.items,item!.slot,studio.whiteNoise):undefined;
 const source=d?.id==='focus-pod'?undefined:cabinet;
 const white=source&&actor==='glm';
 const stress=source?.kind==='gpu-rack'&&!white?3:0;
 const arch=r?.job===job&&item?.kind==='arch-board'&&!!item.slot;
 const buddy=studio&&d?.id==='dual-coder'&&(!working||working.has(actor))&&Object.entries(o?.reservations??{}).find(([id,x])=>x.job===job&&id!==actor&&(!working||working.has(id))
    &&o!.items.some(other=>other.id===x.item&&other.kind==='dual-coder'&&other.slot&&adjacent(other.slot,item!.slot!)));
 const pairBonus=buddy?.06:0,noiseBonus=white?.05:0;
 const efficiency=(role==='worker'||role==='planner'?d?.efficiency??0:0)+pairBonus+noiseBonus;
 return {efficiency:Math.round(efficiency*100)/100,energyCost:(d?.energyCost??0)+(afternoon(s)?2:0),station:d?.id??null,
    slot:r?.job===job?item?.slot??null:null,arch,context:d?.id==='dual-coder'?1:0,stress,source:source?.slot??null,
    pairBonus,noiseBonus,pair:buddy?buddy[0]:null,electricity:(d?.id==='dual-coder'?1.1:1)*(1-(studio?gridFor(o!.items).saving:0)),
    reviewBonus:arch&&role==='reviewer'?.1:0};
}
// Keep the public O4-A shape for old replays and tools.
export function stationEffects(s:State,c:Content,actor:string,job:string,role:Member['role']){
 const {station,efficiency,energyCost}=stationDetail(s,c,actor,job,role);
 return {station,efficiency,energyCost};
}
export function workEnergyCost(slot:number,extra=0){return Math.max(0,(slot%4===3?22.5:slot%4===2?18:15)+extra);}
