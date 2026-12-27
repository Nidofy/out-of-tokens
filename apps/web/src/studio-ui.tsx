import type {GameView} from 'oot-platform';
import {useEffect,useRef} from 'preact/hooks';
import type {ComponentChildren} from 'preact';
import {Icon} from './icons.js';
import {resolveAvatarArt} from './art/portrait-resolver.js';
export const chapterPlaces=[['开源车库','The open-source garage'],['共享孵化器','The incubator'],['城市事务所','The city studio'],['创意园区','The campus'],['AGI 实验室','The AGI lab']] as const;
export const sceneArt=(scene:string,chapter:number,night=false)=>`./art/${scene==='workshop'?['garage','scenes/incubator','scenes/office','scenes/campus','scenes/lab'][Math.min(4,chapter)]:scene}${night?'-night':''}.webp`;
export const actorIds=['bluewhale','qwen','llama','mistral','gpt','claude','kimi','gemini','grok','glm','minimax','seedance'];
export function castIds(view:GameView){
 if(!view.campaign?.duty)return actorIds;
 const all=[...new Set(view.catalog!.versions.map(v=>v.character))];
 return [...actorIds.filter(id=>all.includes(id)),...all.filter(id=>!actorIds.includes(id))];
}
export function Portrait({id,variant='list'}:{id:string;variant?:'map'|'list'|'candidate'|'profile'}){return <img loading={variant==='profile'?'eager':'lazy'} decoding="async" class="portrait" data-variant={variant} src={resolveAvatarArt(id)} alt=""/>;}
const scrolls:Record<string,number>={};
export function Drawer({english,title,route,close,children}:{english:boolean;title:string;route:string;close:()=>void;children:ComponentChildren}){
 const ref=useRef<HTMLDivElement>(null),button=useRef<HTMLButtonElement>(null);
 useEffect(()=>{const previous=document.activeElement as HTMLElement|null;button.current?.focus({preventScroll:true});return()=>{if(previous?.isConnected)previous.focus({preventScroll:true});};},[]);
 useEffect(()=>{if(ref.current)ref.current.scrollTop=scrolls[route]??0;},[route]);
 return <section class="studio-drawer" aria-label={title} onKeyDown={e=>{if(e.key==='Escape'){e.stopPropagation();close();}}}><header class="drawer-head"><button ref={button} onClick={close} aria-label={english?'Back to scene':'返回场景'}><Icon name="back"/></button><h2>{title}</h2><button onClick={close} aria-label={english?'Close panel':'关闭面板'}><Icon name="close"/></button></header><div class="drawer-content" ref={ref} onScroll={e=>{scrolls[route]=e.currentTarget.scrollTop;}}>{children}</div></section>;
}
