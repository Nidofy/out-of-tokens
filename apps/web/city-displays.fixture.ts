// R12 display examples only. Inputs use the public platform contract and the bilingual lexicon.
// No GameSession, private policy data or economic calculations belong in these examples.
import type {CityPublicView,CityTenderView,CityPreview,CityReceiptView,CityContractSummary,CitySignability,DemoBidDraft} from 'oot-platform';
import copy from '../../content/campaign/city-i18n-v1.json' with {type:'json'};

type Language='zh'|'en';
const revision={contract:1,contentVersion:'city-v1',revision:7,lineageId:'sample'} as const;
const opening={
    tenderVersion:1,kind:'public',status:'open',minTeamSize:1,ruleFactorPermille:830,
    publicLowPermille:900,evaluationKeys:['Q','F','P','T','C'],actions:['scout','start-demo']
} as const;
export const bookCard:CityTenderView={
    ...opening,tenderId:'city:1:1',orgId:'book-house',templateId:'book-offline',major:true,
    postedAt:0,closeSlot:12,lastSubmitSlot:11,deliverableKey:'book-offline.brief',phaseWP:[40],
    publicTags:['local','catalog-check'],hardLines:['local-only','max-1100'],priceRangePermille:[900,1100],rawRewardCents:200000
};
export const teaCard:CityTenderView={
    ...opening,tenderId:'city:1:2',orgId:'tea-chain',templateId:'tea-window',major:false,
    postedAt:28,closeSlot:40,lastSubmitSlot:39,deliverableKey:'tea-window.brief',phaseWP:[30],
    publicTags:['experience','storyboard'],hardLines:['cloud-or-local','max-1100'],priceRangePermille:[850,1050],rawRewardCents:160000
};
export const pending:CityTenderView={...bookCard,tenderVersion:2,status:'building',actions:['abandon-demo'],
    investment:{actorSlots:0,spentCents:0,quotaUsed:0,demoProgressWP:0,demoTargetWP:8,evidence:'pending'}};
export const ready:CityTenderView={...pending,tenderVersion:3,status:'ready',actions:['submit-bid'],
    investment:{actorSlots:1,spentCents:560,quotaUsed:56,demoProgressWP:8,demoTargetWP:8,evidence:'verified'}};
export const hearing:CityTenderView={...ready,tenderVersion:5,status:'hearing',actions:['defend-round'],
    hearing:{round:1,maxRounds:1,promptId:'scope-import',autoWrittenAt:16}};
const first={orgId:'book-house',districtId:'old-street',role:'client',publicHistory:[]} as const;
const peer={role:'rival',districtId:'workshop-row',publicHistory:[]} as const;
export const directory:CityPublicView={
    ...revision,cityContract:1,slot:1,week:{start:0,trendKeys:['neutral'],nextWeekKeys:[]},
    todos:[{tenderId:ready.tenderId,kind:'submit',dueSlot:11}],tenders:[ready],
    orgs:[{...first,trust:{value:50,changes:[]}},{...first,orgId:'tea-chain',trust:{value:50,changes:[]}},
        {...peer,orgId:'boutique',publicLoad:'steady'},{...peer,orgId:'budget',publicLoad:'unpublished'}],
    deployments:[],reports:[],news:[],receipts:[],contracts:[]
};

export const bids:DemoBidDraft[]=[
    {tenderId:bookCard.tenderId,expectedVersion:1,draftKey:'one',style:'technical',tier:'standard',
        team:[{character:'qwen',role:'worker',mode:'local'}],pricePermille:1000},
    {tenderId:bookCard.tenderId,expectedVersion:1,draftKey:'two',style:'local',tier:'standard',
        team:[{character:'kimi',role:'worker',mode:'local'},{character:'qwen',role:'worker',mode:'local'}],pricePermille:900},
    {tenderId:teaCard.tenderId,expectedVersion:1,draftKey:'tea',style:'experience',tier:'standard',
        team:[{character:'qwen',role:'worker',mode:'cloud'}],pricePermille:1100}
];
// The investigation and skip-investigation examples are separate branches.
export const report:CityPublicView['reports'][number]={
    id:'intel:1',tenderId:bookCard.tenderId,orgId:bookCard.orgId,kind:'tech-dd',
    observedAtSlot:1,expiresAtSlot:5,confidencePermille:800,expired:false,
    ranges:[{key:'budget',unit:'permille',low:900,high:1100,basis:'public'}]
};
export function reportLines(item:typeof report,language:Language){
    const zh=language==='zh';
    const heading=[copy['tech-dd'][language],(zh?'观察槽 ':'Observed at slot ')+item.observedAtSlot,
        (zh?'失效槽 ':'Expires at slot ')+item.expiresAtSlot].join(' · ');
    if(item.expired)return [heading,zh?'报告已过期':'Report expired'];
    return [heading,(zh?'置信度 ':'Confidence ')+item.confidencePermille+'‰',
        ...item.ranges.map(x=>(zh?'公告区间 ':'Published range ')+x.low+'–'+x.high+'‰')];
}
export const scout:CityPreview={
    ...revision,cityContract:1,tenderId:bookCard.tenderId,tenderVersion:1,draftKey:'tech-dd',legal:true,
    costs:[{certainty:'certain',reason:'tech-dd',actorId:'qwen',unit:'energy',amount:10}],constraints:[],alternatives:[],
    opportunity:{actorSlots:1,basis:'day'},scoutTiming:{reportAt:1,lastSubmitSlot:11,remainingWorkSlots:5,earliestReadySlot:5}
};
export const plans:CityPreview[]=[
    {...revision,cityContract:1,tenderId:bookCard.tenderId,tenderVersion:1,draftKey:'one',legal:true,
        costs:[],constraints:[{certainty:'conditional',conditions:['resources-available'],reason:'morning',amount:8.32,unit:'work'}],
        alternatives:[],opportunity:{actorSlots:1,basis:'Qwen 2.5'}},
    {...revision,cityContract:1,tenderId:bookCard.tenderId,tenderVersion:1,draftKey:'two',legal:true,
        costs:[],constraints:[],alternatives:[],opportunity:{actorSlots:2,basis:'Kimi + Qwen 2.5'}}
];
const current:CitySignability={canSignNow:true,totalWPBefore:40,totalWP:40,firstPhaseWPBefore:40,firstPhaseWP:40,
    slackBefore:1,slackAfter:1,crisisCapWP:40,scoreDelta:0};
function answer(draftKey:string,signability:CitySignability):CityPreview{
    return {...revision,cityContract:1,tenderId:hearing.tenderId,tenderVersion:hearing.tenderVersion,draftKey,
        legal:signability.canSignNow,signability,costs:[],constraints:[],alternatives:[]};
}
export const answers=[
    answer('accept-scope',{...current,canSignNow:false,reason:'CRISIS_WP_CAP',totalWP:50,firstPhaseWP:50,slackAfter:-1,scoreDelta:3}),
    answer('quote-later',{...current,scoreDelta:1}),answer('hold-scope',{...current,scoreDelta:-1}),answer('written',current)
];
export const lost:CityReceiptView={
    eventId:'score:1:5',tenderId:ready.tenderId,slot:13,outcome:'not-selected',headlineKey:'lost',actionableKeys:['slack','reduce'],
    own:{total:82,parts:[{key:'Q',value:28,max:35},{key:'F',value:22.5,max:25},{key:'P',value:15,max:15},
        {key:'T',value:7.5,max:15},{key:'C',value:8,max:10},{key:'D',value:1,max:3}]},
    winner:{orgId:'boutique',total:83},cost:{actorSlots:1,spentCents:560,quotaUsed:56,bidFeeCents:0},
    reusable:[{kind:'evidence',id:'dedup'}],advanceCents:0
};
export const selected:CityReceiptView={...lost,eventId:'selected:1:5',outcome:'selected',
    headlineKey:'selected',actionableKeys:['confirm'],winner:{orgId:'player',total:82}};
export const signed:CityReceiptView={...selected,eventId:'signed:1:6',slot:14,jobId:'job:city:1:1',outcome:'signed',
    headlineKey:'signed',actionableKeys:['assign'],advanceCents:49800};
export const offer:CityContractSummary={
    tenderId:ready.tenderId,tenderVersion:6,orgId:ready.orgId,templateId:ready.templateId,major:true,
    sourceKind:'public',status:'offered',shareWP:{taken:40,total:40},pricePermille:1000,advancePermille:300,totalFeeCents:166000,
    phases:[{index:0,workSlots:8,committedWP:40,feeCents:166000,advanceCents:49800,normalFinalCents:116200,
        breachRefundCents:49800,breachPenaltyCents:49800,reworkWP:8,status:'pending'}],
    localOnly:true,minTeamSize:1,extraWorkSlots:0,offerUntil:17
};
// Independent future rescue example from D065. No rescue command is enabled by this card.
export const rescue:CityContractSummary={
    ...offer,tenderId:'city:1:3',sourceKind:'rescue',sourceId:'city:1:1',offerUntil:52,shareWP:{taken:10,total:40},
    pricePermille:1150,totalFeeCents:47725,
    phases:[{index:0,workSlots:8,committedWP:10,feeCents:47725,advanceCents:14318,normalFinalCents:33407,
        breachRefundCents:14318,breachPenaltyCents:12450,reworkWP:2,status:'pending'}]
};

type Lines=Record<string,readonly [string,string]>;
const strings:Lines={
    neutral:['本周平稳','Steady week'],steady:['负载适中','Moderate load'],unpublished:['负载未公布','Load unpublished'],
    submit:['提交投标','Submit bid'],'start-demo':['确认制作','Start demo'],scout:['派人尽调','Send to review'],
    'abandon-demo':['放弃样机','Abandon demo'],'local-only':['要求全本地','Local only'],'cloud-or-local':['云或本地','Cloud or local'],
    'max-1100':['最高 1100‰','Maximum 1100‰'],pending:['预计可取得证明','Evidence pending'],verified:['已验证','Verified'],
    none:['暂无证明','No evidence'],lost:['未获选','Not selected'],selected:['获选，待签约','Selected, awaiting signature'],
    signed:['已签约','Signed'],assign:['派人','Assign team'],confirm:['确认签约','Confirm contract'],
    slack:['履约余量不足一槽','Less than one slot of slack'],reduce:['下次减少承诺或争取延期','Reduce scope or ask for more time'],
    CRISIS_WP_CAP:['超出危机上限，不可签','Exceeds the crisis cap. Cannot sign'],
    public:['公开单','Public offer'],rescue:['救火','Rescue'],player:['本工作室','Your studio'],'submit-bid':['提交投标','Submit bid']
};
export function displays(language:Language,artAvailable:boolean){
    const tr=(zh:string,en:string)=>language==='zh'?zh:en;
    const label=(key:string)=>{
        if(Object.hasOwn(copy,key))return copy[key as keyof typeof copy][language];
        const pair=strings[key];
        if(!pair)throw Error('Missing sample label '+key);
        return tr(...pair);
    };
    const amount=new Intl.NumberFormat('en-US',{minimumFractionDigits:2,maximumFractionDigits:2});
    const money=(cents:number)=>'¥'+amount.format(cents/100);
    const signedNumber=(n:number)=>String(n).replace('-','−');
    const actorSlots=(slots:number)=>slots+tr(' 人槽',slots===1?' actor-slot':' actor-slots');
    const screen4=(v:CityPublicView)=>{
        const due=v.todos[0]!,t=v.tenders.find(t=>t.tenderId===due.tenderId)!;
        return {
            decorativeBadges:artAvailable?v.orgs.map(o=>o.orgId):[],
            lines:[tr('算力城 · 机构名册','Silicon Metro · Directory'),...v.week.trendKeys.map(label),...v.week.nextWeekKeys.map(label),
                [label(t.orgId),label(t.templateId),tr('截止槽 ','Due slot ')+due.dueSlot,label(due.kind)].join(' · '),
                ...v.orgs.map(o=>[label(o.districtId),label(o.orgId),o.trust?tr('信任 ','Trust ')+o.trust.value:label(o.publicLoad!)].join(' · '))]
        };
    };
    const brief=(t:CityTenderView)=>{
        const i=t.investment;
        return [
            [label(t.orgId),label(t.templateId),t.phaseWP.join(' + ')+' WP'].join(' · '),label(t.deliverableKey),
            [...t.hardLines,...t.publicTags].map(label).join(' · '),
            tr('软预算 ','Soft range ')+t.priceRangePermille.join('–')+'‰ · '+tr('最后提交槽 ','Last submission slot ')+t.lastSubmitSlot,
            ...(i?[[label(i.evidence),i.demoProgressWP+'/'+i.demoTargetWP+' WP',actorSlots(i.actorSlots),i.quotaUsed+' U',money(i.spentCents)].join(' · ')]:[]),
            ...t.actions.map(label)
        ];
    };
    const draft=(b:DemoBidDraft)=>{
        const team=b.team!.map(p=>[p.character==='qwen'?'Qwen':'Kimi',p.mode==='local'?tr('本地','Local'):tr('云端','Cloud')].join(' '));
        return [label(b.style!),label(b.tier!),team.join(' + '),tr('报价草稿 ','Draft quote ')+b.pricePermille+'‰'].join(' · ');
    };
    const estimate=(v:CityPreview)=>{
        const timing=v.scoutTiming;
        return [tr('预计','Estimate'),v.opportunity!.basis==='day'?label('tech-dd'):v.opportunity!.basis,actorSlots(v.opportunity!.actorSlots),
            ...[...v.costs,...v.constraints].map(c=>c.unit==='energy'?tr('精力 −','Energy −')+c.amount:c.amount+' WP'),
            ...(timing?[tr('报告槽 ','Report slot ')+timing.reportAt,tr('剩余工作槽 ','Work slots left ')+timing.remainingWorkSlots,
                tr('预计就绪槽 ','Expected ready slot ')+timing.earliestReadySlot]:[])].join(' · ');
    };
    const compare=(p:CityPreview)=>{
        const s=p.signability!;
        return [label(p.draftKey),tr('首期 ','Phase 1 ')+s.firstPhaseWPBefore+' → '+s.firstPhaseWP+' WP',
            tr('合计 ','Total ')+s.totalWPBefore+' → '+s.totalWP+' WP',tr('余量 ','Slack ')+(s.slackBefore===null?'—':signedNumber(s.slackBefore))+' → '+(s.slackAfter===null?'—':signedNumber(s.slackAfter))+tr(' 槽',' slots'),
            'D '+(s.scoreDelta!>0?'+':'')+signedNumber(s.scoreDelta!),tr('危机上限 ','Crisis cap ')+s.crisisCapWP+' WP',
            s.canSignNow?tr('可签','Can sign'):label(s.reason!)].join(' · ');
    };
    const receipt=(r:CityReceiptView)=>[
        label(r.headlineKey),...r.actionableKeys.map(label),
        ...(r.own?[tr('己方 ','Your score ')+r.own.total,...r.own.parts.map(x=>x.key+' '+x.value+'/'+x.max)]:[]),
        ...(r.winner?[label(r.winner.orgId)+' '+r.winner.total]:[]),
        [actorSlots(r.cost.actorSlots),r.cost.quotaUsed+' U',money(r.cost.spentCents),tr('投标费 ','Bid fee ')+money(r.cost.bidFeeCents)].join(' · '),
        tr('实际预付 ','Advance received ')+money(r.advanceCents)
    ];
    const contract=(c:CityContractSummary)=>{
        const phase=c.phases[0]!;
        return [[label(c.sourceKind),c.sourceId,c.shareWP.taken+'/'+c.shareWP.total+' WP',c.pricePermille+'‰',
                tr('签约截止槽 ','Sign by slot ')+c.offerUntil].filter(Boolean).join(' · '),
            tr('合同总额 ','Contract total ')+money(c.totalFeeCents),tr('约定预付 ','Advance on signing ')+money(phase.advanceCents),
            tr('正常尾款 ','Normal final payment ')+money(phase.normalFinalCents),tr('违约退还 ','Breach refund ')+money(phase.breachRefundCents),
            tr('另罚 ','Additional penalty ')+money(phase.breachPenaltyCents),tr('返工 ','Rework ')+phase.reworkWP+' WP',
            tr('未计评级和资源费用','Before ratings and resource costs')];
    };
    const h=hearing.hearing!;
    return {
        S4:screen4(directory),book:brief(bookCard),tea:brief(teaCard),
        quotes:bids.map(draft),report:reportLines(report,language),
        plans:[estimate(scout),...plans.map(estimate)],pending:brief(pending),verified:brief(ready),
        S6:[label(h.promptId),h.round+'/'+h.maxRounds+' · '+tr('自动书面槽 ','Automatic written response at slot ')+h.autoWrittenAt,
            ...answers.map(compare)],lost:receipt(lost),selected:receipt(selected),offer:contract(offer),signed:receipt(signed),rescue:contract(rescue)
    };
}
