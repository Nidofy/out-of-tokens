import type {CityCommand,CityFocus,Command,DemoMember,DemoStyle,DemoTier} from 'oot-core';
import {available,byId,daylight,decideWork,mode,order,reserve,seats,speed} from './city-work-policy.js';
import type {Board as FullBoard,Policy,View,Worker} from './city-work-policy.js';

type Board=Omit<FullBoard,'view'>&{view:View};
export type City=NonNullable<Board['city']>;
export type Notice=City['tenders'][number];
export interface Restrictions {noIntel?:boolean;noReuse?:boolean;noTrust?:boolean;maxChapter?:number}
const identity=(t:Notice)=>({tenderId:t.tenderId,expectedVersion:t.tenderVersion});
export const draft=(t:Notice)=>({...identity(t),draftKey:'policy'});
const base=(t:Notice)=>({type:'city' as const,...identity(t)});
const compare=(a:Notice,b:Notice)=>order(a.templateId,b.templateId)||order(a.tenderId,b.tenderId);
const localOnly=(t:Notice)=>t.hardLines.includes('local-only')||!!t.investment?.localCommitment;
const cityWork=(v:View)=>v.jobs.some(j=>j.id.startsWith('job:city:'));
const minimum=(p:Policy)=>p==='warm'?50:15;
const reports=(city:City,t:Notice)=>city.reports.filter(x=>x.tenderId===t.tenderId&&!x.expired);
const relation=(c:City,t:Notice)=>c.orgs.find(o=>o.orgId===t.orgId)?.trust?.value??50;

export function priceFor(c:City,t:Notice,policy:Policy){
    const [low,high]=t.priceRangePermille,cap=t.pricing!;
    const range=policy==='intel'?reports(c,t).flatMap(x=>x.ranges).find(r=>r.key==='budget'):undefined;
    const mid=range?(range.low+range.high)*500000/(t.rawRewardCents*t.ruleFactorPermille):(low+high)/2;
    const value=policy==='lean'?(t.publicLowPermille??low):policy==='tech'?high:mid;
    return Math.max(cap.min,Math.min(cap.max,Math.round(value/cap.step)*cap.step));
}

// Estimate the skill mix from public deliverable categories, without a content
// lookup. Actual sample coverage, quality, defects and scores belong to core.
function aptitude(a:Worker,t:Notice,v:View){
    const k=a.skills;
    const reasoning=mode(a)==='local'&&v.campaign!.software.includes('vllm')?Math.min(10,1.3*k.reason):k.reason;
    if(localOnly(t))return k.code*3+reasoning*3+k.recall*4;
    return k.write*2+k.create*3+k.media*4+k.recall;
}
export function styleFor(c:City,t:Notice,policy:Policy):DemoStyle{
    if(policy==='intel'){
        const tag=reports(c,t).flatMap(x=>x.tags??[]).find(x=>x==='local'||x==='technical'||x==='experience');
        if(tag)return tag;
    }
    if(policy==='tech')return 'technical';
    if(policy==='open'||t.publicTags.includes('local'))return 'local';
    return t.publicTags.includes('experience')||!localOnly(t)?'experience':'technical';
}
function lineup(v:View,t:Notice,policy:Policy,style:DemoStyle){
    const local=localOnly(t)||style==='local';
    return available(v,minimum(policy)).filter(a=>!local||a.modes.includes('local')).map(a=>{
        const fit=aptitude(a,t,v),wp=fit*speed(a,v)/10;
        const cost=mode(a)==='local'?a.price*.05:a.price;
        const score=policy==='lean'?fit/(1+cost):fit+wp*.2;
        return {a,fit,wp,score};
    }).sort((a,b)=>b.score-a.score||byId(a.a,b.a));
}
const demoMember=(a:Worker):DemoMember=>({character:a.id,mode:mode(a),role:'worker'});
type Starter=Extract<CityCommand,{action:'start-demo'}>;
export function prepare(b:Board,t:Notice,policy:Policy,flags:Restrictions={}):Starter|undefined{
    const v=b.view,city=b.city!,style=styleFor(city,t,policy);
    const players=lineup(v,t,policy,style),first=players[0],second=players[1];
    const work=seats(v,'work'),turns=daylight(v.absoluteSlot,t.lastSubmitSlot);
    if(!first||!turns||work<1||players.length<t.minTeamSize)return;
    if(policy!=='risk'&&first.fit<(t.templateHint?.pass??55)-5)return;
    const deep=policy==='risk'||policy==='tech'&&turns>=3;
    const tier:DemoTier=deep?'deep':policy==='lean'?'concept':'standard';
    const wp=Math.ceil(t.phaseWP[0]!*t.tiers!.find(x=>x.id===tier)!.ratioPermille/1000);
    const team=[demoMember(first.a)];
    if(second&&work>=2&&(wp>first.wp*turns*.85||t.minTeamSize===2||
        policy==='risk'&&second.fit>=first.fit-12))team.push(demoMember(second.a));
    const assetId=!flags.noReuse&&t.asset?.remaining&&wp>=4?t.asset.id:undefined;
    // A small brief can round the template saving down to zero. The public
    // preview is authoritative; retry only the undecorated draft, never dispatch.
    for(const id of assetId?[assetId,undefined]:[undefined]){
        const choices={style,tier,team,...(id?{assetId:id}:{})};
        const preview=b.preview('demo',{...draft(t),...choices});
        if(id&&preview.error==='ASSET_NO_SAVING')continue;
        if(!preview.legal||preview.constraints.some(x=>x.reason==='DEMO_TOO_LATE'))return;
        return {...base(t),action:'start-demo',...choices};
    }
}
function scout(b:Board,t:Notice,start:Starter):CityCommand|undefined{
    const city=b.city!,v=b.view;
    if(city.reports.some(r=>r.tenderId===t.tenderId)||!t.actions.includes('scout')||v.absoluteSlot%4>=2)return;
    const [low,high]=t.priceRangePermille;
    const threshold=t.publicLowPermille??low;
    const crosses=low<threshold&&threshold<high;
    const focus:CityFocus=crosses?'coffee-chat':'tech-dd';
    // A soft cost boundary can change price. Otherwise scout only with a
    // meaningful range and at least two feasible positioning choices.
    if((!crosses&&(high-low<150||!available(v).some(a=>a.modes.includes('local'))))||
        !t.scoutFocuses?.includes(focus))return;
    const skill=(a:Worker)=>focus==='coffee-chat'?a.skills.write:Math.max(a.skills.recall,a.skills.reason);
    const scout=available(v,20).sort((a,b)=>skill(b)-skill(a)||byId(a,b))[0];
    if(!scout)return;
    const fields={actorId:scout.id,focus};
    const p=b.preview('intel',{...draft(t),...fields,tier:start.tier,style:start.style,team:start.team,
        ...(start.assetId?{assetId:start.assetId}:{})});
    if(p.legal&&!p.scoutTiming?.risk)return {...base(t),action:'scout',...fields};
}

export function answer(b:Board,t:Notice,p:Policy,flags:Restrictions={}):CityCommand|undefined {
    const v=b.view,h=t.hearing!,round=h.round;
    const written={...base(t),action:'defend-round' as const,round,optionId:'written'};
    const workers=available(v,minimum(p)).sort((a,b)=>
        Number(t.partners?.actors.some(x=>x.actorId===b.id)??false)-
        Number(t.partners?.actors.some(x=>x.actorId===a.id)??false)||b.skills.write-a.skills.write||byId(a,b));
    const partner=t.partners?.actors.every(x=>workers.slice(0,2).some(a=>a.id===x.actorId));
    const people=h.attending??(workers[0]&&seats(v,'meeting')&&v.absoluteSlot%4<2?
        {speakerId:workers[0].id,...(partner&&seats(v,'meeting')>=2?{leadId:workers[1]!.id}:{})}:undefined);
    if(!people)return h.autoWrittenAt<=v.absoluteSlot+1?written:undefined;
    const scores=(h.options??[]).flatMap(optionId=>{
        if(optionId==='written'||flags.noReuse&&optionId==='reuse-scope')return [];
        const fields={round,optionId,...people};
        const preview=b.preview('defense',{...draft(t),...fields});
        const terms=preview.signability;
        if(!preview.legal||!terms?.canSignNow)return [];
        const extra=terms.totalWP-terms.totalWPBefore;
        if(extra>0&&(terms.slackAfter??0)<(p==='risk'?0:1))return [];
        const buffer=(terms.slotsAfter??0)-(terms.slotsBefore??0);
        const score=(terms.scoreDelta??0)*10-extra*(p==='risk'?.25:p==='trust'||p==='warm'?4:2.5)+
            buffer*((terms.slackBefore??0)<=1?6:-1);
        return [{fields,score}];
    }).sort((a,b)=>b.score-a.score||order(a.fields.optionId,b.fields.optionId));
    const best=scores[0];
    return best&&best.score>=0?{...base(t),action:'defend-round',...best.fields}:written;
}
function offer(b:Board,t:Notice,p:Policy):CityCommand|undefined{
    const v=b.view,terms=b.city!.contracts.find(x=>x.tenderId===t.tenderId)!;
    const preview=b.preview('contract',draft(t));
    const info=preview.signability;
    const people=available(v,minimum(p)).filter(a=>!terms.localOnly||a.modes.includes('local'))
        .map(a=>aptitude(a,t,v)*speed(a,v)/10).sort((a,b)=>b-a);
    const capacity=people.slice(0,Math.min(2,seats(v,'work'))).reduce((s,x)=>s+x,0);
    const fits=preview.legal&&info?.canSignNow&&people.length>=terms.minTeamSize&&
        seats(v,'work')>=terms.minTeamSize&&!cityWork(v)&&
        capacity*info.slotsAfter!>=info.firstPhaseWP;
    if(fits)return {...base(t),action:'confirm-contract'};
    if(terms.offerUntil!<=v.absoluteSlot+1)return {...base(t),action:'decline-contract'};
}
function rank(c:City,t:Notice,p:Policy){
    const trust=relation(c,t);
    const preferred=p==='trust'||p==='warm'?trust*2+(t.kind==='direct'?100:0):
        p==='open'?(t.kind==='subcontract'?120:0)+(localOnly(t)?80:0)+(t.templateId.includes('commons')?60:0):0;
    return preferred+t.rawRewardCents/100/t.phaseWP[0]!;
}
export function market(b:Board,policy:Policy,flags:Restrictions={}):CityCommand|undefined{
    const v=b.view;
    if(policy==='cash'||v.campaign!.chapter<2)return;
    const city=b.city;
    if(!city)return;
    const p=policy==='intel'&&flags.noIntel||policy==='trust'&&flags.noTrust?'blind':policy;
    const live=city.tenders.filter(t=>t.actions.length).sort((a,b)=>rank(city,b,p)-rank(city,a,p)||compare(a,b));
    for(const t of live){
        if(t.status==='ready'){
            const pricePermille=priceFor(city,t,p);
            if(b.preview('demo',{...draft(t),pricePermille}).legal)
                return {...base(t),action:'submit-bid',pricePermille};
        }
        if(t.status==='hearing'){
            const command=answer(b,t,p,flags);
            if(command)return command;
        }
        if(t.status==='offered'){
            const command=offer(b,t,p);
            if(command)return command;
        }
    }
    if(cityWork(v)||v.liquidCash<reserve(v)||city.deployments.length||
        live.some(t=>t.status!=='open')||!seats(v,'work'))return;
    const busy=v.jobs.filter(j=>j.status!=='posted').length;
    for(const t of live){
        if(!t.actions.includes('start-demo'))continue;
        if((p==='trust'||p==='warm')&&busy>=2&&relation(city,t)<=50)continue;
        if(p==='warm'&&busy>=1&&relation(city,t)<50)continue;
        if(p==='open'&&!localOnly(t)&&available(v,20).filter(a=>a.modes.includes('local')).length<3)continue;
        const start=prepare(b,t,p,flags);
        if(start)return p==='intel'?scout(b,t,start)??start:start;
    }
}
export const policyFor=(p:Policy,flags:Restrictions={})=>(b:Board):Command=>
    decideWork(b,p,()=>market(b,p,flags),flags.maxChapter);
