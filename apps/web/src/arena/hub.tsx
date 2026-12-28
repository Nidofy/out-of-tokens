import {useEffect,useRef,useState} from 'preact/hooks';
import type {ArenaCommand,ArenaBill,Cup,Match,Move,Tier,RaceFormat} from 'oot-core';
import type {GameView} from 'oot-platform';
import {callSign} from '../career.js';
import {Dialog} from '../dialog.js';
import {GameGlyph} from '../game-glyphs.js';
import {buildTipText,formatCalendarSlot} from '../tooltip-copy.js';
import {Pawn} from '../appearance-strip.js';
import {Token,expression,portrait} from './look.js';
import {Invitation,Keepsake,Telltales,trophy} from './season.js';
import {ensureArt} from '../offline.js';
import {FrameStory,Field,Score} from './stage.js';
import {
    briefing,copy,feeTitle,forecast,tacticName,outcome,receipt,rivalName,sign,tacticInfo,title,yen,
    type PublicArena,type T
} from './copy.js';
import './arena.css';

type Props={
    view:GameView;english:boolean;still:boolean;busy:boolean;message:string;durable:boolean;
    send:(cmd:ArenaCommand)=>Promise<boolean>;close:()=>void;save:()=>void
};
const feeCost=(bill:ArenaBill,t:T)=>bill.id==='ticket'?t('1 张券','1 pass'):
    bill.id==='local'?t('60 本地 · ¥6 电费','60 local · ¥6 power'):
    bill.tokens+' T'+(bill.cash?' + '+yen(bill.cash):'');
function block(bill:ArenaBill,t:T){
    switch(bill.blocked){
        case 'local':return t('本地不足','Need local');
        case 'ticket':return t('第 2 章起每季 1 张','1 per season from Ch. 2');
        case 'cloud':return t('额度不足','Need tokens');
        case 'cash':return t('偿付不足','Shortfall');
        default:return '';
    }
}
function occupied(owner:string|null,t:T){
    switch(owner){
        case 'tea':return t('茶会','Tea');
        case 'class':return t('伴读','Reading');
        case 'plugin':return t('插件工坊','Plugin');
        case 'expedition':return t('远征','Away');
        case 'overtime':return t('加班','Overtime');
        case 'personal':return t('当晚已安排','Occupied');
        default:return owner??t('忙碌','Busy');
    }
}

function SolvencyDialSvg({monday}:{monday:number}){
    const clamped=Math.max(-600,Math.min(1600,monday));
    const angle=clamped<0
        ?-18+(clamped/600)*44
        :clamped<=800
            ?-18+(clamped/800)*36
            :18+((clamped-800)/800)*44;
    const zone=monday<0?'danger':monday<=800?'caution':'safe';
    return (
        <svg class="ui4-solvency-dial" data-solvency-zone={zone} data-needle-angle={Math.round(angle)} viewBox="0 0 88 52" width="84" height="50" aria-hidden="true">
            <path d="M 10 44 A 34 34 0 0 1 78 44" fill="none" stroke="rgba(45,32,20,0.28)" stroke-width="8" stroke-linecap="round"/>
            {/* Danger (< ¥0) */}
            <path d="M 10 44 A 34 34 0 0 1 31 12.6" fill="none" stroke="#ef4444" stroke-width="5.5" stroke-linecap="round"/>
            {/* Caution (¥0 ~ ¥800) */}
            <path d="M 33.5 11.7 A 34 34 0 0 1 54.5 11.7" fill="none" stroke="#f59e0b" stroke-width="5.5" stroke-linecap="round"/>
            {/* Safe (> ¥800) */}
            <path d="M 57 12.6 A 34 34 0 0 1 78 44" fill="none" stroke="#10b981" stroke-width="5.5" stroke-linecap="round"/>
            <path d="M 7 44 A 37 37 0 0 1 81 44" fill="none" stroke="#c89b54" stroke-width="1.2" stroke-dasharray="2 3" opacity="0.68"/>
            <g class="ui4-solvency-needle" transform={`rotate(${angle.toFixed(1)} 44 44)`}>
                <polygon points="44,13 41.6,44 46.4,44" fill="#fef3c7" stroke="#78350f" stroke-width="1.1"/>
            </g>
            <circle cx="44" cy="44" r="4.5" fill="#d9a452" stroke="#451a03" stroke-width="1.4"/>
        </svg>
    );
}

type Common={a:PublicArena;t:T;view:GameView};
function Enroll({a,t,view,busy,join}:{busy:boolean;join:(c:ArenaCommand)=>void}&Common){
    const [cup,setCup]=useState<Cup>(a.cups[0]!.id);
    const [format,setFormat]=useState<RaceFormat>('four');
    const [tier,selectTier]=useState<Tier>('quick');
    const rule=a.cups.find(d=>d.id===cup)??a.cups[0]!;
    const fee=a.fees.find(f=>f.id===tier)!;
    const [team,setTeam]=useState<string[]>(()=>a.roster.filter(x=>!x.busy&&x.energy>=8).slice(0,rule.max).map(x=>x.id));
    const shortage=team.length<rule.min||team.length>rule.max;
    const tired=a.roster.filter(r=>team.includes(r.id)&&r.energy<fee.energy);
    const blocked=!!fee.blocked||shortage||tired.length>0;
    const choose=(id:Cup)=>{
        setCup(id);
        const max=a.cups.find(c=>c.id===id)!.max;
        setTeam(current=>current.slice(0,max));
    };
    const pick=(id:string)=>setTeam(prev=>prev.includes(id)?prev.filter(p=>p!==id):[...prev.slice(0,rule.max-1),id]);
    const entry=()=>join({type:'arena',action:'enter',team,cup,tier,...(cup==='tron'?{format}:{})});
    const cash=a.cash;
    return <div class="arena-entry">
        <section class="arena-selection">
            {cup==='boss'?<Invitation t={t}/>:<div class="arena-fact">
                <img src="./art/arena/npcs/npc_quartermaster-avatar.webp" alt=""/>
                <div><b>{t('军需官 · 今晚的情报','Quartermaster · Tonight')}</b>
                    <p>{rivalName(a.info.rival,t)}　{forecast(a,cup,t)}</p>
                </div>
            </div>}
            <div class="arena-cups" data-one={a.cups.length===1}>
                {a.cups.map(d=><button type="button" data-cup={d.id} key={d.id} aria-pressed={cup===d.id} onClick={()=>choose(d.id)}>
                    <img src={trophy(d.id)} alt=""/>
                    <strong>{title(d.id,t)}</strong>
                    <small>{d.min===d.max?d.min:d.min+'–'+d.max} {t('人',d.max===1?'player':'players')} · {forecast(a,d.id,t)}</small>
                </button>)}
            </div>
            {cup==='tron'&&<div class="arena-format">
                {(['four','duel'] as const).map(key=><button key={key} type="button" data-format={key} aria-pressed={format===key}
                    onClick={()=>setFormat(key)}>{key==='duel'?t('1 对 1 淘汰赛','1v1 knockout'):t('四人混战','Four-way race')}</button>)}
            </div>}
            <div class="arena-row"
                data-tip={buildTipText({
                    title:t('擂台编队规则','Lineup Rules'),
                    lines:[
                        t('点选伙伴上下阵；队满时自动替换最后一位','Tap to toggle; full lineup replaces last slot'),
                        cup==='boss'?t('推理 8 级或规划师可带队触发合击','Reasoning 8 or active planner enables linked strikes'):null,
                        cup==='tactics'?t('第 1 位为主帅，第 2 位为先锋','Slot 1 is Commander, Slot 2 is Vanguard'):null,
                        team.some(id=>a.roster.find(r=>r.id===id)?.kit==='codex')?t('持久沙箱：满血档发挥 +8%','Codex: +8% at full power'):null
                    ]
                })}>
                <h3>{t('上场伙伴','Lineup')}　{team.length}/{rule.max} ⓘ</h3>
                <small>{t('每人精力 −','Each −')+fee.energy}</small>
            </div>
            <div class="arena-team">
                {a.roster.map(r=>{
                    const selected=team.indexOf(r.id);
                    return <button type="button" key={r.id} class="arena-person" data-rider={r.id}
                        aria-pressed={selected>=0} disabled={!!r.busy||r.energy<8} onClick={()=>pick(r.id)}>
                        <Pawn id={r.id} view={view}/>
                        <span><b>{callSign(r.id)}</b>{cup==='boss'&&r.planner&&<small>{t('统帅','Planner')}</small>}<small>{r.busy?occupied(r.owner,t):t('精力 ','Energy ')+r.energy}</small></span>
                        {selected>=0&&<sup>{selected+1}</sup>}
                    </button>;
                })}
            </div>
        </section>
        <section class="arena-fees">
            <div class="arena-row"><h3>{t('整队一次扣费','One fee per team')}</h3><small>{t('周一预计净偿付资金','Monday net cash')}</small></div>
            {a.fees.map(f=><button type="button" key={f.id} class="arena-fee" data-tier={f.id}
                    aria-pressed={f.id===tier} disabled={!!f.blocked} onClick={()=>selectTier(f.id)}>
                <span><b>{feeTitle(f.id,t)}</b>
                    <small>{feeCost(f,t)} · {t('精力 ','Energy ')}−{f.energy}</small></span>
                <span><b data-negative={f.monday<0}>{yen(f.monday)}</b>
                    <small>{block(f,t)||t('强度 +','Power +')+f.power}</small></span>
            </button>)}
            <div class="arena-account ui3-solvency-gauge" data-warn={a.fees.some(f=>f.blocked==='cash')}
                data-tip={buildTipText({
                    title:`${formatCalendarSlot(cash.slot,view.campaign!==undefined&&t('zh','en')==='en',view.absoluteSlot)} · ${t('周结偿付拆解','Monday Solvency Breakdown')}`,
                    lines:[
                        `${t('账面现金','Cash')}: ${yen(view.cash)}`,
                        cash.principal?`${t('贷款本金','Loan principal')}: −${yen(cash.principal)}`:null,
                        cash.advances?`${t('未结预付款','Open advances')}: −${yen(cash.advances)}`:null,
                        `${t('当前净偿付','Net solvency')}: ${yen(cash.liquid)}`,
                        `${t('预计周费与电费','Weekly bills & power')}: −${yen(cash.weekly)}`,
                        cash.interest?`${t('周息','Interest')}: −${yen(cash.interest)}`:null,
                        cash.debt?`${t('旧债','Old debt')}: −${yen(cash.debt)}`:null
                    ],
                    note:t('含当前周订阅，不计未交付收入与后续新开支','Includes subscriptions; excludes undelivered income')
                })}>
                <div class="ui3-solvency-head">
                    <SolvencyDialSvg monday={fee.monday}/>
                    <div class="ui4-solvency-copy">
                        <span><GameGlyph name="coin" size={14}/> {formatCalendarSlot(cash.slot,view.campaign!==undefined&&t('zh','en')==='en',view.absoluteSlot,{compact:true})} ⓘ</span>
                        <b>{yen(view.cash)} ➔ {yen(fee.monday)}</b>
                    </div>
                </div>
                {a.fees.some(f=>f.blocked==='cash')&&<strong>{t('! 建议选免费闪电档留足周结资金','! Pick free Quick tier to preserve Monday cash')}</strong>}
            </div>
            <button type="button" class="primary arena-start" disabled={busy||blocked} data-enter-arena onClick={entry}>
                {shortage?t('请选足 '+rule.min+' 人','Pick '+rule.min+' players'):tired.length?t('精力不足','Low energy'):
                    t('报名并进入中场','Enter & play to halftime')+'　·　'+feeCost(fee,t)}
            </button>
        </section>
    </div>;
}

function Intermission({a,t,view,match,busy,save,play,durable}:Common&{
    match:Match;busy:boolean;save:()=>void;play:(m:Move)=>void;durable:boolean;
}){
    const b=match.board;
    useEffect(()=>{
        // A player may go offline after saving at half-time. Warm only
        // this match's reactions and cut-in, never another stadium.
        const first=match.team.players[0]!;
        const paths=[portrait(first),expression(first,'speechless'),expression(first,'iron_basin'),
            ...match.team.players.flatMap(p=>[expression(p,'happy'),expression(p,'flustered')])];
        for(const p of match.team.players){
            paths.push(expression(p,'smug'),expression(p,'speechless'),expression(p,'iron_basin'));
        }
        if(b.cup==='boss'){
            paths.push('./art/arena/bosses/arena-boss-stage2.webp','./art/arena/npcs/npc_masked_challenger-glint.webp',
                './art/arena/npcs/npc_quartermaster-cheer.webp');
        }
        for(const path of new Set(paths))void ensureArt(path);
    },[match.id]);
    return <div class="arena-half" data-halftime={match.id}>
        <div class="arena-stop">
            <Score match={match} t={t}/>
            <Field match={match} view={view} t={t}/>
            <Telltales match={match} t={t}/>
            {b.cup==='bridge'&&<div class="span-records">
                {b.trials.map((r,i)=><span key={i}>
                    <small>{t('第 '+(i+1)+' 关','Span '+(i+1))} · {r.cost<=r.rivalCost?'#1':'#2'}</small>
                    <b>{yen(r.cost)} / {yen(r.rivalCost)}</b>
                </span>)}
            </div>}
            {b.cup==='soccer'&&<div class="arena-row">
                <b>{t('循环赛积分','League points')}　{b.table} – {b.opponent}</b>
                <span>{t('协同','Link')} {match.team.kin||match.team.duo?'+20%':'0%'}</span>
            </div>}
        </div>
        <section class="arena-moves">
            <div class="arena-row"><h3>{t('中场 · 选一条锦囊','Halftime · Pick a tactic')}</h3>
                <div class="arena-faces">{match.team.players.map(p=><Token key={p.id} player={p} view={view}/>)}</div>
            </div>
            <p>{briefing(match,t)}</p>
            {a.moves.map(m=><button type="button" data-move={m.move} key={m.move} disabled={busy} onClick={()=>play(m.move)}>
                <b>{tacticName(m.move,b,t)}</b><small>{tacticInfo(m,match,t)}</small>
            </button>)}
            <div class="arena-pause">
                <span>{t('经营暂停 · 已扣费','Clock paused · Fee paid')} · {feeCost(match.bill,t)}</span>
                <button type="button" data-arena-save onClick={save} disabled={busy}>{busy?t('保存中…','Saving…'):durable?t('已保存 · 管理','Saved · Manage'):t('存档管理','Manage saves')}</button>
            </div>
        </section>
    </div>;
}

function Honors({a,t,view,watch}:Common&{watch:(id:string)=>void}){
    const prizes=new Set([...(view.campaign?.career?.gallery.trophies??[]),...a.prizes]);
    const cups:Cup[]=['bridge','tron','soccer','tactics','boss'];
    return <div class="arena-hall">
        <section>
            <h3>{t('工坊荣誉柜','Studio honors')}</h3>
            <p>{t('本局出赛 ','Entries ')+a.entries} · {t('季度种子顺位 ','Season seed ')}#{a.info.seedRank} · <GameGlyph name="medal" size={14}/> {t('赛场金章 ','Arena medals ')}{a.stars}</p>
            <div class="arena-shelf">
                {cups.map(id=><div key={id} data-earned={prizes.has(id)}>
                    <img src={trophy(id)} alt=""/>
                    <b>{title(id,t)}</b>
                    <small>{a.prizes.includes(id)?t('本届夺冠','Won this run'):prizes.has(id)?t('历届收藏','Archive'):t('待点亮','Unclaimed')}</small>
                </div>)}
            </div>
            {prizes.has('aurora')&&<div class="arena-aurora">
                <img src="./art/m7-expansion/harnesses/harness-antigravity.webp" alt=""/>
                <b>{t('首关纪念 · 极光金框','First gate · Aurora gold trim')}</b>
            </div>}
            {prizes.has('iron_basin')&&<p class="arena-keepsake"><img alt="" src="./art/m7-expansion/souvenirs/souvenir-iron_basin.webp"/>
                {t('铁盆留念 · 下回再战','Iron basin · Until next time')}</p>}
            <small>{t('本局首次捧起每座奖杯时全员心情 +1。评级只决定种子顺位，所有工具均可独立研发。','Each new cup gives +1 mood once per run. Rating determines seeding. All gear is researchable.')}</small>
        </section>
        <section>
            <h3>{t('名场面回看','Highlights')}</h3>
            {Object.values(a.album).reverse().map(r=><Keepsake key={r.match.id} r={r} t={t} watch={watch}/>)}
            {!a.history.length&&<p>{t('每逢双数周的周六或周日傍晚可打一场。错过不扣分。','Play once on Saturday or Sunday at dusk in even weeks. No penalty for missing a cup.')}</p>}
            {[...a.history].reverse().map(r=><button type="button" data-replay={r.match.id} key={r.match.id} onClick={()=>watch(r.match.id)}>
                <b>{title(r.end.cup,t)} · {outcome(r,t)} {sign(r.delta)} BT</b>
                <span>{receipt(r,t)}</span><small>{t('第 '+r.match.weekend*2+' 周 · 回看','Week '+r.match.weekend*2+' · Replay')}　▶</small>
            </button>)}
        </section>
    </div>;
}

export function ArenaHub({view,english,still,busy,message,durable,send,close,save}:Props){
    const a=view.arena!,t=copy(english);
    const [tape,setTape]=useState<string|null>(null);
    const [hall,setHall]=useState(false);
    const [failed,setFailed]=useState(false);
    const [reduced,setReduced]=useState(()=>matchMedia('(prefers-reduced-motion: reduce)').matches);
    const frame=useRef<HTMLDivElement>(null);
    useEffect(()=>{
        const media=matchMedia('(prefers-reduced-motion: reduce)');
        const change=()=>setReduced(media.matches);
        media.addEventListener('change',change);
        return ()=>media.removeEventListener('change',change);
    },[]);
    const h=a.halftime;
    const r=a.history.find(x=>x.match.id===tape)??Object.values(a.album).find(x=>x.match.id===tape);
    const registration=a.info.open&&!a.info.played&&!!a.cups.length&&(!view.campaign?.finale?.ending||view.campaign.finale.endless);
    const honors=!registration||hall;
    useEffect(()=>{
        const root=frame.current;
        if(!root)return;
        const shell=root.closest('dialog');
        if(root.parentElement)root.parentElement.scrollTop=0;
        if(shell)shell.scrollTop=0;
        if(document.activeElement===document.body||root.contains(document.activeElement))root.focus({preventScroll:true});
    },[!!h,!!r,honors]);
    const dispatch=async(cmd:ArenaCommand)=>{
        setFailed(false);
        // send may publish the new view well before its save finishes. Route
        // straight to the film so the hall cannot reveal the result first.
        if(cmd.action==='play')setTape(cmd.id);
        if(!await send(cmd)){
            if(cmd.action==='play')setTape(null);
            setFailed(true);
        }
    };
    const common={view,t,a};
    return <Dialog system english={english} title={t('喵喵算法擂台','Meow Arena')} close={close} className="arena-shell">
        <div class="arena-room" ref={frame} tabIndex={-1}>
            {!r&&!h&&<div class="arena-banner">
                <strong>{t('第 '+a.info.season+' 季','Season '+a.info.season)}　·　{a.rating} BT</strong>
                <span>{registration?t('今晚限一场','One cup tonight'):
                    t('下次开赛 · ','Next cup · ')+formatCalendarSlot(a.info.next,english,view.absoluteSlot)}</span>
                {registration&&<button type="button" data-hall onClick={()=>setHall(!hall)}>{hall?t('报名','Enter'):t('荣誉柜','Honors')}</button>}
            </div>}
            {(h||r)&&!busy&&!durable&&<div class="arena-warning" role="alert">
                {t('进度仍在内存中。刷新前请另存或导出。','Progress is in memory. Save or export before reloading.')}
                <button onClick={save}>{t('管理存档','Saves')}</button>
            </div>}
            {failed&&<p class="arena-warning" role="alert">{message||t('未能执行，请检查占用与余额。','Check resources and assignments.')}</p>}
            {h?<Intermission {...common} match={h} busy={busy} save={save} durable={durable}
                play={move=>void dispatch({type:'arena',action:'play',id:h.id,move})}/>:
                r?<FrameStory {...common} r={r} still={still||reduced} exit={()=>{setTape(null);setHall(true);}}/>:
                honors?<Honors {...common} watch={setTape}/>:<Enroll {...common} busy={busy} join={cmd=>void dispatch(cmd)}/>}
        </div>
    </Dialog>;
}
