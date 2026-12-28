import {useEffect,useState} from 'preact/hooks';
import {ensureArt} from '../offline.js';
import type {ArenaReplay,Cup,Match} from 'oot-core';
import type {GameView} from 'oot-platform';
import {callSign} from '../career.js';
import {Token} from './look.js';
import {outcome,sign,type T} from './copy.js';

export const trophy=(id:Cup)=>'./art/arena/trophies/trophy-'+(id==='boss'?'wulin':id)+'.webp';
const host=(style:'cheer'|'base')=>'./art/arena/npcs/npc_quartermaster-'+style+'.webp';
const mask=(style:'glint'|'base')=>'./art/arena/npcs/npc_masked_challenger-'+style+'.webp';
export function Invitation({t}:{t:T}){
    return <div class="arena-quarter">
        <img src={host('base')} alt=""/>
        <div><b>{t('本季蒙面擂主','Masked challenger')}</b>
            <small>{t('三人出战，两关后揭榜。首关可领极光架，满血通关得专属纪念。','Three players, two stages. The mask comes off after the raid. Clear I for an Aurora rig, II for a keepsake.')}</small>
        </div>
        <img src={mask('base')} alt=""/>
    </div>;
}
export function Telltales({match,t}:{match:Match;t:T}){
    const b=match.board;
    if(b.cup==='tron'){
        const gap=b.gap===0?t('同分，按里程与车号排位','Tie on area'):b.rank===1?t('领先第二名 ','Lead over #2 ')+(-b.gap):t('距榜首 ','Leader gap ')+b.gap;
        return <div class="arena-info">
            <b>{t('本队第 '+b.rank+' 名','Rank #'+b.rank)} · {gap}</b>
            <span>{b.format==='four'?(b.rank===4?t('距安全线 ','Safety gap ')+(-b.cut):t('高出第四名 ','Above #4 ')+b.cut):t('单挑淘汰赛','1v1 knockout')}</span>
            <span>{t('夺冠额外 +','Champion bonus +')+b.bonus+t(' 枚金章 ★',' medals ★')}</span>
            <small>{t('本局最高 ','Run best ')}{b.record} · {t('车号与占地','Cars and land')}　{b.order.map(i=>'#'+(i+1)+' × '+b.sides[i]!.claims.length).join('　')}</small>
        </div>;
    }
    if(b.cup==='tactics')return <div class="arena-info">
        <b>{t('主帅 ','Commander ')}{callSign(match.team.players[0]!.id)} · {b.command}</b>
        <b>{t('先锋 ','Vanguard ')}{callSign(match.team.players[1]!.id)} · {b.charge}</b>
        <small>{t('破旗门槛通常为 48。敌方换阵时，奇袭能抢先一步。','Base guard 48. A surprise swap hits before the new defense forms.')}</small>
    </div>;
    if(b.cup!=='boss')return null;
    const chain=b.chain==='planner'?t('统帅指挥','Planner'):b.chain==='duo'?t('搭档','Duo'):
        b.chain==='family'?t('同门','Family'):t('无联动','No link');
    return <div class="arena-info" data-friendly>
        <b>{t('上半场误伤 ','Friendly fire ')}{b.life-b.home} · {chain}</b>
        <span>{b.hazards.map(x=>callSign(x.id)+' −'+x.damage).join('　')}</span>
        <small>{t('二关满血击破可得「满月」纪念章。','Beat the 3,000 HP boss for the Full Moon medal.')}</small>
    </div>;
}
// Fetch a guest portrait only after the result. An offline cache miss
// keeps the name and monogram visible rather than substituting a mascot.
function Guest({id,t}:{id:string;t:T}){
    const [ready,setReady]=useState('');
    const src='./art/portraits/base/'+id+'.webp';
    useEffect(()=>{
        let alive=true;
        const refresh=()=>void ensureArt(src).then(ok=>{if(alive&&ok)setReady(src);});
        refresh();
        window.addEventListener('online',refresh);
        return ()=>{alive=false;window.removeEventListener('online',refresh);};
    },[src]);
    return ready===src?<img class="arena-reveal" src={src} alt={callSign(id)}/>:
        <span class="arena-monogram" aria-label={t('联网后补全立绘','Portrait available online')}>{callSign(id).slice(0,2)}</span>;
}
export function Unmask({r,view,t}:{r:ArenaReplay;view:GameView;t:T}){
    if(r.end.cup!=='boss')return null;
    const e=r.end;
    return <div class="arena-unmask" data-guest={e.guest} data-wipe={e.wipe}>
        <div class="arena-unmask-top">
            <img class="arena-host" src={mask('glint')} alt=""/>
            <div><small>{t('第 '+r.match.season+' 季 · 斗笠客揭榜','Season '+r.match.season+' · Unmasked')}</small>
                <b>{callSign(e.guest)}</b>
                <small>{e.second?t('击破满血首领 · 满月纪念章','Full Moon medal'):e.wipe?
                    t('团灭留念 · 下季再战','Wipe photo · Back next season'):t('闯过首关','First gate cleared')}</small>
            </div>
            <Guest id={e.guest} t={t}/>
            <img class="arena-host" src={host('cheer')} alt=""/>
        </div>
        <div class="arena-portrait-row">
            <div class="arena-faces" data-team-photo>{r.match.team.players.map(p=><Token key={p.id} player={p} view={view} face={e.wipe?'iron_basin':e.second?'smug':'happy'}/>)}</div>
            <p>{e.first&&<b>{e.grant?t('极光架已入库 · 金框点亮','Aurora rig & gold trim'):t('首关荣誉保留','First gate secured')}</b>}
                <small>{e.wipe?t('铁盆合照已收入名场面','Saved to Highlights'):t('赛季评级 ','Season rating ')+sign(r.delta)}</small></p>
        </div>
    </div>;
}
export function Keepsake({r,t,watch}:{r:ArenaReplay;t:T;watch:(id:string)=>void}){
    if(r.end.cup!=='boss')return null;
    return <button type="button" class="arena-photo" data-keepsake={r.match.id} onClick={()=>watch(r.match.id)}>
        <img src={r.end.wipe?'./art/m7-expansion/souvenirs/souvenir-iron_basin.webp':trophy('boss')} alt=""/>
        <span><b>{r.end.wipe?t('铁盆三人照','Wipe photo'):r.end.second?t('满月纪念章','Full Moon medal'):outcome(r,t)}</b>
            <small>{t('周目 ','Run ')}{r.match.run} · {t('赛季 ','Season ')}{r.match.season} · {callSign(r.end.guest)}　▶</small>
        </span>
    </button>;
}
