import {useLayoutEffect,useRef,useState} from 'preact/hooks';
import {rigId} from './art/appearance.js';
import type {GameView,CityPublicView} from 'oot-platform';
import {resolveAvatarArt,resolveExpressionAvatarArt} from './art/portrait-resolver.js';
import messages from '../../../content/campaign/city-i18n-v4.json';
import {names} from './presentation.js';
import {Icon} from './icons.js';
import {formatCalendarRange,formatCalendarSlot} from './tooltip-copy.js';

const phrase=(key:string,en:boolean)=>messages[key as keyof typeof messages]?.[en?'en':'zh']??'';
const who=(id:string)=>names[id]??id;
export type LeadChoice='inspect'|'keep'|'rest';
export interface LeadProps {
    lead:NonNullable<CityPublicView['lead']>;
    locked:boolean;
    respond:(choice:LeadChoice,origin:HTMLButtonElement)=>boolean|void|Promise<boolean|void>;
}
export function LeadMessage({view,note,english}:{view:GameView;note:LeadProps|undefined;english:boolean}){
    // Keep the slot mounted when its action removes the last button.
    const pending=useRef<LeadChoice|null>(null),inspect=useRef<HTMLButtonElement>(null),receipt=useRef<HTMLParagraphElement>(null);
    const lastLeadId=useRef<string|null>(null);
    const [skipped,setSkipped]=useState(false);
    useLayoutEffect(()=>{
        const currentId=note?.lead.leadId??null;
        if(currentId&&lastLeadId.current&&currentId!==lastLeadId.current)pending.current=null;
        lastLeadId.current=currentId;
        if(note&&skipped)setSkipped(false);
        if(!note&&pending.current==='rest'&&!skipped){setSkipped(true);return}
        const target=pending.current==='keep'&&note?.lead.kept&&!note.locked?inspect.current:
            pending.current==='rest'?receipt.current:null;
        if(!target)return;
        pending.current=null;
        if(document.activeElement===document.body||document.activeElement===target.closest('dialog'))target.focus();
    },[note,skipped]);
    if(!note)return skipped?<p class="metro-letter" data-lead-skipped ref={receipt} role="status" tabIndex={-1}>
        {english?'Lead skipped. Nobody was sent out.':'已略过线索，没有安排外派。'}
    </p>:null;
    const {lead,locked,respond}=note;
    const tr=(cn:string,en:string)=>english?en:cn;
    const text=phrase('window-'+lead.actorVersion,english);
    return <aside class="metro-letter" data-message={lead.leadId} data-kept={lead.kept}>
        <div class="metro-letter-body">
            <CrewPortrait view={view} id={lead.actorId} mood="happy"/>
            <div><b>{who(lead.actorId)} · {phrase('window-title',english)}</b>
                {!lead.kept&&<p>{text}</p>}
                <small>{lead.kept?tr('已保留','Saved for later'):tr('了解项目不会派人','Viewing does not assign anyone')}
                    {' · '}{tr('截标 · ','Closes · ')}{formatCalendarSlot(lead.expiresAt,english)}</small>
            </div>
        </div>
        <div class="metro-letter-actions">
            {(['inspect','keep','rest'] as const).map(k=>k==='inspect'||!lead.kept?
                <button type="button" class={k==='inspect'?'primary':''} key={k} data-lead-answer={k}
                    ref={k==='inspect'?inspect:null} disabled={locked}
                    onClick={e=>{pending.current=k;void Promise.resolve(respond(k,e.currentTarget)).then(ok=>{if(ok===false&&pending.current===k)pending.current=null;},()=>{if(pending.current===k)pending.current=null;});}}>{phrase(k,english)}</button>:null)}
        </div>
    </aside>;
}

const money=(cents:number)=>'¥'+(cents/100).toFixed(2);
type DigestProps={view:GameView;city:CityPublicView;english:boolean;title:(id:string)=>string;open:(id:string,origin:HTMLButtonElement)=>void};
export function CityDigest({view,city,english,title,open}:DigestProps){
    const w=city.lastWeek,assets=city.assets??[],tr=(zh:string,en:string)=>english?en:zh;
    if(!w&&!assets.length)return null;
    const h=w?.highlight,story=w?.story;
    const project=h&&city.tenders.find(t=>t.tenderId===h.tenderId);
    return <details class="metro-report" data-week-report>
        <summary><Icon name="book"/><span>{tr('工作室周报','Studio report')}</span>
            {w&&<small>{formatCalendarRange(w.start,w.end-1,english,city.slot)}</small>}
            {!!assets.length&&<b>{tr('模板','Kits')} · {assets.length}</b>}
        </summary>
        {w&&<>
            {h&&project&&<button class="metro-row" data-highlight={project.tenderId} onClick={e=>open(project.tenderId,e.currentTarget)}>
                <span>{title(project.templateId)}</span><b>{title(h.kind==='lost'?'not-selected':h.kind==='selection'?'selected':h.kind)} ›</b>
            </button>}
            <div class="metro-cash" data-week-cash>
                <span>{tr('普通委托','Regular jobs')}<b>{money(w.ordinaryCents)}</b>{w.ordinaryPhases}{tr(' 期交付',w.ordinaryPhases===1?' phase delivered':' phases delivered')}</span>
                <span>{tr('城市合同','City contracts')}<b>{money(w.cityCents)}</b>{w.cityPhases}{tr(' 期交付',w.cityPhases===1?' phase delivered':' phases delivered')}</span>
            </div>
            <small>{tr('合同现金流含预付、结款和违约扣款，未扣经营费用。','Cash flow includes advances, settlements and breaches, before operating costs.')}</small>
            <p>{tr('城市客户 ','City clients ')}{w.clients} · {tr('准时履约 ','On time ')}{w.onTime} · {tr('休息 ','Rest ')}{w.restSlots} · {tr('加班 ','Overtime ')}{w.overtimeSlots}{tr(' 人次',w.overtimeSlots===1?' shift':' shifts')}</p>
            {!!w.contributors.length&&<small>{tr('本周参与 · ','Contributors · ')}{w.contributors.map(who).join(' · ')}</small>}
            {story&&<div class="metro-letter-body" data-week-story={story.key}>
                <CrewPortrait view={view} id={story.actorId} mood="happy"/>
                <div><b>{who(story.actorId)} · {formatCalendarSlot(story.slot,english,city.slot,{compact:true})}</b><p>{phrase(story.key,english)}</p></div>
            </div>}
            {!!w.directions.length&&<div class="metro-tags" aria-label={tr('本周经营方向','This week’s focus')}>
                {w.directions.map(key=><span key={key} data-direction={key}>{title('path-'+key)}</span>)}
            </div>}
        </>}
        {assets.map(a=><div key={a.id} class="metro-kit" data-kit={a.id}>
            <b>{title(a.id)} · {tr('余 ','Left ')}{a.remaining}</b>
            {a.sources.map(id=><button key={id} data-kit-source={id} onClick={e=>open(id,e.currentTarget)}>
                {title(city.tenders.find(t=>t.tenderId===id)?.templateId??'')} · {tr('来源','Source')} ›</button>)}
        </div>)}
    </details>;
}

export function crewPortraitChain(id:string,mood:'focused'|'flustered'|'happy'='focused'):string[]{
    const expr=resolveExpressionAvatarArt(id,mood);
    const base=resolveAvatarArt(id);
    return expr===base?[base]:[expr,base];
}

export function CrewPortrait({view,id:actor,mood='focused'}:{view:GameView;id:string;mood?:'focused'|'flustered'|'happy'}){
    const id=rigId(view,actor);
    const chain=crewPortraitChain(id,mood);
    return <PortraitSources key={id+':'+mood+':'+chain.join('|')} chain={chain}/>;
}
function PortraitSources({chain}:{chain:string[]}){
    const [index,setIndex]=useState(0);
    const src=chain[index];
    if(!src)return null;
    return <img key={src} class="metro-face" alt="" src={src} decoding="async" onError={()=>setIndex(index+1)}/>;
}
