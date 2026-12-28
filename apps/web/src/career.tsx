import {useState} from 'preact/hooks';
import type {CareerCommand} from 'oot-core';
import type {GameView} from 'oot-platform';
import {names} from './presentation.js';
import {rigId} from './art/appearance.js';
import {resolveAvatarArt} from './art/portrait-resolver.js';
import {jadeAndMint} from './living-adapter.js';
import {Icon} from './icons.js';
import {formatSlotDuration} from './tooltip-copy.js';
import './career.css';

const aliases:Record<string,string>={gpt:'Astra',claude:'Sonnet',gemini:'Carbon',mistral:'Mistral-Flash'};
export const callSign=(id:string)=>aliases[id]??names[id]??id;
const resultNames:Record<string,[string,string]>={
    independent:['独立上市','Independent'],acquired:['被大厂收购','Acquired'],
    'open-source':['开源一切','Open everything'],'warm-shop':['温暖的小店','A warm little shop'],
    paperclip:['回形针','Paperclip'],bankrupt:['破产清算','Bankruptcy']
};
const who=(view:GameView,ids:string[])=>ids.filter(id=>view.actors.some(a=>a.id===id)).length;
type Basics={view:GameView;english:boolean};
export function endingHint(view:GameView,id:string,english:boolean,fallback:string){
    const p=view.campaign,local=view.career?.local;
    if(!p?.runRosterIds||!local)return fallback;
    const group=id==='warm-shop'?p.runRosterIds:id==='open-source'?local:null;
    if(!group)return fallback;
    if(p.inheritedEndings?.includes(id))return english?'Eligibility retained from your previous studio.':'已保留旧档结局资格。';
    const threshold=id==='warm-shop'?65:85;
    const count=who(view,group)+' / '+group.length;
    const bonded=group.filter(w=>(p.relations[w]?.affinity??0)>=threshold).length;
    return english?(id==='warm-shop'?'Full roster ':'Local roster ')+count+' · Affinity ≥ '+threshold+' ('+bonded+'/'+group.length+')':
        (id==='warm-shop'?'招齐本局名册 ':'招齐本局开源伙伴 ')+count+' · 好感 ≥ '+threshold+'（'+bonded+'/'+group.length+'）';
}

export function CareerBook({view,english,open}:{open?:((id:string)=>void)|undefined}&Basics){
    const v=view.career,p=view.campaign,b=p?.career;
    if(!v||!b||!p?.runRosterIds)return null;
    const tr=(zh:string,en:string)=>english?en:zh;
    const title=(id:string)=>{const d=v.origins.find(o=>o.id===id)!;return tr(d.name,d.nameEn);};
    const current=v.origins.find(o=>o.id===b.origin)!;
    const ids=p.finale?.endless?[...new Set(view.catalog!.versions.map(x=>x.character))]:p.runRosterIds;
    const invited=(p.invitations??[]).filter(id=>!ids.includes(id));
    const old=b.gallery;
    return <section class="ui2-card career-book">
        <div class="career-mast"><span>{tr('第 '+v.run+' 周目','Run '+v.run)} · {b.iron?tr('铁人 · 禁贷','Ironman · No loans'):tr('常规','Standard')}</span>
            <strong>{title(b.origin)}</strong></div>
        <p>{tr(current.hook,current.hookEn)}</p>
        <details class="career-roster">
            <summary><b>{tr('伙伴名册','Invitations')} · {tr('已入驻','Joined')} {who(view,ids)} / {ids.length}</b>
                <small>{tr('本局开源','Local goal')} {who(view,v.local)} / {v.local.length}</small></summary>
            <p>{p.finale?.endless?tr('无尽已开放全员招募。招齐 26 位点亮星空合照。','All invitations are open. Recruit all 26 for the reunion portrait.'):
                tr('本局可邀 '+ids.length+' 位。第 3 章起常驻可邀，免声望要求。休息室伙伴也计入结局。',
                'Invite '+ids.length+' teammates. From chapter 3 there is no reputation gate. Lounge members count for endings.')}</p>
            {!p.finale?.endless&&<>
                {['warm-shop','open-source'].map(id=><small key={id}>{resultNames[id]![english?1:0]} · {endingHint(view,id,english,'')}</small>)}
                {!!invited.length&&<p>{tr('额外邀请，不计入结局人数','Bonus invites outside ending goals')} · {invited.map(callSign).join(' / ')}</p>}
            </>}
            <div class="career-people">
                {[...ids,...invited].map(id=>{
                    const member=p.relations[id],hire=view.catalog!.recruits.find(r=>r.character===id);
                    const local=v.allLocal.includes(id);
                    const clue=member?tr('好感 ','Affinity ')+member.affinity:
                        (hire?tr('第 '+hire.minChapter+' 章起','Ch. '+hire.minChapter+'+')+' · ¥'+hire.cost:'');
                    return <button key={id} data-roster-id={id} data-met={!!member} onClick={()=>open?.(id)} disabled={!open}>
                        {member?<img loading="lazy" src={resolveAvatarArt(rigId(view,id))} alt=""/>:<Icon name="people"/>}
                        <span><b>{callSign(id)}</b><small>{clue} {local&&tr('· 本地','· Local')}</small></span>
                    </button>;
                })}
            </div>
        </details>
        {!!b.chronicle.length&&<details class="career-log">
            <summary>{tr('创始人编年史','Founder chronicle')} · {b.chronicle.length}</summary>
            {[...b.chronicle].reverse().map(x=><div key={x.runId} class="career-entry">
                <b>{title(x.origin)} {x.iron&&x.outcome!=='bankrupt'&&<em>{tr('铁人金匾','Ironman gold')}</em>}</b>
                <span>{resultNames[x.outcome]![english?1:0]} · +{x.award} XP</span>
                <small>#{x.runId} · {tr('最高声望','Peak reputation')} {x.peak} · {formatSlotDuration(x.slot,english)}</small>
            </div>)}
            <b>{tr('历届陈列馆','Permanent collection')}</b>
            <p>{tr('曾入驻','Alumni')} {old.cast.length} · {tr('故事','Stories')} {old.stories.length} · {tr('已研版本','Versions')} {old.versions.length} · {tr('远征纪念物','Souvenirs')} {old.souvenirs.length} · {tr('项目','Projects')} {old.projects.length}</p>
            {old.jadeSpeakers?.map(who=>{
                const story=jadeAndMint(who);
                return <details key={who} class="career-memory" data-memory={story.id}>
                    <summary>{english?story.titleEn:story.title} · {callSign(who)}</summary>
                    {story.messages.map((m,i)=><p key={i}><b>{callSign(m.speaker)}</b> {english?m.en:m.zh}</p>)}
                </details>;
            })}
            {old.stamp&&<p>{tr('盖歪的借书日期章','A crooked date stamp')}</p>}
            {Object.entries(old.plugins).map(([id,n])=><p key={id}>★ {n} · {id}</p>)}
            <small>{old.cast.map(callSign).join(' · ')}</small>
        </details>}
        {v.reunion&&<Reunion english={english}/>}
    </section>;
}

export function Reunion({english}:{english:boolean}){
    return <figure class="career-reunion">
        <img loading="lazy" src="./art/m7-expansion/cg/cg-endless-26-reunion.webp" alt=""/>
        <figcaption>{english?'Twenty-six under one sky':'全员星空大团圆合照'} · 26 / 26</figcaption>
    </figure>;
}

export function Graduate({view,english,locked,send}:Basics&{locked:boolean;send:(cmd:CareerCommand)=>unknown}){
    const v=view.career;
    const [choice,select]=useState(view.campaign?.career?.origin??'garage');
    const [iron,toggle]=useState(false);
    if(!v?.record)return null;
    const tr=(zh:string,en:string)=>english?en:zh;
    const failed=v.record.outcome==='bankrupt';
    const selected=v.origins.find(o=>o.id===choice)!;
    const troupe=selected.initial.map(callSign).join(' · ');
    return <details class="career-graduate">
        <summary>{failed?tr('继承经验 · 选择新起源','Restart · Choose an origin'):tr('荣誉结业 · 开启新周目','Graduate · New Game+')}</summary>
        <div class="career-sheet">
            <strong>{tr('创始人经验','Founder XP')} {view.founderXP} + {v.record.award} → {v.projectedXP}</strong>
            <small>{tr('每局只结算一次。保留图鉴和陈列馆，新工坊获 '+v.research+' 纪念 RP。',
                'Awarded once per run. Keep your collection. Start with '+v.research+' RP.')}</small>
            <div class="career-options" role="group" aria-label={tr('工作室起源','Studio origin')}>
                {v.origins.map(o=><button key={o.id} type="button" data-origin={o.id}
                    aria-pressed={choice===o.id} disabled={!o.unlocked||locked} onClick={()=>select(o.id)}>
                    <b>{tr(o.name,o.nameEn)}</b>
                    <small>{o.unlocked?(choice===o.id?'✓':'¥'+(iron?3600:o.cash)):o.xp+' XP'}</small>
                </button>)}
            </div>
            <article>
                <b>{tr(selected.name,selected.nameEn)} · ¥{iron?3600:selected.cash}</b>
                <p>{troupe}</p>
                <small>{tr(selected.hook,selected.hookEn)}</small>
                <details><summary>{tr('本局邀请名册','Invitation list')} · {selected.roster.length}</summary>
                    <p>{selected.roster.map(callSign).join(' · ')}</p>
                </details>
            </article>
            <label class="career-iron"><input type="checkbox" checked={iron} data-iron
                onChange={e=>toggle(e.currentTarget.checked)} disabled={locked||!v.ironUnlocked}/>
                <span><b>{tr('铁人挑战','Ironman')}</b>
                    <small>{v.ironUnlocked?tr('启动资金 ¥3,600，银行禁贷。通关获金匾。','Start with ¥3,600. No loans. Win a gold plaque.'):tr('通关任一结局后解锁','Finish an ending to unlock.')}</small>
                </span>
            </label>
            <small>{tr('确认后封存本局并更新自动存档，已有手动槽不变。','This archives your run and updates the autosave. Manual saves stay intact.')}</small>
            <button class="primary" type="button" data-graduate disabled={locked||!selected.unlocked}
                onClick={()=>send({type:'career',action:'graduate',origin:choice,iron})}>
                {tr('确认开张','Open studio')} · {tr(selected.name,selected.nameEn)}
            </button>
        </div>
    </details>;
}
