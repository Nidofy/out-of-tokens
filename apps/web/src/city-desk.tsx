import {QuoteControls} from './city-quote.js';
import {CampusSwitch} from './metro-map.js';
import {storyClientArt} from './story-art.js';
import {stampSealCrestArt} from './generated-art.js';
import {Icon} from './icons.js';
import {periodText} from './decision-panels.js';
import {hasReasonCopy,resolveReasonCopy} from './experience-ui-copy.js';
import {useLayoutEffect,useRef,useState} from 'preact/hooks';
import type {Command,DemoStyle,DemoTier} from 'oot-core';
import type {CityExperience,CityPublicView,CityPreview,CityTenderView,GameView,NextPeriodPreview} from 'oot-platform';
import {Dialog} from './dialog.js';
import {names} from './presentation.js';
import {defaultMemberMode} from './commission-workbench.js';
import {CityDigest,CrewPortrait,LeadMessage} from './city-life.js';
export {crewPortraitChain} from './city-life.js';
import initialStrings from '../../../content/campaign/city-i18n-v1.json';
import expansionStrings from '../../../content/campaign/city-i18n-v2.json';
import termsStrings from '../../../content/campaign/city-i18n-v3.json';
import lifeStrings from '../../../content/campaign/city-i18n-v4.json';
const strings={...initialStrings,...expansionStrings,...termsStrings,...lifeStrings};

type Pair=[string,string];
type Mode='local'|'cloud';
type Draft={filled?:{count:number;skipped:string[];slot:number};useKit?:boolean;tier:DemoTier;focus?:'tech-dd'|'coffee-chat'|'market-research';style:DemoStyle;first:string;second:string;mode:Mode;otherMode:Mode;scout:string;price:number;speaker:string;lead:string};
type Props={
    initialTenderId?:string|null;api:CityExperience;city:CityPublicView;view:GameView;english:boolean;busy:boolean;
    next:NextPeriodPreview;send:(cmd:Command)=>Promise<boolean>;lastError?:()=>string|null;close:()=>void;
    campus:()=>void;assign:(job:string)=>void;toggleLanguage:()=>void;returnFocus:()=>HTMLElement|null;
    warning?:string|undefined;openSaves:()=>void;onStamp?:()=>void;
};
const labels:Record<string,Pair>={
    light:['空闲','Light'],steady:['有余力','Steady'],busy:['繁忙','Busy'],full:['满载','Full'],
    'on-time':['按时交付','On time'],late:['延期','Late'],
    'pressure-scope':['范围易变','Scope risk'],'pressure-deadline':['工期紧张','Tight deadline'],
    'pressure-budget':['预算收紧','Budget pressure'],'pressure-compliance':['合规优先','Compliance'],
    MaintenanceStarted:['承接外区维护','Maintenance started'],MaintenanceIncome:['维护回款','Maintenance income'],
    StudioDelayed:['未按期完成','Missed deadline'],StudioDelivered:['按时交付','Delivered on time'],
    OpportunityExpired:['后续机会逾期','Follow-up expired'],DirectWithdrawn:['直签撤回','Invite withdrawn'],
    neutral:['市场平稳','Steady demand'],unpublished:['负载未公布','Workload unpublished'],
    ASSET_MISMATCH:['仅可使用同类模板。','Choose a matching template.'],
    ASSET_NO_SAVING:['这一档省不下 1 WP，取消复用或换档。','This tier saves less than 1 WP. Turn reuse off or change tiers.'],
    ASSET_EMPTY:['模板已用完，请重新积累。','No uses left. Earn another template.'],
    ASSET_ALREADY_USED:['筹备已用模板，本次加项不能再用。','Already used in preparation. Cannot reuse again for scope.'],
    EVIDENCE_REQUIRED:['缺少可核验的样机证据','No verified demo evidence'],
    ALREADY_VERIFIED:['已有可用证据，无需复测','Evidence already verified'],
    ADVANCE_LIMIT:['预付比例已到边界','Deposit limit reached'],
    standard:['标准样机','Standard'],
    'local-only':['要求全本地','Local only'],'cloud-or-local':['云端或本地','Cloud or local'],
    open:['招标中','Open'],building:['制作中','Building'],
    ready:['待投标','Ready to submit'],submitted:['已投标','Submitted'],hearing:['答辩中','Hearing'],
    offered:['获选，待签约','Selected, awaiting signature'],selected:['获选，待签约','Selected, awaiting signature'],
    signed:['已签约','Signed'],fulfilled:['履约完成','Delivered'],failed:['履约失败','Contract failed'],
    lost:['未获选','Not selected'],'not-selected':['未获选','Not selected'],declined:['已拒签','Declined'],
    abandoned:['已放弃样机','Demo abandoned'],withdrawn:['已撤标','Withdrawn'],expired:['已过期','Expired'],
    'scout-return':['尽调返回','Report due'],submit:['提交前','Submit before'],'demo-ready':['样机已完成','Demo ready'],
    sign:['签约截止','Sign before'],player:['我的工作室','Our studio'],
    Q:['样机质量','Demo quality'],F:['需求匹配','Fit'],P:['报价','Price'],T:['客户信任','Trust'],C:['可信度','Credibility'],D:['答辩','Defense'],
    'improve-Q':['先改善样机质量，可调整执行人。','Improve demo quality by changing the team.'],
    'improve-F':['优先核对客户偏好和证明要求。','Check client preferences and evidence first.'],
    'improve-P':['对照公开预算重新考虑报价。','Revisit the quote against the public budget.'],
    'improve-T':['按期履约可积累信任。','Deliver on time to build trust.'],
    'improve-C':['检查团队产能和近期违约记录。','Review capacity and recent breaches.'],
    'improve-D':['为下一次答辩预留出席人手。','Reserve a speaker for the next hearing.'],
    ACTOR_BUSY:['伙伴已占用，请换人或等待。','Busy. Choose someone else or wait.'],
    NOT_WORK_SLOT:['请在白天工作时段安排。','Use a daytime work slot.'],
    HARD_CONSTRAINT:['部署不符合要求，请改用本地。','Choose local deployment to meet the brief.'],
    UNSUPPORTED_DEPLOYMENT:['该伙伴不支持此部署方式。','Deployment mode unavailable for this teammate.'],
    INVALID_CITY_COMMAND:['检查人员是否重复及配置是否完整。','Check your selections and avoid duplicate teammates.'],
    CRISIS_SMALL_ONLY:['现金流危机中承诺上限为 40 WP。','Crisis limit of 40 WP.'],
    STALE_TENDER:['标书已更新，请重新核对。','Tender updated. Review again.'],
    BID_CLOSED:['投标已关闭。','Bidding closed.'],BUDGET_CAP:['超过预算上限。','Above the budget cap.'],
    INTEL_TOO_LATE:['报告来不及返回。','The report would arrive too late.'],
    NO_SUBMIT_WINDOW:['报告返回后将没有制作窗口。','No production window after the report.'],
    DEMO_TOO_LATE:['预计赶不上投标，请换队或跳过调查。','Likely too late. Change team or skip scouting.'],
    DEMO_INCOMPLETE:['样机或证明尚未完成。','Demo or evidence not ready.'],
    'local-capacity':['本地算力短缺','Local capacity shortage'],'cloud-quota':['云额度不足','Insufficient cloud quota'],
    NEGATIVE_SLACK:['余量为负','Negative slack'],PENDING_CHOICE:['请先处理待选事件。','Resolve the pending choice first.'],
    INSUFFICIENT_ENERGY:['精力不足，请换人。','Low energy. Choose someone else.'],
    CRISIS_WP_CAP:['超过危机承诺上限','Over crisis work limit'],CASH_RECHECK:['请先核对可用现金','Check available cash'],
    HARD_LINE:['不符合硬条件','Mandatory requirement not met'],OFFER_CLOSED:['签约期已过','Signing window closed'],
    TIRED:['精力不足，请换人。','Low energy. Choose another teammate.'],
    INVALID_TEAM:['请换一组不同的执行人。','Choose distinct workers.'],
    INVALID_ROLES:['请检查执行人安排。','Review the worker roles.'],
    INVALID_PRICE:['请重新选择有效报价。','Select another quote.'],
    CHALLENGE_TEAM:['挑战限制了团队配置。','Team unavailable for this challenge.'],
    ALREADY_SCOUTED:['本项已调查。','Already investigated.'],
    NO_OFFICE:['请先检查工位与会议室。','Check desks and meeting rooms.'],
    SPEAKER_REQUIRED:['请选择主讲。','Select a speaker.'],
    'public':['公开招标','Public tender'],direct:['直签','Direct'],rescue:['救火','Rescue'],subcontract:['分包','Subcontract'],
    NOT_ENOUGH_ENERGY:['精力不足，请换人。','Low energy. Choose someone else.']
};
const money=(cents:number)=>'¥'+(cents/100).toFixed(2);
const flowMoney=(cents:number)=>(cents>0?'+':cents<0?'-':'')+money(Math.abs(cents));
const signed=(n:number)=>n>0?'+'+n:String(n);
const person=(id:string)=>names[id]??id;
export const cityTitle=(key:string,en:boolean):string=>{
    const text=strings[key as keyof typeof strings];
    if(key.startsWith('max-'))return (en?'Cap ':'上限 ')+key.slice(4)+'‰';
    if(text)return text[en?'en':'zh'];
    const pair=labels[key];
    if(pair)return pair[en?1:0];
    if(hasReasonCopy(key))return resolveReasonCopy(key,en);
    return key;
};
export function showOnTimeThanks(
    city:CityPublicView,
    row:Pick<CityTenderView,'orgId'|'tenderId'>,
    receipt:Pick<CityPublicView['receipts'][number],'outcome'|'slot'>,
    contract?:Pick<CityPublicView['contracts'][number],'deadline'>
){
    if(receipt.outcome!=='fulfilled')return false;
    const orgHistory=city.orgs.find(o=>o.orgId===row.orgId)?.publicHistory.find(h=>h.tenderId===row.tenderId);
    if(orgHistory)return orgHistory.delivery==='on-time';
    return contract?.deadline!==undefined&&receipt.slot<=contract.deadline;
}

export function orgEmblemArt(orgId:string):string|null{
    const clients:Record<string,string>={'book-house':'book-zhou','tea-chain':'tea-lin',museum:'curator-su',
        infra:'tech-yan',commons:'oss-zhe',launch:'vc-lu'};
    if(Object.hasOwn(clients,orgId))return storyClientArt(clients[orgId]!);
    if(orgId==='budget'||orgId==='boutique'||orgId==='wrapper')return `./art/cards/rival-${orgId}.webp`;
    return null;
}

export function preemptedPairMember(first:string,second:string,pairSlots:number|undefined):string|null{
    if(!first||!second||first===second||pairSlots!==1)return null;
    return first<second?second:first;
}

export function pickFulfilledActor(
    view:Pick<GameView,'actors'|'jobs'|'resources'>,
    contract?:Pick<CityPublicView['contracts'][number],'jobId'>,
    ledger:readonly Pick<GameView['resources'][number],'character'>[]=[]
):string|null{
    const job=contract?.jobId?view.jobs.find(j=>j.id===contract.jobId):undefined;
    const jobLog=contract?.jobId?view.resources.find(r=>!r.automatic&&r.job===contract.jobId):undefined;
    return job?.team[0]?.character??jobLog?.character??ledger[0]?.character??view.actors[0]?.id??null;
}

export function resolveHearingMood(
    liquidCash:number,
    evidence:NonNullable<CityTenderView['investment']>['evidence']|undefined,
    previews:readonly Pick<CityPreview,'signability'>[]
):'focused'|'flustered'|'happy'{
    if(liquidCash<0||previews.some(p=>p.signability?.canSignNow===false||(p.signability?.slackAfter??0)<0))return 'flustered';
    if(evidence==='verified')return 'happy';
    return 'focused';
}

function SafeImg({src,className,ariaHidden}:{src:string|null;className:string;ariaHidden?:boolean}){
    const [failedSrc,setFailedSrc]=useState<string|null>(null);
    if(!src||failedSrc===src)return null;
    return <img key={src} class={className} alt="" aria-hidden={ariaHidden?'true':undefined} src={src} decoding="async" onError={()=>setFailedSrc(src)}/>;
}

function OrgEmblem({id,size='sm'}:{id:string;size?:'sm'|'md'}){
    return <SafeImg src={orgEmblemArt(id)} className={`metro-org-emblem is-${size}`}/>;
}

export function CityDesk({initialTenderId,api,city,view,english,busy,send,lastError,next,close,campus,assign,toggleLanguage,returnFocus,warning,openSaves,onStamp}:Props){
    const tr=(a:string,b:string)=>english?b:a,L=(key:string)=>cityTitle(key,english);
    const personSlots=(n:number)=>String(n)+tr(' 人槽',n===1?' person-slot':' person-slots');
    const slotsLeft=(n:number)=>tr('剩余 ','')+String(n)+tr(' 槽',n===1?' slot left':' slots left');
    const [mode,setMode]=useState<'list'|'districts'>(()=>window.matchMedia('(max-width:619px), (max-height:500px)').matches?'list':'districts');
    const [selected,setSelected]=useState<string|null>(()=>city.tenders.find(t=>t.tenderId===initialTenderId)?.tenderId??null);
    const [drafts,setDrafts]=useState<Record<string,Draft>>({});
    const [confirm,ask]=useState<'withdraw-bid'|'abandon-demo'|'decline-contract'|'campus'|'close'|null>(null);
    const [error,fail]=useState('');
    const [changedBid,setChangedBid]=useState<string|null>(null);
    const [justSignedId,setJustSignedId]=useState<string|null>(null);
    const region=useRef<HTMLDivElement>(null),posting=useRef(false),last=useRef(initialTenderId??'');
    const t=city.tenders.find(row=>row.tenderId===selected);
    const slot=tr('槽 ','Slot '),locked=busy||!!next.blocked;
    const reviewPendingIds=new Set(next.waiting.filter(w=>w.reason==='review-pending'&&w.jobId).map(w=>w.jobId!));
    const dueNowIds=new Set(next.deadlines.filter(d=>d.reason==='due-this-slot'&&d.jobId).map(d=>d.jobId!));
    const urgentReviewId=view.jobs.find(j=>reviewPendingIds.has(j.id)&&(dueNowIds.has(j.id)||j.deadline<=next.slot))?.id;
    const originKind=useRef<'org'|'tasks'|'highlight'|'kitSource'|'lead'>(initialTenderId?'lead':'tasks');
    const reportOpen=useRef(false);
    const expanded=useRef<string[]>([]),restoreConfirm=useRef<typeof confirm>(null);
    const rememberDirectory=()=>{
        if(!region.current||selected)return;
        reportOpen.current=!!region.current.querySelector('[data-week-report][open]');
        expanded.current=Array.from(region.current.querySelectorAll<HTMLDetailsElement>('[data-org][open]'),el=>el.dataset.org!);
    };
    const choose=(id:string|null,origin?:HTMLElement)=>{
        if(id){
            last.current=id;
            originKind.current=origin?.closest('.metro-orgs')?'org':origin?.hasAttribute('data-kit-source')?'kitSource':
                origin?.hasAttribute('data-highlight')?'highlight':origin?.hasAttribute('data-lead-answer')?'lead':'tasks';
            rememberDirectory();
        }
        ask(null);setChangedBid(null);setJustSignedId(null);setSelected(id);fail('');
    };
    const cancel=()=>{restoreConfirm.current=confirm;ask(null)};
    const request=(action:NonNullable<typeof confirm>)=>{rememberDirectory();ask(action)};
    useLayoutEffect(()=>{
        const root=region.current;
        if(!root)return;
        root.closest('.system-body')?.scrollTo(0,0);
        const previous=restoreConfirm.current;
        restoreConfirm.current=null;
        if(!selected&&!confirm)for(const el of root.querySelectorAll<HTMLDetailsElement>('details[data-org]')){
            if(expanded.current.includes(el.dataset.org!))el.open=true;
        }
        const report=root.querySelector<HTMLDetailsElement>('[data-week-report]');
        if(report&&!selected&&!confirm&&reportOpen.current)report.open=true;
        const trigger=()=>{
            const kind=originKind.current;
            if(kind==='lead')return city.lead?.tenderId===last.current?root.querySelector<HTMLElement>('[data-lead-answer=inspect]'):null;
            const selector=kind==='org'?'.metro-orgs [data-tender]':kind==='tasks'?'.metro-tasks [data-tender]':
                kind==='highlight'?'[data-highlight]':'[data-kit-source]';
            return Array.from(root.querySelectorAll<HTMLElement>(selector))
                .find(x=>x.dataset[kind==='org'||kind==='tasks'?'tender':kind]===last.current);
        };
        const target=previous==='close'?root.closest('dialog')?.querySelector<HTMLElement>('.dialog-head button'):
            previous==='campus'?root.querySelector<HTMLElement>('[data-show-campus]'):
            previous?root.querySelector<HTMLElement>('[data-request="'+previous+'"]'):
            !selected&&!confirm?trigger():null;
        const back=target&&!target.matches(':disabled')&&target.getClientRects().length?target:null;
        if(back)back.scrollIntoView({block:'center'});
        (back??root.querySelector<HTMLElement>(confirm?'[data-cancel]':'[data-heading]'))?.focus({preventScroll:true});
    },[selected,t?.status,t?.hearing?.round,confirm]);
    const run=async(cmd:Command,origin?:HTMLElement):Promise<boolean>=>{
        if(posting.current||locked)return false;
        const latest=api.getCityView();
        if(!latest||latest.revision!==city.revision||latest.lineageId!==city.lineageId||latest.contentVersion!==city.contentVersion||
            (cmd.type==='city'&&'tenderId' in cmd&&!latest.tenders.some(o=>o.tenderId===cmd.tenderId&&o.tenderVersion===cmd.expectedVersion))){
            fail(L('STALE_TENDER'));return false;
        }
        posting.current=true;
        try{
            ask(null);setChangedBid(null);fail('');
            const ok=await send(cmd);
            if(!ok){
                const code=lastError?.();
                fail(code?L(code):tr('操作未完成，请重新核对当前状态。','Action not applied. Review the current status.'));
                return false;
            }
            if(cmd.type==='city'&&'tenderId' in cmd){
                const clearedId=cmd.tenderId;
                setDrafts(prev=>{if(!(clearedId in prev))return prev;const next={...prev};delete next[clearedId];return next;});
            }
            if(cmd.type==='city'&&cmd.action==='respond-lead'&&city.lead&&cmd.choice==='inspect')choose(city.lead.tenderId,origin);
            else if(cmd.type==='city'&&cmd.action==='revise-bid')setChangedBid(cmd.tenderId);
            else if(cmd.type==='city'&&cmd.action==='confirm-contract'){setJustSignedId(cmd.tenderId);onStamp?.();}
            return true;
        }finally{posting.current=false}
    };
    const hasAction=(row:CityTenderView)=>['open','building','ready','submitted','hearing','offered','signed'].includes(row.status);
    const deadlines=new Map<string,typeof city.todos>();
    for(const todo of city.todos)deadlines.set(todo.tenderId,[...(deadlines.get(todo.tenderId)??[]),todo]);
    const openRows=city.tenders.filter(hasAction),archive=city.tenders.filter(x=>!hasAction(x));
    const hasUnsentDrafts=Object.keys(drafts).some(id=>openRows.some(r=>r.tenderId===id));
    const goBack=()=>{if(confirm)cancel();else if(selected)choose(null);else if(hasUnsentDrafts)request('close');else close()};
    const rowButton=(row:CityTenderView)=><button key={row.tenderId} class="metro-row" data-tender={row.tenderId} onClick={e=>choose(row.tenderId,e.currentTarget)}>
        <span class="metro-row-lead"><OrgEmblem id={row.orgId}/><span><small>{L(row.orgId)}{!hasAction(row)&&' · '+slot+row.postedAt}</small><b>{L(row.templateId)}</b></span></span><span>{L(row.status)} ›</span>
    </button>;
    const clients=city.orgs.filter(x=>x.role==='client').length;
    const districts=[...new Set(city.orgs.map(o=>o.districtId))];
    const news=city.news.filter(x=>x.orgId&&x.slot>=city.week.start).slice(-5).reverse();
    const directory=<>
        <CampusSwitch english={english} metro open={()=>hasUnsentDrafts?request('campus'):campus()}/>
        <header class="metro-hero">
            <div class="metro-hero-title"><h2 data-heading tabIndex={-1}>{tr('机构名册','Directory')}</h2><small>{clients}{tr(' 家客户 · ',' clients · ')}{city.orgs.length-clients}{tr(' 家同行',' rival studios')}</small></div>
            <div class="metro-hero-meta"><b>{tr('本周','This week')} · {city.week.trendKeys.map(L).join(' · ')||'—'}</b>
            <small>{tr('下周','Next week')} · {city.week.nextWeekKeys.map(L).join(' · ')||'—'}</small></div>
        </header>
        <LeadMessage view={view} english={english} note={city.lead?{lead:city.lead,locked,respond:(choice,origin)=>{
            const lead=city.lead!;
            if(lead.kept){choose(lead.tenderId,origin);return true;}
            return run({type:'city',action:'respond-lead',leadId:lead.leadId,expectedVersion:lead.leadVersion,choice},origin);
        }}:undefined}/>
        <CityDigest view={view} city={city} english={english} title={L} open={choose}/>
        <div class="metro-grid">
            <section class="metro-sheet metro-tasks">
                <h3><Icon name="briefcase"/><span>{tr('最近截止','Due next')}</span></h3>
                {Array.from(deadlines,([id,items])=>{
                    const row=city.tenders.find(x=>x.tenderId===id)!;
                    const trip=city.deployments.find(d=>d.tenderId===id);
                    return <button key={id} class="metro-row" data-tender={id} onClick={e=>choose(id,e.currentTarget)}>
                        <span class="metro-row-lead"><OrgEmblem id={row.orgId}/><span><small>{L(row.orgId)}</small><b>{L(row.templateId)}</b></span></span>
                        <span>{items.map(todo=><span key={todo.kind} class="metro-due">
                            {todo.kind==='scout-return'&&trip?person(trip.actorId)+' · '+L(trip.focus)+tr('返回',' returns'):L(todo.kind)}
                            {' · '}{slot}{todo.dueSlot}<small>{slotsLeft(todo.dueSlot-city.slot)} ›</small>
                        </span>)}</span>
                    </button>;
                })}
                {!deadlines.size&&<p>{tr('目前没有即将截止的事项。','No upcoming deadlines.')}</p>}
                {openRows.filter(r=>!deadlines.has(r.tenderId)).map(rowButton)}
                {news.length>0&&<div class="metro-news"><h3>{tr('街区动态','This week in town')}</h3>
                    {news.map(n=><p key={n.eventId}><small>{slot}{n.slot}</small> {L(n.orgId!)} · {L(n.kind)}
                        {n.facts.map(f=>f.unit==='work'&&<strong key={f.reason}> · {f.amount} WP</strong>)}</p>)}
                </div>}
                {archive.length>0&&<><h3><Icon name="book"/><span>{tr('来信与历史','Letters and history')}</span></h3>{archive.slice().reverse().map(rowButton)}</>}
            </section>
            <section class="metro-sheet metro-orgs">
                <h3><Icon name="people"/><span>{tr('客户与同行','Clients and studios')}</span></h3>
                <div class="metro-modes" role="group" aria-label={tr('显示方式','Directory view')}>
                    {(['districts','list'] as const).map(k=><button key={k} data-directory-mode={k}
                        aria-pressed={mode===k} onClick={()=>setMode(k)}>{k==='districts'?tr('街区','Districts'):tr('列表','List')}</button>)}
                </div>
                <div class={'metro-atlas is-'+mode}>
                {districts.map(district=><section key={district} data-district={district}>
                    {mode==='districts'&&<h4>{L(district)}</h4>}
                    {city.orgs.filter(o=>o.districtId===district).map(o=><details key={o.orgId} data-org={o.orgId}>
                    <summary><span class="metro-org-head"><OrgEmblem id={o.orgId}/><b>{L(o.orgId)}</b></span><span>{o.trust?L('T')+' '+o.trust.value:L(o.publicLoad??'unpublished')}</span></summary>
                    {mode==='list'&&<small>{L(o.districtId)}</small>}
                    {openRows.filter(r=>r.orgId===o.orgId).map(rowButton)}
                    {o.role==='client'&&<p>{L(o.orgId+'.story')}</p>}
                    {o.lastCooperation&&<p>{slot}{o.lastCooperation.slot} · {L(o.lastCooperation.outcome)}</p>}
                    {o.trust?.changes.map((x,i)=><p key={i}>{slot}{x.slot} · {L(x.reasonKey)} {signed(x.delta)}</p>)}
                    {o.publicHistory.slice(-3).map(h=><p key={h.tenderId}>{slot}{h.slot} · {h.winnerOrgId?L(h.winnerOrgId):'—'}{h.delivery&&' · '+L(h.delivery)}</p>)}
                    {!o.publicHistory.length&&<small>{tr('暂无公开记录','No published results yet')}</small>}
                </details>)}
                </section>)}
                </div>
            </section>
        </div>
    </>;
    function detail(row:CityTenderView){
        const {tenderId:id,tenderVersion:version,investment:cost,hearing}=row;
        const key={tenderId:id,expectedVersion:version};
        const cmd={...key,type:'city' as const};
        const seal=orgEmblemArt(row.orgId);
        const localOnly=row.hardLines.includes('local-only');
        const actorMode=(actorId:string):Mode=>{
            const a=view.actors.find(x=>x.id===actorId);
            return a?defaultMemberMode(a.modes,localOnly):'local';
        };
        const preferred=view.actors[0]?.id??'';
        const draft:Draft=drafts[id]??{tier:row.tier??'standard',first:preferred,second:'',style:'technical',mode:actorMode(preferred),otherMode:'local',
            price:row.submittedPricePermille??1000,scout:preferred,speaker:hearing?.attending?.speakerId??preferred,lead:hearing?.attending?.leadId??''};
        const change=(patch:Partial<Draft>)=>{
            const next={...draft,...patch};
            if(!patch.filled)delete next.filled;
            setDrafts(prev=>({...prev,[id]:next}));setChangedBid(null);fail('');
        };
        const plan={...key,draftKey:JSON.stringify(draft)};
        const member=(character:string,mode:Mode)=>({character,mode,role:'worker' as const});
        const team=[member(draft.first,draft.mode)];
        if(draft.second)team.push(member(draft.second,draft.otherMode));
        const demo={style:draft.style,tier:draft.tier,team,...(draft.useKit&&row.asset?{assetId:row.asset.id}:{})};
        const fillLastTeam=()=>{
            const skipped:string[]=[],valid:typeof team=[];
            for(const m of city.previousDemoTeam??[]){
                // Use current availability, version, mode and seat checks. This deliberately
                // doesn't carry over an old quote, scope, asset or a prior approval.
                const candidate=[...valid,member(m.character,m.mode)];
                const preview=api.previewDemoBid({...plan,tier:draft.tier,style:draft.style,team:candidate});
                if(preview.legal)valid.push(candidate.at(-1)!);
                else skipped.push(m.character);
            }
            const [first,second]=valid;
            change({filled:{count:valid.length,skipped,slot:city.slot},...(first?{
                first:first.character,mode:first.mode,second:second?.character??'',otherMode:second?.mode??'local'
            }:{})});
        };
        const hint=row.templateHint;
        const software=hint?.software==='rag'?tr('RAG 知识库','RAG'):tr('提示词优化','Prompt tuning');
        const actor=(field:'scout'|'first'|'second'|'speaker'|'lead',label:string,optional=false)=><label>
            {label}<select data-field={field} value={draft[field]} disabled={locked||((field==='speaker'||field==='lead')&&!!hearing?.attending)} onChange={e=>{
                const value=e.currentTarget.value;
                const patch:Partial<Draft>={[field]:value};
                if(field==='first'&&value)patch.mode=actorMode(value);
                if(field==='second'&&value)patch.otherMode=actorMode(value);
                change(patch);
            }}>
                {optional&&<option value="">{tr('不安排','None')}</option>}
                {view.actors.map(a=><option key={a.id} value={a.id}>{person(a.id)} · {tr('精力 ','Energy ')}{a.energy}{a.busy?' · '+tr('忙碌','Busy'):''}</option>)}
            </select></label>;
        const mode=(field:'mode'|'otherMode')=><label>{tr('部署','Mode')}
            <select data-field={field} value={draft[field]} disabled={locked} onChange={e=>change({[field]:e.currentTarget.value})}>
                <option value="local">{tr('本地','Local')}</option><option value="cloud">{tr('云端','Cloud')}</option>
            </select></label>;
        const preview=(p:CityPreview)=><div class="metro-plan">
            {p.costs.map(x=><small key={x.actorId}>{person(x.actorId??'')} · {tr('精力','Energy')} −{x.amount}</small>)}
            {p.constraints.map((f,i)=><small class="metro-warn" key={i}>{L(f.reason)} {f.actorId&&person(f.actorId)} {f.amount}{f.unit==='quota'?' T':f.unit==='capacity'?' U':''}</small>)}
        </div>;
        const terms=(p:CityPreview)=>{
            const s=p.signability;
            return <>{s&&<div class="metro-terms">
                {s.scopeAssetId&&<span data-scope-kit>{L(s.scopeAssetId)} · {tr('签约时扣 1 次','Uses 1 at signing')}</span>}
                {s.duo&&p.legal&&<span data-duo-delta>{person(s.duo.actorId)} · {tr('搭档证明已计入 +1','Partner evidence includes +1')}</span>}
                <span>{tr('首期','First phase')} {s.firstPhaseWPBefore} → {s.firstPhaseWP} WP</span>
                <span>{tr('合计','Total')} {s.totalWPBefore} → {s.totalWP} WP</span>
                {row.kind==='public'?<span>{tr('余量','Slack')} {s.slackBefore} → {s.slackAfter} {tr('槽','slots')}</span>:
                 <span>{tr('无样机，派人后核对工期','No demo. Check capacity when assigning.')}</span>}
                {s.availableHeads!==undefined&&<span>{tr('当前可派','Available now')} {s.availableHeads}</span>}
                {s.slotsBefore!==undefined&&s.slotsBefore!==s.slotsAfter&&<span>{tr('首期工期','Phase 1 slots')} {s.slotsBefore} → {s.slotsAfter}</span>}
                {s.advanceAfter!==undefined&&s.advanceBefore!==undefined&&<span>{tr('签约预付','Deposit')} {s.advanceBefore!==s.advanceAfter&&money(s.advanceBefore)+' → '}{money(s.advanceAfter)} · {s.advancePermille}‰</span>}
                {s.scoreDelta!==null&&<span>{L('D')} {signed(s.scoreDelta)}</span>}
                {s.crisisCapWP!==null&&<span>{tr('危机上限','Crisis cap')} {s.crisisCapWP} WP</span>}
                <b>{s.canSignNow?tr('可签约','Signable'):tr('当前不可签','Cannot sign now')}</b>
                {s.reason&&<strong class="metro-warn">{L(s.reason)}</strong>}
            </div>}{preview(p)}</>;
        };
        const reports=city.reports.filter(r=>r.tenderId===id);
        const creating=row.actions.includes('start-demo');
        const scouting=row.actions.includes('scout');
        const bid=row.actions.includes('submit-bid')?'submit-bid':row.actions.includes('revise-bid')?'revise-bid':null;
        const focuses=row.scoutFocuses??['tech-dd'] as const;
        const focus=draft.focus&&focuses.includes(draft.focus)?draft.focus:focuses[0]??'tech-dd';
        const scoutArgs={actorId:draft.scout,focus};
        const intel=scouting?api.previewIntelAction({...plan,...scoutArgs,...demo}):null;
        const timing=intel?.scoutTiming;
        const pair=draft.second||view.actors.find(a=>a.id!==draft.first)?.id;
        const pairMode=draft.second?draft.otherMode:pair?actorMode(pair):draft.otherMode;
        const one=creating?api.previewDemoBid({...plan,...demo,team:team.slice(0,1),pricePermille:draft.price}):null;
        const two=creating&&pair?api.previewDemoBid({...plan,...demo,team:[team[0]!,member(pair,pairMode)],pricePermille:draft.price}):null;
        const current=draft.second?two:one;
        const skippedMember=draft.second&&two?.legal?preemptedPairMember(draft.first,draft.second,two.opportunity?.actorSlots):null;
        const forecast=(p:CityPreview|null)=>p?.opportunity?personSlots(p.opportunity.actorSlots):p?.error?L(p.error):'—';
        const quotePlan=bid?api.previewDemoBid({...plan,pricePermille:draft.price}):null;
        const submitted=row.submittedPricePermille;
        const sealed=bid&&submitted!==undefined?submitted===draft.price?quotePlan?.quote:
            api.previewDemoBid({...plan,pricePermille:submitted}).quote:undefined;
        const quote=<QuoteControls english={english} locked={locked} row={row} price={draft.price}
            quote={(quotePlan??current)?.quote} onChange={price=>change({price})}/>;
        const receipt=city.receipts.filter(x=>x.tenderId===id).at(-1);
        const contract=city.contracts.find(x=>x.tenderId===id);
        const signPlan=contract?.status==='offered'?api.previewContract(plan):null;
        const ledger=view.resources.filter(x=>x.job==='demo:'+id);
        const source=city.tenders.find(x=>x.tenderId===contract?.sourceId);
        const letter=contract?.sourcePhase!==undefined&&source?source.templateId:row.templateId;
        const onTimeThanks=receipt?showOnTimeThanks(city,row,receipt,contract):false;
        const fulfilledActor=onTimeThanks?pickFulfilledActor(view,contract,ledger):null;
        const positiveOutcome=receipt?.outcome==='selected'||receipt?.outcome==='signed'||receipt?.outcome==='fulfilled';
        const demoMood:'focused'|'flustered'|'happy'=current&&(!current.legal||current.constraints.length>0)?'flustered':'focused';
        const demoStops=next.stops.filter(f=>f.jobId==='demo:'+id);
        const defenseRows=hearing?(hearing.options??['written','accept-scope','quote-later','hold-scope']).map(optionId=>{
            const args={round:hearing.round,optionId,...(optionId==='written'?{}:{speakerId:draft.speaker,...(draft.lead?{leadId:draft.lead}:{})})};
            return {optionId,args,p:api.previewDefense({...plan,...args})};
        }):[];
        const speakerMood=resolveHearingMood(view.liquidCash,cost?.evidence,defenseRows.map(x=>x.p));
        const heroWP=(contract?.phases.length?contract.phases.map(p=>p.committedWP):row.phaseWP).join(' + ');
        return <>
            <header class="metro-hero">
                <div class="metro-hero-lead"><OrgEmblem id={row.orgId} size="md"/><div><small>{L(row.orgId)} · {L(row.kind)}{!receipt&&' · '+L(row.status)}</small><h2 tabIndex={-1} data-heading>{L(row.templateId)}</h2></div></div>
                <div class="metro-hero-meta"><b>{heroWP} WP</b>{hearing?<small>{tr('自动书面回复槽 ','Auto written reply at slot ')}{hearing.autoWrittenAt}</small>:contract?.status==='offered'&&contract.offerUntil!==undefined?<small>{tr('签约截止槽 ','Sign before slot ')}{contract.offerUntil}</small>:!receipt&&<small>{tr('最后投标槽 ','Last bid slot ')}{row.lastSubmitSlot}</small>}</div>
            </header>
            <div class="metro-detail">
                <section class="metro-sheet metro-brief">
                    <h3><Icon name="book"/><span>{tr('公开要求','Public brief')}</span></h3>
                    <p>{L(row.deliverableKey)}</p>
                    <div class="metro-tags">{row.hardLines.map(k=><strong key={k}>{L(k)}</strong>)}{row.publicTags.map(k=><span key={k}>{L(k)}</span>)}</div>
                    <p>{row.phaseWP.length>1?tr('每期原价','Base per phase'):tr('原价','Base')} {money(row.rawRewardCents)} · {tr('规则系数','Rate')} {row.ruleFactorPermille}‰</p>
                    <p>{row.kind==='public'&&<>{tr('意向区间','Preferred range')} {row.priceRangePermille.join('–')}‰ · </>}{tr('至少 ','Min. ')}{row.minTeamSize}{tr(' 人',row.minTeamSize===1?' person':' people')}</p>
                    {row.workSlots!==undefined&&<small>{row.phaseWP.length}{tr(' 期，每期 ',row.phaseWP.length===1?' phase, ':' phases, ')}{row.workSlots}{tr(' 个工作槽',' work slots each')}</small>}
                    {intel&&<div class="metro-sub">
                        <h3><Icon name="view"/><span>{tr('可选尽调','Optional research')}</span></h3>
                        <label>{tr('调查方向','Research focus')}
                            <select data-field="focus" value={focus} disabled={locked}
                                onChange={e=>change({focus:e.currentTarget.value as typeof focus})}>
                                {focuses.map(k=><option key={k} value={k}>{L(k)}</option>)}
                            </select>
                        </label>
                        <small>{focus==='coffee-chat'?tr('了解预算区间','Estimate the budget range'):focus==='market-research'?
                            tr('了解同行近期负载与公开履约','Check rival workload and public deliveries'):
                            tr('了解方案偏好与验收样例','Learn the preferred approach and acceptance sample')}</small>
                        <div class="metro-pair"><CrewPortrait view={view} id={draft.scout} mood={intel.legal?'focused':'flustered'}/>{actor('scout',tr('派出伙伴','Researcher'))}</div>
                        {timing&&intel.legal&&<p>{tr('报告返回槽 ','Report at slot ')}{timing.reportAt} · {tr('剩余工作槽 ','Work slots left ')}{timing.remainingWorkSlots}
                            {timing.earliestReadySlot!==null&&<small>{tr('按当前安排，预计最早完成槽 ','Earliest expected completion at slot ')}{timing.earliestReadySlot}</small>}</p>}
                        {preview(intel)}
                        <button data-act="scout" disabled={locked||!intel.legal} onClick={()=>void run({...cmd,action:'scout',...scoutArgs})}>{focus==='tech-dd'?tr('派出尽调','Send for review'):tr('安排','Schedule ')+L(focus)}</button>
                        <small>{tr('也可跳过尽调，直接制作样机。','Or skip research and build the demo directly.')}</small>
                    </div>}
                    {city.deployments.filter(x=>x.tenderId===id).map(x=><p key={x.id}>{person(x.actorId)} · {L(x.focus)} · {tr('返回槽 ','Returns at ')}{x.until}</p>)}
                    {reports.map(report=>{
                        const hasVerified=!!(report.constraints?.length||report.riskKeys?.length||report.evidenceId);
                        return <aside key={report.id} data-report={report.kind} class={report.expired?'metro-old':'metro-report'}>
                            <h3>{L(report.kind)} · {person(report.sourceActorId??'')}</h3>
                            <small>{slot}{report.observedAtSlot} – {report.expiresAtSlot} · {tr('置信度','Confidence')} {report.confidencePermille}‰</small>
                            {report.expired?<>
                                <p>{hasVerified?tr('倾向与时效信息已过；以下已核实约束仍随本标有效。','Preference and timing have expired; verified constraints remain valid until close.'):tr('已归档，不计入本轮。','Archived. No longer valid.')}</p>
                                {report.kind==='tech-dd'&&report.evidenceId&&<b>{L(report.evidenceId)}</b>}
                                {report.constraints?.length?<p>{report.constraints.map(L).join(' · ')}</p>:null}
                                {report.riskKeys?.map(k=><p key={k}>{L(k)}</p>)}
                            </>:<>
                                <b>{report.tags?.map(L).join(' · ')}{report.kind==='tech-dd'&&' · '+L(report.evidenceId??'')}</b>
                                {report.ranges.map(x=><p key={x.key}>{x.key==='budget'?(x.perPhase&&row.phaseWP.length>1?tr('每期预算','Budget per phase'):tr('预算区间','Budget range')):L(x.key)} · {x.unit==='cents'?money(x.low)+' – '+money(x.high):x.low+' – '+x.high}</p>)}
                                <p>{report.constraints?.map(L).join(' · ')}</p>
                                {report.riskKeys?.map(k=><p key={k}>{L(k)}</p>)}
                            </>}
                        </aside>;
                    })}
                </section>
                {creating&&<section class="metro-sheet">
                    <h3><Icon name="sliders"/><span>{tr('筹备样机','Prepare demo')}</span></h3>
                    {row.asset&&<div class="metro-reuse" data-prep-kit={row.asset.id}>
                        <button type="button" data-use-kit aria-pressed={!!draft.useKit}
                            disabled={locked||(!row.asset.remaining&&!draft.useKit)} onClick={()=>change({useKit:!draft.useKit})}>
                            <Icon name="book"/>{draft.useKit?tr('取消复用','Remove'):tr('复用','Use')} · {L(row.asset.id)} · {row.asset.remaining}{tr(' 次',' left')}
                        </button>
                        <small>{tr('首次产出时扣 1 次。同一标的不能再用模板承接加项。','Costs 1 on first output. This bid then cannot use a template for extra scope.')}</small>
                    </div>}
                    {row.tiers&&<fieldset class="metro-segment-group" data-field="tier">
                        <legend>{tr('投入档位 · 目标比例与质量修正','Investment · scope and quality')}</legend>
                        <div class="metro-segmented" role="group" aria-label={tr('投入档位','Investment')}>
                            {row.tiers.map(v=><button class="metro-seg-btn" data-option={v.id} key={v.id}
                                disabled={locked} aria-pressed={draft.tier===v.id} onClick={()=>change({tier:v.id})}>
                                <b>{L(v.id)}</b><small>{v.ratioPermille/10}% · Q {signed(v.quality)}</small>
                            </button>)}
                        </div>
                    </fieldset>}
                    <fieldset class="metro-segment-group" data-field="style">
                        <legend>{tr('方案定位','Approach')}</legend>
                        <div class="metro-segmented" role="group" aria-label={tr('方案定位','Approach')}>
                            {(['technical','experience','local'] as const).map(k=><button type="button" class="metro-seg-btn" data-option={k} aria-pressed={draft.style===k} disabled={locked} key={k} onClick={()=>change({style:k})}>{L(k)}</button>)}
                        </div>
                    </fieldset>
                    {city.previousDemoTeam&&<div class="metro-reuse">
                        <button type="button" data-previous-team disabled={locked} onClick={fillLastTeam}>
                            {tr('沿用上次样机阵容','Use last demo team')} · {city.previousDemoTeam.map(m=>person(m.character)).join(' + ')}
                        </button>
                        <small role="status" data-team-note>
                            {draft.filled?.slot===city.slot?<>{draft.filled.count?
                                tr('已预填并重新校验，请核对后确认。','Team checked. Review the draft before confirming.'):
                                tr('上次成员均不可用，原草稿未改。','Previous team unavailable. Your draft is unchanged.')}
                                {!!draft.filled.skipped.length&&tr(' 已跳过 ',' Skipped ')+draft.filled.skipped.map(person).join(' · ')}</>:
                                tr('只预填可用成员与算力模式，不会派工或投标。','Fills available workers and modes only. No assignment or bid.')}
                        </small>
                    </div>}
                    <div class="metro-pair"><CrewPortrait view={view} id={draft.first} mood={demoMood}/>{actor('first',tr('执行人','Worker'))}{mode('mode')}</div>
                    <div class="metro-pair">{draft.second&&<CrewPortrait view={view} id={draft.second} mood={demoMood}/>}{actor('second',tr('第二位执行人','Second worker'),true)}{draft.second&&mode('otherMode')}</div>
                    {quote}
                </section>}
                {creating&&<section class="metro-sheet metro-estimate">
                    <h3><Icon name="spark"/><span>{tr('预计投入','Expected investment')}</span></h3>
                    {draft.style==='local'&&<p>{tr('选择本地方案后，签约各期均须本地执行。','A local bid commits every phase to local execution.')}</p>}
                    <p>{tr('本地容量','Local capacity')} {view.localCapacity} U · {tr('云端余额','Cloud balance')} {view.quota} + {view.purchased} T</p>
                    <p>{tr('符合专长且实际产出 >0 WP 时可获能力证明（完工后核实）。','Verified evidence is awarded on completion if a matching specialist contributes >0 WP.')}</p>
                    {hint&&<small data-kit-requirements>{L(hint.id)} · {software} · {hint.researched?tr('已研发','Researched'):tr('待研发','Research required')}
                        {tr('。样机完工前完成研发，取得专长证明且原始质量达到 ',' · Research by completion, verify specialty and reach raw quality ')}
                        {hint.pass}{tr('，落标或完成履约后可留存。',' to retain after a loss or fulfillment.')}</small>}
                    <small>{tr('预览假设无突发事件且正式合同优先。','Estimates assume no events and prioritize signed work.')}</small>
                    <div class="metro-work-summary" aria-live="polite">
                        {current?.targetWP!==undefined&&<b data-demo-target>{L(draft.tier)} · {current.targetWP} WP</b>}
                        {current?.savedWP&&<strong data-saved-wp>{tr('已减准备量 ','Preparation reduced by ')}{current.savedWP} WP</strong>}
                        <p>{tr('单人','Solo')} · {forecast(one)}</p>
                    {pair&&<p>{tr('双人','Pair')} (+{person(pair)}) · {forecast(two)}</p>}
                    </div>
                    {skippedMember&&<p class="metro-warn" data-preempt-warn={skippedMember}>{tr(`预计 1 人槽即可完工，按序靠后的 ${person(skippedMember)} 可能 0 产出且不计入证明。`,`Expected to finish in 1 person-slot; ${person(skippedMember)} (later in dispatch order) may contribute 0 WP and miss evidence.`)}</p>}
                    {current&&preview(current)}
                    <button class="primary" data-act="start-demo" disabled={locked||!current?.legal} onClick={()=>void run({...cmd,action:'start-demo',...demo})}>{tr('确认制作','Start demo')}</button>
                </section>}
                {(cost||bid)&&<section class="metro-sheet">
                    <h3><Icon name="bolt"/><span>{tr('投入与报价','Investment and bid')}</span></h3>
                    {cost&&<>
                        {cost.demoTargetWP!==undefined&&<p>{row.tier&&L(row.tier)+' · '}{cost.demoProgressWP} / {cost.demoTargetWP} WP · {cost.evidence==='verified'?tr('专长已验证','Specialty verified'):cost.evidence==='pending'?tr('预计可取得证明','Evidence pending'):tr('无专长证明','No specialty proof')}</p>}
                        {hint?.rawQuality!==undefined&&(()=>{
                            const unmet=[
                                !hint.researched?tr('未研发 '+software,'Needs '+software):null,
                                cost.evidence!=='verified'?tr('缺专长证明','No specialty proof'):null,
                                hint.rawQuality<hint.pass?tr('质量未达标','Below quality line'):null
                            ].filter((x):x is string=>!!x);
                            return <small data-kit-grade data-qualified={String(hint.qualified)}>{L(hint.id)} · {tr('原始质量','Raw quality')} {hint.rawQuality} / {hint.pass}
                                {' · '}{hint.qualified?tr('符合留存条件','Eligible for retention'):unmet.join(' · ')||tr('未满足研发、专长或质量要求','Research, proof or quality requirement unmet')}</small>;
                        })()}
                        {row.asset?.savedWP&&<p data-kit-debit>{L(row.asset.id)} · −{row.asset.savedWP} WP · {row.asset.usedAt===undefined?
                            tr('尚未扣次','Not yet used'):tr('扣次槽 ','Used at slot ')+row.asset.usedAt} · {tr('余 ','Left ')}{row.asset.remaining}</p>}
                        {row.partners&&!row.duoReply&&<p data-partners={row.partners.id}>{row.partners.actors.map(a=>person(a.actorId)).join(' + ')}
                            {' · '}{creating||bid||hearing||row.status==='submitted'?tr('共同制作。两人一起答辩可补充一次证明。','Co-created. Present together for a one-time evidence bonus.'):tr('共同制作','Co-created')}</p>}
                        {row.duoReply&&<div class="metro-letter-body" data-partner-spoke>
                            <CrewPortrait view={view} id={row.duoReply.actorId} mood="happy"/>
                            <div><b>{person(row.duoReply.actorId)} · {tr('第 ','Round ')}{row.duoReply.round}{tr(' 问','')} · D +1</b><p>{L(row.duoReply.key)}</p></div>
                        </div>}
                        {cost.offlineRun&&<p data-offline-run>{tr('离线运行记录已验证','Offline run verified')}</p>}
                        {cost.localCommitment&&!localOnly&&<small>{tr('已承诺全程本地履约','All phases committed to local execution')}</small>}
                        <p>{personSlots(cost.actorSlots)} · {money(cost.spentCents)} · {cost.quotaUsed} T</p>
                    </>}
                    <small>{tr('本地容量','Local capacity')} {view.localCapacity} U · {tr('云端余额','Cloud balance')} {view.quota} + {view.purchased} T</small>
                    {demoStops.map((f,i)=><p class="metro-warn metro-stop-row" key={i}>{f.actorId&&<CrewPortrait view={view} id={f.actorId} mood="flustered"/>}<span>{resolveReasonCopy(f.reason,english)} · {person(f.actorId??'')} · {tr('缺少 ','Short by ')}{f.amount} {f.unit==='quota'?'T':'U'}</span></p>)}
                    {ledger.length>0&&<details><summary>{tr('近期样机流水','Recent demo usage')}</summary>{ledger.map((x,i)=><p key={i}>{slot}{x.slot} · {person(x.character)} · {x.units} {x.mode==='local'?'U':'T'} · ¥{x.electricity.toFixed(2)}</p>)}</details>}
                    {bid&&quotePlan&&<>
                        {row.submittedPricePermille!==undefined&&<p data-current-price>{tr('已投报价','Submitted quote')} · {row.submittedPricePermille}‰ · {sealed&&money(sealed.feeCents)}</p>}
                        {quote}{preview(quotePlan)}
                        <button class="primary" data-act={bid} disabled={locked||!quotePlan.legal||row.submittedPricePermille===draft.price} onClick={()=>void run({...cmd,action:bid,pricePermille:draft.price})}>{bid==='submit-bid'?tr('提交投标','Submit bid'):tr('确认改价','Revise bid')}</button></>}
                    {row.actions.includes('abandon-demo')&&<button disabled={locked} data-request="abandon-demo" onClick={()=>request('abandon-demo')}>{tr('放弃样机','Abandon demo')}</button>}
                    {row.actions.includes('withdraw-bid')&&<button disabled={locked} data-request="withdraw-bid" onClick={()=>request('withdraw-bid')}>{tr('撤回报价','Withdraw bid')}</button>}
                </section>}
                {hearing&&<section class="metro-sheet metro-main">
                    <h3 class="metro-question">{seal&&<SafeImg src={seal} className="metro-face"/>}<span>{L(row.orgId)} · {tr('第 ','Round ')}{hearing.round} / {hearing.maxRounds}</span></h3>
                    <p data-prompt={hearing.promptId}>{L(hearing.promptId)}</p>
                    {hearing.delta!==undefined&&<small>{tr('已累计答辩分','Hearing points so far')} {signed(hearing.delta)}</small>}
                    {hearing.attending&&<p>{tr('本槽沿用原出席人，不重复扣精力。','Same speakers this slot. No extra energy charge.')}</p>}
                    <b>{tr('自动书面回复槽 ','Automatic written reply at ')}{hearing.autoWrittenAt} · {hearing.autoWrittenAt-city.slot}{tr(' 槽后',hearing.autoWrittenAt-city.slot===1?' slot left':' slots left')}</b>
                    <div class="metro-pair"><CrewPortrait view={view} id={draft.speaker} mood={speakerMood}/>{actor('speaker',tr('主讲','Speaker'))}{draft.lead&&<CrewPortrait view={view} id={draft.lead} mood={speakerMood}/>}{actor('lead',tr('搭档','Partner'),true)}</div>
                    {defenseRows.map(({optionId,args,p})=><article class="metro-answer" key={optionId}>
                        <b>{L(optionId)}</b>
                        {p.signability?.speaker&&<small>{person(p.signability.speaker.actorId)} · {L(p.signability.speaker.key)}</small>}
                        {p.legal&&p.signability?.duo&&<small>{L(p.signability.duo.key)}</small>}
                        {optionId==='written'&&hearing.round<hearing.maxRounds&&<small>{tr('保留当前承诺并结束余下问答。','Keep current commitments and skip the remaining questions.')}</small>}
                        {optionId==='quote-later'&&<small>{tr('只保留后续商业线索，不增加本合同承诺或收入。','Only a future lead. No additional work or income in this contract.')}</small>}
                        {terms(p)}
                        <button data-answer={optionId} disabled={locked||!p.legal||(optionId!=='written'&&p.signability?.canSignNow===false)} onClick={()=>void run({...cmd,action:'defend-round',...args})}>
                            {optionId==='written'?tr('免费书面维持原约','Keep terms in writing · free'):tr('确认答复','Confirm response')}
                        </button>
                    </article>)}
                </section>}
                {receipt&&<section class="metro-sheet metro-receipt" data-result={receipt.outcome}>
                    <div class="metro-seal-row">
                        <span class="metro-seal" data-event={receipt.eventId} data-just-signed={justSignedId===row.tenderId?'true':undefined}>{(receipt.outcome==='signed'||receipt.outcome==='fulfilled')&&<SafeImg src={stampSealCrestArt} className="metro-seal-crest" ariaHidden/>}<span>{L(receipt.outcome)}</span></span>
                        {fulfilledActor&&<CrewPortrait view={view} id={fulfilledActor} mood="happy"/>}
                    </div>
                    {receipt.outcome==='not-selected'&&receipt.actionableKeys[0]&&<p>{tr('下次可改进 · ','For next time · ')}{L(receipt.actionableKeys[0])}</p>}
                    <small>{tr('已投入','Spent')} · {personSlots(receipt.cost.actorSlots)} · {money(receipt.cost.spentCents)} · {receipt.cost.quotaUsed} T</small>
                    {receipt.outcome==='selected'&&<p>{tr('尚未签约，已收预付 ¥0。','No contract yet. Advance received ¥0.')}</p>}
                    {receipt.outcome==='signed'&&<p>{tr('实收预付','Advance received')} {money(receipt.advanceCents)}</p>}
                    {receipt.trustDelta!==undefined&&<p>{L('T')} {signed(receipt.trustDelta)}</p>}
                    {receipt.reusable.map(x=><small key={x.id} data-earned={x.id}>{x.kind==='evidence'?tr('已取得能力证明','Verified evidence'):
                        tr('留存模板 · ','Template saved · ')+L(x.id)}</small>)}
                    {receipt.outcome==='failed'&&<p>{L(letter+'.failed')}</p>}
                    {onTimeThanks?<p class="metro-thanks">{L(letter+'.thanks')}</p>:receipt.outcome==='fulfilled'&&<p>{tr('合同已签收结案（逾期交付）。','Contract settled (late delivery).')}</p>}
                    {receipt.own&&<details>
                        <summary>{tr('本方得分','Our score')} {receipt.own.total}</summary>
                        {receipt.own.parts.map(x=><div class="metro-score" key={x.key}><span>{x.key} · {L(x.key)}</span><b>{x.value} / {x.max}</b></div>)}
                        {positiveOutcome&&receipt.actionableKeys[0]&&<small>{tr('复盘提示 · ','Note · ')}{L(receipt.actionableKeys[0])}</small>}
                    </details>}
                    {receipt.winner&&<small class="metro-winner-line"><OrgEmblem id={receipt.winner.orgId}/><span>{receipt.outcome==='declined'||receipt.outcome==='expired'?tr('评标时初选','Initial selection'):tr('获选方','Selected')} · {L(receipt.winner.orgId)} · {receipt.winner.total}</span></small>}
                    {receipt.successorOrgId&&<small class="metro-winner-line" data-successor={receipt.successorOrgId}><OrgEmblem id={receipt.successorOrgId}/><span>{tr('顺延承接','Reassigned to')} · {L(receipt.successorOrgId)}</span></small>}
                    {receipt.outcome==='not-selected'&&<button onClick={()=>choose(null)}>{tr('查看其他机会','Browse opportunities')}</button>}
                </section>}
                {contract&&<section class="metro-sheet metro-contract">
                    <h3><Icon name="check"/><span>{tr('合同总额','Contract total')} · {money(contract.totalFeeCents)}</span></h3>
                    {row.sourceStudio&&<p>{tr('接力来源','Hand-off from')} · {L(row.sourceStudio)}</p>}
                    <p>{L(contract.orgId)} · {L(contract.sourceKind)} · {contract.pricePermille}‰</p>
                    {source&&<p>{tr('源项目','Source')} · {L(source.templateId)}{contract.sourcePhase!==undefined&&' · '+tr('第 ','Phase ')+(contract.sourcePhase+1)+tr(' 期','')}</p>}
                    {row.sourceStudio&&<p>{tr('接手范围','Handoff scope')} {contract.shareWP.taken} / {contract.shareWP.total} WP</p>}
                    <p>{contract.localOnly?tr('所有期次限本地执行，换队同样适用。','Local only for all phases and replacement teams.'):tr('履约可选云端或本地。','Use cloud or local for delivery.')}</p>
                    <p>{tr('签约预付','Deposit')} {contract.advancePermille}‰ · {contract.status==='offered'?tr('仅首期，签约后另行派人。','Phase 1 only. Assign a team after signing.'):tr('仅首期。','Phase 1 only.')}</p>
                    {contract.offerUntil!==undefined&&contract.status==='offered'&&<b>{tr('签约截止槽 ','Sign before slot ')}{contract.offerUntil}</b>}
                    {contract.scopeAssetId&&contract.status!=='offered'&&<p data-kit-signed>{L(contract.scopeAssetId)} · {tr('签约已扣 1 次','1 use spent at signing')}</p>}
                    {contract.deadline!==undefined&&<p>{tr('交付截止槽 ','Due slot ')}{contract.deadline}</p>}
                    {contract.phases.map(p=><section key={p.index} class="metro-phase" data-phase={p.index} data-status={p.status}>
                        <h4><span>{tr('第 ','Phase ')}{p.index+1}{tr(' 期','')} · {p.workSlots}{tr(' 工作槽',' work slots')}</span><b>{money(p.feeCents)}</b></h4>
                        <small>{({
                            delivered:tr('本期已交付','Delivered'),failed:tr('本期违约','Breached'),
                            active:tr('本期执行中','In progress'),accepted:tr('待派人','Ready to assign'),
                            review:tr('待验收','Ready for review'),cancelled:tr('前期违约，已取消','Cancelled after breach'),
                            pending:tr('尚未开始','Upcoming'),waiting:tr('等待开工，起始槽 ','Waiting until slot ')+p.resumeAt
                        })[p.status]}</small>
                        {p.settledCents!==undefined&&p.collectedCents!==undefined&&<div data-settled>
                            <span>{slot}{p.settlementSlot} · {tr('实际结算','Actual settlement')} <b>{flowMoney(p.settledCents)}</b></span>
                            {p.adjustmentCents!==undefined&&p.adjustmentCents!==0&&<span data-adjustment>
                                {tr('已含评级、时限等调整','Includes rating, timing and other adjustments')} {flowMoney(p.adjustmentCents)}
                            </span>}
                            <strong data-collected>{p.advanceCents?tr('本期合计（含预付）','Phase total incl. advance'):tr('本期合计','Phase total')} {flowMoney(p.collectedCents)}</strong>
                        </div>}
                        <dl class="metro-facts">
                        <div><dt>{tr('签约工作量','Contract scope')}</dt><dd>{p.committedWP} WP</dd></div>
                        <div><dt>{tr('返工','Rework')}</dt><dd>{p.reworkWP} WP</dd></div>
                        <div><dt>{tr('约定预付','Agreed advance')}</dt><dd>{money(p.advanceCents)}</dd></div>
                        <div><dt>{tr('正常尾款','Normal balance')}</dt><dd>{money(p.normalFinalCents)}</dd></div>
                        <div><dt>{tr('违约退还','Refund on breach')}</dt><dd>{money(p.breachRefundCents)}</dd></div>
                        <div><dt>{tr('违约罚金','Penalty')}</dt><dd>{money(p.breachPenaltyCents)}</dd></div>
                        </dl>
                    </section>)}
                    {signPlan&&<>{terms(signPlan)}
                        <button class="primary" data-act="confirm-contract" disabled={locked||!signPlan.legal||!signPlan.signability?.canSignNow} onClick={()=>void run({...cmd,action:'confirm-contract'})}>{tr('确认签约','Sign contract')}</button>
                        <button disabled={locked} data-request="decline-contract" onClick={()=>request('decline-contract')}>{tr('拒签','Decline contract')}</button></>}
                    {contract.jobId&&contract.status==='signed'&&<button class="primary" data-act="assign" onClick={()=>assign(contract.jobId!)}>{contract.phases.some(p=>p.status==='accepted')?tr('派人 · 前往工作台','Assign team · Workbench'):tr('前往工作台','Open workbench')}</button>}
                </section>}
            </div>
        </>;
    }
    return <Dialog system className="metro-dialog" english={english} title={tr('算力城','Silicon Metro')} close={goBack} returnFocus={returnFocus}>
        <div class="metro" lang={english?'en':'zh-CN'} ref={region} data-stage={t?.status??'directory'}>
            {confirm?<section class="metro-sheet">
                <h3>{(confirm==='close'||confirm==='campus')?tr('关闭将清空未提交的选择。','Closing clears your unsent selections.'):
                    tr('确认放弃这次机会？已消耗的时间与费用不会退还。','Give up this opportunity? Time and costs already spent are not refunded.')}</h3>
                {confirm!=='close'&&t?.investment&&<p>{tr('已消耗','Spent')} · {personSlots(t.investment.actorSlots)} · {money(t.investment.spentCents)} · {t.investment.quotaUsed} T</p>}
                <button data-cancel onClick={cancel}>{tr('返回','Go back')}</button>
                <button class="metro-danger-btn" disabled={busy} data-confirm={confirm} onClick={()=>{
                    if(confirm==='close')close();
                    else if(confirm==='campus')campus();
                    else if(t)void run({type:'city',action:confirm,tenderId:t.tenderId,expectedVersion:t.tenderVersion});
                }}>{tr('确认','Confirm')}</button>
            </section>:<>
                <nav class="metro-bar">
                    {t&&<button data-act="directory" onClick={()=>choose(null)}><Icon name="back"/><span>{tr('名册','Directory')}</span></button>}
                    <b class="metro-clock" aria-live="polite"><Icon name={city.slot%4===0?'dawn':city.slot%4===1?'noon':city.slot%4===2?'dusk':'moon'}/><span>{periodText(city.slot,english)}</span><small class="metro-slot-tag">{slot}{city.slot}</small></b>
                    <div class="metro-ledger-pill" aria-label={tr('当前工作室资源','Current studio resources')}>
                        <span class={view.liquidCash<0?'metro-warn':undefined}><Icon name="wallet"/>¥{view.cash.toFixed(0)}</span>
                        <span><Icon name="chip"/>{view.localCapacity}U</span>
                        <span><Icon name="bolt"/>{(view.quota+view.purchased).toFixed(0)}T</span>
                    </div>
                    <button class="metro-language" onClick={toggleLanguage}><Icon name="locale"/><span>{english?'中文':'EN'}</span></button>
                    <button data-act="advance" data-urgent={urgentReviewId?'true':undefined} title={urgentReviewId?tr('有待验收委托即将逾期，推进可能按违约结算','A commission awaiting review is due now; advancing risks breach'):undefined} disabled={locked} onClick={()=>void run({type:'advance'})}><Icon name="play"/><span>{tr('推进一槽','Advance')}</span></button>
                </nav>
                {urgentReviewId&&<div class="metro-urgent-review" role="alert"><span>{tr('有待验收委托即将逾期，直接推进可能按违约结算。','A commission awaiting review is due now. Advancing may settle it as breached.')}</span><button class="primary" onClick={()=>assign(urgentReviewId)}>{tr('先去验收','Review first')}</button></div>}
                <div role="status" aria-live="polite">{error||(changedBid?tr('已更新报价','Bid updated'):'')}</div>
                {warning&&<button class="metro-warn" onClick={openSaves}>{tr('保存告警 · 查看存档','Save alert · Open saves')}</button>}
                {t?detail(t):directory}
            </>}
        </div>
    </Dialog>;
}
