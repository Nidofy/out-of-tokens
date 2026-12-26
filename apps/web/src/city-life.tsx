import {useState} from 'preact/hooks';
import type {CityPublicView} from 'oot-platform';
import {resolveAvatarArt,resolveExpressionAvatarArt} from './art/portrait-resolver.js';
import messages from '../../../content/campaign/city-i18n-v4.json';
import {names} from './presentation.js';
import {Icon} from './icons.js';

const phrase=(key:string,en:boolean)=>messages[key as keyof typeof messages]?.[en?'en':'zh']??'';
const who=(id:string)=>names[id]??id;
export type LeadChoice='inspect'|'keep'|'rest';
export interface LeadProps {
    lead:NonNullable<CityPublicView['lead']>;
    english:boolean;locked:boolean;
    respond:(choice:LeadChoice)=>void;
}
export function LeadMessage({lead,english,locked,respond}:LeadProps){
    const tr=(cn:string,en:string)=>english?en:cn;
    const text=phrase('window-'+lead.actorVersion,english);
    return <aside class="metro-letter" data-message={lead.leadId} data-kept={lead.kept}>
        <div class="metro-letter-body">
            <CrewPortrait id={lead.actorId} mood="happy"/>
            <div><b>{who(lead.actorId)} · {phrase('window-title',english)}</b>
                {!lead.kept&&<p>{text}</p>}
                <small>{lead.kept?tr('已保留','Saved for later'):tr('了解项目不会派人','Viewing does not assign anyone')}
                    {' · '}{tr('投标截止槽 ','Bidding closes at slot ')}{lead.expiresAt}</small>
            </div>
        </div>
        <div class="metro-letter-actions">
            {(['inspect','keep','rest'] as const).map(k=>k==='inspect'||!lead.kept?
                <button type="button" class={k==='inspect'?'primary':''} key={k} data-lead-answer={k}
                    disabled={locked} onClick={()=>respond(k)}>{phrase(k,english)}</button>:null)}
        </div>
    </aside>;
}

const money=(cents:number)=>'¥'+(cents/100).toFixed(2);
type DigestProps={city:CityPublicView;english:boolean;title:(id:string)=>string;open:(id:string)=>void};
export function CityDigest({city,english,title,open}:DigestProps){
    const w=city.lastWeek,assets=city.assets??[],tr=(zh:string,en:string)=>english?en:zh;
    if(!w&&!assets.length)return null;
    const h=w?.highlight,story=w?.story;
    const project=h&&city.tenders.find(t=>t.tenderId===h.tenderId);
    return <details class="metro-report" data-week-report>
        <summary><Icon name="book"/><span>{tr('工作室周报','Studio report')}</span>
            {w&&<small>{tr('槽 ','Slots ')}{w.start}–{w.end-1}</small>}
            {!!assets.length&&<b>{tr('模板','Kits')} · {assets.length}</b>}
        </summary>
        {w&&<>
            {h&&project&&<button class="metro-row" data-highlight={project.tenderId} onClick={()=>open(project.tenderId)}>
                <span>{title(project.templateId)}</span><b>{title(h.kind==='lost'?'not-selected':h.kind==='selection'?'selected':h.kind)} ›</b>
            </button>}
            <div class="metro-cash" data-week-cash>
                <span>{tr('普通委托','Regular jobs')}<b>{money(w.ordinaryCents)}</b>{w.ordinaryPhases}{tr(' 期交付',' phases delivered')}</span>
                <span>{tr('城市合同','City contracts')}<b>{money(w.cityCents)}</b>{w.cityPhases}{tr(' 期交付',' phases delivered')}</span>
            </div>
            <small>{tr('合同现金流含预付、结款和违约扣款，未扣经营费用。','Cash flow includes advances, settlements and breaches, before operating costs.')}</small>
            <p>{tr('城市客户 ','City clients ')}{w.clients} · {tr('准时履约 ','On time ')}{w.onTime} · {tr('休息 ','Rest ')}{w.restSlots} · {tr('加班 ','Overtime ')}{w.overtimeSlots}{tr(' 人槽',' person-slots')}</p>
            {!!w.contributors.length&&<small>{tr('本周参与 · ','Contributors · ')}{w.contributors.map(who).join(' · ')}</small>}
            {story&&<div class="metro-letter-body" data-week-story={story.key}>
                <CrewPortrait id={story.actorId} mood="happy"/>
                <div><b>{who(story.actorId)} · {tr('槽 ','Slot ')}{story.slot}</b><p>{phrase(story.key,english)}</p></div>
            </div>}
            {!!w.directions.length&&<div class="metro-tags" aria-label={tr('本周经营方向','This week’s focus')}>
                {w.directions.map(key=><span key={key} data-direction={key}>{title('path-'+key)}</span>)}
            </div>}
        </>}
        {assets.map(a=><div key={a.id} class="metro-kit" data-kit={a.id}>
            <b>{title(a.id)} · {tr('余 ','Left ')}{a.remaining}</b>
            {a.sources.map(id=><button key={id} data-kit-source={id} onClick={()=>open(id)}>
                {title(city.tenders.find(t=>t.tenderId===id)?.templateId??'')} · {tr('来源','Source')} ›</button>)}
        </div>)}
    </details>;
}

export function crewPortraitChain(id:string,mood:'focused'|'flustered'|'happy'='focused'):string[]{
    const expr=resolveExpressionAvatarArt(id,mood);
    const base=resolveAvatarArt(id);
    return expr===base?[base]:[expr,base];
}

export function CrewPortrait({id,mood='focused'}:{id:string;mood?:'focused'|'flustered'|'happy'}){
    const chain=crewPortraitChain(id,mood);
    return <PortraitSources key={id+':'+mood+':'+chain.join('|')} chain={chain}/>;
}
function PortraitSources({chain}:{chain:string[]}){
    const [index,setIndex]=useState(0);
    const src=chain[index];
    if(!src)return null;
    return <img key={src} class="metro-face" alt="" src={src} decoding="async" onError={()=>setIndex(index+1)}/>;
}
