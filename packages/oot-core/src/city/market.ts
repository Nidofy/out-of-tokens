import {insertTender,pendingTenders} from './tender-directory.js';
import {closeCityWeek} from './weekly.js';

import {grantAsset} from './assets.js';

import {shareLead} from './leads.js';

import type {State,Content,DomainEvent} from '../model.js';
import type {CityState,TenderState} from './model.js';
import {createCityRng} from './rng.js';
import {definition,record,rules,requireCity as check} from './invariants.js';
import {seal,runStudios} from './rival-economy.js';
import {answer,passOffer,settleBids,startHearing} from './defense.js';
import {deliverReports} from './intelligence.js';
import {phaseWork} from './windows.js';
import {chooseNotice,applyTrend,promote,openWeek,bookMaintenance,issueFollowUps,publishLoad} from './client-state.js';
import {observeFallback} from '../chapter-goal.js';

function post(s:State,c:Content,events:DomainEvent[]){
    const city=s.campaign!.city!,r=rules(c),slot=s.absoluteSlot;
    const def=chooseNotice(c,city);
    const serial=city.nextSerial++,id='city:'+s.runs+':'+serial;
    const org=c.campaign!.city!.organizations.find(o=>o.templateIds.includes(def.templateId))!;
    const j=c.commissions.find(x=>x.id===def.templateId)!;
    const t:TenderState={id,orgId:org.id,templateId:j.id,kind:'public',major:def.major,
        postedAt:slot,closeSlot:slot+r.cadence.noticeSlots,status:'open',version:1,
        publicTags:[def.tag,def.sample],hardLines:[def.localOnly?'local-only':'cloud-or-local','max-'+def.maxPermille],
        phaseWP:Array<number>(j.phases??1).fill(phaseWork(j)),trustAtPost:city.organizations[org.id]!.trust,
        preferences:{primary:org.preferences[0]!,secondary:org.preferences[1]!,idealPricePermille:def.idealPermille},sealedRivals:[]};
    applyTrend(c,city,t);
    seal(c,city,t);
    insertTender(city,t);
    city.market.posted++;
    record(s,events,'TenderPosted',t);
}
export function enterCity(s:State,c:Content,events:DomainEvent[],legacyWin=false,majorDelivered=false){
    const p=s.campaign,r=c.campaign?.city?.rules;
    if(!p||!r||p.city||p.chapter<r.cadence.chapter)return;
    const slot=s.absoluteSlot;
    const city:CityState={schemaVersion:1,unlockedAtSlot:slot,lastResolvedSlot:slot,nextSerial:1,
        rng:createCityRng(s.seed),market:{week:Math.floor(slot/28),currentTrend:['neutral'],nextTrend:['neutral'],
            scheduledOpportunities:[],publicOutcomes:[],posted:0,hearings:0},
        achievements:{legacyWin:legacyWin||!!p.finale?.bids.some(b=>b.won),majorDelivered},
        organizations:{},rivals:{},tenders:{},deployments:{},intelligence:{},assets:{},history:[]};
    for(const o of r.organizations)if(o.kind!=='rival-studio')
        city.organizations[o.id]={orgId:o.id,trust:o.trust,maturity:0,priceSensitivity:0,pressures:{...o.pressure},
            familiarityByActor:{},recentOutcomes:[],nextInviteSlot:slot};
    for(const o of r.rivals)
        city.rivals[o.id]={id:o.id,cashCents:o.cash*100,capacity:o.capacityWP*100,projects:[],specialty:[o.specialty],
            reputation:o.reputation,pressure:0,relation:o.relationship,recentActions:[]};
    p.city=city;
    if(r.market){
        city.market.expanded=p.chapter>=3;
        openWeek(s,c,events,true);
        publishLoad(city,slot);
    }
    post(s,c,events);
    observeFallback(s,c,false);
}
export function finishDelivery(s:State,c:Content,events:DomainEvent[]){
    const city=s.campaign?.city;
    if(!city||!c.campaign?.city?.rules)return;
    for(const t of pendingTenders(city)){
        if(t.status!=='signed')continue;
        const job=s.jobs.find(j=>j.id===t.jobId);
        check(job?.cityTerms?.tenderId===t.id,'INVALID_CONTRACT');
        if(job.status!=='delivered'&&job.status!=='breached')continue;
        const done=job.status==='delivered',onTime=done&&s.absoluteSlot<=job.deadline;
        const org=city.organizations[t.orgId]!,changes=rules(c).evaluation.trustDelta;
        const before=org.trust;
        org.trust=Math.max(0,Math.min(100,before+(onTime?changes.onTime:done?changes.late:changes.breach)));
        t.trustDelta=org.trust-before;
        if(rules(c).market){
            if(done&&!onTime)org.pressures.deadline=Math.min(1000,org.pressures.deadline+100);
            if(done&&t.sourceStudio){
                const studio=city.rivals[t.sourceStudio]!;
                studio.relation=Math.min(100,studio.relation+10);
            }
            if(onTime){
                org.onTimeCount=(org.onTimeCount??0)+1;
                if(t.kind!=='direct')org.lastSourceId=t.id;
                if(!city.market.localRecognition&&job.cityTerms.localOnly){
                    city.market.localRecognition=true;
                    const group=city.rivals.collective!;
                    group.relation=Math.min(100,group.relation+10);
                }
            }
        }
        if(done){
            org.lastDelivery=s.absoluteSlot;
            const workers=new Set(s.resources.filter(x=>!x.automatic&&x.job===job.id&&x.units>0).map(x=>x.character));
            for(const id of workers)org.familiarityByActor[id]=Math.min(100,(org.familiarityByActor[id]??0)+1);
            if(t.major)city.achievements.majorDelivered=true;
            if(onTime){
                org.maturity=Math.min(100,org.maturity+5);
                t.followUp=definition(c,t).followUp;
                for(const b of t.sealedRivals)if(b.action!=='pass'){
                    const studio=city.rivals[b.orgId]!;
                    studio.relation=Math.min(100,studio.relation+5);
                }
            }
        }
        if(done&&t.defense?.answers.includes('hold-scope')){
            const boundary=rules(c).hearing.options.find(o=>o.id==='hold-scope')!;
            org.pressures.scope=Math.max(0,org.pressures.scope+boundary.fulfilledPressure);
        }
        for(const arr of [org.recentOutcomes,city.market.publicOutcomes]){
            const result=arr.find(x=>x.tenderId===t.id);
            if(result){
                result.delivery=onTime?'on-time':done?'late':'failed';
                if(t.demo&&done)result.style=t.demo.style;
            }
        }
        t.status=done?'fulfilled':'failed';t.version++;
        record(s,events,'CityDeliveryRecorded',t);
        if(done)grantAsset(s,c,t,events);
    }
}
export function resolveMarket(s:State,c:Content,events:DomainEvent[]){
    const city=s.campaign?.city;
    if(!city||!c.campaign?.city?.rules)return;
    const slot=s.absoluteSlot;
    check(city.lastResolvedSlot===slot-1,'INVALID_CITY_CLOCK');
    finishDelivery(s,c,events);
    deliverReports(s,c,events);
    let submissionOpen=false;
    for(const t of pendingTenders(city)){
        if(t.status==='signed'||t.marketResolved)continue;
        if(t.kind==='public'&&slot<t.closeSlot)submissionOpen=true;
        if(t.status==='hearing'){
            if(t.defense!.until<=slot){answer(s,c,t,'written',[],events);t.version++}
        }else if(t.status==='offered'){
            if(t.offer!.offerUntil<=slot){passOffer(s,c,t,events,true);t.version++}
        }else if(slot>=t.closeSlot){
            if(t.status==='submitted')startHearing(s,c,t,events);
            else{
                if(t.status==='open'||t.status==='building'||t.status==='ready')t.status='expired';
                settleBids(s,c,t,events);
            }
            t.version++;
        }else if(t.status==='ready'&&t.demo?.referenceSlot!==undefined&&
            s.resources.some(x=>x.slot===slot-1&&x.job===t.demo!.id)){
            record(s,events,'DemoReady',t);
        }
    }
    runStudios(city,slot,{s,c,events});
    if(slot%28===0){
        closeCityWeek(s,c,events);
        city.market.week=Math.floor(slot/28);
        city.market.posted=city.market.hearings=0;
        for(const org of rules(c).organizations)if(org.kind!=='rival-studio'){
            const p=city.organizations[org.id]!.pressures;
            for(const k of Object.keys(p) as (keyof typeof p)[])p[k]+=Math.max(-50,Math.min(50,org.pressure[k]-p[k]));
        }
        openWeek(s,c,events);
    }else if(c.campaign.origins&&slot%28===14)bookMaintenance(s,c,events,false,true);
    if(rules(c).market){
        promote(city,s.campaign!.chapter);
        issueFollowUps(s,c,events);
        publishLoad(city,slot);
    }
    // Native M7 calls are back-to-back. On inheritance a 28-slot publication
    // cycle may be out of phase with the 12-slot submission window. Respect
    // its actual close time. A prior hearing can continue independently.
    const due=c.campaign.origins?!submissionOpen:
        (slot-city.unlockedAtSlot)%rules(c).cadence.intervalSlots===0;
    if(due)post(s,c,events);
    shareLead(s,c,events);
    city.lastResolvedSlot=slot;
}
