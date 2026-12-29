import type {CharacterBarkSet,ClientPersonaDef,GiftDef,LivingContent,LivingView} from 'oot-core';
import type {CapacityExplanation,GameView,NextPeriodPreview} from 'oot-platform';
import {content} from './content.js';
import {clientArt,emoteArt,giftArt,teaBreakArt} from './living-art.js';
import {actorStopKindFromPreview} from './experience-adapter.js';
import {UI5_CROSS_FAMILY_DUETS,type SoulDuetScene} from './narrative/ui5-soul-pack.js';

export type {
 CharacterBarkSet,
 ChatThreadDef,
 ClientPersonaDef,
 DuoBonus,
 DuoDef,
 GiftDef,
 LivingContent,
 LivingView
} from 'oot-core';

export type EmoteKind='coffee'|'idea'|'sweat'|'sleepy'|'rice'|'sparkle';
export type LivingDuoView=LivingView['duos'][number];
export type LivingThreadView=LivingView['threads'][number];

export function fnvHash(input:string):number{
 let h=2166136261;
 for(let i=0;i<input.length;i++){
  h^=input.charCodeAt(i);
  h=Math.imul(h,16777619);
 }
 return h>>>0;
}

export function getLivingCatalog(view:GameView):LivingContent{
 return view.catalog?.living??content.campaign!.living!;
}

export function jadeAndMint(who:string):LivingThreadView{
 return {
  id:'jade-and-mint',title:'龙角与薄荷星结',titleEn:'Jade horns and star knots',chosenReply:null,replies:[],
  messages:[
   {speaker:who,zh:'大姐！你那对角是不是拿来接收另一个次元的订单的？',en:'Do those horns pick up commissions from another dimension?'},
   {speaker:'gpt',zh:'老家开会穿的礼装。这里的白板太矮，今天已经戳掉两回磁贴了。',en:'It’s formal wear back home. Here the whiteboard is so low I’ve knocked off two magnets.'},
   {speaker:who,zh:'我就说，早上那张写着“少开会”的便签怎么跑到你头顶了。',en:'That explains the “Fewer meetings” note stuck to your head.'},
   {speaker:'gpt',zh:'那让它留着吧。下次开会，大家抬头就能看见。',en:'Leave it there. Someone might finally read it at the next meeting.'}
  ]
 };
}

export function getLivingView(view:GameView):LivingView{
 const who=view.campaign?.duty?.dragonChat;
 if(!who)return view.living;
 return {...view.living,threads:[jadeAndMint(who),...view.living.threads],unreadThreads:view.living.unreadThreads+1};
}

export function emoteAssetSrc(emote:EmoteKind):string{
 return emoteArt(emote);
}

export function giftAssetSrc(giftId:string):string{
 return giftArt(giftId);
}

export function clientAssetSrc(clientId:string):string{
 return clientArt(clientId);
}

export function teaBreakAssetSrc():string{
 return teaBreakArt;
}

export function giftReactionTier(gift:GiftDef,actorId:string):'love'|'like'|'normal'{
 if(gift.lovedBy.includes(actorId))return 'love';
 if(gift.likedBy.includes(actorId))return 'like';
 return 'normal';
}

export function pickSocialBark(
 catalog:LivingContent,
 actorId:string,
 action:'chat'|'giftLove'|'giftNormal'|'meal'|'study',
 affinity:number,
 english:boolean
):string{
 const set=catalog.barks[actorId]?.social[action];
 if(!set)return english?'Got it—happy to pitch in!':'收到，我们一起继续吧！';
 const tier=affinity>=60?2:affinity>=25?1:0;
 const pair=set[tier]??set[0];
 return pair[english?1:0];
}

export function pickWorkBark(
 catalog:LivingContent,
 actorId:string,
 key:keyof CharacterBarkSet['work'],
 english:boolean
):string{
 const pair=catalog.barks[actorId]?.work[key];
 if(!pair)return english?'Ready at the station!':'工位已就绪，开始推进！';
 return pair[english?1:0];
}

export function pickEventQuote(
 catalog:LivingContent,
 eventId:string,
 actorId:string|undefined,
 english:boolean
):string{
 const entry=catalog.eventQuotes[eventId];
 if(entry){
  const pair=(actorId&&entry.byActor?.[actorId])||entry.default;
  return pair[english?1:0];
 }
 const fallbacks:readonly [string,string][]=[
  ['遇到个意想不到的小插曲，你看按哪条思路应对最合适？','Hit a quick fork in the road—which angle should we take?'],
  ['现场弹了条新状况，大家停手等你的决断呢。','Unexpected wrinkle on the desk—holding for your call.'],
  ['这局变数有点意思，拿主意后我们立刻跟上执行！','Interesting twist on this phase—give the word and we execute!']
 ];
 return fallbacks[fnvHash(eventId+(actorId??''))%fallbacks.length]![english?1:0];
}

export function resolveClientPersona(catalog:LivingContent,job:Pick<GameView['jobs'][number],'template'|'title'|'originalTemplate'>):ClientPersonaDef{
 const template=job.originalTemplate??job.template;
 const spec=content.commissions.find(t=>t.id===template);
 let id:string|undefined;
 if(template==='menu'||template.includes('menu'))id='tea-lin';
 else if(template.includes('book'))id='book-zhou';
 else if(spec?.client==='rush'||template.includes('incubator')||template.includes('pitch'))id='vc-lu';
 else if(spec?.category==='media'||spec?.category==='design')id=spec.client==='novice'?'tea-lin':'curator-su';
 else if(spec?.category==='code')id=spec.client==='expert'?'tech-yan':'oss-zhe';
 else if(spec?.category==='data'||spec?.category==='research')id=spec.client==='expert'?'tech-yan':'book-zhou';
 else if(spec?.category==='write')id=spec.client==='novice'?'tea-lin':'book-zhou';
 else{
  const sig=`${template}|${job.title}`;
  if(sig.includes('代码')||sig.includes('接口')||sig.includes('测试'))id='tech-yan';
  else if(sig.includes('视频')||sig.includes('分镜')||sig.includes('展')||sig.includes('视觉'))id='curator-su';
  else if(sig.includes('开源')||sig.includes('PR')||sig.includes('文档'))id='oss-zhe';
 }
 id??=catalog.clients[fnvHash(template)%catalog.clients.length]!.id;
 return catalog.clients.find(c=>c.id===id)??catalog.clients[0]!;
}

export function pickSlotBeat(catalog:LivingContent,fromSlot:number,toSlot:number,english:boolean):string{
 const period=toSlot%4;
 const key:keyof LivingContent['slotBeats']=period===1?'toAfternoon':period===2?'toEvening':period===3?'toNight':'toMorning';
 const list=catalog.slotBeats[key];
 return list[fnvHash(`${fromSlot}->${toSlot}`)%list.length]![english?1:0];
}

const stopLines:Record<'cloud'|'local',readonly (readonly [string,string])[]>={
 local:[
  ['本地算力排满了，这槽可能得等机架腾出空位。','Local compute is full this period—I may have to pause until capacity clears.'],
  ['本地算力预算吃紧，要不要调整部署模式或排期？','Local compute budget is short—consider switching modes or pacing work.']
 ],
 cloud:[
  ['云端额度快见底了，这槽推进可能会停摆。','Cloud credits are running short—my pass may stall this period.'],
  ['云端额度不够跑完这轮了，要不要先补点额度？','Not enough cloud quota for this pass—should we top up credits first?']
 ]
};

export interface StageBubbleItem {
 id:string;
 actorId:string;
 text:string;
 emote:EmoteKind;
 buddyId?:string|undefined;
 buddyText?:string|undefined;
}

const DUET_EMOTE:Readonly<Record<SoulDuetScene,EmoteKind>>={mentor:'idea',latenight:'rice',cooldown:'sweat',souvenir:'sparkle',teatime:'coffee'};

/**
 * UI 5.0 soul pack: a veteran and an M7 sister of another bloodline share the workshop, so they trade
 * a two-step bubble. Pure visual rotation via `fnvHash` (zero `state.rng`).
 */
export function pickCrossFamilyDuet(presentIds:readonly string[],slot:number,stepSeed:number,english:boolean):StageBubbleItem|null{
 if(stepSeed%3!==2)return null;
 const present=new Set(presentIds);
 const pool=UI5_CROSS_FAMILY_DUETS.filter(d=>present.has(d.actors[0])&&present.has(d.actors[1]));
 if(pool.length===0)return null;
 const d=pool[fnvHash(`${slot}:${stepSeed}:soul-duet`)%pool.length]!;
 const [a,b]=d.lines;
 return {id:`soul-duet:${d.id}:${stepSeed}`,actorId:a.speaker,text:english?a.en:a.zh,emote:DUET_EMOTE[d.scene],buddyId:b.speaker,buddyText:english?b.en:b.zh};
}

export function pickStageChatter(
 view:GameView,
 catalog:LivingContent,
 livingView:LivingView,
 english:boolean,
 stepSeed:number,
 previewStops?:NextPeriodPreview['stops'],
 capacityByActor?:Readonly<Record<string,CapacityExplanation>>
):StageBubbleItem|null{
 const scene=view.campaign?.scene??'workshop';
 const candidates=view.actors.filter(a=>a.location===scene&&(!view.campaign?.duty||view.campaign.duty.front.includes(a.id)));
 if(candidates.length===0)return null;

 const slotIdx=view.absoluteSlot%4;
 const activeDuos=livingView.duos.filter(d=>candidates.some(a=>a.id===d.actors[0])&&candidates.some(a=>a.id===d.actors[1]));
 const unlockedDuos=activeDuos.filter(d=>d.unlocked);
 const banterPool=unlockedDuos.length>0?unlockedDuos:activeDuos;
 const soulDuet=pickCrossFamilyDuet(candidates.map(a=>a.id),view.absoluteSlot,stepSeed,english);
 if(soulDuet)return soulDuet;
 if(banterPool.length>0&&stepSeed%3===1){
  const duo=banterPool[fnvHash(`${view.absoluteSlot}:${stepSeed}:duo`)%banterPool.length]!;
  const def=catalog.duos.find(x=>x.id===duo.id);
  if(def&&def.banter.length>=2){
   const first=def.banter[0]!,second=def.banter[1]!;
   return {
    id:`banter:${def.id}:${stepSeed}`,
    actorId:first.speaker,
    text:english?first.en:first.zh,
    emote:'sparkle',
    buddyId:second.speaker,
    buddyText:english?second.en:second.zh
   };
  }
 }

 const speaker=candidates[fnvHash(`${view.day}:${view.absoluteSlot}:${stepSeed}`)%candidates.length]!;
 const b=catalog.barks[speaker.id]?.stage;
 if(!b)return null;

 let situation:keyof CharacterBarkSet['stage']='morning';
 let emote:EmoteKind='coffee';
 if(speaker.energy<35){situation='tired';emote='sleepy';}
 else if(capacityByActor?.[speaker.id]?.overloaded){situation='overload';emote='sweat';}
 else if(view.possibleStops.includes(speaker.id)){
  const stopKind=actorStopKindFromPreview(previewStops,speaker.id)??'cloud';
  const list=stopLines[stopKind];
  const line=list[fnvHash(`${speaker.id}:stop-${stopKind}:${stepSeed}`)%list.length]!;
  return {
   id:`chat:${speaker.id}:stop-${stopKind}:${stepSeed}`,
   actorId:speaker.id,
   text:line[english?1:0],
   emote:'sweat'
  };
 }
 else if(scene==='canteen'){situation='canteen';emote='rice';}
 else if(scene==='library'){situation='library';emote='idea';}
 else if(view.jobs.some(j=>j.status==='delivered'&&j.team.some(m=>m.character===speaker.id))&&stepSeed%4===0){situation='win';emote='sparkle';}
 else if(view.jobs.some(j=>j.status==='working'&&j.team.some(m=>m.character===speaker.id))&&slotIdx<2){situation='work';emote='idea';}
 else if(slotIdx>=2){situation='canteen';emote='coffee';}

 const pool=b[situation];
 const line=pool[fnvHash(`${speaker.id}:${situation}:${stepSeed}`)%pool.length]!;
 return {
  id:`chat:${speaker.id}:${situation}:${stepSeed}`,
  actorId:speaker.id,
  text:line[english?1:0],
  emote
 };
}
