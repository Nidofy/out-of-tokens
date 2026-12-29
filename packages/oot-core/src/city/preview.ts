import {defenseReason,type DisabledReason} from './disabled-reason.js';
import {forecastDraft} from './clone.js';
import type {State,Content} from '../model.js';
import type {DemoStyle,DemoTier,DemoMember,TenderState} from './model.js';
import type {WorkStop} from './scheduler.js';
import {checkedCommand,checkCommandState,projectCrewSlot} from '../simulation.js';
import {liquidCash} from '../economy.js';
import {eligibleHeads,scoutWindow} from './availability.js';
import {definition,rules} from './invariants.js';
import {slack} from './defense.js';
import {defenseTerms,speakerDetail,publicPricing,priceScore} from './negotiation.js';
import {pricePhase,advanceOf,penaltyOf,totalWP} from './contract.js';
import {dispatchCity,validatePrice} from './tender.js';
import type { CityAction, CityCommand, FallbackOffer } from './model.js';

// Inspect the original payload: structuredClone and JSON can silently drop keys.
type Fields = Record<string, unknown>;
type Validator = (value: unknown) => boolean;
type Shape = Record<string, Validator>;
const id: Validator = v => typeof v === 'string' && v.trim().length > 0;
const version: Validator = v => typeof v === 'number' && Number.isSafeInteger(v) && v >= 0;
const price: Validator = v => typeof v === 'number' && v >= 800 && v <= 1400 && v % 10 === 0;
const oneOf = (...choices:string[]): Validator => v => typeof v === 'string' && choices.includes(v);
const style = oneOf('experience','technical','local');
const tier = oneOf('concept','standard','deep');
const focus = oneOf('tech-dd','coffee-chat','market-research');
const round: Validator = v => v === 1 || v === 2 || v === 3;

function matches(v: Fields, required: Shape, optional: Shape = {}): boolean {
    if (Array.isArray(v)) return false;
    for (const key of Reflect.ownKeys(v)) {
        if (typeof key !== 'string') return false;
        const prop = Object.getOwnPropertyDescriptor(v,key);
        const check = Object.hasOwn(required,key) ? required[key] : Object.hasOwn(optional,key) ? optional[key] : undefined;
        if (!prop?.enumerable || !('value' in prop) || !check?.(prop.value)) return false;
    }
    return Object.keys(required).every(k=>Object.hasOwn(v,k));
}

function team(value: unknown): boolean {
    if (!Array.isArray(value) || value.length < 1 || value.length > 2) return false;
    if (Reflect.ownKeys(value).length !== value.length + 1) return false;
    const seen = new Set<string>();
    for (let i=0; i<value.length; i++) {
        const slot=Object.getOwnPropertyDescriptor(value,i);
        if (!slot?.enumerable || !('value' in slot)) return false;
        const member=slot.value;
        if (!member || typeof member !== 'object' || !matches(member,{
            character:id, role:oneOf('worker'), mode:oneOf('cloud','local'),
        }) || seen.has(member.character)) return false;
        seen.add(member.character);
    }
    return true;
}

const actions: Record<CityAction, {required: Shape; optional?: Shape}> = {
    scout: {required:{actorId:id,focus}},
    'start-demo': {required:{style,tier,team},optional:{assetId:id}},
    'abandon-demo': {required:{}},
    'submit-bid': {required:{pricePermille:price}},
    'revise-bid': {required:{pricePermille:price}},
    'withdraw-bid': {required:{}},
    'defend-round': {required:{round,optionId:id},optional:{speakerId:id,leadId:id}},
    'confirm-contract': {required:{}},
    'decline-contract': {required:{}},
    'respond-lead': {required:{leadId:id,choice:oneOf('inspect','keep','rest')}},
};

// Shape only. No access to the world, private terms, balances or random streams.
export function parseCity(v: Fields): CityCommand {
    const action: unknown = Object.getOwnPropertyDescriptor(v,'action')?.value;
    if (typeof action !== 'string' || !Object.hasOwn(actions,action)) throw Error('INVALID_CITY_COMMAND');
    const shape = actions[action as CityAction];
    const required: Shape = {type:oneOf('city'),action:oneOf(action),expectedVersion:version,...shape.required};
    if (action !== 'respond-lead') required.tenderId=id;
    if (!matches(v,required,shape.optional)) throw Error('INVALID_CITY_COMMAND');
    const command = {...v} as CityCommand;
    if (command.action === 'defend-round' && Object.hasOwn(command,'speakerId') &&
        Object.hasOwn(command,'leadId') && command.speakerId === command.leadId) {
        throw Error('INVALID_CITY_COMMAND');
    }
    if (command.action === 'start-demo') {
        // Do not retain the caller's array, iterator, prototype or member references.
        const members: typeof command.team = [];
        for (let i=0; i<command.team.length; i++) members.push({...command.team[i]!});
        command.team=members;
    }
    return command;
}

// R10 never fabricates an invitation, a date or an active city, even for a test state.
export function closedChapterOffers(): { fallbackOffer: FallbackOffer | null; nextFallbackCheckSlot: number | null } {
    return {fallbackOffer:null,nextFallbackCheckSlot:null};
}


export type PlanKind='intel'|'demo'|'defense'|'contract';
interface DemoPlan {style?:DemoStyle;tier?:DemoTier;team?:readonly Readonly<DemoMember>[];assetId?:string}
interface Plan extends DemoPlan {
    tenderId:string;expectedVersion:number;actorId?:string;focus?:string;pricePermille?:number;
    round?:number;optionId?:string;speakerId?:string;leadId?:string;
}

function action(plan:Plan,kind:PlanKind,t:TenderState){
    const common={type:'city',tenderId:plan.tenderId,expectedVersion:plan.expectedVersion};
    if(kind==='intel')return {...common,action:'scout',actorId:plan.actorId,focus:plan.focus};
    if(kind==='contract')return {...common,action:'confirm-contract'};
    if(kind==='defense')return {...common,action:'defend-round',round:plan.round,optionId:plan.optionId,
        ...(plan.speakerId!==undefined?{speakerId:plan.speakerId}:{}),...(plan.leadId!==undefined?{leadId:plan.leadId}:{})};
    if(t.status==='ready'||t.status==='submitted')return {...common,
        action:t.status==='ready'?'submit-bid':'revise-bid',pricePermille:plan.pricePermille};
    return {...common,action:'start-demo',style:plan.style,tier:plan.tier,team:plan.team,
        ...(plan.assetId!==undefined?{assetId:plan.assetId}:{})};
}

function signability(s:State,c:Content,t:TenderState,kind:PlanKind,plan:Plan){
    const base=kind==='defense'&&t.status==='hearing'?t.defense?.draftTerms:
        kind==='contract'&&t.status==='offered'?t.offer?.terms:undefined;
    if(!base)return;
    const next=kind==='defense'?defenseTerms(s,c,t,plan.optionId??'',
        [plan.speakerId,plan.leadId].filter((a):a is string=>!!a)):{terms:base,delta:null,duo:undefined};
    const crisis=liquidCash(s)<0,blocked=crisis&&totalWP(next.terms)>4000;
    const speaker=kind==='defense'?speakerDetail(s,c,t,plan.optionId!,plan.speakerId,plan.leadId):undefined;
    const advance=(v:NonNullable<typeof base>)=>advanceOf(v.phases[0]!,v.advancePermille);
    const details:Partial<{advanceBefore:number;advanceAfter:number;advancePermille:number;
        slotsBefore:number;slotsAfter:number;availableHeads:number;speaker:{actorId:string;key:string}}> = rules(c).negotiation?{
        advanceBefore:advance(base),advanceAfter:advance(next.terms),advancePermille:next.terms.advancePermille,
        slotsBefore:base.phases[0]!.workSlots+base.extraWorkSlots,slotsAfter:next.terms.phases[0]!.workSlots+next.terms.extraWorkSlots,
        availableHeads:eligibleHeads(s,c,next.terms.localOnly?'local':'either'),
        ...(speaker?{speaker}:{}),
    }:{};
    return {...details,...(next.duo?{duo:next.duo}:{}),...(next.terms.scopeAssetId?{scopeAssetId:next.terms.scopeAssetId}:{}),canSignNow:!blocked,...(blocked?{reason:'CRISIS_WP_CAP' as 'CRISIS_WP_CAP'|'OFFER_CLOSED'|'ASSET_EMPTY'|'ASSET_MISMATCH'|'ASSET_ALREADY_USED'}:{}),
        totalWPBefore:totalWP(base)/100,totalWP:totalWP(next.terms)/100,
        firstPhaseWPBefore:base.phases[0]!.committedWP/100,firstPhaseWP:next.terms.phases[0]!.committedWP/100,
        slackBefore:t.submitted?slack(t,base):null,slackAfter:t.submitted?slack(t,next.terms):null,crisisCapWP:crisis?40:null,scoreDelta:next.delta};
}
function trial(s:State,c:Content,raw:unknown){
    const cmd=checkedCommand(s,raw,c);
    if(cmd.type!=='city')throw Error('INVALID_CITY_COMMAND');
    dispatchCity(s,c,cmd,[],()=>{throw Error('Unexpected preview payment')},true);
}
function estimate(s:State,c:Content,t:TenderState){
    let actorSlots=0;
    const shortages:WorkStop[]=[];
    while(s.absoluteSlot+1<t.closeSlot){
        const frame=projectCrewSlot(s,c);
        actorSlots+=frame.spent.filter(r=>r.job===t.demo!.id).length;
        shortages.push(...frame.stops.filter(stop=>stop.job===t.demo!.id));
        if(t.demo!.progress>=t.demo!.targetWP/100)return {actorSlots,shortages,ready:s.absoluteSlot};
    }
    return {actorSlots,shortages,ready:null};
}
interface PreviewResult {
    disabledReason?:DisabledReason;
    error?:string;actorSlots?:number;shortages?:WorkStop[];risk?:string;
    timing?:{reportAt:number;lastSubmitSlot:number;remainingWorkSlots:number;earliestReadySlot:number|null;risk?:string};
    terms?:NonNullable<ReturnType<typeof signability>>;
    energy?:{actorId:string;amount:number}[];
    priceRange?:[number,number];
    quote?:{feeCents:number;advanceCents:number;penaltyCents:number;points:[number,number];belowLow:boolean};
    targetWP?:number;savedWP?:number;
    missing?:string[];
}
function missingChoices(input:Plan,t:TenderState){
    if(!matches(input as unknown as Fields,{tenderId:id,expectedVersion:version},{draftKey:id,style,tier,team,assetId:id,pricePermille:price}))
        throw Error('INVALID_CITY_COMMAND');
    if(t.status==='open')return (['style','tier','team'] as const).filter(k=>input[k]===undefined);
    if((t.status==='ready'||t.status==='submitted')&&input.pricePermille===undefined)return ['price'];
    return [];
}
const reason=(e:unknown)=>e instanceof Error&&/^[A-Z_]+$/.test(e.message)?e.message:'INVALID_CITY_COMMAND';
function previewQuote(s:State,c:Content,t:TenderState,price:number):NonNullable<PreviewResult['quote']>{
    const {soft:[min,max],low}=publicPricing(c,t);
    const cents=Math.round(c.commissions.find(x=>x.id===t.templateId)!.reward*100);
    const phases=t.phaseWP.map(w=>pricePhase(cents,cents,w,w,price,rules(c).evaluation.rewardScalePermille));
    const advance=t.submitted?.advancePermille??(s.campaign!.software.includes('contract')?500:300);
    const first=phases[0]!;
    return {feeCents:phases.reduce((n,p)=>n+p.feeCents,0),advanceCents:advanceOf(first,advance),penaltyCents:penaltyOf(first),
        points:[Math.min(priceScore(price,min),priceScore(price,max)),priceScore(price,Math.max(min,Math.min(max,price)))],
        belowLow:price<low};
}
export function planCity(original:State,c:Content,kind:PlanKind,input:Plan):PreviewResult {
    const result=planDraft(original,c,kind,input);
    if(kind==='defense'){
        const code=result.error??(input.optionId!=='written'&&result.terms?.canSignNow===false?
            result.terms.reason??'OFFER_CLOSED':undefined);
        if(code){
            // reserveAttendance permits the original panel, in order, for a
            // second answer in this slot. A free replacement would still fail.
            const locked=code==='ACTOR_BUSY'&&Object.values(original.campaign?.city?.attendance??{}).some(lock=>
                lock.owner==='defense:'+input.tenderId&&lock.until>original.absoluteSlot);
            result.disabledReason=defenseReason(code,locked);
        }
    }
    return result;
}
function planDraft(original:State,c:Content,kind:PlanKind,input:Plan):PreviewResult {
    const result:PreviewResult={};
    try{
        const s=forecastDraft(original),city=s.campaign?.city;
        if(!city||!c.campaign?.city?.rules)return {error:'CITY_LOCKED'};
        if(!Object.hasOwn(city.tenders,input.tenderId))return {error:'UNKNOWN_TENDER'};
        const t=city.tenders[input.tenderId]!;
        if(kind==='demo'&&t.status==='building'&&(input.style===undefined||input.tier===undefined||input.team===undefined)){
            checkCommandState(s,{type:'city'},c);
            if(t.version!==input.expectedVersion)return {error:'STALE_TENDER'};
            return {error:'DEMO_CLOSED'};
        }
        const cmd=action(input,kind,t);
        const missing=kind==='demo'?missingChoices(input,t):[];
        if(missing.length)checkCommandState(s,{type:'city'},c);
        else checkedCommand(s,cmd,c);
        if(t.version!==input.expectedVersion)return {error:'STALE_TENDER'};
        const def=definition(c,t);
        // Use the same precedence as tender dispatch. A clause from the old
        // question need not even exist in the new one.
        if(kind==='defense'&&t.status==='hearing'&&t.defense&&
            (input.round!==t.defense.round||s.absoluteSlot>=t.defense.until||
             input.leadId&&!input.speakerId))trial(s,c,cmd);
        if(kind==='defense'||kind==='contract'){
            const terms=signability(s,c,t,kind,input);
            if(terms)result.terms=terms;
        }
        if(kind==='demo'){
            result.priceRange=[Math.min(...rules(c).pricesPermille),def.maxPermille];
            if(input.pricePermille!==undefined){
                validatePrice(c,t,input.pricePermille);
                if(rules(c).negotiation)result.quote=previewQuote(s,c,t,input.pricePermille);
            }
            if(missing.length)return {...result,missing,error:missing[0]==='price'?'PRICE_REQUIRED':'DEMO_INCOMPLETE'};
        }
        if(kind==='intel'){
            const w=scoutWindow(s.absoluteSlot,t.closeSlot);
            result.timing={reportAt:w.reportAt,lastSubmitSlot:t.closeSlot-1,remainingWorkSlots:w.remainingWorkSlots,
                earliestReadySlot:null,...(w.tooLate?{risk:'INTEL_TOO_LATE'}:{})};
        }
        trial(s,c,cmd);
        result.energy=s.actors.flatMap((a,i)=>{
            const amount=original.actors[i]!.energy-a.energy;
            return amount>0?[{actorId:a.id,amount}]:[];
        });
        if(kind==='intel'&&result.timing){
            result.actorSlots=1;
            if(!result.timing.remainingWorkSlots)result.timing.risk='NO_SUBMIT_WINDOW';
            else if(!input.team||!input.style||!input.tier)result.timing.risk='DEMO_NOT_CONFIGURED';
            else {
                projectCrewSlot(s,c);
                try{
                    trial(s,c,action(input,'demo',t));
                    const forecast=estimate(s,c,t);
                    result.timing.earliestReadySlot=forecast.ready;
                    result.shortages=forecast.shortages;
                    if(forecast.ready===null)result.timing.risk='DEMO_TOO_LATE';
                }catch(e){result.timing.risk=reason(e)}
            }
        }else if(kind==='demo'&&t.status==='building'){
            if(rules(c).negotiation)result.targetWP=t.demo!.targetWP/100;
            if(t.demo!.savedWP)result.savedWP=t.demo!.savedWP/100;
            const forecast=estimate(s,c,t);
            result.actorSlots=forecast.actorSlots;
            result.shortages=forecast.shortages;
            if(forecast.ready===null)result.risk='DEMO_TOO_LATE';
        }else if(kind==='defense')result.actorSlots=result.energy.length;
    }catch(e){
        result.error=reason(e);
        if(result.terms&&result.terms.canSignNow){
            if(kind==='contract')
                result.terms={...result.terms,canSignNow:false,reason:
                    result.error==='ASSET_EMPTY'||result.error==='ASSET_MISMATCH'||result.error==='ASSET_ALREADY_USED'?
                        result.error:'OFFER_CLOSED'};
            else if(kind==='defense'&&result.error==='STALE_ROUND')
                result.terms={...result.terms,canSignNow:false,reason:'OFFER_CLOSED'};
        }
    }
    return result;
}


const compare=(a:string,b:string)=>a<b?-1:a>b?1:0;
export function cityOrder(s:State,c:Content){
    const city=s.campaign!.city!,slot=s.absoluteSlot;
    const orgs=c.campaign!.city!.organizations.filter(o=>city.market.expanded!==false||['book-house','tea-chain','budget','boutique'].includes(o.id)).sort((a,b)=>compare(a.districtId,b.districtId)||compare(a.id,b.id));
    const rank=new Map(orgs.map((o,i)=>[o.id,i]));
    const tenders=Object.values(city.tenders).sort((a,b)=>rank.get(a.orgId)!-rank.get(b.orgId)!||compare(a.id,b.id));
    const todos:{tenderId:string;kind:'scout-return'|'submit'|'hearing'|'sign'|'demo-ready';dueSlot:number}[]=[];
    const active=Object.values(city.deployments).filter(x=>x.status==='active').sort((a,b)=>compare(a.id,b.id));
    for(const d of active)todos.push({tenderId:d.tenderId,kind:'scout-return',dueSlot:d.until});
    const open=!s.bankrupt&&!s.pending&&(!s.campaign?.finale?.ending||s.campaign.finale.endless);
    const available=new Map<string,CityAction[]>();
    for(const t of tenders){
        const tenderId=t.id,actions:CityAction[]=[];
        if(t.status==='hearing'){
            todos.push({tenderId,kind:'hearing',dueSlot:t.defense!.until});
            if(slot<t.defense!.until)actions.push('defend-round');
        }else if(t.status==='offered'){
            todos.push({tenderId,kind:'sign',dueSlot:t.offer!.offerUntil});
            if(slot<t.offer!.offerUntil)actions.push('confirm-contract','decline-contract');
        }else if(slot<t.closeSlot){
            if(['open','building','ready'].includes(t.status))
                todos.push({tenderId,kind:t.status==='ready'?'demo-ready':'submit',dueSlot:t.closeSlot});
            if(t.status==='open'){
                const r=rules(c);
                if((r.market?.focuses??[r.scout.id]).some(f=>!city.deployments[tenderId+':'+f])&&
                    !scoutWindow(slot,t.closeSlot).tooLate&&!active.some(d=>d.tenderId===tenderId))actions.push('scout');
                if(!active.some(d=>d.tenderId===tenderId))actions.push('start-demo');
            }
            if(t.status==='building'||t.status==='ready')actions.push('abandon-demo');
            if(t.status==='ready')actions.push('submit-bid');
            if(t.status==='submitted')actions.push('revise-bid','withdraw-bid');
        }
        available.set(tenderId,open?actions.filter(a=>rules(c).actions.includes(a)):[]);
    }
    todos.sort((a,b)=>a.dueSlot-b.dueSlot||compare(a.tenderId,b.tenderId));
    return {orgs:orgs.map(o=>o.id),tenders:tenders.map(t=>t.id),todos,available};
}
