import {clientArt} from '../living-art.js';
import {softwareArt} from '../generated-art.js';
import {experienceArt} from '../experience-art.js';
import {endingArt,paperclipMascotArt,storyClientArt,worldArt} from '../story-art.js';
import {expansionOutcomeArt,expansionSoftwareArt,expansionVignetteArt,worldTownMapArt} from '../expansion-art.js';
import {artSlotForJobTemplate} from '../experience-adapter.js';
import {resolveUi5OutcomeArt} from './ui5-art-loader.js';

export const TOWN_MAP_PINS:Readonly<Record<'workshop'|'canteen'|'library'|'expedition',{x:number;y:number}>>={
 workshop:{x:0.296875,y:0.6888888888888889},
 canteen:{x:0.4375,y:0.30833333333333335},
 library:{x:0.79765625,y:0.26944444444444443},
 expedition:{x:0.784375,y:0.6611111111111111}
};

/**
 * Legacy fallback toggle for Art-Batch 13 & 14 story/world/expansion art.
 * Supports URL (?story=legacy / ?story=0), document dataset (data-story="legacy"),
 * and localStorage ('oot-story-legacy' === '1').
 */
export function isLegacyStoryFallbackActive():boolean{
 if(typeof window==='undefined')return false;
 try{
  const sp=new URLSearchParams(window.location.search);
  const param=sp.get('story');
  if(param==='0'||param==='legacy'||param==='off')return true;
  if(param==='1'||param==='on')return false;
 }catch{
  // Ignore URL parsing errors in restricted environments.
 }
 if(typeof document!=='undefined'&&document.documentElement.dataset.story==='legacy')return true;
 try{
  return window.localStorage.getItem('oot-story-legacy')==='1';
 }catch{
  return false;
 }
}

export function resolveClientAvatarArt(clientId:string,legacyOverride?:boolean):string{
 const isLegacy=legacyOverride??isLegacyStoryFallbackActive();
 if(isLegacy)return clientArt(clientId);
 return storyClientArt(clientId)??clientArt(clientId);
}

export function resolveEndingArt(endingId:string,legacyOverride?:boolean):string{
 const isLegacy=legacyOverride??isLegacyStoryFallbackActive();
 if(isLegacy)return `./art/${endingId}.webp`;
 return endingArt(endingId)??`./art/${endingId}.webp`;
}

export function resolveWorldArt(worldId:string,legacyOverride?:boolean):string{
 const isLegacy=legacyOverride??isLegacyStoryFallbackActive();
 if(isLegacy)return `./art/${worldId}.webp`;
 return worldArt(worldId)??`./art/${worldId}.webp`;
}

export function resolvePaperclipMascotArt(pose:'idle'|'alert',legacyOverride?:boolean):string|null{
 const isLegacy=legacyOverride??isLegacyStoryFallbackActive();
 if(isLegacy)return null;
 return paperclipMascotArt(pose);
}

export function resolveSoftwareIconArt(softwareId:string,legacyOverride?:boolean):string{
 const isLegacy=legacyOverride??isLegacyStoryFallbackActive();
 if(isLegacy)return softwareArt(softwareId);
 return expansionSoftwareArt(softwareId)??softwareArt(softwareId);
}

export function resolveTownMapBackdropArt(legacyOverride?:boolean):string|null{
 const isLegacy=legacyOverride??isLegacyStoryFallbackActive();
 return isLegacy?null:worldTownMapArt;
}

export const SILICON_METRO_MAP_PINS:Readonly<Record<string,{x:number;y:number;roofColor:string}>>={
 'book-house':{x:0.18,y:0.30,roofColor:'#B45309'},
 'tea-chain':{x:0.34,y:0.58,roofColor:'#15803D'},
 museum:{x:0.20,y:0.74,roofColor:'#6D28D9'},
 commons:{x:0.54,y:0.27,roofColor:'#0F766E'},
 infra:{x:0.77,y:0.25,roofColor:'#0369A1'},
 launch:{x:0.81,y:0.53,roofColor:'#4338CA'},
 boutique:{x:0.52,y:0.70,roofColor:'#9A3412'},
 budget:{x:0.74,y:0.77,roofColor:'#B91C1C'},
 wrapper:{x:0.39,y:0.83,roofColor:'#92400E'}
};

/** Art-Batch 20 is on demand. Legacy mode keeps the built-in district diorama. */
export function resolveSiliconMetroBackdropArt(legacyOverride?:boolean):string|null{
 const isLegacy=legacyOverride??isLegacyStoryFallbackActive();
 return isLegacy?null:'./art/ui4/world-silicon-metro-map.webp';
}

/** Batch 29 UI5 outcome card mapping (template ID or project ID -> UI5 outcome basename & category fallback). */
export const M8_UI5_OUTCOME_MAP:Readonly<Record<string,{ui5Slot:string;fallbackSlot:string}>>={
 'm8-clinic-records':{ui5Slot:'outcome-m8-clinic',fallbackSlot:'outcome-open-dawn'},
 'm8-midnight-elevator':{ui5Slot:'outcome-m8-elevator',fallbackSlot:'outcome-code-ops'},
 'm8-ancient-ocr':{ui5Slot:'outcome-m8-ocr',fallbackSlot:'outcome-bookshop-guide'},
 'm8-festival-subtitles':{ui5Slot:'outcome-m8-festival',fallbackSlot:'outcome-museum-media'},
 'm8-coldchain-drift':{ui5Slot:'outcome-m8-coldchain',fallbackSlot:'outcome-code-ops'},
 'm8-livestream-avalanche':{ui5Slot:'outcome-m8-livestream',fallbackSlot:'outcome-crisis-429'},
 'm8-campus-enrollment':{ui5Slot:'outcome-crisis-429',fallbackSlot:'outcome-crisis-429'},
 'm8-webgl-gallery':{ui5Slot:'outcome-m8-gallery',fallbackSlot:'outcome-release-night'},
 'm8-mirror-deadlock':{ui5Slot:'outcome-code-ops',fallbackSlot:'outcome-code-ops'},
 'm8-morning-digest':{ui5Slot:'outcome-release-night',fallbackSlot:'outcome-release-night'},
 'canal-artisan-atlas':{ui5Slot:'outcome-project-canal',fallbackSlot:'outcome-community-web'},
 'winter-grid':{ui5Slot:'outcome-project-winter-grid',fallbackSlot:'outcome-crisis-429'},
 'open-eval-commons':{ui5Slot:'outcome-project-commons',fallbackSlot:'outcome-open-dawn'}
};

const M8_UI5_SLOT_FALLBACKS:Readonly<Record<string,string>>=Object.fromEntries(
 Object.values(M8_UI5_OUTCOME_MAP)
  .filter(v=>v.ui5Slot!==v.fallbackSlot)
  .map(v=>[v.ui5Slot,v.fallbackSlot])
);

function matchM8OutcomeSpec(template?:string,projectId?:string):{ui5Slot:string;fallbackSlot:string}|null{
 if(projectId&&Object.hasOwn(M8_UI5_OUTCOME_MAP,projectId))return M8_UI5_OUTCOME_MAP[projectId]!;
 if(template&&Object.hasOwn(M8_UI5_OUTCOME_MAP,template))return M8_UI5_OUTCOME_MAP[template]!;
 if(template){
  if(template.startsWith('canal-artisan'))return M8_UI5_OUTCOME_MAP['canal-artisan-atlas']!;
  if(template.startsWith('winter-grid'))return M8_UI5_OUTCOME_MAP['winter-grid']!;
  if(template.startsWith('open-eval'))return M8_UI5_OUTCOME_MAP['open-eval-commons']!;
 }
 return null;
}

/**
 * Resolves frozen Art-Batch 7 experience slots, Art-Batch 14 expansion outcome/vignette slots,
 * or Art-Batch 29 UI5 M8 flagship/handover outcome illustrations (with zero-404 category fallback).
 */
export function resolveExperienceOrExpansionArt(slotId:string,legacyOverride?:boolean):string|null{
 const isLegacy=legacyOverride??isLegacyStoryFallbackActive();
 if(!isLegacy){
  const ui5Hit=resolveUi5OutcomeArt(slotId);
  if(ui5Hit)return ui5Hit;
  const fallbackSlot=M8_UI5_SLOT_FALLBACKS[slotId];
  if(fallbackSlot)return resolveExperienceOrExpansionArt(fallbackSlot,false);
  if(slotId.startsWith('outcome-')){
   const ext=expansionOutcomeArt(slotId.slice('outcome-'.length));
   if(ext)return ext;
  }
  if(slotId.startsWith('vignette-')){
   const ext=expansionVignetteArt(slotId.slice('vignette-'.length));
   if(ext)return ext;
  }
 }
 return experienceArt(slotId);
}

const EXPANSION_OUTCOME_BY_TEMPLATE:Readonly<Record<string,string>>={
 speech:'outcome-pitch-demo',
 pitch:'outcome-pitch-demo',
 bugs:'outcome-code-ops',
 backup:'outcome-code-ops',
 'weekly-script':'outcome-code-ops',
 'release-night':'outcome-release-night',
 'finale-clinic-queue':'outcome-crisis-429',
 'finale-fair-bid':'outcome-crisis-429',
 'finale-museum-voices':'outcome-museum-media',
 'finale-slime-label':'outcome-museum-media',
 'finale-open-manual':'outcome-open-dawn',
 'finale-door-return':'outcome-open-dawn',
 'finale-paperclip-limit':'outcome-open-dawn',
 'finale-archive-audit':'outcome-open-dawn'
};

/**
 * Extends artSlotForJobTemplate with Art-Batch 14 & Art-Batch 29 UI5 commission/project outcome cards
 * while keeping frozen Art-Batch 7 mappings intact and gracefully falling back when UI5 packs are uncached.
 */
export function resolveCommissionOutcomeSlot(
 template:string|undefined,
 legacyOverride?:boolean,
 projectId?:string
):string{
 const isLegacy=legacyOverride??isLegacyStoryFallbackActive();
 if(!isLegacy){
  const m8Spec=matchM8OutcomeSpec(template,projectId);
  if(m8Spec){
   return resolveUi5OutcomeArt(m8Spec.ui5Slot)?m8Spec.ui5Slot:m8Spec.fallbackSlot;
  }
  if(template){
   const directUi5=`outcome-${template}`;
   if(resolveUi5OutcomeArt(directUi5))return directUi5;
  }
 }
 const base=artSlotForJobTemplate(template);
 if(isLegacy||!template||base!=='outcome-workshop-display')return base;
 if(Object.hasOwn(EXPANSION_OUTCOME_BY_TEMPLATE,template))return EXPANSION_OUTCOME_BY_TEMPLATE[template]!;
 const lower=template.toLowerCase();
 if(/429|queue|crisis|rate|sla|incident|limit|offline|grid/.test(lower))return 'outcome-crisis-429';
 if(/release|deploy|launch|dashboard|monitor|benchmark|gallery/.test(lower))return 'outcome-release-night';
 if(/museum|video|audio|voice|poster|exhibit|media|film|music|promo|festival|subtitle/.test(lower))return 'outcome-museum-media';
 if(/pitch|deck|proposal|speech|report|plan|slides|press/.test(lower))return 'outcome-pitch-demo';
 if(/open|manual|archive|dawn|agi|paperclip|return|policy|research|clinic|commons/.test(lower))return 'outcome-open-dawn';
 if(/bug|code|script|backup|api|test|cli|tool|plugin|bot|sql|refactor|ops|elevator|coldchain|mirror/.test(lower))return 'outcome-code-ops';
 return base;
}
