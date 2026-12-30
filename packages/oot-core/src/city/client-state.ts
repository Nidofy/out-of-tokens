import {insertTender,pendingTenders} from './tender-directory.js';
import type {CityState,MarketRules,MarketOpportunity,OrganizationState,RivalProject,TenderState} from './model.js';
import type {Content,DomainEvent,State} from '../model.js';
import {allocate,phaseWork} from './windows.js';
import {deadlineAfterWorkSlots} from '../clock.js';
import {rules,definition,record,ordered,requireCity as check} from './invariants.js';
import {pricePhase} from './contract.js';
import {drawCity} from './rng.js';

const draw=(city:CityState,count:number)=>Math.floor(drawCity(city.rng,'market')*count/4294967296);
const alphabetical=(a:string,b:string)=>a<b?-1:a>b?1:0;
export function highPressure(org:OrganizationState,config:MarketRules){
    return (Object.keys(org.pressures) as (keyof typeof org.pressures)[]).sort()
        .filter(k=>org.pressures[k]>=config.pressureThreshold).map(k=>'pressure-'+k);
}
export function promote(city:CityState,chapter:number){
    if(!city.market.expanded&&(chapter>=3||city.market.week>Math.floor(city.unlockedAtSlot/28)||
        ordered(city).some(t=>t.marketResolved||t.scoreReceipt)))city.market.expanded=true;
}
export function chooseNotice(c:Content,city:CityState){
    const r=rules(c),trend=city.market.currentTrend[0];
    if(!city.market.posted&&city.nextSerial===1)return r.tenders[0]!;
    if(!r.market)return r.tenders[(city.nextSerial-1)%r.tenders.length]!;
    let publicCount=0;
    for(const t of ordered(city))if(t.kind==='public'&&++publicCount===2)break;
    if(publicCount===1)return r.tenders[1]!;
    const entries=r.tenders.flatMap(d=>{
        const boost=(trend==='local-wave'||trend==='api-cost'||trend==='compliance')?d.localOnly:
            trend==='media-wave'?d.tag==='experience':trend==='startup'?d.major:
            trend==='open-source'?d.templateId==='commons-schema':false;
        return boost?[d,d]:[d];
    });
    return entries[draw(city,entries.length)]!;
}
export function applyTrend(c:Content,city:CityState,t:TenderState){
    const config=rules(c).market;
    if(!config)return;
    const trend=city.market.currentTrend[0],org=city.organizations[t.orgId]!,pref=t.preferences;
    t.publicTags.push(...highPressure(org,config));
    if(trend==='api-cost'&&pref.primary!=='local'){
        pref.secondary=pref.primary;pref.primary='local';
    }
    if(trend==='savings'){
        const range=rules(c).negotiation?.prices.savings;
        if(range)t.publicRange=[...range];
        const [low,high]=range??definition(c,t).softPermille;
        pref.idealPricePermille=Math.min(high,Math.max(low,pref.idealPricePermille-50));
    }
}
function bulletin(s:State,events:DomainEvent[],kind:string,orgId:string,sourceId:string,missingWP?:number){
    const city=s.campaign!.city!,slot=s.absoluteSlot,eventId=[sourceId,kind,slot].join(':');
    city.history.push({eventId,slot,kind,orgId,sourceId,...(missingWP===undefined?{}:{missingWP})});
    if(city.history.length>28)city.history.shift();
    if(city.market.expanded!==false||!city.rivals[orgId]||orgId==='budget'||orgId==='boutique')
        events.push({type:kind,message:eventId});
}
// Two shorter paid on-call rotations replace the weekly maintenance block
// in M7. Each must fit cash left after sealed bids. Timely service earns
// the same 15% margin, and consumes real shifts in the same EDF queue.
const rotation={maintenanceSlots:4,maintenancePermille:[550,900,975]} as const;
const workload=(c:Content,config:MarketRules)=>c.campaign?.origins?rotation:config;
export function updateRest(c:Content,city:CityState,id:string){
    const r=rules(c),config=r.market;
    if(!config)return;
    const studio=city.rivals[id]!,p=r.rivals.find(x=>x.id===id)!;
    const {maintenanceSlots,maintenancePermille}=workload(c,config);
    const light=Math.ceil(studio.capacity*maintenanceSlots*maintenancePermille[1]!/100000)*100;
    studio.resting=studio.cashCents<light*p.costPerWP;
}
export function bookMaintenance(s:State,c:Content,events:DomainEvent[],initial=false,midweek=false){
    const city=s.campaign!.city!,r=rules(c),config=r.market;
    if(!config)return;
    const m=city.market,slot=s.absoluteSlot;
    // Keep the introductory public loads, sealed costs and first tutorial intact.
    const {maintenanceSlots,maintenancePermille}=initial?config:workload(c,config);
    const pending=pendingTenders(city).filter(t=>!t.marketResolved);
    for(const id of Object.keys(city.rivals).sort()){
        const p=r.rivals.find(x=>x.id===id)!,studio=city.rivals[id]!;
        if(c.campaign?.origins&&studio.projects.some(p=>p.background))continue;
        const sourceId='maintenance:'+m.week+':'+id+(midweek?':mid':'');
        const roll=maintenancePermille[draw(city,maintenancePermille.length)]!;
        // After a miss cap new work at a light rotation. Two consecutive
        // misses cut the cap to the old light load until a public success.
        const recent=studio.recentActions;
        const cautious=!initial&&c.campaign?.origins&&recent.at(-1)==='failed';
        const cap=recent.at(-2)==='failed'?config.maintenancePermille[1]!:rotation.maintenancePermille[0];
        // With no trusted outlet, keep one more shift free. Preserve working
        // capital for a public bid before accepting optional maintenance.
        const native=!initial&&!!c.campaign?.origins;
        const rate=native&&studio.relation<config.subcontractRelation-5?Math.min(roll,600):roll;
        const load=cautious?Math.min(rate,cap):rate;
        const work=(rate:number)=>Math.ceil(studio.capacity*maintenanceSlots*rate/100000)*100;
        const remainingWork=work(load),costCents=remainingWork*p.costPerWP;
        const reserved=pending
            .reduce((sum,t)=>sum+(t.sealedRivals.find(b=>b.orgId===id)?.costCents??0),0);
        const available=studio.cashCents-reserved-(native?studio.capacity*3*p.costPerWP:0);
        if(load&&costCents<=available){
            studio.cashCents-=costCents;
            studio.projects.push({sourceId,phaseIndex:0,phaseStart:slot,dueSlot:deadlineAfterWorkSlots(slot,maintenanceSlots),
                remainingWork,reservedHeads:0,costCents,feeCents:Math.round(costCents*115/100),rescueIssued:false,background:true});
            bulletin(s,events,'MaintenanceStarted',id,sourceId);
        }else if(!midweek&&!initial&&(native?available<costCents:studio.resting&&studio.cashCents<work(maintenancePermille[1]!)*p.costPerWP)){
            studio.cashCents+=config.recoveryCents*(c.campaign?.origins?2:1);
            bulletin(s,events,'MaintenanceIncome',id,sourceId);
        }
        updateRest(c,city,id);
    }
}
export function openWeek(s:State,c:Content,events:DomainEvent[],initial=false){
    const city=s.campaign!.city!,r=rules(c),config=r.market;
    if(!config)return;
    const m=city.market,slot=s.absoluteSlot;
    if(!initial){
        m.currentTrend=[...m.nextTrend];
        m.extraIssued=false;
        for(const o of Object.values(city.organizations)){
            const key=m.currentTrend[0]==='savings'?'budget':m.currentTrend[0]==='compliance'?'compliance':
                m.currentTrend[0]==='startup'?'deadline':m.currentTrend[0]==='media-wave'?'scope':undefined;
            if(key)o.pressures[key]=Math.min(1000,o.pressures[key]+100);
        }
    }
    bookMaintenance(s,c,events,initial);
    const options=config.trends.filter(x=>x!==m.currentTrend[0]);
    m.nextTrend=[options[draw(city,options.length)]!];
    if(!initial)for(const org of Object.values(city.organizations)){
        if(org.trust<config.directTrust||(org.onTimeCount??0)<config.directDeliveries||
            org.nextInviteSlot>slot||!org.lastSourceId)continue;
        const source=city.tenders[org.lastSourceId]!;
        if(source.status!=='fulfilled'||source.kind==='direct'||source.directIssued)continue;
        if(m.scheduledOpportunities.some(o=>o.kind==='direct'&&o.sourceId===source.id))continue;
        m.scheduledOpportunities.push({slot,expires:slot+56,kind:'direct',orgId:org.orgId,
            templateId:source.templateId,sourceId:source.id});
    }
}
// A partial miss still loses the phase fee, records a failure and reduces
// both trust and reputation. In M7 the penalty scales with the exact missing
// share of the signed phase, with a minimum of one point. Total default and
// all earlier rulesets keep the full penalty.
export function studioPenalty(c:Content,source:TenderState,p:RivalProject,points:number){
    const full=source.phaseWP[p.phaseIndex];
    if(!c.campaign?.origins||!full||p.remainingWork>=full)return points;
    return Math.max(1,Math.round(points*p.remainingWork/full));
}
// The forecast sees only booked work. Simulate the exact EDF order on a private
// queue, including phase starts, non-work shifts and background contracts.
export function shareOverflow(s:State,c:Content,events:DomainEvent[],id:string){
    const city=s.campaign!.city!,studio=city.rivals[id]!,slot=s.absoluteSlot;
    const r=rules(c),config=r.market;
    if(!config||studio.relation<config.subcontractRelation-5)return;
    const eligible=studio.projects.filter(p=>!p.background&&!p.rescueIssued&&p.phaseStart<=slot&&
        p.dueSlot>slot&&p.remainingWork>0&&!city.tenders[p.sourceId]!.relayScheduled);
    if(!eligible.length)return;
    const queue=studio.projects.map(p=>({...p}));
    const end=Math.max(...eligible.map(p=>p.dueSlot));
    for(let at=slot;at<end;at++)if(at%4<2)allocate(queue,at,studio.capacity);
    for(const p of eligible){
        const source=city.tenders[p.sourceId]!,org=city.organizations[source.orgId]!;
        const missingWP=queue[studio.projects.indexOf(p)]!.remainingWork,full=source.phaseWP[p.phaseIndex]!;
        if(!missingWP||source.kind!=='public'||source.publicWinner!==id||source.relayScheduled||
            (org.relayAfter??0)>slot||missingWP>=full)continue;
        p.remainingWork-=missingWP;
        p.feeCents=Math.floor(p.feeCents*(full-missingWP)/full);
        p.rescueIssued=true;
        source.relayScheduled=true;
        org.relayAfter=slot+r.cadence.noticeSlots;
        city.market.scheduledOpportunities.push({orgId:source.orgId,sourceId:p.sourceId,kind:'subcontract',
            templateId:source.templateId,slot,expires:slot+r.cadence.offerSlots,missingWP,phaseIndex:p.phaseIndex,studioId:id});
        bulletin(s,events,'StudioSubcontracted',id,p.sourceId,missingWP);
    }
}
export function studioOutcome(s:State,c:Content,events:DomainEvent[],id:string,p:RivalProject){
    const city=s.campaign!.city!,r=rules(c),config=r.market;
    if(!config||p.background)return;
    const source=city.tenders[p.sourceId]!,studio=city.rivals[id]!;
    const baseline=r.rivals.find(x=>x.id===id)!.trust;
    const trust=studio.trustByClient??={};
    const delta=p.remainingWork?-studioPenalty(c,source,p,-r.evaluation.trustDelta.breach):r.evaluation.trustDelta.onTime;
    trust[source.orgId]=Math.max(0,Math.min(100,(trust[source.orgId]??baseline)+delta));
    bulletin(s,events,p.remainingWork?'StudioDelayed':'StudioDelivered',id,p.sourceId,p.remainingWork);
    if(!p.remainingWork||p.rescueIssued||source.relayScheduled||source.kind!=='public'||
        source.publicWinner!==id||p.remainingWork>source.phaseWP[p.phaseIndex]!||!source.phaseWP[p.phaseIndex])return;
    const slot=s.absoluteSlot,org=city.organizations[source.orgId]!;
    if((org.relayAfter??0)>slot)return;
    // Only legacy rules choose a subcontract after a missed deadline.
    const sub=!c.campaign?.origins&&studio.relation>=config.subcontractRelation;
    const [low,high]=config.rescueDelay;
    // Clients can call for help one day sooner in M7. Keep the spread,
    // the single market draw, and the same signed phase deadline.
    const delay=c.campaign?.origins?Math.max(1,low-4):low;
    const when=slot+(sub?0:delay+draw(city,high-low+1));
    source.relayScheduled=true;p.rescueIssued=true;
    org.relayAfter=slot+(c.campaign?.origins?r.cadence.noticeSlots:config.cooldown);
    city.market.scheduledOpportunities.push({orgId:source.orgId,sourceId:source.id,kind:sub?'subcontract':'rescue',
        templateId:source.templateId,slot:when,expires:when+4,missingWP:p.remainingWork,phaseIndex:p.phaseIndex,studioId:id});
}
// Relays use the source phase's frozen numerator. No other phase is transferred.
function issue(s:State,c:Content,events:DomainEvent[],o:MarketOpportunity){
    const city=s.campaign!.city!,r=rules(c),source=city.tenders[o.sourceId!],org=city.organizations[o.orgId]!;
    check(source&&source.orgId===o.orgId&&source.templateId===o.templateId&&
        (o.kind==='direct'?source.kind!=='direct'&&source.status==='fulfilled'&&!source.directIssued:source.kind==='public')&&
        !ordered(city).some(t=>t.offer?.terms.sourceId===source.id),'INVALID_CONTRACT');
    const d=definition(c,source),slot=s.absoluteSlot;
    const parent=c.commissions.find(j=>j.id===d.templateId)!;
    const relay=r.negotiation?.phases.find(p=>p.id===d.templateId)?.relay;
    const job=o.kind!=='direct'&&relay?c.commissions.find(j=>j.id===relay)!:parent;
    const direct=o.kind==='direct',price=o.kind==='rescue'?r.market!.rescuePermille:1000;
    const quantities=direct?Array<number>(job.phases??1).fill(phaseWork(job)):[o.missingWP!],cents=Math.round(job.reward*100);
    const id='city:'+s.runs+':'+city.nextSerial++,offerUntil=slot+r.cadence.offerSlots;
    const t:TenderState={id,orgId:o.orgId,templateId:job.id,kind:o.kind,major:direct&&d.major,
        postedAt:slot,closeSlot:offerUntil,status:'offered',version:1,publicTags:[d.tag,...highPressure(org,r.market!)],
        hardLines:[d.localOnly?'local-only':'cloud-or-local'],phaseWP:[...quantities],trustAtPost:org.trust,
        preferences:{...source.preferences},sealedRivals:[],...(o.studioId?{sourceStudio:o.studioId}:{}),
        offer:{offerUntil,terms:{termsVersion:1,tenderId:id,orgId:o.orgId,templateId:job.id,sourceKind:o.kind,
            sourceId:source.id,...(!direct&&relay?{sourcePhase:o.phaseIndex!}:{}),major:direct&&d.major,pricePermille:price,advancePermille:s.campaign!.software.includes('contract')?500:300,
            extraWorkSlots:0,localOnly:d.localOnly,minTeamSize:d.minTeamSize,evidenceIds:[],riskFlags:[],
            phases:quantities.map((w,i)=>({workSlots:job.workSlots,frozenWorkWP:w,committedWP:w,reworkBaseWP:w,extraWork:0,
                ...pricePhase(Math.round(parent.reward*100),cents,w,direct?w:source.phaseWP[o.phaseIndex??i]!,price,r.evaluation.rewardScalePermille)}))}}};
    insertTender(city,t);
    city.market.posted++;
    if(direct||!c.campaign?.origins)city.market.extraIssued=true;
    if(direct){source.directIssued=true;org.nextInviteSlot=slot+r.market!.cooldown;}
    record(s,events,'TenderPosted',t);
}
export function issueFollowUps(s:State,c:Content,events:DomainEvent[]){
    const city=s.campaign!.city!,m=city.market,slot=s.absoluteSlot;
    const priority={rescue:0,subcontract:1,direct:2,public:3};
    m.scheduledOpportunities=m.scheduledOpportunities.sort((a,b)=>a.slot-b.slot||priority[a.kind]-priority[b.kind]||
        alphabetical(a.sourceId!,b.sourceId!)).filter(o=>{
        if(slot>=o.expires!){
            bulletin(s,events,'OpportunityExpired',o.orgId,o.sourceId!);
            return false;
        }
        if(slot<o.slot)return true;
        // A direct invite must not suppress an unrelated studio's genuine
        // missed phase for the rest of the week. Space notices by one full
        // offer period even when a player signs or declines immediately.
        if(m.extraIssued&&(o.kind==='direct'||!c.campaign?.origins))return true;
        if(c.campaign?.origins&&ordered(city).some(t=>t.kind!=='public'&&
            t.postedAt+rules(c).cadence.offerSlots>slot))return true;
        if(o.kind==='direct'&&city.organizations[o.orgId]!.trust<rules(c).market!.directTrust){
            bulletin(s,events,'DirectWithdrawn',o.orgId,o.sourceId!);return false;
        }
        issue(s,c,events,o);
        return false;
    });
}
export function publishLoad(city:CityState,slot:number){
    for(const studio of Object.values(city.rivals)){
        const remaining=studio.projects.filter(p=>p.phaseStart<=slot).reduce((n,p)=>n+p.remainingWork,0);
        const capacity=studio.capacity*6;
        studio.publicLoad=remaining===0?'light':remaining*2<=capacity?'steady':remaining<capacity?'busy':'full';
        studio.pressure=Math.min(1000,Math.round(remaining*1000/capacity));
    }
}
