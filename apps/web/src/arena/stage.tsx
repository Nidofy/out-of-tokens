import {useEffect,useState} from 'preact/hooks';
import type {ArenaReplay,Match} from 'oot-core';
import type {GameView} from 'oot-platform';
import {BridgeBoard} from './bridge.js';
import {Football} from './soccer.js';
import {MedalFace,portrait,Token} from './look.js';
import {alertLine,label,outcome,receipt,rivalName,sign,title,type T} from './copy.js';
import {callSign} from '../career.js';

export type BoardProps={match:Match;view:GameView;t:T;seconds?:number;result?:ArenaReplay};
export function Field({match,view,t,seconds=0,result:r}:BoardProps){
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
        {cheering&&<div class="arena-cheer" style={{transform:'translateX('+(42-seconds*15)+'%)'}}>
            <span>{t('稳住！','Steady!')}</span>
            {seconds>=1.3&&<span>{t('看好右边！','Watch the right!')}</span>}
        </div>}
        {cut&&<div class="arena-cut" style={{transform:'translateX('+(-112*(1-Math.min(1,(seconds-4)*5)))+'%)'}}>
            <img src={portrait(lead)} alt=""/>
            <div><small>{callSign(lead.id)}</small><strong>{label(r.end.move,t)}</strong></div>
        </div>}
        {done&&<span class="arena-stamp" data-win={r.won}>{outcome(r,t)}</span>}
    </div>;
}
export function Score({match,result,t}:{match:Match;result?:ArenaReplay|undefined;t:T}){
    const b=match.board,m=result?.end??b;
    return <div class="arena-score">
        <span><small>{t('本队','Studio')}</small><strong>{m.home}</strong></span>
        <div><b>{title(b.cup,t)}</b><small>{alertLine(match,t)}</small></div>
        <span><small>{rivalName(match.rival,t)}</small><strong>{m.away}</strong></span>
    </div>;
}
export function CausalLine({r,t}:{r:ArenaReplay;t:T}){
    return <div class="arena-receipt" role="status" data-basin={r.basin}>
        <MedalFace player={r.match.team.players[0]!} basin={r.basin} won={r.won}/>
        <div><b>{outcome(r,t)} · {sign(r.delta)} BT {r.mood?t(' · 全员心情 +1',' · Mood +1'):''}</b>
            <p>{receipt(r,t)}</p></div>
    </div>;
}
export function FrameStory({r,t,view,still,exit}:{r:ArenaReplay;t:T;view:GameView;still:boolean;exit:()=>void}){
    const {match}=r;
    const [time,setTime]=useState(still?15:0);
    const [take,setTake]=useState(0);
    useEffect(()=>{
        if(still){setTime(15);return;}
        const start=performance.now();
        let frame=0,shown=-1;
        const paint=(at:number)=>{
            const n=Math.min(450,Math.max(0,Math.floor((at-start)*.03)));
            if(n!==shown){shown=n;setTime(n/30);}
            if(n<450)frame=requestAnimationFrame(paint);
        };
        frame=requestAnimationFrame(paint);
        return ()=>cancelAnimationFrame(frame);
    },[still,take]);
    const [skip,setSkip]=useState(false);
    const seconds=skip||still?15:time;
    const done=seconds>=12;
    const step=seconds<4?0:seconds<5?1:seconds<12?2:3;
    const names=[t('开局','Opening'),t('变招','Tactic'),t('执行','Play'),t('定格','Finish')];
    const options={match,t,view,result:r};
    return <div class="arena-film" data-stage={still?'still':step}>
        <Score match={match} t={t} result={done?r:undefined}/>
        {still?<div class="arena-strip">{[1.6,4.6,14].map((ms,i)=>
            <figure key={i}>
                <Field {...options} seconds={ms}/>
                <figcaption><b>0{i+1}　{names[i===2?3:i]}</b>
                    <span>{i===0?match.board.home+' – '+match.board.away:i===1?label(r.end.move,t):r.end.home+' – '+r.end.away}</span>
                </figcaption>
            </figure>)}</div>:
            <div class="arena-theater">
                <Field {...options} seconds={seconds}/>
                <div class="arena-timeline" aria-hidden="true">
                    {names.map((item,i)=><span key={i} data-at={step===i}>{item}</span>)}
                    <i style={{width:(seconds*100/15)+'%'}}/>
                </div>
            </div>}
        <div class="arena-film-foot">
            {done?<CausalLine r={r} t={t}/>:<p class="arena-comment">
                <b>{names[step]}</b> · {step===0?alertLine(match,t):label(r.end.move,t)}
            </p>}
            {!still&&seconds<15&&<button type="button" data-skip-arena onClick={()=>setSkip(true)}>{t('跳过','Skip')}</button>}
            {seconds>=15&&<div class="arena-foot-actions">
                {!still&&<button type="button" data-watch-again onClick={()=>{setTime(0);setSkip(false);setTake(n=>n+1);}}>{t('再看一次','Replay')}</button>}
                <button class="primary" type="button" data-arena-finish onClick={exit}>{t('荣誉柜','Honors')}</button>
            </div>}
        </div>
    </div>;
}
