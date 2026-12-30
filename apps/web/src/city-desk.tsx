import {QuoteControls} from './city-quote.js';
import {CampusSwitch} from './metro-map.js';
import {MetroPanorama} from './metro-panorama.js';
import {NegotiationTheater} from './negotiation-theater.js';
import {rigId} from './art/appearance.js';
import {resolveAvatarArt} from './art/portrait-resolver.js';
import {storyClientArt} from './story-art.js';
import {stampSealCrestArt} from './generated-art.js';
import {Icon} from './icons.js';
import {GameGlyph} from './game-glyphs.js';
import {hasReasonCopy,resolveReasonCopy} from './experience-ui-copy.js';
import {
    buildTipText,
    formatCalendarRange,
    formatCalendarSlot,
    formatConfidencePermille,
    formatDiscountPermille,
    formatDiscountRangePermille,
    formatRatioPermille,
    formatSlotDuration
} from './tooltip-copy.js';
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
    onContractSigned?:((orgId:string,actorId:string)=>void)|undefined;
};
const labels:Record<string,Pair>={
    light:['空闲','Light'],steady:['有余力','Steady'],busy:['繁忙','Busy'],full:['满载','Full'],
    'on-time':['按时交付','On time'],late:['延期','Late'],
    'pressure-scope':['范围易变','Scope risk'],'pressure-deadline':['工期紧张','Tight deadline'],
    'pressure-budget':['预算收紧','Budget pressure'],'pressure-compliance':['合规优先','Compliance'],
    MaintenanceStarted:['承接外区维护','Maintenance started'],MaintenanceIncome:['维护回款','Maintenance income'],
    StudioSubcontracted:['提前分包','Shared overflow'],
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
    if(key.startsWith('max-'))return (en?'Cap ':'上限 ')+formatDiscountPermille(Number(key.slice(4)),en);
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
    const src=orgEmblemArt(id);
    if(!src){
        return <span class={`metro-org-emblem is-${size} is-fallback-crest`} aria-hidden="true"><GameGlyph name="team" size={size==='md'?18:14}/></span>;
    }
    return <SafeImg src={src} className={`metro-org-emblem is-${size}`}/>;
}

export function CityDesk({initialTenderId,api,city,view,english,busy,send,lastError,next,close,campus,assign,toggleLanguage,returnFocus,warning,openSaves,onStamp,onContractSigned}:Props){
    const tr=(a:string,b:string)=>english?b:a,L=(key:string)=>cityTitle(key,english);
    const personSlots=(n:number)=>String(n)+tr(' 人次',n===1?' actor-period':' actor-periods');
    const [mode,setMode]=useState<'panorama'|'list'>('panorama');
    const [selected,setSelected]=useState<string|null>(()=>city.tenders.find(t=>t.tenderId===initialTenderId)?.tenderId??null);
    const [drafts,setDrafts]=useState<Record<string,Draft>>({});
    const [confirm,ask]=useState<'withdraw-bid'|'abandon-demo'|'decline-contract'|'campus'|'close'|null>(null);
    const [error,fail]=useState('');
    const [changedBid,setChangedBid]=useState<string|null>(null);
    const [justSignedId,setJustSignedId]=useState<string|null>(null);
    const [hearingBriefPeek,setHearingBriefPeek]=useState(false);
    const region=useRef<HTMLDivElement>(null),posting=useRef(false),last=useRef(initialTenderId??'');
    const t=city.tenders.find(row=>row.tenderId===selected);
    const when=(s:number,includeDelta=false)=>formatCalendarSlot(s,english,city.slot,{compact:true,includeDelta});
    const locked=busy||!!next.blocked;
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
        ask(null);setChangedBid(null);setJustSignedId(null);setHearingBriefPeek(false);setSelected(id);fail('');
    };
    const cancel=()=>{restoreConfirm.current=confirm;ask(null);};
    const request=(action:NonNullable<typeof confirm>)=>{rememberDirectory();ask(action);};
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
            const selector=kind==='org'?'.metro-orgs [data-tender]':kind==='tasks'?'.metro-tasks [data-tender],[data-tender]':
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
            else if(cmd.type==='city'&&cmd.action==='confirm-contract'){
                setJustSignedId(cmd.tenderId);
                onStamp?.();
                const signedTender=city.tenders.find(x=>x.tenderId===cmd.tenderId);
                const leadActor=view.actors[0]?.id??'qwen';
                if(signedTender)onContractSigned?.(signedTender.orgId,leadActor);
            }
            return true;
        }finally{posting.current=false;}
    };
    const hasAction=(row:CityTenderView)=>['open','building','ready','submitted','hearing','offered','signed'].includes(row.status);
    const deadlines=new Map<string,typeof city.todos>();
    for(const todo of city.todos)deadlines.set(todo.tenderId,[...(deadlines.get(todo.tenderId)??[]),todo]);
    const openRows=city.tenders.filter(hasAction),archive=city.tenders.filter(x=>!hasAction(x));
    const hasUnsentDrafts=Object.keys(drafts).some(id=>openRows.some(r=>r.tenderId===id));
    const goBack=()=>{if(confirm)cancel();else if(selected)choose(null);else if(hasUnsentDrafts)request('close');else close();};
    const rowButton=(row:CityTenderView)=><button type="button" key={row.tenderId} class="metro-row" data-tender={row.tenderId} onClick={e=>choose(row.tenderId,e.currentTarget)}>
        <span class="metro-row-lead"><OrgEmblem id={row.orgId}/><span><small>{L(row.orgId)}{!hasAction(row)&&' · '+when(row.postedAt)}</small><b>{L(row.templateId)}</b></span></span><span>{L(row.status)} ›</span>
    </button>;
    const districts=[...new Set(city.orgs.map(o=>o.districtId))];
    const news=city.news.filter(x=>x.orgId&&x.slot>=city.week.start).slice(-5).reverse();

    const directory=<>
        <CampusSwitch english={english} metro open={()=>hasUnsentDrafts?request('campus'):campus()}/>
        <LeadMessage view={view} english={english} note={city.lead?{lead:city.lead,locked,respond:(choice,origin)=>{
            const lead=city.lead!;
            if(lead.kept){choose(lead.tenderId,origin);return true;}
            return run({type:'city',action:'respond-lead',leadId:lead.leadId,expectedVersion:lead.leadVersion,choice},origin);
        }}:undefined}/>

        {mode==='panorama'?(
            <>
                <h2 data-heading tabIndex={-1} class="sr-only">{tr('算力城街区沙盘','Silicon Metro Panorama')}</h2>
                <MetroPanorama
                    city={city}
                    view={view}
                    english={english}
                    labelFor={L}
                    orgEmblemFor={orgEmblemArt}
                    onSelectTender={(id,origin)=>choose(id,origin)}
                    onSwitchToList={()=>setMode('list')}
                />
                <div class="metro-grid">
                    <section class="metro-sheet metro-tasks">
                        <h3><Icon name="briefcase"/><span>{tr('待办与进行中','Active & due next')}</span></h3>
                        {Array.from(deadlines,([id,items])=>{
                            const row=city.tenders.find(x=>x.tenderId===id)!;
                            const trip=city.deployments.find(d=>d.tenderId===id);
                            return <button type="button" key={id} class="metro-row" data-tender={id} onClick={e=>choose(id,e.currentTarget)}>
                                <span class="metro-row-lead"><OrgEmblem id={row.orgId}/><span><small>{L(row.orgId)}</small><b>{L(row.templateId)}</b></span></span>
                                <span>{items.map(todo=><span key={todo.kind} class="metro-due">
                                    {todo.kind==='scout-return'&&trip?person(trip.actorId)+' · '+L(trip.focus):L(todo.kind)}
                                    {' · '}{when(todo.dueSlot,true)} ›
                                </span>)}</span>
                            </button>;
                        })}
                        {openRows.filter(r=>!deadlines.has(r.tenderId)).map(rowButton)}
                        {!deadlines.size&&!openRows.length&&<small>{tr('暂无进行中标书','No active tenders')}</small>}
                    </section>
                    <section class="metro-sheet">
                        <CityDigest view={view} city={city} english={english} title={L} open={choose}/>
                        {archive.length>0&&<><h3><Icon name="book"/><span>{tr('往期归档','Archive')}</span></h3>{archive.slice().reverse().slice(0,4).map(rowButton)}</>}
                    </section>
                </div>
            </>
        ):(
            <>
                <header class="metro-hero">
                    <div class="metro-hero-title"><h2 data-heading tabIndex={-1}>{tr('机构名册简表','Compact Directory')}</h2></div>
                    <button type="button" class="ui3-metro-list-switch" data-directory-mode="panorama" onClick={()=>setMode('panorama')}>
                        <GameGlyph name="map" size={15}/> {tr('水彩沙盘','Panorama')}
                    </button>
                </header>
                <CityDigest view={view} city={city} english={english} title={L} open={choose}/>
                <div class="metro-grid">
                    <section class="metro-sheet metro-tasks">
                        <h3><Icon name="briefcase"/><span>{tr('最近截止','Due next')}</span></h3>
                        {Array.from(deadlines,([id,items])=>{
                            const row=city.tenders.find(x=>x.tenderId===id)!;
                            const trip=city.deployments.find(d=>d.tenderId===id);
                            return <button type="button" key={id} class="metro-row" data-tender={id} onClick={e=>choose(id,e.currentTarget)}>
                                <span class="metro-row-lead"><OrgEmblem id={row.orgId}/><span><small>{L(row.orgId)}</small><b>{L(row.templateId)}</b></span></span>
                                <span>{items.map(todo=><span key={todo.kind} class="metro-due">
                                    {todo.kind==='scout-return'&&trip?person(trip.actorId)+' · '+L(trip.focus):L(todo.kind)}
                                    {' · '}{when(todo.dueSlot,true)} ›
                                </span>)}</span>
                            </button>;
                        })}
                        {openRows.filter(r=>!deadlines.has(r.tenderId)).map(rowButton)}
                        {news.length>0&&<div class="metro-news"><h3>{tr('街区动态','Town news')}</h3>
                            {news.map(n=><p key={n.eventId}><small>{when(n.slot)}</small> {L(n.orgId!)} · {L(n.kind)}
                                {n.facts.map(f=>f.unit==='work'&&<strong key={f.reason}> · {f.amount} WP</strong>)}</p>)}
                        </div>}
                        {archive.length>0&&<><h3><Icon name="book"/><span>{tr('来信与历史','History')}</span></h3>{archive.slice().reverse().map(rowButton)}</>}
                    </section>
                    <section class="metro-sheet metro-orgs">
                        <h3><Icon name="people"/><span>{tr('客户与同行','Clients & studios')}</span></h3>
                        <div class="metro-atlas is-districts">
                        {districts.map(district=><section key={district} data-district={district}>
                            <h4>{L(district)}</h4>
                            {city.orgs.filter(o=>o.districtId===district).map(o=><details key={o.orgId} data-org={o.orgId}>
                            <summary><span class="metro-org-head"><OrgEmblem id={o.orgId}/><b>{L(o.orgId)}</b></span><span>{o.trust?`♥ ${o.trust.value}`:L(o.publicLoad??'unpublished')}</span></summary>
                            {openRows.filter(r=>r.orgId===o.orgId).map(rowButton)}
                            {o.role==='client'&&<p>{L(o.orgId+'.story')}</p>}
                            {o.lastCooperation&&<p>{when(o.lastCooperation.slot)} · {L(o.lastCooperation.outcome)}</p>}
                            {o.trust?.changes.map((x,i)=><p key={i}>{when(x.slot)} · {L(x.reasonKey)} {signed(x.delta)}</p>)}
                            {o.publicHistory.slice(-3).map(h=><p key={h.tenderId}>{when(h.slot)} · {h.winnerOrgId?L(h.winnerOrgId):'—'}{h.delivery&&' · '+L(h.delivery)}</p>)}
                        </details>)}
                        </section>)}
                        </div>
                    </section>
                </div>
            </>
        )}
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

        /* Zero-<select> avatar chip picker */
        const actorPicker=(field:'scout'|'first'|'second'|'speaker'|'lead',label:string,optional=false)=>{
            const isDisabled=locked||((field==='speaker'||field==='lead')&&!!hearing?.attending);
            return (
                <div class="ui3-avatar-picker" data-field={field} role="group" aria-label={label}>
                    {optional&&(
                        <button type="button" class="ui3-actor-chip"
                            aria-pressed={!draft[field]}
                            disabled={isDisabled}
                            onClick={()=>change({[field]:''})}>
                            <span>{tr('单人','Solo')}</span>
                        </button>
                    )}
                    {view.actors.map(a=>(
                        <button type="button" key={a.id} class="ui3-actor-chip"
                            aria-pressed={draft[field]===a.id}
                            disabled={isDisabled}
                            data-tip={buildTipText({
                                title:`${label} · ${person(a.id)}`,
                                tag:`⚡ ${a.energy}`,
                                lines:[a.busy?tr('当前有在途安排','Currently occupied'):tr('当前空闲可派','Available')]
                            })}
                            onClick={()=>{
                                const patch:Partial<Draft>={[field]:a.id};
                                if(field==='first')patch.mode=actorMode(a.id);
                                if(field==='second')patch.otherMode=actorMode(a.id);
                                change(patch);
                            }}>
                            <img src={resolveAvatarArt(rigId(view,a.id))} alt=""/>
                            <span>{a.id==='bluewhale_flash'?'Flash':person(a.id)}</span>
                        </button>
                    ))}
                </div>
            );
        };

        /* Zero-<select> deployment mode paddle */
        const modePicker=(field:'mode'|'otherMode')=>(
            <div class="ui3-seg-pills" data-field={field} role="group" aria-label={tr('部署模式','Deployment mode')}>
                {(['local','cloud'] as const).map(m=>(
                    <button type="button" key={m}
                        aria-pressed={draft[field]===m}
                        disabled={locked||(localOnly&&m==='cloud')}
                        onClick={()=>change({[field]:m})}>
                        <GameGlyph name={m==='local'?'mode-local':'mode-cloud'} size={14}/> {m==='local'?tr('本地','Local'):tr('云端','Cloud')}
                    </button>
                ))}
            </div>
        );

        const preview=(p:CityPreview)=><div class="metro-plan">
            {p.costs.map(x=><small key={x.actorId}>{person(x.actorId??'')} · ✦−{x.amount}</small>)}
            {p.constraints.map((f,i)=><small class="metro-warn" key={i}>{L(f.reason)} {f.actorId&&person(f.actorId)} {f.amount}{f.unit==='quota'?' T':f.unit==='capacity'?' U':''}</small>)}
        </div>;

        const termsSummaryLines=(p:CityPreview):string[]=>{
            const s=p.signability;
            if(!s)return [];
            const lines:string[]=[];
            if(s.scopeAssetId)lines.push(`${L(s.scopeAssetId)} · ${tr('签约扣 1 次','Uses 1 kit')}`);
            if(s.duo&&p.legal)lines.push(`${person(s.duo.actorId)} · ${tr('搭档证明 +1','Partner proof +1')}`);
            lines.push(`${tr('首期','Phase 1')}: ${s.firstPhaseWPBefore} → ${s.firstPhaseWP} WP`);
            lines.push(`${tr('总工作量','Total')}: ${s.totalWPBefore} → ${s.totalWP} WP`);
            if(row.kind==='public')lines.push(`${tr('工期余量','Slack')}: ${s.slackBefore} → ${s.slackAfter} ${tr('时段','periods')}`);
            if(s.advanceAfter!==undefined&&s.advancePermille!==undefined)lines.push(`${tr('签约预付','Deposit')}: ${money(s.advanceAfter)} (${formatRatioPermille(s.advancePermille)})`);
            if(s.scoreDelta!==null)lines.push(`${L('D')}: ${signed(s.scoreDelta)}`);
            if(s.crisisCapWP!==null)lines.push(`${tr('危机上限','Crisis cap')}: ${s.crisisCapWP} WP`);
            if(s.reason)lines.push(`⚠️ ${L(s.reason)}`);
            return lines;
        };

        const terms=(p:CityPreview)=>{
            const s=p.signability;
            return <>{s&&<div class="metro-terms">
                <span>{tr('首期','Phase 1')} {s.firstPhaseWPBefore} → {s.firstPhaseWP} WP</span>
                <span>{tr('合计','Total')} {s.totalWPBefore} → {s.totalWP} WP</span>
                {row.kind==='public'&&<span>{tr('余量','Slack')} {s.slackBefore} → {s.slackAfter} {tr('时段','periods')}</span>}
                {s.advanceAfter!==undefined&&s.advancePermille!==undefined&&<span>{tr('预付','Deposit')} {money(s.advanceAfter)} ({formatRatioPermille(s.advancePermille)})</span>}
                {s.scoreDelta!==null&&<span>{L('D')} {signed(s.scoreDelta)}</span>}
                <b>{s.canSignNow?tr('✓ 可签约','✓ Signable'):tr('✕ 不可签','✕ Blocked')}</b>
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
                <div class="metro-hero-meta">
                    <b><GameGlyph name="ruler" size={14}/> {heroWP} WP</b>
                    {hearing?<small><GameGlyph name="clock" size={13}/> {when(hearing.autoWrittenAt,true)}</small>:contract?.status==='offered'&&contract.offerUntil!==undefined?<small><GameGlyph name="clock" size={13}/> {when(contract.offerUntil,true)}</small>:!receipt&&<small><GameGlyph name="clock" size={13}/> {when(row.lastSubmitSlot,true)}</small>}
                </div>
            </header>

            {/* Module 6.1 & UI 4.0 Craft 4: Frameless Widescreen 60% Dual-Portrait S6 Hearing Theater */}
            {hearing&&(
                <section class="metro-sheet metro-main">
                    <NegotiationTheater
                        view={view}
                        english={english}
                        variant={hearingBriefPeek?'embedded':'cinematic'}
                        eyebrow={`${tr('算力城路演答辩','SILICON METRO HEARING')} · ${hearing.round}/${hearing.maxRounds}`}
                        title={`${L(row.orgId)} · ${L(row.templateId)}`}
                        onClose={!hearingBriefPeek?()=>setHearingBriefPeek(true):undefined}
                        closeLabel={tr('查看标书明细 (Esc)','Inspect brief (Esc)')}
                        onExpandCinematic={hearingBriefPeek?()=>setHearingBriefPeek(false):undefined}
                        leftAvatarSrc={seal}
                        leftSpeakerName={L(row.orgId)}
                        leftRoleBadge={`${tr('答辩','Round')} ${hearing.round}/${hearing.maxRounds} · ${when(hearing.autoWrittenAt,true)}`}
                        leftPromptText={L(hearing.promptId)}
                        leftPromptAttr={hearing.promptId}
                        leftTip={buildTipText({
                            title:L(row.orgId),
                            lines:[
                                hearing.delta!==undefined?`${tr('累计答辩分','Hearing delta')}: ${signed(hearing.delta)}`:null,
                                `${tr('自动书面维持截止','Auto written reply')}: ${when(hearing.autoWrittenAt,true)}`
                            ]
                        })}
                        primaryActorId={draft.speaker||preferred}
                        partnerActorId={draft.lead||null}
                        baseMood={speakerMood}
                        baseMoodLabel={speakerMood==='happy'?tr('自信从容','Confident'):speakerMood==='flustered'?tr('谨慎预警','Cautious'):tr('专注应答','Focused')}
                        headerControls={
                            hearing.attending?(
                                <div class="ui4-hearing-attending-pill">
                                    <GameGlyph name="team" size={14}/>{' '}
                                    <span>{tr('出席','Attending')}: <b>{person(draft.speaker||preferred)}</b>{draft.lead?` × ${person(draft.lead)}`:''}</span>
                                </div>
                            ):(
                                <details class="ui4-hearing-crew-picker">
                                    <summary>
                                        <span><GameGlyph name="team" size={14}/> {tr('主讲','Speaker')}: <b>{person(draft.speaker||preferred)}</b> · {tr('搭档','Partner')}: <b>{draft.lead?person(draft.lead):tr('无','None')}</b></span>
                                        <small>{tr('更换 ▾','Change ▾')}</small>
                                    </summary>
                                    <div class="ui4-hearing-crew-drawer">
                                        {actorPicker('speaker',tr('主讲','Speaker'))}
                                        {actorPicker('lead',tr('搭档','Partner'),true)}
                                    </div>
                                </details>
                            )
                        }
                        options={defenseRows.map(({optionId,args,p})=>{
                            const s=p.signability;
                            const blockedOpt=locked||!p.legal||(optionId!=='written'&&s?.canSignNow===false);
                            const canSignOpt=!locked&&p.legal&&Boolean(s?.canSignNow);
                            const hasWrittenFallback=optionId!=='written'&&defenseRows.some(r=>r.optionId==='written');
                            const rawDisabledReason=(p as {disabledReason?:unknown}).disabledReason;
                             const extDisabledReason=typeof rawDisabledReason==='string'
                                 ?rawDisabledReason
                                 :rawDisabledReason&&typeof rawDisabledReason==='object'
                                     ?(english?(rawDisabledReason as {en?:string}).en:(rawDisabledReason as {zh?:string}).zh)||undefined
                                     :undefined;
                            const rawBlockReason=!blockedOpt
                                ?undefined
                                :locked
                                    ?tr('正在执行操作，请稍候','Action in progress — please wait')
                                    :extDisabledReason
                                        ?extDisabledReason
                                        :!p.legal&&p.error
                                            ?L(p.error)
                                            :s?.canSignNow===false
                                                ?s.reason
                                                    ?L(s.reason)
                                                    :(s.slackAfter??0)<0
                                                        ?tr('承诺后排期余量为负，超出团队当前产能','Negative schedule slack — exceeds current studio capacity')
                                                        :tr('当前答辩承诺未满足客户硬性签约门槛','Resulting terms do not meet mandatory signing requirements')
                                                :tr('当前条件未满足，无法选择该承诺','Requirements not met for this commitment');
                            const blockGuidance=blockedOpt&&rawBlockReason
                                ?`${rawBlockReason}${hasWrittenFallback?tr('（可改选「维持书面条款」0 精力保底完成答辩，或在上方更换出席伙伴）',' (Choose "Keep terms in writing" at 0 energy cost, or switch speaker above)'):''}`
                                :undefined;
                            const optMood:'happy'|'focused'|'flustered'=
                                !p.legal||s?.canSignNow===false||(s?.slackAfter??0)<0
                                    ?'flustered'
                                    :(s?.scoreDelta??0)>0
                                        ?'happy'
                                        :'focused';
                            const badge=s
                                ?`${s.totalWP} WP · D ${signed(s.scoreDelta??0)}${canSignOpt?' ✓':' ✕'}`
                                :optionId==='written'?tr('维持原约','Keep terms'):'—';
                            return {
                                id:optionId,
                                dataAnswer:optionId,
                                dialogue:`「${L(optionId)}」`,
                                mood:optMood,
                                moodLabel:optMood==='happy'?tr('胸有成竹','Strong'):optMood==='flustered'?tr('超载劝阻','Risky'):tr('稳妥陈述','Steady'),
                                badgeText:badge,
                                badgeTone:optMood==='flustered'?'warn':(s?.scoreDelta??0)>0?'good':'info',
                                disabled:blockedOpt,
                                disabledReason:blockGuidance,
                                tipTitle:L(optionId),
                                tipTag:blockedOpt?tr('当前不可选','Unavailable'):tr('条款预演','Clause preview'),
                                tipLines:[
                                    blockGuidance?`! ${blockGuidance}`:null,
                                    ...termsSummaryLines(p),
                                    ...p.costs.map(c=>`${person(c.actorId??'')}: ⚡-${c.amount}`)
                                ],
                                tipNote:blockGuidance
                                    ?blockGuidance
                                    :optionId==='quote-later'
                                        ?tr('仅保留后续二期直签线索，不增加首期工作量','Creates a follow-up lead without inflating Phase 1 scope')
                                        :optionId==='written'
                                            ?tr('免费维持现有书面条款并结束问答','Keeps current terms in writing at 0 energy cost')
                                            :undefined,
                                onSelect:()=>void run({...cmd,action:'defend-round',...args})
                            };
                        })}
                    />
                </section>
            )}

            <div class="metro-detail">
                <section class="metro-sheet metro-brief">
                    <h3><Icon name="book"/><span>{tr('标书要点','Brief')}</span></h3>
                    <p>{L(row.deliverableKey)}</p>
                    <div class="metro-tags">{row.hardLines.map(k=><strong key={k}>{L(k)}</strong>)}{row.publicTags.map(k=><span key={k}>{L(k)}</span>)}</div>
                    <div class="ui3-job-kpi-bar">
                        <span class="ui3-kpi-pill is-reward"
                            data-tip={buildTipText({
                                title:tr('标书定价基准','Pricing baseline'),
                                lines:[
                                    `${row.phaseWP.length>1?tr('每期原价','Base/phase'):tr('标书原价','Raw base')}: ${money(row.rawRewardCents)}`,
                                    `${tr('行业折算基准','Rule factor')}: ${formatDiscountPermille(row.ruleFactorPermille,english)}`,
                                    row.kind==='public'?`${tr('意向报价带','Soft range')}: ${formatDiscountRangePermille(row.priceRangePermille[0],row.priceRangePermille[1],english)}`:null
                                ]
                            })}>
                            <GameGlyph name="coin" size={14}/> {money(Math.round(row.rawRewardCents*row.ruleFactorPermille/1000))} ({formatDiscountPermille(row.ruleFactorPermille,english)})
                        </span>
                        {row.kind==='public'&&(
                            <span class="ui3-kpi-pill">
                                <GameGlyph name="board" size={14}/> {formatDiscountRangePermille(row.priceRangePermille[0],row.priceRangePermille[1],english)}
                            </span>
                        )}
                        {row.workSlots!==undefined&&(
                            <span class="ui3-kpi-pill">
                                <GameGlyph name="clock" size={14}/> {row.phaseWP.length}×{formatSlotDuration(row.workSlots,english)}
                            </span>
                        )}
                    </div>

                    {intel&&<div class="metro-sub">
                        <h3><Icon name="view"/><span>{tr('驻点尽调','Field scouting')}</span></h3>
                        <div class="ui3-seg-pills" data-field="focus" role="group" aria-label={tr('调查方向','Research focus')}>
                            {focuses.map(k=>(
                                <button type="button" key={k}
                                    aria-pressed={focus===k}
                                    disabled={locked}
                                    data-tip={buildTipText({
                                        title:L(k),
                                        note:k==='coffee-chat'?tr('摸清甲方真实预算区间','Uncovers client budget range'):
                                            k==='market-research'?tr('摸清同行排期负载与历史表现','Checks rival studio workload'):
                                                tr('核实技术偏好与软证明线索','Verifies technical preference & proof')
                                    })}
                                    onClick={()=>change({focus:k})}>
                                    {L(k)}
                                </button>
                            ))}
                        </div>
                        {actorPicker('scout',tr('派出伙伴','Researcher'))}
                        {timing&&intel.legal&&(
                            <small class="ui3-kpi-pill">
                                <GameGlyph name="role-reviewer" size={13}/> {when(timing.reportAt)} · {tr('余','Left')} {formatSlotDuration(timing.remainingWorkSlots,english)}
                                {timing.earliestReadySlot!==null&&` ➔ ${when(timing.earliestReadySlot)}`}
                            </small>
                        )}
                        {preview(intel)}
                        <button type="button" data-act="scout" disabled={locked||!intel.legal} onClick={()=>void run({...cmd,action:'scout',...scoutArgs})}>
                            <GameGlyph name="role-reviewer" size={14}/> {focus==='tech-dd'?tr('派出尽调','Send scout'):L(focus)}
                        </button>
                    </div>}

                    {city.deployments.filter(x=>x.tenderId===id).map(x=><p key={x.id}><GameGlyph name="role-reviewer" size={13}/> {person(x.actorId)} · {L(x.focus)} · {when(x.until,true)}</p>)}
                    {reports.map(report=>(
                        <aside key={report.id} data-report={report.kind} class={report.expired?'metro-old':'metro-report'}>
                            <h3>{L(report.kind)} · {person(report.sourceActorId??'')}</h3>
                            <small>{formatCalendarRange(report.observedAtSlot,report.expiresAtSlot,english,city.slot)} · {formatConfidencePermille(report.confidencePermille,english)}</small>
                            {report.expired?(
                                <>
                                    {report.kind==='tech-dd'&&report.evidenceId&&<b>{L(report.evidenceId)}</b>}
                                    {report.constraints?.length?<p>{report.constraints.map(L).join(' · ')}</p>:null}
                                </>
                            ):(
                                <>
                                    <b>{report.tags?.map(L).join(' · ')}{report.kind==='tech-dd'&&' · '+L(report.evidenceId??'')}</b>
                                    {report.ranges.map(x=><p key={x.key}>{x.key==='budget'?tr('预算区间','Budget'):L(x.key)} · {x.unit==='cents'?money(x.low)+' – '+money(x.high):x.unit==='permille'?formatDiscountRangePermille(x.low,x.high,english):x.low+' – '+x.high}</p>)}
                                    <p>{report.constraints?.map(L).join(' · ')}</p>
                                    {report.riskKeys?.map(k=><p key={k}>{L(k)}</p>)}
                                </>
                            )}
                        </aside>
                    ))}
                </section>

                {creating&&<section class="metro-sheet">
                    <h3><Icon name="sliders"/><span>{tr('筹备样机','Prepare demo')}</span></h3>
                    {row.asset&&<div class="metro-reuse" data-prep-kit={row.asset.id}>
                        <button type="button" data-use-kit aria-pressed={!!draft.useKit}
                            disabled={locked||(!row.asset.remaining&&!draft.useKit)}
                            data-tip={buildTipText({
                                title:L(row.asset.id),
                                note:tr('首次产出扣 1 次；本标后续不再重复套用模板加项','Spends 1 charge on first output')
                            })}
                            onClick={()=>change({useKit:!draft.useKit})}>
                            <Icon name="book"/>{draft.useKit?tr('取消复用','Remove'):tr('复用模板','Use kit')} · {L(row.asset.id)} ({row.asset.remaining})
                        </button>
                    </div>}
                    {row.tiers&&<fieldset class="metro-segment-group" data-field="tier">
                        <legend>{tr('样机档位','Demo tier')}</legend>
                        <div class="metro-segmented" role="group" aria-label={tr('投入档位','Investment')}>
                            {row.tiers.map(v=><button type="button" class="metro-seg-btn" data-option={v.id} key={v.id}
                                disabled={locked} aria-pressed={draft.tier===v.id} onClick={()=>change({tier:v.id})}>
                                <b>{L(v.id)}</b><small>{formatRatioPermille(v.ratioPermille)} · Q {signed(v.quality)}</small>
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
                            ↻ {tr('沿用上次阵容','Last demo crew')} ({city.previousDemoTeam.map(m=>person(m.character)).join(' + ')})
                        </button>
                    </div>}
                    <div class="metro-pair"><CrewPortrait view={view} id={draft.first} mood={demoMood}/>{actorPicker('first',tr('主力执行','Primary worker'))}{modePicker('mode')}</div>
                    <div class="metro-pair">{draft.second&&<CrewPortrait view={view} id={draft.second} mood={demoMood}/>}{actorPicker('second',tr('协力搭档','Second worker'),true)}{draft.second&&modePicker('otherMode')}</div>
                    {quote}
                </section>}

                {creating&&<section class="metro-sheet metro-estimate">
                    <h3><Icon name="spark"/><span>{tr('样机预估','Demo forecast')}</span></h3>
                    <div class="ui3-job-kpi-bar"
                        data-tip={buildTipText({
                            title:tr('算力余量与留存模板条件','Compute & kit retention'),
                            lines:[
                                `🖥️ ${tr('本地容量','Local')}: ${view.localCapacity} U · ☁️ ${tr('云配额','Cloud')}: ${view.quota+view.purchased} T`,
                                draft.style==='local'?tr('本地方案承诺签约后各期均以本地执行','Local approach commits all contract phases to local compute'):null,
                                hint?`${L(hint.id)}: ${software} (${hint.researched?tr('已研发','Ready'):tr('待研发','Needed')}) · Q ≥ ${hint.pass}`:null
                            ]
                        })}>
                        <span class="ui3-kpi-pill"><GameGlyph name="mode-local" size={14}/> {view.localCapacity}U · <GameGlyph name="mode-cloud" size={14}/> {view.quota+view.purchased}T</span>
                        {current?.targetWP!==undefined&&<span class="ui3-kpi-pill" data-demo-target><GameGlyph name="ruler" size={14}/> {current.targetWP} WP</span>}
                        {current?.savedWP&&<span class="ui3-kpi-pill is-safe" data-saved-wp>−{current.savedWP} WP</span>}
                    </div>
                    <div class="metro-work-summary" aria-live="polite">
                        <p>{tr('单人','Solo')} · {forecast(one)}</p>
                        {pair&&<p>{tr('双人','Pair')} (+{person(pair)}) · {forecast(two)}</p>}
                    </div>
                    {skippedMember&&<p class="metro-warn" data-preempt-warn={skippedMember}><GameGlyph name="warning" size={13}/> {person(skippedMember)} {tr('单时段可完，后顺位可能 0 产出','may contribute 0 WP in 1-period sprint')}</p>}
                    {current&&preview(current)}
                    <button type="button" class="primary" data-act="start-demo" disabled={locked||!current?.legal} onClick={()=>void run({...cmd,action:'start-demo',...demo})}>▷ {tr('确认制作样机','Start demo')}</button>
                </section>}

                {(cost||bid)&&<section class="metro-sheet">
                    <h3><Icon name="bolt"/><span>{tr('样机与投标','Demo & bid')}</span></h3>
                    {cost&&<>
                        {cost.demoTargetWP!==undefined&&<p>{row.tier&&L(row.tier)+' · '}{cost.demoProgressWP} / {cost.demoTargetWP} WP · {cost.evidence==='verified'?tr('✓ 专长已验证','✓ Verified'):cost.evidence==='pending'?tr('预计获证','Proof pending'):tr('无证明','No proof')}</p>}
                        {hint?.rawQuality!==undefined&&(()=>{
                            const unmet=[
                                !hint.researched?tr('缺 '+software,'Needs '+software):null,
                                cost.evidence!=='verified'?tr('缺证明','No proof'):null,
                                hint.rawQuality<hint.pass?tr('未达标','Below line'):null
                            ].filter((x):x is string=>!!x);
                            return <small data-kit-grade data-qualified={String(hint.qualified)}>{L(hint.id)} · Q {hint.rawQuality}/{hint.pass} · {hint.qualified?tr('✓ 可留存','✓ Retainable'):unmet.join(' · ')}</small>;
                        })()}
                        {row.asset?.savedWP&&<p data-kit-debit>{L(row.asset.id)} · −{row.asset.savedWP} WP · {row.asset.usedAt===undefined?tr('未扣次','Unused'):when(row.asset.usedAt)} · {tr('余 ','Left ')}{row.asset.remaining}</p>}
                        {row.partners&&!row.duoReply&&<p data-partners={row.partners.id}><GameGlyph name="link" size={13}/> {row.partners.actors.map(a=>person(a.actorId)).join(' + ')}</p>}
                        {row.duoReply&&<div class="metro-letter-body" data-partner-spoke>
                            <CrewPortrait view={view} id={row.duoReply.actorId} mood="happy"/>
                            <div><b>{person(row.duoReply.actorId)} · #{row.duoReply.round} · D +1</b><p>{L(row.duoReply.key)}</p></div>
                        </div>}
                        {cost.offlineRun&&<p data-offline-run>✓ {tr('离线运行记录已验证','Offline run verified')}</p>}
                        <p>{personSlots(cost.actorSlots)} · {money(cost.spentCents)} · {cost.quotaUsed} T</p>
                    </>}
                    {demoStops.map((f,i)=><p class="metro-warn metro-stop-row" key={i}>{f.actorId&&<CrewPortrait view={view} id={f.actorId} mood="flustered"/>}<span>{resolveReasonCopy(f.reason,english)} · {person(f.actorId??'')} · −{f.amount} {f.unit==='quota'?'T':'U'}</span></p>)}
                    {ledger.length>0&&<details><summary>{tr('样机算力流水','Demo usage')}</summary>{ledger.map((x,i)=><p key={i}>{when(x.slot)} · {person(x.character)} · {x.units} {x.mode==='local'?'U':'T'} · ¥{x.electricity.toFixed(2)}</p>)}</details>}
                    {bid&&quotePlan&&<>
                        {row.submittedPricePermille!==undefined&&<p data-current-price>{tr('已投报价','Submitted')} · {formatDiscountPermille(row.submittedPricePermille,english)} {sealed&&`(${money(sealed.feeCents)})`}</p>}
                        {quote}{preview(quotePlan)}
                        <button type="button" class="primary" data-act={bid} disabled={locked||!quotePlan.legal||row.submittedPricePermille===draft.price} onClick={()=>void run({...cmd,action:bid,pricePermille:draft.price})}>{bid==='submit-bid'?tr('提交投标','Submit bid'):tr('确认改价','Revise bid')}</button>
                    </>}
                    {row.actions.includes('abandon-demo')&&<button type="button" disabled={locked} data-request="abandon-demo" onClick={()=>request('abandon-demo')}>{tr('放弃样机','Abandon demo')}</button>}
                    {row.actions.includes('withdraw-bid')&&<button type="button" disabled={locked} data-request="withdraw-bid" onClick={()=>request('withdraw-bid')}>{tr('撤回报价','Withdraw bid')}</button>}
                </section>}

                {receipt&&<section class="metro-sheet metro-receipt" data-result={receipt.outcome}>
                    <div class="metro-seal-row">
                        <span class="metro-seal" data-event={receipt.eventId} data-just-signed={justSignedId===row.tenderId?'true':undefined}>{(receipt.outcome==='signed'||receipt.outcome==='fulfilled')&&<SafeImg src={stampSealCrestArt} className="metro-seal-crest" ariaHidden/>}<span>{L(receipt.outcome)}</span></span>
                        {fulfilledActor&&<CrewPortrait view={view} id={fulfilledActor} mood="happy"/>}
                    </div>
                    {receipt.outcome==='not-selected'&&receipt.actionableKeys[0]&&<p>{tr('复盘建议 · ','Next time · ')}{L(receipt.actionableKeys[0])}</p>}
                    <small>{personSlots(receipt.cost.actorSlots)} · {money(receipt.cost.spentCents)} · {receipt.cost.quotaUsed} T</small>
                    {receipt.outcome==='signed'&&<p><GameGlyph name="coin" size={14}/> {tr('实收预付','Advance received')} {money(receipt.advanceCents)}</p>}
                    {receipt.trustDelta!==undefined&&<p>♥ {L('T')} {signed(receipt.trustDelta)}</p>}
                    {receipt.reusable.map(x=><small key={x.id} data-earned={x.id}>✦ {x.kind==='evidence'?tr('能力证明','Verified proof'):L(x.id)}</small>)}
                    {receipt.outcome==='failed'&&<p>{L(letter+'.failed')}</p>}
                    {onTimeThanks?<p class="metro-thanks">{L(letter+'.thanks')}</p>:receipt.outcome==='fulfilled'&&<p>{tr('合同已逾期结案。','Settled (late).')}</p>}
                    {receipt.own&&<details>
                        <summary>{tr('评标得分','Score')} {receipt.own.total}</summary>
                        {receipt.own.parts.map(x=><div class="metro-score" key={x.key}><span>{x.key} · {L(x.key)}</span><b>{x.value} / {x.max}</b></div>)}
                        {positiveOutcome&&receipt.actionableKeys[0]&&<small>{L(receipt.actionableKeys[0])}</small>}
                    </details>}
                    {receipt.winner&&<small class="metro-winner-line"><OrgEmblem id={receipt.winner.orgId}/><span>{L(receipt.winner.orgId)} · {receipt.winner.total}</span></small>}
                    {receipt.successorOrgId&&<small class="metro-winner-line" data-successor={receipt.successorOrgId}><OrgEmblem id={receipt.successorOrgId}/><span>{tr('顺延承接','Reassigned')} · {L(receipt.successorOrgId)}</span></small>}
                    {receipt.outcome==='not-selected'&&<button type="button" onClick={()=>choose(null)}>{tr('返回街区','Back to Metro')}</button>}
                </section>}

                {contract&&<section class="metro-sheet metro-contract">
                    <h3><Icon name="check"/><span>{tr('正式合同','Contract')} · {money(contract.totalFeeCents)}</span></h3>
                    {row.sourceStudio&&<p>{tr('接力来源','Hand-off')} · {L(row.sourceStudio)} ({contract.shareWP.taken}/{contract.shareWP.total} WP)</p>}
                    <p>{L(contract.orgId)} · {L(contract.sourceKind)} · {formatDiscountPermille(contract.pricePermille,english)}</p>
                    {source&&<p>{L(source.templateId)}{contract.sourcePhase!==undefined&&` · #${contract.sourcePhase+1}`}</p>}
                    <p>{tr('签约预付','Deposit')} {formatRatioPermille(contract.advancePermille)}{contract.localOnly?` · ◈ ${tr('全程本地','Local only')}`:''}</p>
                    {contract.offerUntil!==undefined&&contract.status==='offered'&&<b><GameGlyph name="clock" size={13}/> {tr('签约截止 · ','Sign by ')}{when(contract.offerUntil,true)}</b>}
                    {contract.scopeAssetId&&contract.status!=='offered'&&<p data-kit-signed>{L(contract.scopeAssetId)}</p>}
                    {contract.deadline!==undefined&&<p><GameGlyph name="clock" size={13}/> {tr('交付截止 · ','Due ')}{when(contract.deadline,true)}</p>}
                    {contract.phases.map(p=><section key={p.index} class="metro-phase" data-phase={p.index} data-status={p.status}
                        data-tip={buildTipText({
                            title:`${tr('第','Phase ')}${p.index+1}${tr('期条款',' terms')}`,
                            lines:[
                                `${tr('工作量','Scope')}: ${p.committedWP} WP (${tr('返工','Rework')} ${p.reworkWP} WP)`,
                                `${tr('预付 / 尾款','Advance / Final')}: ${money(p.advanceCents)} / ${money(p.normalFinalCents)}`,
                                `${tr('违约退还 / 罚金','Refund / Penalty')}: ${money(p.breachRefundCents)} / ${money(p.breachPenaltyCents)}`
                            ]
                        })}>
                        <h4><span>#{p.index+1} · {formatSlotDuration(p.workSlots,english)} · {p.committedWP} WP</span><b>{money(p.feeCents)}</b></h4>
                        <small>{({
                            delivered:tr('✓ 已交付','✓ Delivered'),failed:tr('✕ 已违约','✕ Breached'),
                            active:tr('推进中','In progress'),accepted:tr('待派队','Assign team'),
                            review:tr('待验收','Ready for review'),cancelled:tr('已取消','Cancelled'),
                            pending:tr('未开始','Upcoming'),waiting:`${tr('下期开启 · ','Resumes ')}${when(p.resumeAt??city.slot)}`
                        })[p.status]}</small>
                        {p.settledCents!==undefined&&p.collectedCents!==undefined&&<div data-settled>
                            <span>{when(p.settlementSlot??city.slot)} · <b>{flowMoney(p.settledCents)}</b></span>
                            {p.adjustmentCents!==undefined&&p.adjustmentCents!==0&&<span data-adjustment> ({flowMoney(p.adjustmentCents)})</span>}
                            <strong data-collected> · {flowMoney(p.collectedCents)}</strong>
                        </div>}
                    </section>)}
                    {signPlan&&<>{terms(signPlan)}
                        <div class="button-row">
                            <button type="button" class="primary" data-act="confirm-contract" disabled={locked||!signPlan.legal||!signPlan.signability?.canSignNow} onClick={()=>void run({...cmd,action:'confirm-contract'})}><GameGlyph name="seal" size={15}/> {tr('落印签约','Sign contract')}</button>
                            <button type="button" disabled={locked} data-request="decline-contract" onClick={()=>request('decline-contract')}>{tr('拒签','Decline')}</button>
                        </div>
                    </>}
                    {contract.jobId&&contract.status==='signed'&&<button type="button" class="primary" data-act="assign" onClick={()=>assign(contract.jobId!)}>▷ {tr('派队开工','Assign squad')}</button>}
                </section>}
            </div>
        </>;
    }

    return <Dialog system className="metro-dialog" english={english} title={tr('算力城','Silicon Metro')} close={goBack} returnFocus={returnFocus}>
        <div class="metro" lang={english?'en':'zh-CN'} ref={region} data-stage={t?.status??'directory'}>
            {confirm?<section class="metro-sheet">
                <h3>{(confirm==='close'||confirm==='campus')?tr('放弃未提交的草稿？','Discard unsent draft?'):
                    tr('确认撤回/放弃？已消耗资源不退还。','Confirm? Spent time and credits are non-refundable.')}</h3>
                {confirm!=='close'&&t?.investment&&<p>{personSlots(t.investment.actorSlots)} · {money(t.investment.spentCents)} · {t.investment.quotaUsed} T</p>}
                <div class="button-row">
                    <button type="button" data-cancel onClick={cancel}>{tr('返回','Back')}</button>
                    <button type="button" class="metro-danger-btn" disabled={busy} data-confirm={confirm} onClick={()=>{
                        if(confirm==='close')close();
                        else if(confirm==='campus')campus();
                        else if(t)void run({type:'city',action:confirm,tenderId:t.tenderId,expectedVersion:t.tenderVersion});
                    }}>{tr('确认','Confirm')}</button>
                </div>
            </section>:<>
                <nav class="metro-bar">
                    {t&&<button type="button" data-act="directory" onClick={()=>choose(null)}><Icon name="back"/><span>{tr('沙盘','Metro')}</span></button>}
                    <b class="metro-clock" aria-live="polite">
                        <Icon name={city.slot%4===0?'dawn':city.slot%4===1?'noon':city.slot%4===2?'dusk':'moon'}/>
                        <span>{formatCalendarSlot(city.slot,english)}</span>
                    </b>
                    <div class="metro-ledger-pill" aria-label={tr('当前工作室资源','Current studio resources')}>
                        <span class={view.liquidCash<0?'metro-warn':undefined}><Icon name="wallet"/>¥{view.cash.toFixed(0)}</span>
                        <span><Icon name="chip"/>{view.localCapacity}U</span>
                        <span><Icon name="bolt"/>{(view.quota+view.purchased).toFixed(0)}T</span>
                    </div>
                    <button type="button" class="metro-language" aria-label={tr('切换为英语','Switch to Chinese')} onClick={toggleLanguage}><Icon name="locale"/><span>{english?'ZH':'EN'}</span></button>
                    <button type="button" data-act="advance" data-urgent={urgentReviewId?'true':undefined}
                        data-tip={urgentReviewId?buildTipText({title:tr('有即将逾期待验收委托','Urgent review pending'),note:tr('直接推进将触发违约结算','Advancing now breaches due review job')}):undefined}
                        disabled={locked} onClick={()=>void run({type:'advance'})}><Icon name="play"/><span>{tr('下一时段','Next')}</span></button>
                </nav>
                {urgentReviewId&&<div class="metro-urgent-review" role="alert"><span><GameGlyph name="warning" size={14}/> {tr('有待验收委托即将逾期','Review job due now')}</span><button type="button" class="primary" onClick={()=>assign(urgentReviewId)}>{tr('先验收','Review')}</button></div>}
                <div role="status" aria-live="polite">{error||(changedBid?tr('✓ 报价已更新','✓ Bid updated'):'')}</div>
                {warning&&<button type="button" class="metro-warn" onClick={openSaves}>{tr('保存告警 · 查看存档','Save alert · Open saves')}</button>}
                {t?detail(t):directory}
            </>}
        </div>
    </Dialog>;
}
