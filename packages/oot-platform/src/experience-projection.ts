import {tenderDefinition,familyFor,currentLead,hearingCeiling,defenseOptions,publicPricing,cityOrder,planCity,advanceOf,penaltyOf,reworkOf,effectiveTerms} from 'oot-core';
import type {PlanKind,CityState,OrganizationDef,TenderState} from 'oot-core';
import type {ScoutDraft,DemoBidDraft,AnswerDraft,CityPublicView,CityContractSummary,CityOrgView,CityReceiptView} from './experience-contract.js';
import type {Content,State} from 'oot-core';
import type { RevisionIdentity } from './checkpoint-contract.js';
import type {CityPreview, ContractDraft,Fact} from './experience-contract.js';
// Whitelist the correlation fields. A disabled preview never projects the draft
// itself, consults a tender, or allocates a revision / command / domain ID.
export function closedCityPreview(identity: RevisionIdentity, input: ContractDraft): CityPreview {
    const {contract, contentVersion, lineageId, revision}=identity;
    const tenderId=typeof input?.tenderId==='string' ? input.tenderId : '';
    const draftKey=typeof input?.draftKey==='string' ? input.draftKey : '';
    const tenderVersion=Number.isSafeInteger(input?.expectedVersion) && input.expectedVersion>=0 ? input.expectedVersion : -1;
    return {
        contract, contentVersion, lineageId, revision, cityContract:1, tenderId, draftKey, tenderVersion,
        legal:false, error:tenderId.trim() && draftKey.trim() && tenderVersion>=0 ? 'CITY_LOCKED' : 'INVALID_CITY_COMMAND',
        costs:[], constraints:[], alternatives:[],
    };
}
export {ExperienceProjection,rebuildExperience} from './receipt-memory.js';

type CityDraft=ScoutDraft|DemoBidDraft|AnswerDraft|ContractDraft;

export function previewCity(s:State,c:Content,identity:RevisionIdentity,kind:PlanKind,input:CityDraft):CityPreview{
    const closed=closedCityPreview(identity,input);
    if(closed.error==='INVALID_CITY_COMMAND'||!s.campaign?.city||!c.campaign?.city?.rules)return closed;
    const p=planCity(s,c,kind,input);
    const constraints:Fact[]=[],alternatives:Fact[]=[];
    if(p.error)constraints.push({certainty:'certain',reason:p.error,...(p.missing?{conditions:[...p.missing]}:{})});
    for(const field of p.missing??[])alternatives.push({certainty:'certain',reason:'choose-'+field});
    const risk=p.timing?.risk??p.risk;
    if(risk){
        constraints.push({certainty:'conditional',conditions:['no-event-interference','personal-condition-unchanged'],reason:risk});
        alternatives.push({certainty:'certain',reason:risk==='DEMO_NOT_CONFIGURED'?'choose-team':'skip-or-change-team'});
    }
    for(const stop of p.shortages??[])constraints.push({reason:stop.mode==='cloud'?'cloud-quota':'local-capacity',
        certainty:'conditional',conditions:['no-event-interference'],jobId:stop.job,actorId:stop.character,
        unit:stop.mode==='cloud'?'quota':'capacity',amount:stop.shortage,...(stop.until===null?{}:{until:stop.until})});
    if((p.terms?.slackAfter??0)<0)constraints.push({certainty:'certain',reason:'NEGATIVE_SLACK'});
    return {contract:identity.contract,contentVersion:identity.contentVersion,lineageId:identity.lineageId,revision:identity.revision,
        cityContract:1,tenderId:closed.tenderId,draftKey:closed.draftKey,tenderVersion:closed.tenderVersion,
        ...(p.disabledReason?{disabledReason:p.disabledReason}:{}),
        legal:!p.error,...(p.error?{error:p.error}:{}),constraints,alternatives,
        costs:(p.energy??[]).map(x=>({certainty:'certain',reason:kind==='intel'?'scout-energy':'defense-energy',
            actorId:x.actorId,amount:x.amount,unit:'energy'})),
        ...(p.actorSlots===undefined?{}:{opportunity:{actorSlots:p.actorSlots,
            basis:kind==='demo'?'formal-first-until-close-no-events':'attendance-this-slot'}}),
        ...(p.savedWP?{savedWP:p.savedWP}:{}),
        ...(p.targetWP!==undefined?{targetWP:p.targetWP}:{}),...(p.quote?{quote:p.quote}:{}),
        ...(p.priceRange?{publicRange:[p.priceRange[0],p.priceRange[1]]}:{}),
        ...(p.timing?{scoutTiming:p.timing}:{}),...(p.terms?{signability:p.terms}:{})};
}

function contractSummary(s:State,c:Content,t:TenderState):CityContractSummary|null{
    if(t.status!=='offered'&&t.status!=='signed'&&t.status!=='fulfilled'&&t.status!=='failed')return null;
    const job=t.jobId?s.jobs.find(j=>j.id===t.jobId):undefined;
    const terms=t.status==='offered'?t.offer?.terms:job?.cityTerms;
    if(!terms)return null;
    const first=terms.phases[0]!;
    const paid=job?s.ledger.filter(x=>x.reason==='delivery:'+job.id||x.reason==='breach:'+job.id):[];
    return {tenderId:t.id,tenderVersion:t.version,orgId:t.orgId,templateId:t.templateId,major:t.major,
        ...(job?{jobId:job.id,deadline:job.deadline}:{offerUntil:t.offer!.offerUntil}),status:t.status,
        sourceKind:terms.sourceKind,...(terms.sourcePhase!==undefined?{sourcePhase:terms.sourcePhase}:{}),...(terms.sourceId?{sourceId:terms.sourceId}:{}),
        shareWP:{taken:first.shareNum/100,total:first.shareDen/100},pricePermille:terms.pricePermille,
        advancePermille:terms.advancePermille,totalFeeCents:terms.phases.reduce((a,p)=>a+p.feeCents,0),
        ...(terms.scopeAssetId?{scopeAssetId:terms.scopeAssetId}:{}),
        localOnly:terms.localOnly,minTeamSize:terms.minTeamSize,extraWorkSlots:terms.extraWorkSlots,
        phases:terms.phases.map((phase,index)=>{
            const p=job?effectiveTerms(job,index,c)!:phase;
            const advanceCents=index===0?advanceOf(p,terms.advancePermille):0;
            const payment=paid[index];
            const settledCents=payment?Math.round(payment.amount*100):0;
            const collectedCents=settledCents+advanceCents;
            return {index,workSlots:p.workSlots+(index===0?terms.extraWorkSlots:0),
                ...(payment?{settledCents,settlementSlot:payment.slot,collectedCents,
                    ...(payment.reason.startsWith('delivery:')?{adjustmentCents:collectedCents-p.feeCents}:{})}:{}),
                committedWP:p.committedWP/100,feeCents:p.feeCents,advanceCents,
                normalFinalCents:p.feeCents-advanceCents,breachRefundCents:advanceCents,
                breachPenaltyCents:penaltyOf(p),reworkWP:reworkOf(p),
                ...(job?.status==='waiting'&&job.phase===index?{resumeAt:job.resumeAt}:{}),
                status:!job?'pending':job.phase<index?(job.status==='breached'?'cancelled':'pending'):
                    job.phase>index||job.status==='delivered'?'delivered':job.status==='breached'?'failed':
                    job.status==='working'?'active':job.status==='review'||job.status==='waiting'||job.status==='accepted'?
                        job.status:'pending'};
        })};
}
function investment(s:State,t:TenderState){
    const rows=t.demo?s.resources.filter(x=>x.job===t.demo!.id):[];
    const people=Object.values(s.campaign!.city!.deployments).filter(d=>d.tenderId===t.id).length+
        (t.defense?.attendeeSlots??(Number(!!t.defense?.speakerId)+Number(!!t.defense?.leadId)));
    return {actorSlots:people+(t.demo?.actorSlots??0),spentCents:rows.reduce((n,r)=>n+Math.round(100*r.electricity),0),
        quotaUsed:Math.round(rows.reduce((n,r)=>n+r.quota+r.purchased,0)*100)/100,bidFeeCents:0};
}

const keys=['Q','F','P','T','C','D'] as const;
type HistoryRow=CityState['history'][number];
function receipt(s:State,c:Content,t:TenderState,e:HistoryRow):CityReceiptView{
    const score=t.scoreReceipt,own=score?.scores.player,id=score?.winnerOrgId;
    const outcome=e.kind==='ContractSigned'?'signed':e.kind==='BidWithdrawn'?'withdrawn':
        e.kind==='OfferExpired'?'expired':e.kind==='OfferDeclined'?'declined':
        e.kind==='CityDeliveryRecorded'?(t.status==='fulfilled'?'fulfilled':'failed'):
        id==='player'?'selected':'not-selected';
    const maxD=hearingCeiling(c,t);
    const weights=c.campaign!.city!.organizations.find(o=>o.id===t.orgId)!.weights;
    const parts=keys.map((key,i)=>{
        const raw=own?.[i]??0;
        if(key==='D')return {key,value:raw,max:maxD};
        const max=weights[i]!;
        return {key,value:Math.round(raw*max)/100,max};
    });
    const actions=own?parts.map(({key,value,max})=>({key,gap:max-value}))
        .filter(x=>x.gap>0).sort((a,b)=>b.gap-a.gap).map(x=>'improve-'+x.key):[];
    const proof=tenderDefinition(c,t).proof.id;
    return {eventId:e.eventId,tenderId:t.id,slot:e.slot,...(e.jobId?{jobId:e.jobId}:{}),outcome,
        headlineKey:outcome,actionableKeys:actions,cost:investment(s,t),
        ...(own?{own:{total:own[6]!,parts}}:{}),
        ...(t.defense?.duoReply?{duoReply:{...t.defense.duoReply}}:{}),
        ...((outcome==='declined'||outcome==='expired')&&t.publicWinner&&t.publicWinner!=='player'?
            {successorOrgId:t.publicWinner}:{}),
        ...(own&&id&&score?.scores[id]?{winner:{orgId:id,total:score.scores[id]![6]!}}:{}),
        reusable:[
            ...(t.demo?.evidenceIds.includes(proof)?[{kind:'evidence' as const,id:proof}]:[]),
            ...(t.earnedAssetId&&(outcome==='not-selected'||outcome==='fulfilled')?
                [{kind:'asset' as const,id:t.earnedAssetId}]:[])
        ],
        advanceCents:outcome==='signed'?e.amount??0:0,
        ...(e.kind==='CityDeliveryRecorded'&&t.trustDelta!==undefined?{trustDelta:t.trustDelta}:{})};
}

function organization(city:CityState,org:OrganizationDef,receipts:readonly CityReceiptView[]):CityOrgView{
    const id=org.id,rival=org.kind==='rival-studio';
    const rows=receipts.filter(x=>city.tenders[x.tenderId]?.orgId===id);
    const last=rows.filter(r=>['fulfilled','failed','not-selected','declined'].includes(r.outcome)).at(-1);
    const lastOutcome=last?.outcome;
    const history=rival?city.market.publicOutcomes.filter(h=>h.winnerOrgId===id):city.organizations[id]!.recentOutcomes;
    return {orgId:id,role:rival?'rival':'client',districtId:org.districtId,
        ...(last&&lastOutcome&&(lastOutcome==='fulfilled'||lastOutcome==='failed'||lastOutcome==='declined'||lastOutcome==='not-selected')
            ?{lastCooperation:{slot:last.slot,tenderId:last.tenderId,outcome:lastOutcome==='not-selected'?'lost':lastOutcome}}:{}),
        ...(rival?{publicLoad:city.rivals[id]?.publicLoad??'unpublished' as const}:{trust:{value:city.organizations[id]!.trust,
            changes:rows.flatMap(r=>r.trustDelta===undefined?[]:[{slot:r.slot,delta:r.trustDelta,reasonKey:r.outcome,
                ...(r.jobId?{jobId:r.jobId}:{})}])}}),
        publicHistory:history.map(h=>({slot:h.slot,tenderId:h.tenderId,winnerOrgId:h.winnerOrgId,
            ...(h.priceBandPermille?{priceBandPermille:[h.priceBandPermille[0],h.priceBandPermille[1]]}:{}),
            ...(h.delivery?{delivery:h.delivery}:{})}))};
}

const byId=(a:{id:string},b:{id:string})=>a.id<b.id?-1:a.id>b.id?1:0;

export function projectCity(s:State,c:Content,identity:RevisionIdentity):CityPublicView|null{
    const city=s.campaign?.city,spec=c.campaign?.city,r=spec?.rules;
    if(!city||!spec||!r)return null;
    const order=cityOrder(s,c),slot=s.absoluteSlot;
    const lead=currentLead(city,slot),w=city.lastWeek;
    const receipts=(city.receiptIndex??[]).map(e=>receipt(s,c,city.tenders[e.tenderId!]!,e));
    const tenders=order.tenders.map(id=>city.tenders[id]!);
    // Only the studio's confirmed, completed demos can supply a reusable roster.
    const previous=r.life?tenders.reduce<TenderState|undefined>((latest,t)=>
        (t.demo?.completedAt??-1)>(latest?.demo?.completedAt??-1)?t:latest,undefined)?.demo:undefined;
    const trips=Object.values(city.deployments).filter(x=>x.status==='active').sort(byId);
    return {contract:identity.contract,contentVersion:identity.contentVersion,lineageId:identity.lineageId,
        revision:identity.revision,cityContract:1,slot,
        ...(previous?{previousDemoTeam:previous.team.map(m=>({character:m.character,mode:m.mode,role:'worker' as const}))}:{}),
        ...(w?{lastWeek:{start:w.start,end:w.end,restSlots:w.restSlots,overtimeSlots:w.overtimeSlots,
            ordinaryCents:w.ordinaryCents,cityCents:w.cityCents,ordinaryPhases:w.ordinaryPhases,
            cityPhases:w.cityPhases,clients:w.clients,onTime:w.onTime,directions:[...w.directions],contributors:[...w.contributors],
            ...(w.highlight?{highlight:{kind:w.highlight.kind,slot:w.highlight.slot,tenderId:w.highlight.tenderId}}:{}),
            ...(w.story?{story:{actorId:w.story.actorId,slot:w.story.slot,key:w.story.key,tenderId:w.story.tenderId}}:{})}}:{}),
        ...(r.life?{assets:r.life.families.flatMap(f=>{
            const a=city.assets[f.id];
            return a?[{id:f.id,remaining:a.remaining,sources:a.evidenceIds.map(id=>id.slice('poc:'.length))}]:[];
        })}:{}),
        ...(lead?{lead:{leadId:lead.id,leadVersion:lead.version,tenderId:lead.tenderId,actorId:lead.actorId,
            actorVersion:lead.actorVersion,postedAt:lead.postedAt,expiresAt:lead.expiresAt,kept:lead.status==='kept'}}:{}),
        week:{start:city.market.week*28,trendKeys:[...city.market.currentTrend],nextWeekKeys:[...city.market.nextTrend]},
        todos:order.todos,orgs:order.orgs.map(id=>organization(city,spec.organizations.find(x=>x.id===id)!,receipts)),
        tenders:tenders.map(t=>{
            const d=tenderDefinition(c,t),template=c.commissions.find(x=>x.id===t.templateId)!;
            const pricing=publicPricing(c,t),family=familyFor(c,t),asset=family&&city.assets[family.id];
            const attended=t.defense?.speakerId?city.attendance?.[t.defense.speakerId]:undefined;
            const attending=attended&&attended.owner==='defense:'+t.id&&attended.until>slot?
                {speakerId:t.defense!.speakerId!,...(t.defense?.leadId?{leadId:t.defense.leadId}:{})}:undefined;
            const demo=t.demo,cost=investment(s,t),hearing=t.status==='hearing'?t.defense:undefined;
            return {tenderId:t.id,tenderVersion:t.version,orgId:t.orgId,kind:t.kind,templateId:t.templateId,
                major:t.major,status:t.status,postedAt:t.postedAt,closeSlot:t.closeSlot,lastSubmitSlot:t.closeSlot-1,
                deliverableKey:t.templateId+'.brief',phaseWP:t.phaseWP.map(n=>n/100),publicTags:[...t.publicTags],hardLines:[...t.hardLines],
                minTeamSize:d.minTeamSize,priceRangePermille:pricing.soft,
                ...(r.negotiation&&t.kind==='public'?{
                    pricing:{min:r.negotiation.prices.min,max:pricing.cap,step:r.negotiation.prices.step},
                    tiers:r.negotiation.tiers.map(v=>({...v})),workSlots:template.workSlots,
                    ...(demo?{tier:demo.tier}:{})
                }:{}),
                ...(family?{templateHint:{id:family.id,software:family.software,
                    researched:!!s.campaign?.software.includes(family.software),pass:template.qualityLines![0]!,
                    ...(demo?.completedAt!==undefined?{rawQuality:demo.quality,qualified:demo.qualifiedAssetId===family.id}:{})}}:{}),
                ...(family&&asset?{asset:{id:family.id,remaining:asset.remaining,
                    ...(demo?.savedWP?{savedWP:demo.savedWP/100}:{}),
                    ...(demo?.assetUsedAt!==undefined?{usedAt:demo.assetUsedAt}:{})}}:{}),
                publicLowPermille:pricing.low,rawRewardCents:Math.round(template.reward*100),
                ruleFactorPermille:r.evaluation.rewardScalePermille,evaluationKeys:[...keys],actions:order.available.get(t.id)!,
                ...(r.market?{scoutFocuses:r.market.focuses.filter(f=>!city.deployments[t.id+':'+f]),
                    ...(t.sourceStudio?{sourceStudio:t.sourceStudio}:{}),
                    ...(t.submitted?{submittedPricePermille:t.submitted.pricePermille}:{})}:{}),
                ...(demo?.partners?{partners:{id:demo.partners.id,actors:demo.partners.actors.map(a=>({...a}))}}:{}),
                ...(t.defense?.duoReply?{duoReply:{...t.defense.duoReply}}:{}),
                ...(cost.actorSlots||demo?{investment:{actorSlots:cost.actorSlots,spentCents:cost.spentCents,quotaUsed:cost.quotaUsed,
                    evidence:demo?.evidenceIds.includes(d.proof.id)?'verified':t.status==='building'?'pending':'none',
                    ...(demo?.evidenceIds.includes('offline-run')?{offlineRun:true as const}:{}),
                    ...(demo?.style==='local'?{localCommitment:true as const}:{}),
                    ...(demo?{demoProgressWP:demo.progress,demoTargetWP:demo.targetWP/100}:{})}}:{}),
                ...(hearing?{hearing:{round:hearing.round,maxRounds:hearing.maxRounds,promptId:hearing.promptId,autoWrittenAt:hearing.until,
                    ...(r.negotiation?{options:defenseOptions(c,t,s),delta:hearing.delta,...(attending?{attending}:{})}:{})}}:{})};
        }),
        deployments:trips.map(x=>({id:x.id,actorId:x.actor,tenderId:x.tenderId,focus:x.focus,until:x.until})),
        reports:Object.values(city.intelligence).sort(byId).map(x=>{
            const tender=city.tenders[x.tenderId];
            const expired=slot>=x.expiresAtSlot,closed=tender?slot>=tender.closeSlot:expired,budget=x.payload.budgetCents;
            return {id:x.id,orgId:x.orgId,tenderId:x.tenderId,kind:x.kind,observedAtSlot:x.observedAtSlot,expiresAtSlot:x.expiresAtSlot,
                sourceActorId:x.sourceActorId,confidencePermille:x.confidencePermille,expired,
                ...(!expired?{tags:[...x.payload.tags]}:{}),
                ...(!closed?{constraints:[...x.payload.constraints],riskKeys:[...x.payload.riskKeys],
                    ...((!expired||x.kind==='tech-dd')?{evidenceId:x.evidenceId}:{})}:{}),
                ranges:!expired&&budget?
                    [{key:'budget',unit:'cents',perPhase:true as const,low:budget[0],high:budget[1],basis:x.kind}]:[]};
        }),
        news:city.history.filter(h=>!h.orgId||order.orgs.includes(h.orgId)).map(h=>({eventId:h.eventId,slot:h.slot,kind:h.kind,...(h.tenderId?{tenderId:h.tenderId}:{}),
            ...(h.orgId?{orgId:h.orgId}:{}),...(h.sourceId?{sourceId:h.sourceId}:{}),
            ...(h.jobId?{jobId:h.jobId}:{}),facts:h.missingWP?[{reason:'unfulfilled-work',amount:h.missingWP/100,
                unit:'work',certainty:'certain'}]:h.amount===undefined?[]:
                [{reason:'contract-advance',amount:h.amount/100,unit:'cash',certainty:'certain'}]})),
        receipts,contracts:tenders.flatMap(t=>{const summary=contractSummary(s,c,t);return summary?[summary]:[]})};
}
