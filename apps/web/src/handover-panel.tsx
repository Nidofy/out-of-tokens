import type {GameView} from 'oot-platform';
import {useState} from 'preact/hooks';
import {rigId} from './art/appearance.js';
import {resolveAvatarArt} from './art/portrait-resolver.js';
import {names} from './presentation.js';
import {resolveReasonCopy} from './experience-ui-copy.js';
import {buildTipText,formatCalendarSlot,formatSlotDuration} from './tooltip-copy.js';
import {GameGlyph} from './game-glyphs.js';
import type {GameGlyphName} from './game-glyphs.js';
import type {WorkbenchProps} from './commission-workbench.js';
import './handover.css';

type Job=GameView['jobs'][number];
type Legacy=Extract<NonNullable<Job['handover']>,{kind:'legacy'}>;
type Bill=NonNullable<Legacy['now']>;
type Selection='audit'|'rewrite';
type Props=Pick<WorkbenchProps,'job'|'english'|'locked'|'send'|'close'|'closePanel'|'messages'> & {
    view?:GameView|undefined;
    route:Selection|undefined;
    choose:(route:Selection)=>void;
    draftWorkSlots?:number|null|undefined;
};
type HazardItem={id:string;name:string;nameEn:string;bounty:number;cleared?:boolean|undefined};
const cash=(n:number)=>'¥'+n.toFixed(0);
const cashExact=(n:number)=>'¥'+n.toFixed(2);
const copy=(en:boolean)=>(a:string,b:string)=>en?b:a;

function extractLegacyHazards(h:Legacy):readonly HazardItem[]{
    const fromDetails=h.details?.hazards as readonly HazardItem[]|undefined;
    if(fromDetails&&fromDetails.length>0)return fromDetails;
    const topLevel=(h as {hazards?:readonly HazardItem[]}).hazards;
    return Array.isArray(topLevel)?topLevel:[];
}

export function RoutePicker({job,english,locked,route,choose}:Props){
    const h=job.handover,t=copy(english);
    if(h?.kind!=='legacy'||h.route)return null;
    const briefHazards=extractLegacyHazards(h);
    return <section class="handover-note" data-route={route??'none'}>
        <div class="ui3-job-kpi-bar">
            <span class="ui3-kpi-pill" data-tip={buildTipText({
                title:t('遗产交接簿','Handover ledger'),
                lines:[
                    `${t('前任完成度','Inherited progress')}: ${Math.round(h.ratio*100)}%`,
                    `${t('遗留质量基线','Quality baseline')}: ${h.baseline}`,
                    `${t('拆雷悬赏池','Bounty pool')}: ${cashExact(h.bountyPool)}`
                ],
                note:t('首次确认派遣即锁定路线与队伍','First dispatch locks route and squad')
            })}><GameGlyph name="ruler" size={14}/> {Math.round(h.ratio*100)}% · {t('底子','Base')} {h.baseline}</span>
            <span class="ui3-kpi-pill is-reward" data-tip={buildTipText({
                title:t('拆雷额外悬赏','Hazard disarm bounty'),
                lines:[
                    `${t('悬赏上限','Total bounty')}: +${cashExact(h.bountyPool)}`,
                    ...briefHazards.map(r=>`✦ ${t(r.name,r.nameEn)} (+${cashExact(r.bounty)})`)
                ],
                note:t('安排审校或封版前深扫即可拆雷领赏','Assign a reviewer or run a pre-seal deep scan to claim')
            })}><GameGlyph name="hazard" size={14}/> +{cash(h.bountyPool)}</span>
        </div>
        {briefHazards.length>0&&(
            <div class="ui5-hazard-pills" aria-label={t('交接隐患清单','Handover hazards')}>
                {briefHazards.map(r=>(
                    <span key={r.id} class={`ui5-hazard-pill${r.cleared?' is-cleared':''}`} data-hazard-id={r.id}>
                        <GameGlyph name={r.cleared?'shield':'hazard'} size={12}/>
                        <span>{t(r.name,r.nameEn)}</span>
                        <b>+{cash(r.bounty)}</b>
                    </span>
                ))}
            </div>
        )}
        <div class="audit-grid">
            <button type="button" disabled={locked} aria-pressed={route==='audit'}
                data-tip={buildTipText({
                    title:t('审计并继承进度','Audit & inherit'),
                    tag:`${Math.round(h.ratio*100)}%`,
                    lines:[
                        `${t('仅需补完','Remaining work')}: ${Math.max(1,Math.round(job.work*(1-h.ratio)))} WP`,
                        `${t('继承质量分','Baseline')}: ${h.baseline}`
                    ],
                    note:t('带审校可边做边拆雷；完工封版前还可留 1 时段停机深扫','Reviewer disarms during work; optional 1-period deep scan before sealing')
                })}
                onClick={()=>choose('audit')}>
                <b><GameGlyph name="shield" size={15}/> {t('审计深扫','Audit')}</b>
                <span>{t('继承','Inherit')} {Math.round(h.ratio*100)}%</span>
            </button>
            <button type="button" disabled={locked} aria-pressed={route==='rewrite'}
                data-tip={buildTipText({
                    title:t('从零干净重写','Clean rewrite'),
                    tag:`${job.work} WP`,
                    lines:[
                        t('彻底清除一切前任暗雷与历史包袱','Eliminates all inherited hazards & tech debt'),
                        t('准时达优良线，报酬倍率额外 +25%','On-time Good+ delivery adds +25% payout bonus')
                    ]
                })}
                onClick={()=>choose('rewrite')}>
                <b><GameGlyph name="stage-prism" size={15}/> {t('干净重写','Rewrite')}</b>
                <span>{job.work} WP · +25%</span>
            </button>
        </div>
    </section>;
}

function TicketStub({
    en,bill,scan,currentSlot,disabled,onClick
}:{
    en:boolean;bill:Bill;scan:boolean;currentSlot?:number|undefined;disabled:boolean;onClick:()=>void;
}){
    const t=copy(en);
    const finishLabel=formatCalendarSlot(bill.finish,en,currentSlot,{compact:true});
    return <button type="button" disabled={disabled} onClick={onClick}
        class={`ui3-ticket-card ui4-perforated-ticket ${bill.residual?'is-risk':'is-safe'}`}
        data-alert={bill.residual}
        data-tip={buildTipText({
            title:scan?t('🛡️ 停机深扫 1 时段后交单','🛡️ Deep scan 1 period & deliver'):t('⚠️ 立即封版直交','⚠️ Seal & ship immediately'),
            tag:finishLabel,
            lines:[
                `${t('交单时间','Deliver')}: ${finishLabel} (${bill.late?`${t('逾期','Late')} ${bill.late} · -${bill.discount}%`:t('准时','On time')})`,
                `${t('合同结算','Contract')}: ${cashExact(bill.base.gross)}`,
                `${t('累计悬赏','Bounties')}: +${cashExact(bill.bounty)}`,
                scan?`${t('本次拆雷','New bounty')}: +${cashExact(bill.unpaid)} · ${t('电费','Power')}: -${cashExact(bill.energyBill)}`:null,
                `${t('预估区间','Range')}: ${cashExact(bill.low.total)}–${cashExact(bill.high.total)}`
            ],
            note:bill.residual
                ?t('! 残留未拆暗雷，1–1.5 周内 100% 引爆高危 SLA 抢修事故','! Uncleaned hazard guarantees a critical SLA incident in 1–1.5 weeks')
                :t('✓ 隐患 100% 肃清，无后续爆雷风险','✓ All hazards cleared — zero post-delivery incident risk')
        })}>
        <span><GameGlyph name={scan?'shield':'warning'} size={15}/> {scan?t('深扫交单','Deep scan'):t('现在直交','Seal now')}</span>
        <strong>{cash(bill.base.total)}</strong>
        <small>{finishLabel} · {bill.residual?t('! 必爆雷','! Hazard'):t('✓ 已清雷','✓ Safe')}</small>
    </button>;
}

function ScanDesk({view,job,english:en,locked,send,close,closePanel,messages}:Props){
    const reason=(code:string)=>messages[code]?.[en?1:0]??resolveReasonCopy(code,en);
    const h=job.handover as Legacy,t=copy(en),curSlot=view?.absoluteSlot;
    const [key,setKey]=useState('');
    const choice=h.choices.find(r=>r.character+'-'+r.mode===key)??h.choices.find(r=>r.bill)??h.choices[0];
    const go=()=>{if(!choice?.bill)return;
        void send({type:'deep-scan',job:job.id,character:choice.character,mode:choice.mode}).then(ok=>{
            if(ok){close();closePanel();}
        });
    };
    if(h.pending){
        const scanWhen=formatCalendarSlot(h.pending.slot,en,curSlot,{compact:true});
        const doneWhen=formatCalendarSlot(h.pending.bill.finish,en,curSlot,{compact:true});
        return <p class="audit-booked"><GameGlyph name="shield" size={15}/> {t('已约深扫','Scan booked')} · {names[h.pending.character]} · {scanWhen} ➔ {doneWhen}</p>;
    }
    return <>
        <div class="ui3-operator-strip" role="radiogroup" aria-label={t('深扫人选','Scan operator')}>
            {h.choices.map(r=>{
                const idKey=r.character+'-'+r.mode;
                const active=choice&&choice.character+'-'+choice.mode===idKey;
                const artId=view?rigId(view,r.character):r.character;
                return <button type="button" key={idKey} class="ui3-operator-pill"
                    aria-pressed={!!active}
                    onClick={()=>setKey(idKey)}
                    data-tip={buildTipText({
                        title:`${names[r.character]??r.character} · ${r.mode==='local'?t('本地','Local'):t('云端','Cloud')}`,
                        tag:r.bill?`${r.units} ${r.mode==='local'?'U':'T'}`:t('受限','Blocked'),
                        lines:r.bill?[
                            `${t('执行时段','Scan shift')}: ${formatCalendarSlot(r.slot,en,curSlot,{compact:true})}`,
                            `⚡ ${t('精力消耗','Energy')}: -${r.energy} · ${t('可清暗雷','Clears')}: ${r.count}`
                        ]:[reason(r.error)],
                        note:t('推理 ≥ 8 或装备 Claude Code 可一次肃清全部残雷','Reasoning ≥ 8 or Claude Code clears all remaining mines in one pass')
                    })}>
                    <img src={resolveAvatarArt(artId)} alt=""/>
                    <span>{r.character==='bluewhale_flash'?'Flash':names[r.character]??r.character}</span>
                    <small><GameGlyph name={r.mode==='local'?'mode-local':'mode-cloud'} size={13}/> {r.bill?`${r.units}${r.mode==='local'?'U':'T'}`:'✕'}</small>
                </button>;
            })}
        </div>

        {choice?.overtime&&<div class="audit-extra">
            <button type="button" data-audit-overtime disabled={locked}
                data-tip={buildTipText({
                    title:t('今晚加班提前深扫','Overtime scan tonight'),
                    tag:cash(choice.overtime.bill.base.total),
                    lines:[
                        `${t('完工交单','Deliver')}: ${formatCalendarSlot(choice.overtime.bill.finish,en,curSlot,{compact:true})}`,
                        `😊 ${t('心情','Mood')}: -${choice.overtime.mood} · ⚡ ${t('精力','Energy')}: -${choice.overtime.energy}`,
                        `${t('算力','Compute')}: ${choice.overtime.units} ${choice.mode==='cloud'?'T':'U'}`
                    ]
                })}
                onClick={()=>void send({type:'overtime',character:choice.character})}>
                <GameGlyph name="moon" size={14}/> {t('今晚加班深扫','Overtime scan')} · {formatCalendarSlot(choice.overtime.bill.finish,en,curSlot,{compact:true})} ({cash(choice.overtime.bill.base.total)})
            </button>
        </div>}

        <div class="ui3-ticket-stubs">
            <TicketStub en={en} bill={h.now!} scan={false} currentSlot={curSlot} disabled={locked} onClick={()=>void send({type:'seal',job:job.id})}/>
            {choice?.bill?(
                <TicketStub en={en} bill={choice.bill} scan={true} currentSlot={curSlot} disabled={locked} onClick={go}/>
            ):(
                <div class="ui3-ticket-card" role="alert"
                    data-tip={buildTipText({
                        title:t('深扫暂不可用','Deep scan unavailable'),
                        lines:[
                            choice?reason(choice.error):t('无可用人选','No operator'),
                            `${t('最晚宽限期','Grace limit')}: ${formatCalendarSlot(h.last,en,curSlot,{compact:true})}`
                        ]
                    })}>
                    <span><GameGlyph name="shield" size={14}/> {t('深扫受限','Scan blocked')}</span>
                    <small>{choice?reason(choice.error):'—'}</small>
                    <small>{formatCalendarSlot(h.last,en,curSlot,{compact:true})}</small>
                </div>
            )}
        </div>
    </>;
}

function Receipt({job,english}:{job:Job;english:boolean}){
    const h=job.handover!,b=job.settlement,t=copy(english);
    if(!['review','delivered'].includes(job.status))return null;
    const bounty=h.kind==='legacy'?h.bounty:0;
    const netTotal=b.net+b.advance+bounty-h.cost.electricity-h.cost.fee;
    const receiptGlyph:GameGlyphName=h.kind==='legacy'?(h.route==='audit'?'shield':'stage-prism'):'flame';
    return <article class="handover-receipt" data-tier={b.tier}
        data-tip={buildTipText({
            title:t('专项结算流水拆解','Handover net breakdown'),
            lines:[
                `${t('合同基数','Contract')}: ${cashExact(b.contract)} (×${b.rating}${b.extra?` + ${b.extra}`:''})`,
                b.late>0?`${t('逾期折算','Late')}: ${b.late} · -${Math.min(100,b.late*10)}%`:null,
                `${t('合同实结(含预付)','Settlement')}: ${cashExact(b.net+b.advance)}`,
                bounty>0?`${t('拆雷悬赏','Bounties')}: +${cashExact(bounty)}`:null,
                `${t('算力电费','Power')}: -${cashExact(h.cost.electricity)} (${h.cost.tokens} T/U)`,
                h.cost.fee>0?`${t('重写重启费','Reset fee')}: -${cashExact(h.cost.fee)}`:null
            ]
        })}>
        <div>
            <b><GameGlyph name={receiptGlyph} size={15}/> {h.kind==='legacy'?h.route==='audit'?t('审计结案','Audited'):t('重写结案','Rewritten'):t('抢救结案','Rescued')} · {job.quality}</b>
            <strong>{t('净得','Net')} {cashExact(netTotal)}</strong>
        </div>
    </article>;
}

export function HandoverPanel(props:Props){
    const {job,english,locked,send,close,closePanel,draftWorkSlots}=props,h=job.handover,t=copy(english);
    if(!h)return null;
    if(h.kind==='legacy'&&!h.route)return <RoutePicker {...props}/>;
    const stay=()=>void send({type:'assign',job:job.id,team:job.team}).then(ok=>{if(ok){close();closePanel();}});

    if(h.kind==='rescue'){
        const rescueGlyph:GameGlyphName=h.hotspot==='loop'?'role-worker':h.hotspot==='retry'?'bolt':'flame';
        const titleText=h.hotspot==='loop'
            ?t('紧密死循环（宜换快手冲刺）','Tight loop (swap fast coder)')
            :h.hotspot==='retry'
                ?t('并发脏数据抖动（宜留稳健审校）','Retry storm (keep steady reviewer)')
                :h.passed
                    ?(h.diagnosed?t('火焰图已定位','Hotspot traced'):t('未带监控/审校','Untraced'))
                    :`${t('火焰图采样','Profiling')} ${h.profile}%`;
        return <section class="handover-note">
            <Receipt job={job} english={english}/>
            <div class="ui3-flame-gauge"
                data-tip={buildTipText({
                    title:t('25% 火焰图提速码表','25% Flame-Graph Speedometer'),
                    tag:`${h.speedup}×`,
                    lines:[
                        `${t('< 1.8×', '< 1.8×')}: ${t('不及格违约','Fails inspection')}`,
                        `≥ 3.0×: ${t('报酬 +20%','+20% reward bonus')}`,
                        `≥ 4.5×: ${t('区王重构 +40% 报酬 + 2 RP','+40% reward + 2 RP')}`
                    ],
                    note:h.hotspot==='loop'
                        ?t('单线程紧密循环受限于代码×速度，换入快手可冲高倍率','Tight loop scales with code × speed — swap in a fast sprinter')
                        :h.hotspot==='retry'
                            ?t('并发重试风暴需高稳定与高推理审校压阵，保留原班更优','Concurrency jitter rewards stability & reasoning — keep steady crew')
                            :t('跨过 25% 进度停驻揭晓瓶颈；未带负责人/审校/监控封顶 2.2×','Pauses at 25% to reveal bottleneck; untraced runs cap at 2.2×')
                })}>
                <div>
                    <b><GameGlyph name={rescueGlyph} size={16}/> {titleText}</b>
                    {draftWorkSlots!=null&&draftWorkSlots>0&&(
                        <span class="ui4-rescue-draft-eta">
                            {t('当前 ','Now ')}{h.speedup}× · {t('试算 ','Draft ')}{formatSlotDuration(draftWorkSlots,english)}
                        </span>
                    )}
                </div>
                <span class="ui3-flame-dial ui4-display-numeral is-gold">{h.speedup}×</span>
            </div>
            {job.status==='hotspot'&&<button type="button" class="primary" disabled={locked}
                data-tip={buildTipText({
                    title:t('保持当前原班阵容继续推进','Keep current crew & continue'),
                    note:t('不更换成员，按当前火焰图倍率继续冲刺完工','Continues work with the existing squad without swapping members')
                })}
                onClick={stay}><GameGlyph name="shield" size={15}/> {t('原班继续推进','Keep current crew')}</button>}
        </section>;
    }

    const legacyPct=h.route==='audit'?Math.round(h.ratio*100):0;
    const totalPct=Math.min(100,Math.round((job.progress/Math.max(1,job.work))*100));
    const ourPct=Math.max(0,totalPct-legacyPct);
    const briefHazards=extractLegacyHazards(h);
    const totalMines=h.details?.total??(briefHazards.length>0?briefHazards.length:h.warning?1:0);
    const clearedMines=h.details?.cleared??0;
    const remainMines=Math.max(0,totalMines-clearedMines);

    return <section class="handover-note">
        <Receipt job={job} english={english}/>
        <div class="ui3-blueprint-wrap">
            <div class="ui3-blueprint-head">
                <span><GameGlyph name="ruler" size={14}/> {totalPct}% · {h.route==='audit'?`${t('底子','Base')} ${h.baseline}`:t('全新重写','Clean rewrite')}</span>
                <span class={`ui3-kpi-pill ${h.warning?'is-mine':'is-safe'}`}
                    data-tip={buildTipText({
                        title:h.warning?t('仍有交接暗雷未拆','Uncleaned legacy hazard'):t('✓ 隐患状态安全','✓ No active hazards'),
                        lines:[
                            h.details?`${t('拆雷进度','Disarmed')}: ${h.details.cleared} / ${h.details.total}`:null,
                            h.bounty>0?`${t('已获悬赏','Earned bounty')}: +${cashExact(h.bounty)}`:null,
                            ...briefHazards.map(r=>`✦ ${t(r.name,r.nameEn)} (+${cashExact(r.bounty)})`)
                        ],
                        note:h.warning?t('若带雷强行交单，1–1.5 周内必爆高危 SLA 事故','Shipping with active mines triggers a critical SLA outage in 1–1.5 weeks'):undefined
                    })}>
                    {h.warning?<><GameGlyph name="hazard" size={14}/> ×{Math.max(1,remainMines)}</>:<><GameGlyph name="shield" size={14}/> {t('安全','Clear')}</>}
                </span>
            </div>
            {briefHazards.length>0&&(
                <div class="ui5-hazard-pills" aria-label={t('交接隐患清单','Handover hazards')}>
                    {briefHazards.map(r=>(
                        <span key={r.id} class={`ui5-hazard-pill${r.cleared?' is-cleared':''}`} data-hazard-id={r.id}>
                            <GameGlyph name={r.cleared?'shield':'hazard'} size={12}/>
                            <span>{t(r.name,r.nameEn)}</span>
                            <b>+{cash(r.bounty)}</b>
                        </span>
                    ))}
                </div>
            )}
            <div class="ui3-blueprint-track">
                {legacyPct>0&&(
                    <div class={`ui3-blueprint-legacy${h.baseline<68?' is-rusty':''}`}
                        style={{width:`${legacyPct}%`}}
                        data-tip={buildTipText({
                            title:t('前任遗留蓝图段','Inherited legacy blueprint'),
                            tag:`${legacyPct}%`,
                            lines:[`${t('质量基线','Quality baseline')}: ${h.baseline} ${t('分','pts')}`]
                        })}>
                        {h.baseline}
                    </div>
                )}
                <div class="ui3-blueprint-ours" style={{width:`${ourPct}%`}}/>
                {h.warning&&<span class="ui3-mine-pin" style={{left:`${Math.min(92,Math.max(18,legacyPct-6))}%`}}><GameGlyph name="hazard" size={13}/></span>}
            </div>
        </div>

        {job.status==='pre-review'&&<ScanDesk {...props}/>}
        {h.canReset&&(
            <button type="button" disabled={locked}
                data-tip={buildTipText({
                    title:t('废弃继承代码并从零重写','Scrap legacy code & rewrite'),
                    tag:`-¥${h.fee}`,
                    note:t('一次性清除所有残雷与继承负担，进度归零重算','Clears all mines and baseline debt; restarts progress from 0 WP')
                })}
                onClick={()=>void send({type:'reset-audit',job:job.id})}>
                ↻ {t('转干净重写','Switch to rewrite')} (−¥{h.fee})
            </button>
        )}
    </section>;
}
