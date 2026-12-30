import {useState} from 'preact/hooks';
import type {ArenaReplay,Match} from 'oot-core';
import type {GameView} from 'oot-platform';
import {BridgeBoard} from './bridge.js';
import {CircuitBoard} from './circuit.js';
import {PaperBoard} from './paper.js';
import {RaidBoard} from './raid.js';
import {Football} from './soccer.js';
import {MedalFace,expression,portrait,Token} from './look.js';
import {LiveDangoClash} from './live-clash.js';
import {Unmask} from './season.js';
import {runningScore} from './timeline.js';
import {alertLine,tacticName,outcome,receipt,rivalName,sign,title,type T} from './copy.js';
import {callSign} from '../career.js';
import {GameGlyph} from '../game-glyphs.js';
import {downloadShareCardPng, resolveSharePosterAvatarArt} from '../share-card-exporter.js';

export type BoardProps={match:Match;view:GameView;t:T;seconds?:number;result?:ArenaReplay};
export function Field({match,view,t,seconds=0,result:r,still=false}:BoardProps & {still?:boolean}){
    const b=match.board,lead=match.team.players[0]!,end=r?.end;
    const cut=!!r&&seconds>=4&&seconds<5;
    const cheering=!!r&&seconds<4;
    const done=!!r&&seconds>=12;
    const [loaded,setLoaded]=useState(false);
    return <div class="arena-field" data-cup={b.cup} data-beat={done?'receipt':cut?'cut':seconds<4?'start':'action'}>
        <img src={'./art/arena/stages/arena-stage-'+b.cup+'.webp'} class="arena-back" data-ready={loaded}
            alt="" onLoad={ev=>setLoaded(ev.currentTarget.naturalWidth>=800)}/>
        {b.cup==='bridge'&&<>
            <BridgeBoard board={b} end={end?.cup==='bridge'?end:undefined} seconds={seconds} t={t}/>
            <div class="arena-engineers">{match.team.players.map(player=><Token key={player.id} player={player} view={view}
                face={done&&r.won?'happy':done?'flustered':'focused'}/>)}</div>
        </>}
        {b.cup==='soccer'&&<Football board={b} match={match} end={end?.cup==='soccer'?end:undefined} seconds={seconds} view={view}/>}
        {b.cup==='tron'&&<CircuitBoard board={b} match={match} end={end?.cup==='tron'?end:undefined} seconds={seconds} view={view}/>}
        {b.cup==='tactics'&&<PaperBoard board={b} match={match} end={end?.cup==='tactics'?end:undefined} seconds={seconds} view={view}/>}
        {b.cup==='boss'&&<RaidBoard board={b} match={match} end={end?.cup==='boss'?end:undefined} seconds={seconds} view={view}/>}
        {cheering&&<div class="arena-cheer" style={still?undefined:{transform:'translateX('+(42-seconds*15)+'%)'}}>
            <span>{t('稳住！','Steady!')}</span>
            {seconds>=1.3&&<span>{t('看好右边！','Watch the right!')}</span>}
        </div>}
        {cut&&<div class="arena-cut" style={{transform:'translateX('+(-112*(1-Math.min(1,(seconds-4)*5)))+'%)'}}>
            <img src={portrait(lead, view)} alt=""/>
            <div><small>{callSign(lead.id)}</small><strong>{tacticName(r.end.move,r.match.board,t)}</strong></div>
        </div>}
        {done&&<span class="arena-stamp" data-win={r.won}>{outcome(r,t)}</span>}
    </div>;
}
export function Score({match,result,t,seconds=0}:{match:Match;result?:ArenaReplay|undefined;t:T;seconds?:number}){
    const b=match.board,m=runningScore(match,result,seconds);
    const other=b.cup==='boss'?t('首领','Boss'):b.cup==='tron'?t('最强对手','Best rival'):rivalName(match.rival,t);
    const detail=b.cup==='tron'&&result&&seconds>=5?
        (m.home===m.away?t('同分','Tied'):m.home>m.away?t('领先 ','Lead ')+ (m.home-m.away):t('距榜首 ','Gap ')+(m.away-m.home)):
        b.cup==='tactics'&&result?.end.cup==='tactics'&&seconds>=5?
            (result.end.swapped?t('敌方换阵','They switched'):t('敌方未换阵','Formation held')):alertLine(match,t);
    return <div class="arena-score" data-score={m.home+'-'+m.away}>
        <span><small>{t('本队','Studio')}</small><strong>{m.home}</strong></span>
        <div><b>{title(b.cup,t)}</b><small>{detail}</small></div>
        <span><small>{other}</small><strong>{m.away}</strong></span>
    </div>;
}
export function CausalLine({r,t,view}:{r:ArenaReplay;t:T;view?:GameView}){
    return <div class="arena-receipt" role="status" data-basin={r.basin}>
        <MedalFace player={r.match.team.players[0]!} basin={r.basin} won={r.won} {...(view?{view}:{})}/>
        <div><b>{outcome(r,t)} · {sign(r.delta)} BT {r.mood?t(' · 全员心情 +1',' · Mood +1'):''}</b>
            <p>{receipt(r,t)}</p></div>
    </div>;
}
export function FrameStory({r,t,view,still,exit}:{r:ArenaReplay;t:T;view:GameView;still:boolean;exit:()=>void}){
    const {match}=r;
    const isEn=t('zh','en')==='en';
    const [finished,setFinished]=useState('');
    const done=still||finished===match.id;
    const names=[t('开局','Opening'),t('变招','Tactic'),t('执行','Play'),t('定格','Finish')];
    const options={match,t,view,result:r};
    const handleExportArenaPoster=()=>{
        void downloadShareCardPng({
            kind:'arena',
            english:isEn,
            badgeText:title(match.board.cup,t),
            headline:`${title(match.board.cup,t)} · ${outcome(r,t)}`,
            subtitle:tacticName(r.end.move,r.match.board,t),
            quote:receipt(r,t),
            dayLabel:t(`第 ${view.day} 天`,`Day ${view.day}`),
            sealText:r.won?'VICTORY':'ARENA',
            filenameSlug:`arena-${match.board.cup}-day${view.day}`,
            avatarUrls:match.team.players.map(pl=>resolveSharePosterAvatarArt(view,pl.id,expression(pl,r.basin?'iron_basin':r.won?'happy':'flustered',view))),
            metrics:[
                {label:t('终场比分','Final Score'),value:`${r.end.home} - ${r.end.away}`},
                {label:t('评级变动','Rating Delta'),value:`${sign(r.delta)} BT`},
                {label:t('中场锦囊','Halftime Tactic'),value:tacticName(r.end.move,r.match.board,t).slice(0,8)},
                {label:t('出阵人数','Squad Size'),value:`${match.team.players.length}`}
            ]
        });
    };
    return <div class="arena-film" data-finished={done} data-match={match.board.cup} data-stage={done?'still':'live'}>
        <Score match={match} t={t} result={r} seconds={done?15:0}/>
        {done?<div class="arena-strip">{[3.9,4.6,14].map((ms,i)=>
            <figure key={i}>
                <Field {...options} seconds={ms} still/>
                <figcaption><b>0{i+1}　{names[i===2?3:i]}</b>
                    <span>{i===0?match.board.home+' – '+match.board.away:i===1?tacticName(r.end.move,r.match.board,t):r.end.home+' – '+r.end.away}</span>
                </figcaption>
            </figure>)}</div>:
            <div class="arena-theater">
                <LiveDangoClash r={r} view={view} t={t} still={false} onComplete={()=>setFinished(match.id)}/>
            </div>}
        {done&&<div class="arena-film-foot">
            <CausalLine r={r} t={t} view={view}/>
            <div class="arena-foot-actions">
                {!still&&<button type="button" data-watch-again onClick={()=>setFinished('')}>{t('再看一次','Replay')}</button>}
                <button type="button" class="ui5-share-poster-btn" data-share-poster="arena" onClick={handleExportArenaPoster}>
                    <GameGlyph name="share-poster" size={15}/> <span>{t('战报海报','Save Poster')}</span>
                </button>
                <button class="primary" type="button" data-arena-finish onClick={exit}>{t('荣誉柜','Honors')}</button>
            </div>
        </div>}
        {done&&r.end.cup==='boss'&&<Unmask r={r} view={view} t={t}/>}
    </div>;
}
