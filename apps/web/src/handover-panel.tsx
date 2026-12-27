import type {GameView} from 'oot-platform';
import {useState} from 'preact/hooks';
import {names} from './presentation.js';
import {resolveReasonCopy} from './experience-ui-copy.js';
import type {WorkbenchProps} from './commission-workbench.js';
import './handover.css';

type Job=GameView['jobs'][number];
type Legacy=Extract<NonNullable<Job['handover']>,{kind:'legacy'}>;
type Bill=NonNullable<Legacy['now']>;
type Selection='audit'|'rewrite';
type Props=Pick<WorkbenchProps,'job'|'english'|'locked'|'send'|'close'|'closePanel'|'messages'> & {
    route:Selection|undefined;
    choose:(route:Selection)=>void;
};
const cash=(n:number)=>'¥'+n.toFixed(2);
const copy=(en:boolean)=>(a:string,b:string)=>en?b:a;

export function RoutePicker({job,english,locked,route,choose}:Props){
    const h=job.handover,t=copy(english);
    if(h?.kind!=='legacy'||h.route)return null;
    return <section class="handover-note" data-route={route??'none'}>
        <h3>{t('书店交接簿','Handover ledger')} · {t('底子分','Baseline')} {h.baseline} · {t('悬赏池','Bounty pool')} {cash(h.bountyPool)}</h3>
        <div class="audit-grid">
            <button disabled={locked} aria-pressed={route==='audit'} onClick={()=>choose('audit')}>
                <b>{t('审计深扫','Audit')}</b>
                <span>{t('继承进度与质量','Inherit work & score')} {Math.round(h.ratio*100)}%</span>
                <small>{t('带审校或解释器可提前拆雷。封版前可再留一槽深扫。','A reviewer or Explain can disarm early. Allow one shift for a scan.')}</small>
            </button>
            <button disabled={locked} aria-pressed={route==='rewrite'} onClick={()=>choose('rewrite')}>
                <b>{t('干净重写','Rewrite')}</b>
                <span>{t('从零重做','Start fresh')} · {job.work} WP</span>
                <small>{t('无遗留隐患。准时达到良好，评级倍率再加 25 个百分点。','No inherited faults. On time and Good or better adds 25 points to pay.')}</small>
            </button>
        </div>
        <small>{t('首次派遣锁定路线和队伍。工期预估不含可选深扫。','Dispatch locks route and crew. Time estimate excludes optional scans.')}</small>
    </section>;
}

function Estimate({en,bill,scan}:{en:boolean;bill:Bill;scan:boolean}){
    const t=copy(en);
    return <article class="audit-quote" data-alert={bill.residual}>
        <b>{scan?t('深扫后交','After scan'):t('现在封版','Seal now')}</b>
        <span>{t('交付槽','Deliver at')} {bill.finish} · {bill.late?t('晚 ','Late ')+bill.late+' (−'+bill.discount+'%)':t('准时','On time')}</span>
        <strong>{cash(bill.base.total)}</strong>
        <small>{t('合同','Contract')} {cash(bill.base.gross)}<br/>{t('悬赏合计','All bounties')} +{cash(bill.bounty)}</small>
        {scan&&<small>{t('本次新增','New bounty')} +{cash(bill.unpaid)} · {t('电费','Power')} −{cash(bill.energyBill)}</small>}
        <small>{t('波动范围','Range')} {cash(bill.low.total)}–{cash(bill.high.total)}</small>
        <b>{bill.residual?t('! 仍会爆雷','! Incident certain'):t('✓ 无遗留隐患','✓ Cleared')}</b>
        {bill.base.canRework&&<small>{t('低于验收线需先返工','Rework if below pass')}</small>}
    </article>;
}

function ScanDesk({job,english:en,locked,send,close,closePanel,messages}:Props){
    const reason=(code:string)=>messages[code]?.[en?1:0]??resolveReasonCopy(code,en);
    const h=job.handover as Legacy,t=copy(en);
    const [key,setKey]=useState('');
    const choice=h.choices.find(r=>r.character+'-'+r.mode===key)??h.choices.find(r=>r.bill)??h.choices[0];
    const go=()=>{if(!choice?.bill)return;
        void send({type:'deep-scan',job:job.id,character:choice.character,mode:choice.mode}).then(ok=>{
            if(ok){close();closePanel();}
        });
    };
    if(h.pending)return <p class="audit-booked">{t('已预约','Booked')} · {names[h.pending.character]} · {t('执行槽','Scan at')} {h.pending.slot} → {t('交付槽','Deliver at')} {h.pending.bill.finish} · {h.pending.units} {h.pending.mode==='local'?'U':'T'}</p>;
    return <>
        {choice&&<label class="audit-select">
            <span>{t('深扫人选','Scan operator')}</span>
            <select value={choice.character+'-'+choice.mode} onChange={e=>setKey(e.currentTarget.value)}>
                {h.choices.map(r=><option key={r.character+r.mode} value={r.character+'-'+r.mode}>
                    {names[r.character]} · {r.mode==='local'?t('本地','Local'):t('云端','Cloud')} · {r.bill?r.units+(r.mode==='local'?' U':' T'):reason(r.error)}
                </option>)}
            </select>
        </label>}
        {choice?.overtime&&<div class="audit-extra">
            <strong>{t('今晚加班','Overtime tonight')} · {t('交付槽','Deliver at')} {choice.overtime.bill.finish} · {cash(choice.overtime.bill.base.total)}</strong>
            <small>{t('确认即扣心情','Mood cost now')} −{choice.overtime.mood} · {t('深扫','Scan')} −{choice.overtime.energy} {t('精力','energy')} · {choice.overtime.units} {choice.mode==='cloud'?'T':'U'}</small>
            <button data-audit-overtime disabled={locked} onClick={()=>void send({type:'overtime',character:choice.character})}>
                {t('安排本槽加班，再预约深扫','Commit overtime, then book scan')}
            </button>
        </div>}
        {choice?.bill&&<small>{t('工作槽','Shift')} {choice.slot} · −{choice.energy} {t('精力','energy')} · {t('清除','Clear')} {choice.count} · {t('推理 ≥ 8 或 Claude Code 一次清完','Reason ≥ 8 or Claude Code clears all')}</small>}
        <div class="audit-grid">
            <Estimate en={en} bill={h.now!} scan={false}/>
            {choice&&(choice.bill?<Estimate en={en} bill={choice.bill} scan={true}/>:<p class="audit-risk" role="alert">{reason(choice.error)} · {t('最迟槽','Last slot')} {h.last}</p>)}
            <button disabled={locked} onClick={()=>void send({type:'seal',job:job.id})}>{t('现在封版','Seal now')}</button>
            {choice&&<button class="primary" disabled={locked||!choice.bill} onClick={go}>{t('预约深扫','Book scan')}</button>}
        </div>
        <small>{t('评分尚未抽取，按中值估算。含已付悬赏，只扣新增电费。低于验收线按违约列示，可用时先返工。','Score pending. Midpoint includes paid bounties and deducts new power. A failing estimate shows breach cost before possible rework.')}</small>
    </>;
}

function Receipt({job,english}:{job:Job;english:boolean}){
    const h=job.handover!,b=job.settlement,t=copy(english);
    if(!['review','delivered'].includes(job.status))return null;
    const bounty=h.kind==='legacy'?h.bounty:0;
    return <article class="handover-receipt" data-tier={b.tier}>
        <div><b>{h.kind==='legacy'?h.route==='audit'?t('审计','Audit'):t('重写','Rewrite'):t('性能抢救','Rescue')} · {t('质量','Score')} {job.quality}</b>
        <strong>{t('本单净得','Job net')} {cash(b.net+b.advance+bounty-h.cost.electricity-h.cost.fee)}</strong></div>
        <div><span>{t('合同基数','Contract')} {cash(b.contract)}</span>
        <span>{t('评级','Rating')} ×{b.rating} + {t('加成','Bonus')} {b.extra}</span>
        <span>{t('逾期','Late')} {b.late} · −{Math.min(100,b.late*10)}%</span></div>
        <div><span>{t('结算','Settlement')} {cash(b.net+b.advance)}</span>
        <span>{t('已领悬赏','Bounties')} +{cash(bounty)}</span>
        <span>{t('电费','Power')} −{cash(h.cost.electricity)}</span>
        {h.cost.fee>0&&<span>{t('重启','Restart')} −{cash(h.cost.fee)}</span>}</div>
        <small>{t('含预付','Incl. advance')} {cash(b.advance)} · {t('用量','Usage')} {h.cost.tokens} T/U · {t('不摊共享开支和后续事故','Excludes shared costs and later incidents')}</small>
    </article>;
}

export function HandoverPanel(props:Props){
    const {job,english,locked,send,close,closePanel}=props,h=job.handover,t=copy(english);
    if(!h)return null;
    if(h.kind==='legacy'&&!h.route)return <RoutePicker {...props}/>;
    const stay=()=>void send({type:'assign',job:job.id,team:job.team}).then(ok=>{if(ok){close();closePanel();}});
    return <section class="handover-note">
        <Receipt job={job} english={english}/>
        {h.kind==='rescue'?<>
            <h3>{t('火焰图','Profiler')} {h.passed?h.diagnosed?t('定位成功','Traced'):t('未定位','Untraced'):h.profile+'%'} · {h.speedup}×</h3>
            {h.hotspot&&<p>{h.hotspot==='loop'?t('热循环过慢。按代码能力 × 速度选快手冲刺。','Hot loop. Pick a fast coder for the remaining work.'):t('状态抖动。保留原班高稳定、高推理审校能压住重试雪崩。','Retry storm. Keep the original crew and a stable, analytical reviewer.')}</p>}
            {job.status==='hotspot'&&<button class="primary" disabled={locked} onClick={stay}>{t('原班继续','Keep crew')}</button>}
            {!h.passed&&<p>{t('带负责人、审校或监控软件。进度跨过 25% 后可换人，直接完工或未剖析最高 2.2×。','Bring a planner, reviewer or Monitor. Swap at 25%. Immediate completion or no trace caps speedup at 2.2×.')}</p>}
            <small>{t('低于 1.8× 不及格','Fail below 1.8×')} · 3× +20% · 4.5× +40% / +2 RP</small>
        </>:<>
            <h3>{h.route==='audit'?t('遗产审计','Legacy audit'):t('干净重写','Clean rewrite')} · {t('底子分','Baseline')} {h.baseline}</h3>
            {h.warning!==null&&<p class={h.warning?'audit-risk':'audit-ok'}>{h.warning?t('! 带雷交付，28–42 槽内必发高危事故。','! Shipping now guarantees a critical incident in 28–42 periods.'):t('✓ 未见异常分支','✓ No inherited hazards')}</p>}
            {h.details&&<p>{t('已拆','Cleared')} {h.details.cleared}/{h.details.total} · {t('已领','Paid')} +{cash(h.bounty)}{h.details.hazards.map(r=><span key={r.id}> · {t(r.name,r.nameEn)} +{cash(r.bounty)}</span>)}</p>}
            {job.status==='pre-review'&&<ScanDesk {...props}/>}
            {h.canReset&&<button disabled={locked} onClick={()=>void send({type:'reset-audit',job:job.id})}>{t('放弃进度并重写','Discard progress and rewrite')} −¥{h.fee}</button>}
        </>}
    </section>;
}
