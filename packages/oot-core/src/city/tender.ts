import {prepareDemo,consumeAsset,scopeAsset} from './assets.js';

import {respondLead} from './leads.js';

import type {Content,DomainEvent,State} from '../model.js';
import type {CityCommand,TenderState} from './model.js';
import {eligibleHeads,reserveAttendance,reserveDemo} from './availability.js';
import {investmentTier} from './negotiation.js';
import {answer,passOffer} from './defense.js';
import {definition,rules,requireCity as check,record} from './invariants.js';
import {sign} from './contract.js';
import type {Pay} from './contract.js';
import {award} from './rival-economy.js';

export function validatePrice(c:Content,t:TenderState,price:number){
    check(price<=definition(c,t).maxPermille,'BUDGET_CAP');
    check(rules(c).pricesPermille.includes(price),'INVALID_PRICE');
}
// A delivery can be an intermediate phase. Count only the latest terminal row per job.
function recentBreach(s:State){
    const jobs=new Map(s.jobs.map(j=>[j.id,j.status]));
    const seen=new Set<string>();
    for(let i=s.ledger.length-1;i>=0&&seen.size<2;i--){
        const {reason}=s.ledger[i]!;
        const breach=reason.startsWith('breach:');
        if(!breach&&!reason.startsWith('delivery:'))continue;
        const id=reason.slice(reason.indexOf(':')+1);
        if(jobs.get(id)!==(breach?'breached':'delivered'))continue;
        if(breach)return true;
        seen.add(id);
    }
    return false;
}
export function dispatchCity(s:State,c:Content,cmd:CityCommand,events:DomainEvent[],pay:Pay,preview=false){
    const city=s.campaign?.city,r=rules(c);
    check(city&&r.actions.includes(cmd.action),'CITY_LOCKED');
    if(cmd.action==='respond-lead'){
        check(r.life,'CITY_LOCKED');
        return respondLead(s,cmd,events);
    }
    check(Object.hasOwn(city.tenders,cmd.tenderId),'UNKNOWN_TENDER');
    const t=city.tenders[cmd.tenderId]!;
    check(t.version===cmd.expectedVersion,'STALE_TENDER');
    const slot=s.absoluteSlot,def=definition(c,t);
    const open=slot<t.closeSlot;
    switch(cmd.action){
        case 'scout':{
            check(cmd.focus===r.scout.id||r.market?.focuses.includes(cmd.focus),'CITY_LOCKED');
            check(t.status==='open'&&open,'BID_CLOSED');
            const id=t.id+':'+cmd.focus;
            check(!city.deployments[id],'ALREADY_SCOUTED');
            reserveAttendance(s,c,'scout',t.id,[cmd.actorId]);
            if(preview)return;
            city.deployments[id]={id,tenderId:t.id,actor:cmd.actorId,focus:cmd.focus,startedAt:slot,until:slot+1,status:'active'};
            record(s,events,'ScoutDispatched',t);break;
        }
        case 'start-demo':{
            const tier=investmentTier(c,cmd.tier);
            check(r.styles.includes(cmd.style),'CITY_LOCKED');
            check(open&&t.status==='open','DEMO_CLOSED');
            check(!(def.localOnly||cmd.style==='local')||cmd.team.every(m=>m.mode==='local'),'HARD_CONSTRAINT');
            const prep=prepareDemo(s,c,t,Math.max(1,Math.ceil(t.phaseWP[0]!*tier.ratioPermille/100000)),cmd.assetId);
            reserveDemo(s,c,t,{id:'demo:'+t.id,style:cmd.style,tier:cmd.tier,team:cmd.team,...prep,
                progress:0,weighted:0,defects:0,quality:0,evidenceIds:[],referenceSlot:-1,
                referenceContributors:[],normalizedRefWP:0,contributors:[],actorSlots:0});
            if(preview)return;
            t.status='building';
            record(s,events,'DemoStarted',t);break;
        }
        case 'abandon-demo':
            check(open&&(t.status==='building'||t.status==='ready'),'DEMO_CLOSED');
            t.status='abandoned';record(s,events,'DemoAbandoned',t);break;
        case 'submit-bid':{
            const d=t.demo;
            check(open&&t.status==='ready'&&d&&d.progress>=d.targetWP/100&&d.evidenceIds.includes('poc:'+t.id),'DEMO_INCOMPLETE');
            const local=def.localOnly||d.style==='local';
            check(!local||d.team.every(m=>m.mode==='local'),'HARD_CONSTRAINT');
            validatePrice(c,t,cmd.pricePermille);
            if(preview)return;
            const heads=local?eligibleHeads(s,c,'local'):eligibleHeads(s,c,'either');
            t.submitted={pricePermille:cmd.pricePermille,quality:Math.max(0,Math.min(100,Math.round(d.quality)+investmentTier(c,d.tier).quality)),evidenceIds:[...d.evidenceIds],
                heads,ref:d.normalizedRefWP,trust:t.trustAtPost!,recentBreach:recentBreach(s),
                advancePermille:s.campaign!.software.includes('contract')?500:300};
            t.status='submitted';record(s,events,'BidSubmitted',t);break;
        }
        case 'revise-bid':
            check(open&&t.status==='submitted','BID_CLOSED');
            validatePrice(c,t,cmd.pricePermille);
            if(preview)return;
            t.submitted!.pricePermille=cmd.pricePermille;record(s,events,'BidRevised',t);break;
        case 'withdraw-bid':
            check(open&&t.status==='submitted','BID_CLOSED');
            t.status='withdrawn';record(s,events,'BidWithdrawn',t);break;
        case 'defend-round':{
            check(t.status==='hearing'&&t.defense&&cmd.round===t.defense.round&&slot<t.defense.until,'STALE_ROUND');
            check(!cmd.leadId||cmd.speakerId,'SPEAKER_REQUIRED');
            answer(s,c,t,cmd.optionId,[cmd.speakerId,cmd.leadId].filter((a):a is string=>!!a),events,preview);
            if(preview)return;
            break;
        }
        case 'confirm-contract':case 'decline-contract':
            check(t.status==='offered'&&t.offer&&slot<t.offer.offerUntil,'OFFER_CLOSED');
            if(cmd.action==='decline-contract')passOffer(s,c,t,events,false);
            else{
                const asset=t.offer.terms.scopeAssetId;
                if(asset)check(asset===scopeAsset(s,c,t),'ASSET_MISMATCH');
                const job=sign(s,c,t,pay,preview);
                if(preview)return;
                if(asset)consumeAsset(s,c,t,asset,events);
                if(job.cityTerms!.riskFlags.includes('scope')){
                    const org=city.organizations[t.orgId]!;
                    const scope=r.hearing.options.find(o=>o.id==='accept-scope')!;
                    org.pressures.scope=Math.min(1000,org.pressures.scope+scope.scopePressure);
                }
                award(s,c,t,'player');
                record(s,events,'ContractSigned',t,Math.round(job.advance*100));
            }
            break;
    }
    t.version++;
}
