import {candidates,jobById,startDirectory,closeDirectory,refreshDirectory} from './job-directory.js';
import {parseArena,applyArena,arenaView} from './arena/state.js';
import {currentSynergies} from './spatial.js';
import {appearanceDraft,wardrobeView} from './wardrobe.js';
import {exact,observeWorkshop,parseStaff,parseLesson,applyStaff,staffView,startDuty,fillDuty,creditWork,refreshDuty,assist,teacher,mentorDelivery} from './staff.js';
import {combos} from './office.js';
import {weekendBan,creditDelivery,phaseSwap,startPhase,startStudioWeek,closeStudioWeek,rewardProject,harnessQuote} from './studio.js';
import {affinityStage,hungerChange,morningNotes,ordinaryIncident,resolveIncident,expireIncident,remember} from './m7-life.js';
import {observeTeam,onTimeDelivery,closeReferrals,referralView} from './referrals.js';
import {observeRest} from './city/weekly.js';

import {activate,effectiveTerms,reworkOf,applyPhaseTerms,checkDeployment} from './city/contract.js';
import {dispatchCity} from './city/tender.js';
import {enterCity,resolveMarket,finishDelivery} from './city/market.js';
import {observeFallback,respondFallback,chapterOffers} from './chapter-goal.js';
import { demoTitles } from './period-preview.js';
import { mix, xorshift32 } from './city/rng.js';
import {activeJob as active,assessmentOf,beginReceipt,type ReceiptStep} from './receipt.js';
import { cloneJob, copyTree, orderedWardrobe, orderReplayFields, publicCampaign, publicCatalog, publicJob, publicSkills } from './city/clone.js';
import { parseCity } from './city/preview.js';
import {parseOffice,applyOffice,reserveOffice,reserveClarification,officeView} from './office.js';
import {beginCareer,careerView,parseCareer,starTokens,type CareerCommand} from './career.js';
import { initialCampaign,newRelation, cloneCampaign, effectiveVersion, parseCampaign, applyCampaign, tickCampaign, actorScene, studyRP, owns, clarifyChance, clarifyRoll, livingView } from './campaign.js';
import { deadlineAfterWorkSlots } from './clock.js';
import { balance, crisis, crisisWindow, earlyRelief, graceLength, liquidCash, moodAfterSleep, fatigueFactor } from './economy.js';
import { eventTargets, matchesCard, applyEffects } from './events.js';
import { engineVersion } from './version.js';
import { estimateResources, scheduleWork, releaseSlot } from './city/scheduler.js';
import { availability, restEligible } from './city/availability.js';
import { contractSettlement,settlement } from './settlement.js';
import {challengeAllows,endingReady} from './finale.js';
import {postedJob} from './jobs.js';
import {postHandover,lockRoute,seal,handoverDelivery,resetAudit,hazardsFor} from './handover.js';
import {requestScan,checkScans,handoverCard} from './scan.js';
import {projectViews} from './projects.js';
import {chapterGoal} from './chapter-goal.js';
import type { Actor, Card, Command, Content, DomainEvent, Job, Member, Result, State, Version } from './model.js';
const round = (n: number) => Math.round(n * 100) / 100;
const clamp = (n: number) => Math.max(0, Math.min(100, round(n)));
export function draw(state: State, stream: keyof State['rng']): number {
    state.rng[stream] = xorshift32(state.rng[stream]);
    return state.rng[stream] / 4294967296;
}
function requireRule(ok: unknown, message: string): asserts ok {
    if (!ok)
        throw Error(message);
}
function money(s: State, amount: number, reason: string) { s.cash = round(s.cash + amount); s.ledger.push({ slot: s.absoluteSlot, reason, amount: round(amount) }); }
function refill(s: State, c: Content) {
    for (const j of candidates(s)) {
        if (j.status !== 'posted' || s.absoluteSlot - j.posted < 4) continue;
        // The standalone daily board has five offers. Campaign clarifications,
        // including unsuccessful attempts, reserve the following daylight.
        const reserved = s.campaign && j.clarifyingUntil > 0 &&
            s.absoluteSlot < Math.ceil(j.clarifyingUntil / 4) * 4 + 4;
        if (!reserved) j.status = 'expired';
    }
    const starters=c.campaign?.starterJobs;
    const pool=c.commissions.filter(t=>!t.offerOnly&&(t.minChapter??0)<=(s.campaign?.chapter??0)&&(!(starters&&(s.campaign?.chapter??0)===0)||starters.includes(t.id)));
    for (let n = 0; n < 5; n++) {
        const roll=draw(s,'board');
        const media=s.campaign?.career?.origin==='spectrum'?['video','poster'][n]:undefined;
        const opening=s.absoluteSlot===0&&(s.campaign?.chapter??0)===0?media??c.campaign?.openingJobs?.[n]:undefined;
        const t = opening?c.commissions.find(t=>t.id===opening)!:pool[Math.floor(roll * pool.length)]!;
        s.jobs.push(postedJob(t,`${s.absoluteSlot}-${n}`,s.absoluteSlot));
    }
}
export function createInitialState(c: Content, seed = 1): State {
    const s = createStateBase(c, seed);
    dealInitialBoard(s, c);
    return s;
}

/** A migration restores the clock and chapter before spending the five opening draws. */
export function dealInitialBoard(s: State, c: Content) {
    if (s.jobs.length === 0){
        refill(s,c);
        if(s.campaign?.career&&s.absoluteSlot===0)postHandover(s,c);
    }
}
export function createStateBase(c: Content, seed: number): State {
    return buildState(c,seed);
}
function buildState(c:Content,seed:number,previous?:State,cmd?:CareerCommand):State {
    requireRule(Number.isSafeInteger(seed) && seed >= 0 && seed <= 0xffffffff, 'INVALID_SEED');
    requireRule(c.versions.length > 0 && c.commissions.length > 0, 'EMPTY_CONTENT');
    const b = balance(c);
    const state: State = { overtime: [], loan: 0, crises: [], reputation: 0, peakReputation: 0, founderXP: 0, runs: 1, discovered: [], eventLast: {}, eventHistory: [], engineVersion, contentVersion: c.version, seed, absoluteSlot: 0, cash: b.startingCash, quota: b.dailyQuota, purchased: 0, localCapacity: b.localCapacity, electricity: 0, debtPaid: false, crisisSince: null, bankrupt: false, rng: { board: (seed ^ 0x12345678) >>> 0 || 1, event: (seed ^ 0x87654321) >>> 0 || 2, quality: (seed ^ 0xabcdef01) >>> 0 || 3 }, actors: c.versions.filter((v, i, all) => all.findIndex(x => x.character === v.character) === i && (!c.campaign || c.campaign.initial.includes(v.character))).map(v => ({ id: v.character, version: v.id, energy: 100, mood: 70, load: 0, busyUntil: 0 })), jobs: [], pending: null, ledger: [], resources: [], tokensUsed: 0 };
    for (const stream of ['board', 'event', 'quality'] as const)
        state.rng[stream] = mix(state.rng[stream]);
    if (c.campaign) {state.campaign = initialCampaign(c);state.campaign.clarifyRng=mix(seed ^ 0x49feab21);
        if(c.campaign.origins)beginCareer(state,c,newRelation,previous,cmd);
        else if(c.campaign.families)state.campaign.runRosterIds=Object.keys(c.campaign.families.familyId);
        if(c.campaign.families)startDuty(state);
        if(c.campaign.expansion)state.campaign.incidentRng=mix(seed ^ 0x7151a001);}
    return state;
}
function version(c: Content, a: Actor, s?: State, mode?: Member['mode']): Version { return s ? effectiveVersion(s, c, a, mode) : c.versions.find(v => v.id === a.version)!; }
function breach(s: State, c: Content, j: Job) {
    money(s, -j.advance - settlement(s,c,j).penalty, `breach:${j.id}`);
    j.status = 'breached';
    s.reputation = Math.max(0, s.reputation - 8);
}
function finishCrewSlot(s:State,c:Content,worked:Set<string>){
    for (const id of s.overtime) {
        const a = s.actors.find(a => a.id === id)!;
        a.lastOvertimeSlot = s.absoluteSlot;
        if (!worked.has(id)) {
            a.energy = clamp(a.energy - (s.absoluteSlot % 4 === 3 ? 22.5 : 18));
            worked.add(id);
        }
    }
    for (const a of s.actors)
        if (restEligible(s,a,worked)) {
            const eveningWorked = a.lastOvertimeSlot === s.absoluteSlot - 1;
            a.energy = clamp(a.energy + (s.absoluteSlot % 4 === 3 ? (eveningWorked ? 30 : 60) : 15));
            if (s.absoluteSlot % 4 === 3) {
                a.mood = clamp(moodAfterSleep(a.mood, eveningWorked));
                a.load = 0;
            }
        }
    if ((c.campaign?.maxChapter??0)>=2 && s.campaign) for(const a of s.actors){if(actorScene(s,a)==='expedition')continue;const r=s.campaign.relations[a.id]!;r.hunger=clamp(r.hunger+hungerChange(s,a,worked));if(!worked.has(a.id)&&s.absoluteSlot%4===3)r.stress=clamp(r.stress-8);if(s.absoluteSlot%4===3&&(r.hunger>=80||r.stress>=80))a.mood=clamp(a.mood-5);}
    if(s.campaign?.studio&&s.absoluteSlot%4===3){
        const p=s.campaign,facilities=combos(p.office!.items,p.chapter);
        for(const a of s.actors)if(restEligible(s,a,worked)){
            const r=p.relations[a.id]!;
            if(facilities.rice)r.hunger=clamp(r.hunger-2);
            if(facilities.cat)r.stress=clamp(r.stress-2);
        }
        if(p.chapter>=1&&p.chapter<=2&&p.studio!.forecastNoiseAt===undefined&&s.absoluteSlot%4===3&&
            p.office!.items.some(x=>x.kind==='gpu-rack'&&x.slot))p.studio!.forecastNoiseAt=s.absoluteSlot+1;
    }
    s.absoluteSlot++;
    startStudioWeek(s);
    refreshDuty(s);
    releaseSlot(s);
    for (const j of candidates(s))
        if (j.status === 'waiting' && s.absoluteSlot >= j.resumeAt)
            j.status = 'working';
    s.overtime = [];
    s.pending = null;
}
function refreshQuota(s:State,c:Content){
        s.quota = starTokens(s) + (s.absoluteSlot >= 8 ? balance(c).upgradedQuota : balance(c).dailyQuota) + (owns(s,'tokenbank') ? Math.floor(s.quota*.2) : 0) + [0,120,300][s.campaign?.subscription ?? 0]!;
}
/** For a detached planning copy only. No quality, event, board, or market draws. */
export function projectCrewSlot(s:State,c:Content){
    const frame=scheduleWork(s,c,{projection:true,events:[],quality:()=>{throw Error('Unexpected forecast draw')},
        multiplier:1,target:undefined,eventJob:undefined,tokenRate:1});
    finishCrewSlot(s,c,frame.worked);
    if(s.absoluteSlot%4===0)refreshQuota(s,c);
    reserveOffice(s,c);
    return {stops:frame.stops,spent:frame.spent};
}
function resolve(s: State, c: Content, events: DomainEvent[], multiplier = 1, target?: string, eventJob?: string, tokenRate = 1) {
    for (const j of candidates(s))
        if (j.status === 'waiting' && s.absoluteSlot >= j.resumeAt)
            j.status = 'working';
    observeTeam(s);
    const {worked}=scheduleWork(s,c,{events,quality:()=>draw(s,'quality'),multiplier,target,eventJob,tokenRate});
    if(s.campaign?.wardrobe){
        const p=s.campaign;
        if(events.some(e=>e.type==='OutOfTokens'))(p.wardrobeProgress??={}).stopped=true;
        if(s.absoluteSlot%4===3&&s.overtime.length)(p.wardrobeProgress??={}).night=true;
    }
    observeRest(s,c,worked);
    finishCrewSlot(s,c,worked);
    for (const j of candidates(s))
        if (active(j) && s.absoluteSlot > j.deadline + Math.floor(j.duration / 2))
            breach(s, c, j);
    if (s.absoluteSlot % 4 === 0) {
        refreshQuota(s,c);
        if (liquidCash(s) < 0)
            for (const a of s.actors)
                a.mood = clamp(a.mood - 5);
        refill(s, c);
        events.push({ type: 'DayEnd', message: '日结：配额刷新' });
    }
    if (s.absoluteSlot % 28 === 0) {
        money(s, -balance(c).weekly - s.electricity - [0,120,420][s.campaign?.subscription ?? 0]!, 'weekly');
        if (s.loan > 0)
            money(s, -round(s.loan * balance(c).interest), 'loan-interest');
        const featured=closeStudioWeek(s,c,money);
        closeReferrals(s,money);
        s.reputation = Math.floor(s.reputation * (featured?.99:.98));
        s.electricity = 0;
        events.push({ type: 'WeekEnd', message: '周结：房租、订阅、电费' });
    }
    if (s.absoluteSlot >= balance(c).debtSlot && !s.debtPaid) {
        money(s, -balance(c).debt, 'inherited-debt');
        s.debtPaid = true;
    }
    postHandover(s,c);
    morningNotes(s);
    resolveMarket(s,c,events);
    events.push({ type: 'SlotResolved', message: `进入时段 ${s.absoluteSlot}` });
}
// Legacy commands also have to survive the JSON log. Inspect descriptors, never
// execute getters. A team or office layout is at most two levels below the root.
function dataFields(value:unknown,depth=0):boolean {
    if(value===null||value===undefined||typeof value==='string'||typeof value==='boolean')return true;
    if(typeof value==='number')return Number.isFinite(value);
    if(typeof value!=='object'||depth>3)return false;
    const list=Array.isArray(value),keys=Reflect.ownKeys(value),proto=Object.getPrototypeOf(value);
    if(list){
        if(proto!==Array.prototype||keys.length!==value.length+1||
            keys.some((k,i)=>k!==(i===value.length?'length':String(i))))return false;
    }else if(proto!==null&&proto!==Object.prototype)return false;
    return keys.every(k=>{
        if(list&&k==='length')return true;
        const d=Object.getOwnPropertyDescriptor(value,k);
        return typeof k==='string'&&!!d?.enumerable&&'value' in d&&dataFields(d.value,depth+1);
    });
}
function parse(input: unknown): Command {
    requireRule(typeof input === 'object' && input !== null && !Array.isArray(input), 'INVALID_COMMAND');
    const v = input as Record<string, unknown>;
    const tag=Object.getOwnPropertyDescriptor(v,'type');
    requireRule(tag?.enumerable&&'value' in tag,'INVALID_COMMAND');
    const t:unknown = tag.value;
    if(t==='arena')return parseArena(v);
    if(t==='career')return parseCareer(v);
    if(t==='staff')return parseStaff(v);
    if (t === 'city') return parseCity(v);
    requireRule(typeof t === 'string' && ['seal','reset-audit','deep-scan','office', 'scope', 'campaign', 'overtime', 'restart', 'loan', 'repay', 'advance', 'choose', 'buy', 'accept', 'reject', 'deliver', 'rework', 'clarify', 'respond', 'assign'].includes(t), 'UNSUPPORTED_COMMAND');
    if (t === 'campaign') return parseCampaign(v);
    const malformed=t==='deep-scan'||t==='seal'||t==='reset-audit'?'INVALID_HANDOVER':
        t==='deliver'?'INVALID_LESSON':t==='assign'?'INVALID_MEMBER':t==='office'?'INVALID_OFFICE':'INVALID_COMMAND';
    requireRule(dataFields(v),malformed);
    if (t === 'office') return parseOffice(v);
    if (t === 'overtime') {
        requireRule(typeof v.character === 'string', 'INVALID_ACTOR');
        return { type: t, character: v.character };
    }
    if (t === 'restart')
        return { type: t };
    if (t === 'loan' || t === 'repay') {
        requireRule(typeof v.amount === 'number' && Number.isSafeInteger(v.amount) && v.amount > 0, 'INVALID_NUMBER');
        return { type: t, amount: v.amount };
    }
    if (t === 'advance')
        return { type: t };
    if (t === 'choose' || t === 'buy') {
        const n = v[t === 'choose' ? 'index' : 'amount'];
        requireRule(typeof n === 'number' && Number.isSafeInteger(n) && n >= 0 && n <= 1000000, 'INVALID_NUMBER');
        return t === 'choose' ? { type: t, index: n } : { type: t, amount: n };
    }
    requireRule(typeof v.job === 'string', 'INVALID_JOB');
    if(t==='seal'||t==='reset-audit'||t==='deep-scan'){
        const keys=t==='deep-scan'?['type','job','character','mode']:['type','job'];
        exact(v,keys,'INVALID_HANDOVER');
        if(t!=='deep-scan')return {type:t,job:v.job};
        requireRule(typeof v.character==='string'&&(v.mode==='cloud'||v.mode==='local'),'INVALID_HANDOVER');
        return {type:t,job:v.job,character:v.character,mode:v.mode};
    }
    if(t==='deliver'){
        const lesson='lesson' in v;
        exact(v,lesson?['type','job','lesson']:['type','job'],'INVALID_LESSON');
        return lesson?{type:t,job:v.job,lesson:parseLesson(v.lesson)}:{type:t,job:v.job};
    }
    if (t === 'accept' || t === 'reject' || t === 'rework')
        return { type: t, job: v.job };
    if(t==='respond'){
        requireRule(['hotfix','root','vendor',undefined].includes(v.method as string|undefined)&&
            (v.mode===undefined||v.mode==='local'||v.mode==='cloud')&&
            (v.hazardId===undefined||typeof v.hazardId==='string'&&!!v.hazardId)&&
            (v.method==='vendor'||typeof v.character==='string'),'INVALID_RESPONSE');
        return {type:t,job:v.job,character:v.method==='vendor'?'':v.character as string,
            ...(v.hazardId?{hazardId:v.hazardId}:{}),...(v.method?{method:v.method as 'hotfix'|'root'|'vendor'}:{}),
            ...(v.mode?{mode:v.mode}:{})};
    }
    if (t === 'clarify') {
        requireRule(typeof v.character === 'string', 'INVALID_ACTOR');
        return { type: t, job: v.job, character: v.character };
    }
    if(t==='scope'){requireRule(typeof v.option==='string','INVALID_OPTION');return {type:t,job:v.job,option:v.option};}
    if (t === 'assign') {
        requireRule(Array.isArray(v.team) && v.team.length > 0 && v.team.length <= 6, 'INVALID_TEAM');
        if('route' in v)exact(v,['type','job','team','route'],'INVALID_ROUTE');
        const team: Member[] = v.team.map((x: unknown) => { requireRule(typeof x === 'object' && x !== null, 'INVALID_MEMBER'); const m = x as Record<string, unknown>; requireRule(typeof m.character === 'string' && (m.role === 'worker' || m.role === 'reviewer' || m.role === 'planner' || m.role === 'tool') && (m.mode === 'cloud' || m.mode === 'local'), 'INVALID_MEMBER'); return { character: m.character, role: m.role, mode: m.mode }; });
        requireRule(v.route===undefined||v.route==='audit'||v.route==='rewrite','INVALID_ROUTE');
        return { type:t,job:v.job,team,...(v.route?{route:v.route}:{}) };
    }
    throw Error('UNSUPPORTED_COMMAND');
}
/** Deterministic reservation shared by execution and activity preview; never rolls clarification RNG. */
export function prepareClarification(s: State, c: Content, cmd: Extract<Command, {type:'clarify' | 'respond'}>): Actor {
    const j = jobById(s,cmd.job);
    requireRule(j, 'UNKNOWN_JOB');
    requireRule(s.absoluteSlot % 4 < 2, 'NOT_WORK_SLOT');
    requireRule(j.status === 'posted' && j.hidden > 0, 'NOT_CLARIFIABLE');
    const a = s.actors.find(a => a.id === cmd.character);
    requireRule(a, 'UNKNOWN_ACTOR');
    requireRule(availability(s,c,a,'team').legal && a.energy >= 15, 'ACTOR_BUSY');
    reserveClarification(s,c,a.id,j.id);
    a.busyUntil = s.absoluteSlot + 1;
    a.energy -= 15;
    return a;
}
export function checkedCommand(original:State,input:unknown,c:Content){
    const cmd = parse(input);
    checkCommandState(original,cmd,c);
    return cmd;
}
// Incomplete drafts use the same gates without synthesizing a dispatchable command.
export function checkCommandState(original:State,cmd:Command|{type:'city'},c:Content){
    requireRule(!original.bankrupt || cmd.type === 'restart' || cmd.type==='career', 'BANKRUPT');
    requireRule(!original.campaign?.finale?.ending || original.campaign.finale.endless || cmd.type==='career' || (cmd.type==='campaign' && ['endless','visit'].includes(cmd.action)), 'ENDING_FINISHED');
    requireRule(original.engineVersion === engineVersion && original.contentVersion === c.version, 'VERSION_MISMATCH');
    requireRule(!original.pending || cmd.type === 'choose', 'PENDING_CHOICE');
    requireRule(!original.campaign?.arena?.active||cmd.type==='arena'&&cmd.action==='play','ARENA_HALFTIME');
    if(cmd.type==='career')requireRule(c.campaign?.origins && original.campaign?.career,'CAREER_LOCKED');
}
export function dispatchCommand(original: State, input: unknown, c: Content): Result {
    return step(original,input,c,'borrowed');
}

/**
 * One isolated transaction for a complete log. No intermediate state escapes
 * on success or failure. The same parser, gates and settlement path run for
 * every command, but long histories need only be copied once per replay.
 */
export function replayCommands(initial: State, commands: readonly unknown[], c: Content): State {
    return replayLog(initial,commands,c);
}
export function replayJournal(initial:State,commands:readonly unknown[],c:Content){
    const journal:ReceiptStep[]=[];
    const state=replayLog(initial,commands,c,journal);
    return {state,journal};
}
function replayLog(initial:State,commands:readonly unknown[],c:Content,journal?:ReceiptStep[]){
    let cursor=0;
    return runIsolated(initial,c,()=>cursor<commands.length?{input:commands[cursor++]}:null,undefined,journal);
}

/**
 * Trusted in-process simulation adapter. Observers may only read a borrowed
 * frame synchronously. Policies receive a detached projection from the host.
 * A failed step discards the entire private transaction.
 */
export function runIsolated(initial:State,c:Content,
    next:(frame:Readonly<State>)=>{input:unknown}|null,
    observe?:(result:Readonly<Result>)=>void,journal?:ReceiptStep[]){
    let state=copyTree(initial);
    startDirectory(state);
    try{
        for(;;){
            const row=next(state);
            if(!row)return state;
            const result=step(state,row.input,c,'exclusive',journal);
            if(result.error!==null)throw Error('REPLAY_COMMAND:'+result.error);
            if(state.jobs!==result.state.jobs){
                closeDirectory(state);
                startDirectory(result.state);
            }else refreshDirectory(state);
            state=result.state;
            observe?.(result);
        }
    }finally{
        closeDirectory(state);
    }
}

function step(original: State, input: unknown, c: Content, ownership:'borrowed'|'exclusive',journal?:ReceiptStep[]): Result {
    const events: DomainEvent[] = [];
    try {
        const cmd = checkedCommand(original,input,c);
        const observe=journal?beginReceipt(original,cmd,c):null;
        const done=(state:State,emitted=events):Result=>{
            if(observe)journal!.push(observe(state));
            return {state,events:emitted,error:null};
        };
        if(cmd.type==='career'||(cmd.type==='restart'&&c.campaign?.origins)){
            if(cmd.type==='restart')requireRule(original.bankrupt,'NOT_BANKRUPT');
            const fresh=buildState(c,original.seed,original,cmd.type==='career'?cmd:undefined);
            dealInitialBoard(fresh,c);
            return done(fresh,[{type:'Restarted',message:'周目已记入编年史，新工坊开张'}]);
        }
        if (cmd.type === 'restart') {
            requireRule(original.bankrupt, 'NOT_BANKRUPT');
            const fresh = createInitialState(c, original.seed);
            fresh.runs = original.runs + 1;
            fresh.discovered = [...original.discovered];
            fresh.founderXP = original.founderXP + Math.floor(original.peakReputation / 10);
            if (fresh.campaign) fresh.campaign.research = fresh.founderXP;
            return done(fresh,[{type:'Restarted',message:'保留图鉴和创始人经验，工作室重新开张'}]);
        }
        if((cmd.type==='staff'&&(cmd.action==='outfit'||cmd.action==='accessory'))||
            (cmd.type==='office'&&cmd.action==='decorTheme')){
            const next=appearanceDraft(original);
            if(cmd.type==='staff')applyStaff(next,c,cmd);
            else applyOffice(next,c,cmd);
            if(cmd.action==='outfit')observeWorkshop(next,id=>actorScene(next,next.actors.find(a=>a.id===id)!)==='workshop');
            // Cosmetic commands bypass the normal clone and replay ordering paths.
            next.campaign!.wardrobe=orderedWardrobe(next.campaign!.wardrobe!);
            return done(next,[{type:'CommandApplied',message:cmd.action}]);
        }
        if(ownership==='exclusive'&&original.campaign)orderReplayFields(original.campaign);
        const previousSlot=original.absoluteSlot;
        const s: State = ownership==='exclusive'?original:{
            ...original, ...(original.campaign ? { campaign: cloneCampaign(original.campaign) } : {}),
            overtime:[...original.overtime], rng:{...original.rng}, actors:original.actors.map(a=>({...a})),
            jobs:original.jobs.map(cloneJob), pending:original.pending ? {...original.pending} : null,
            ledger:original.ledger.map(row=>({...row})), resources:original.resources.map(row=>({...row})),
            crises:[...original.crises], discovered:[...original.discovered], eventLast:{...original.eventLast},
            eventHistory:original.eventHistory.map(row=>({...row})),
        };
        if(cmd.type==='arena'){
            applyArena(s,c,cmd,money);
            if(c.campaign?.handover)checkScans(s,c);
            return done(s,[{type:'CommandApplied',message:'arena '+cmd.action}]);
        }
        if(cmd.type==='staff')applyStaff(s,c,cmd);
        else if (cmd.type === 'office') {applyOffice(s,c,cmd);events.push({type:'OfficeArranged',message:'Office layout saved'});}
        else if(cmd.type==='city')dispatchCity(s,c,cmd,events,money);
        else if(cmd.type==='campaign'){
            if(cmd.action==='accept-fallback'||cmd.action==='decline-fallback')
                respondFallback(s,c,cmd.id,cmd.action==='accept-fallback',money);
            else applyCampaign(s,c,cmd);
            if(cmd.action==='chapter'){fillDuty(s);enterCity(s,c,events);postHandover(s,c);}
        }
        else if (cmd.type === 'advance') {
            // Event rules only consider working jobs, in board order. Scan the
            // archive once per staffed shift, not once for every event card.
            const working=eventTargets(s,c,candidates(s));
            const cards:{card:Card;jobs:typeof working}[]=[];
            // A probability roll is due iff at least one card is eligible.
            // On a miss the rest of the pure eligibility scan is immaterial.
            if(working.length)for(const source of c.events){
                const jobs=working.filter(target=>matchesCard(s,c,source,target));
                if(!jobs.length)continue;
                if(!cards.length&&draw(s,'event')>=balance(c).eventChance)break;
                const card=source.trigger==='bluewhale-cloud'&&s.campaign
                    ?{...source,weight:(source.weight??1)*.9**s.campaign.hardware.network}:source;
                cards.push({card,jobs});
            }
            if(cards.length){
                let pick = draw(s, 'event') * cards.reduce((n, x) => n + (x.card.weight ?? 1), 0);
                let chosen = cards[0]!;
                for (const x of cards) {
                    pick -= x.card.weight ?? 1;
                    if (pick < 0) {
                        chosen = x;
                        break;
                    }
                }
                const {job} = chosen.jobs[Math.floor(draw(s, 'event') * chosen.jobs.length)]!;
                s.pending = { card: chosen.card.id, slot: s.absoluteSlot, job: job.id };
                events.push({ type: 'PendingChoice', message: chosen.card.title });
            }
            else
                resolve(s, c, events);
        }
        else if (cmd.type === 'choose') {
            requireRule(s.pending, 'NO_PENDING_CHOICE');
            requireRule(s.pending.slot === s.absoluteSlot, 'STALE_CHOICE');
            const card = c.events.find(e => e.id === s.pending!.card)!;
            const choice = card.choices[cmd.index];
            requireRule(choice, 'INVALID_CHOICE');
            requireRule(choice.cost === 0 || s.cash >= choice.cost, 'INSUFFICIENT_CASH');
            money(s, -choice.cost, `event:${card.id}:${s.pending.job ?? ''}`);
            const job = candidates(s).find(j => j.id === s.pending!.job) || candidates(s).find(j => j.status === 'working');
            const effects = (choice.effects ?? []).filter(e => !(e.kind === 'reset' && (owns(s,'versioncontrol') || (owns(s, 'sandbox') && card.id === 'delete'))) && !(owns(s,'filter') && card.id === 'injection' && e.kind === 'cashPercent')).map(e => e.kind === 'compact' && owns(s, 'compact') ? {...e,value:0} : e);
            const rate = job ? applyEffects(s, job, effects) : 1;
            s.eventLast[card.id] = s.absoluteSlot;
            s.eventHistory.push({ slot: s.absoluteSlot, card: card.id, job: job?.id ?? '' });
            if (!s.discovered.includes(card.id))
                s.discovered.push(card.id);
            resolve(s, c, events, choice.multiplier, card.trigger === 'bluewhale-cloud' ? 'bluewhale' : undefined, job?.id, rate);
        }
        else if (cmd.type === 'overtime') {
            requireRule(!weekendBan(s),'WEEKEND_REST');
            requireRule(s.absoluteSlot % 4 >= 2, 'NOT_LIFE_SLOT');
            const actor = s.actors.find(a => a.id === cmd.character);
            requireRule(actor && actor.energy >= 10 && availability(s,c,actor,'overtime').legal, 'NO_ACTIVE_ACTOR');
            requireRule(!s.overtime.includes(cmd.character), 'ALREADY_OVERTIME');
            // Attendance is committed here, even if the shift later stalls. Both
            // the activity preview and the pending event now see its mood cost.
            actor.mood = clamp(actor.mood - (s.absoluteSlot % 4 === 3 ? 20 : 10));
            s.overtime.push(cmd.character);
        }
        else if (cmd.type === 'loan') {
            requireRule(s.loan + cmd.amount <= (s.campaign?.career?.iron?0:balance(c).loanLimit), 'LOAN_LIMIT');
            s.loan += cmd.amount;
            money(s, cmd.amount, 'loan');
            const week = Math.floor(s.absoluteSlot / 28);
            const net=liquidCash(s);
            if (net < 0 && s.loanGraceWeek !== week) {
                s.loanGraceWeek = week;
                s.loanGraceUntil = s.absoluteSlot + graceLength(s,c,cmd.amount,net);
            }
        }
        else if (cmd.type === 'repay') {
            requireRule(cmd.amount <= s.loan && cmd.amount <= s.cash, 'INVALID_REPAYMENT');
            s.loan -= cmd.amount;
            money(s, -cmd.amount, 'repay');
            // Closing or reducing the facility ends the relief. The weekly
            // marker remains in force, including across save and reload.
            if(earlyRelief(s,c)&&(s.loanGraceUntil??0)>s.absoluteSlot)s.loanGraceUntil=s.absoluteSlot;
        }
        else if (cmd.type === 'buy') {
            requireRule(cmd.amount > 0, 'POSITIVE_AMOUNT_REQUIRED');
            requireRule(s.cash >= cmd.amount * 0.5, 'INSUFFICIENT_CASH');
            money(s, -cmd.amount * 0.5, 'buy-tokens');
            s.purchased += cmd.amount;
        }
        else {
            const j = jobById(s,cmd.job);
            requireRule(j, 'UNKNOWN_JOB');
            const t = c.commissions.find(t => t.id === j.template)!;
            if(cmd.type==='seal')seal(j,()=>draw(s,'quality'));
            else if(cmd.type==='reset-audit')resetAudit(s,j,money);
            else if(cmd.type==='deep-scan')requestScan(s,c,j,cmd);
            else if(cmd.type==='scope'){
                requireRule(j.status==='posted','NOT_POSTED');
                requireRule(j.hidden===0 && j.clarifyingUntil<=s.absoluteSlot,'SCOPE_NOT_CLARIFIED');
                const offer=t.proposals?.find(p=>p.id===cmd.option),replacement=c.commissions.find(x=>x.id===offer?.template);
                requireRule(offer&&replacement,'INVALID_OPTION');
                if(c.campaign?.expansion){j.scope=offer.id;j.originalTemplate=t.id;}
                j.template=replacement.id;
                j.work=replacement.workload+(replacement.requirements??[]).reduce((n,r)=>n+r.work,0);
                j.hidden=0;
                j.revealed=replacement.requirements?.length??0;
                events.push({type:'ScopeAgreed',message:offer.label});
            }
            else if (cmd.type === 'accept') {
                activate(s,c,j,t,money);
            }
            else if (cmd.type === 'reject') {
                requireRule(j.status === 'posted', 'NOT_POSTED');
                j.status = 'rejected';
            }
            else if (cmd.type === 'clarify') {
                const a = prepareClarification(s, c, cmd);
                creditWork(s,a.id);assist(s,c,a.id);
                if((c.campaign?.maxChapter??0)<2 || clarifyRoll(s)<clarifyChance(s,c,a,undefined,undefined,t.category)){const requirement=t.requirements?.[j.revealed ?? 0];j.work+=requirement?.work ?? 0;j.revealed=(j.revealed ?? 0)+1;j.hidden=Math.max(0,j.hidden-1);if(s.campaign?.studio)s.campaign.relations[a.id]!.xp+=4;events.push({type:'Clarified',message:requirement?.label ?? '揭示一条隐藏要求'});}else{
                    if(a.id==='claude_haiku'&&teacher(s,a.id)&&!j.haikuRefund){
                        a.energy=clamp(a.energy+5);j.haikuRefund=true;
                    }
                    events.push({type:'ClarificationMiss',message:'本次未揭示新要求，可再次澄清'});
                }
                j.clarifyingUntil = s.absoluteSlot + 1;
            }
            else if(cmd.type==='respond'&&s.campaign?.researchedVersions)resolveIncident(s,c,j,cmd,money);
            else if (cmd.type === 'respond') {
                requireRule(!cmd.method&&!cmd.hazardId&&!cmd.mode,'INVALID_RESPONSE');
                const a=s.actors.find(a=>a.id===cmd.character),incident=s.campaign?.incidents.find(x=>x.job===j.id&&!x.resolved&&x.at<=s.absoluteSlot&&x.deadline>=s.absoluteSlot);
                requireRule(a&&incident,'NO_INCIDENT');requireRule(availability(s,c,a,'team').legal&&a.energy>=15,'ACTOR_BUSY');a.energy-=15;a.busyUntil=s.absoluteSlot+1;incident.resolved=true;
            }
            else if (cmd.type === 'assign') {
                requireRule(j.status === 'accepted' || j.status === 'working'||j.status==='hotspot', 'NOT_ASSIGNABLE');
                lockRoute(s,c,j,cmd.team,cmd.route);
                checkDeployment(j,cmd.team);
                requireRule(cmd.team.length <= (owns(s,'multiagent') ? 6 : 4), 'INVALID_TEAM');
                requireRule(new Set(cmd.team.map(m => m.character)).size === cmd.team.length, 'DUPLICATE_ACTOR');
                requireRule(cmd.team.some(m => m.role === 'worker') && cmd.team.filter(m => m.role === 'reviewer').length <= 1 && cmd.team.filter(m => m.role === 'planner').length <= 1, 'INVALID_ROLES');
                for (const m of cmd.team) {
                    const a = s.actors.find(a => a.id === m.character);
                    requireRule(a, 'UNKNOWN_ACTOR');
                    requireRule(availability(s,c,a,'assign',j.id).legal, 'ACTOR_BUSY');
                    requireRule(version(c, a, s).modes.includes(m.mode), 'UNSUPPORTED_DEPLOYMENT');
                    requireRule(challengeAllows(s,c,a.version,m.mode),'CHALLENGE_TEAM');
                }
                requireRule(cmd.team.filter(m=>m.role==='tool').length<=1 && (!cmd.team.some(m=>m.role==='tool')||owns(s,'mcp')), 'TOOL_LOCKED');
                phaseSwap(s,j,cmd.team);
                j.team = cmd.team;
                if(s.campaign?.finale?.endless)j.challengeWeek=Math.floor(s.absoluteSlot/28);
                j.status = 'working';
            }
            else if (cmd.type === 'deliver') {
                requireRule(j.status === 'review', 'NOT_READY');
                if (settlement(s,c,j).tier==='fail') {
                    requireRule(!cmd.lesson,'INVALID_LESSON');
                    requireRule(j.reworked || s.absoluteSlot > j.deadline, 'REWORK_AVAILABLE');
                    breach(s, c, j);
                }
                else {
                    if(cmd.lesson)mentorDelivery(s,c,j,cmd.lesson);
                    const outcome = contractSettlement(s,c,j);
                    money(s, outcome.net, `delivery:${j.id}`);
                    s.reputation += outcome.reputation;
                    onTimeDelivery(s,j,outcome.gross,outcome.late);
                    creditDelivery(s,c,j);
                    if(j.handover)handoverDelivery(s,c,j);
                    if(s.campaign?.researchedVersions){
                        ordinaryIncident(s,j,t.delivery==='retainer');
                        if(j.scope==='small')for(const m of j.team)remember(s,m.character,'small');
                    }
                    else if((c.campaign?.maxChapter??0)>=2 && s.campaign && draw(s,'quality') < Math.min(.9,j.defects*.3+(t.delivery==='retainer'?.2:0))){const at=s.absoluteSlot+28+(draw(s,'quality')<.5?0:28);s.campaign.incidents.push({job:j.id,at,deadline:at+2,resolved:false});}
                    j.phase++;
                    if (j.phase < (j.cityTerms?.phases.length ?? t.phases ?? 1)) {
                        j.status = t.delivery === 'retainer' || (s.campaign && !owns(s,'ci')) ? 'waiting' : 'working';
                        j.resumeAt = t.delivery === 'retainer' ? j.resumeAt + 28 : s.absoluteSlot + (s.campaign && !owns(s,'ci') ? 1 : 0);
                        j.progress = 0;
                        j.weighted = 0;
                        j.defects = 0;
                        j.review = 0;
                        j.reviewCoverage = 0;
                        j.quality = 0;
                        j.qualityBonus = 0;
                        j.work = t.workload + (t.requirements ?? []).reduce((n,r)=>n+r.work,0);
                        j.reworked = false;
                        j.advance = 0;
                        j.deadline = deadlineAfterWorkSlots(j.resumeAt, t.workSlots);
                        j.duration = t.workSlots * 2;
                        if(j.cityTerms)applyPhaseTerms(j,c,j.resumeAt);
                        startPhase(s,j);
                    }
                    else
                        j.status = 'delivered';
                }
            }
            else if (cmd.type === 'rework') {
                requireRule(settlement(s,c,j).canRework, 'NO_REWORK');
                j.reworked = true;
                j.hidden = 0;
                j.defects = 0;
                const p=effectiveTerms(j,j.phase,c);
                j.work = round(j.work + (p?reworkOf(p):t.workload*0.2));
                j.status = 'working';
            }
        }
        if(s.campaign)for(const incident of s.campaign.incidents){if(!incident.resolved && s.absoluteSlot>incident.deadline){expireIncident(s,incident,money);}}
        if(cmd.type==='deliver')finishDelivery(s,c,events);
        tickCampaign(s);
        rewardProject(s);
        reserveOffice(s,c);
        if(c.campaign?.handover)checkScans(s,c);
        observeWorkshop(s,id=>actorScene(s,s.actors.find(a=>a.id===id)!)==='workshop');
        crisis(s, c);
        observeFallback(s,c,s.absoluteSlot!==previousSlot);
        if ('job' in cmd)
            events.push({ type: 'CommandApplied', message: `${cmd.type}: ${cmd.job}` });
        return done(s);
    }
    catch (e) {
        return { state: original, events: [], error: e instanceof Error ? e.message : 'INVALID_COMMAND' };
    }
}
export const advanceSlot = (s: State, c: Content) => dispatchCommand(s, { type: 'advance' }, c);
/** The active directory hides closed cards, never their effects on goals or finances. */
export function getViewModel(s: State, c: Content, directory:'all'|'active'='all') {
    let cloudBudget=s.quota+s.purchased,localBudget=s.localCapacity;
    const possibleStops:string[]=[];
    const plan=s.campaign?.city||s.campaign?.studio?scheduleWork(s,c):undefined;
    if(plan)possibleStops.push(...plan.stops.map(r=>r.character));
    else for(const j of s.jobs.filter(j=>j.status==='working'))for(const m of estimateResources(s,c,j).members){if(m.mode==='cloud'){if(cloudBudget<m.cost)possibleStops.push(m.character);else cloudBudget-=m.cost;}else{if(localBudget<m.cost)possibleStops.push(m.character);else localBudget-=m.cost;}}
    const card = s.pending ? c.events.find(e => e.id === s.pending!.card) : null;
    const campaign=s.campaign?publicCampaign(s.campaign):null;
    if(c.campaign?.handover&&campaign)for(const incident of campaign.incidents){
        if(incident.severity!=='high-severity')continue;
        const job=jobById(s,incident.job);
        const hazard=job?.handover&&hazardsFor(c,job).find(r=>r.id===incident.hazardId);
        if(hazard){
            incident.hazardName=hazard.name;
            incident.hazardNameEn=hazard.nameEn;
        }
    }
    const categoryClarify=s.campaign?.duos?.length&&c.campaign?.living?.duos.some(d=>
        d.bonus.kind==='clarify'&&d.bonus.category&&s.campaign!.duos!.includes(d.id));
    return {
        ...chapterOffers(s,c),
        living:livingView(s,c), office:officeView(s,c), projects:projectViews(s,c), chapterGoal:chapterGoal(s,c), possibleStops,
        endingChoices:s.campaign?.finale?['independent','acquired','open-source','warm-shop','paperclip'].filter(id=>endingReady(s,c,id)):[],
        wardrobe:wardrobeView(s,c),spatialSynergy:currentSynergies(s,c,plan),
        arena:arenaView(s,c),staff:staffView(s,c),career:careerView(s,c),loanLimit:s.campaign?.career?.iron?0:balance(c).loanLimit,
        campaign,referrals:referralView(s),
        harnessQuotes:c.campaign?.studio?.harnesses.map(h=>harnessQuote(s,h))??[],
        catalog:c.campaign ? publicCatalog(c.campaign,c.versions) : null,
        liquidCash: liquidCash(s), overtime: [...s.overtime], loanGraceUntil: s.loanGraceUntil ?? 0, crisisLength: crisisWindow(s,c), absoluteSlot: s.absoluteSlot, day: Math.floor(s.absoluteSlot / 4) + 1, slot: ['上午', '下午', '晚上', '深夜'][s.absoluteSlot % 4], cash: s.cash, quota: s.quota, purchased: s.purchased, localCapacity: s.localCapacity, electricity: s.electricity, loan: s.loan, crises: s.crises.length, reputation: s.reputation, founderXP: s.founderXP, nextWeeklyBill: balance(c).weekly + [0,120,420][s.campaign?.subscription ?? 0]! + s.electricity + round(s.loan * balance(c).interest), debtDue: s.debtPaid ? 0 : balance(c).debt, debtSlot: balance(c).debtSlot, bankrupt: s.bankrupt, crisisSince: s.crisisSince,
        actors:s.actors.map(a=>{
            const v=version(c,a,s);
            return {...a,studyRP:studyRP(s,a.id),affinityStage:affinityStage(s.campaign?.relations[a.id]?.affinity??0),
                morningTrough:fatigueFactor(a,s.absoluteSlot)<1,
                clarifyChance:(c.campaign?.maxChapter??0)>=2?clarifyChance(s,c,a,v.skills.recall):1,
                location:actorScene(s,a),busy:!availability(s,c,a,'assign').legal,
                skills:publicSkills(v.skills),price:v.price,modes:[...v.modes]};
        }),
        jobs: s.jobs.filter(j => directory==='active'?j.status==='posted'||active(j):!['expired', 'rejected'].includes(j.status)).map(source => {
            // An unaccepted ordinary board post has no private agreement in a legacy campaign.
            const j:Job=source.status==='posted'&&!c.campaign?.city?.rules&&!source.id.startsWith('job:')?publicJob(source):source;
            const t = c.commissions.find(t => t.id === j.template)!; return { ...publicJob(j),
            ...(categoryClarify&&j.hidden?{clarifyByActor:Object.fromEntries(s.actors.map(a=>
                [a.id,clarifyChance(s,c,a,undefined,undefined,t.category)]))}:{}),
            handover:j.handover?handoverCard(s,c,j):null,
            proposals:(t.proposals??[]).map(p=>{const target=c.commissions.find(x=>x.id===p.template)!;return {id:p.id, label:p.label, labelEn:p.labelEn, template:p.template, work:target.workload+(target.requirements??[]).reduce((n,r)=>n+r.work,0),pass:target.qualityLines?.[0]??60,phases:target.phases??1,reward:round(target.reward*balance(c).rewardScale),workSlots:target.workSlots};}), title: t.title, titleEn: t.titleEn ?? t.title, description: t.description, descriptionEn: t.descriptionEn ?? t.description,
            revealedRequirements: (j.originalTemplate?c.commissions.find(x=>x.id===j.originalTemplate)?.requirements??[]:(t.requirements ?? []).slice(0,j.revealed ?? 0)).map(({label,labelEn,work})=>({label,labelEn,work})), weights: publicSkills(t.weights), reward: j.cityTerms ? effectiveTerms(j,j.status==='delivered'?j.phase-1:j.phase,c)!.feeCents/100 : round(t.reward * (j.rewardFactor??1) * balance(c).rewardScale), delivery: t.delivery, phases: j.cityTerms?.phases.length ?? t.phases ?? 1, workSlots: j.handover?.kind==='legacy'?j.handover.workSlots:j.cityTerms ? j.duration/2 : t.workSlots, clarity: t.clarity, ...assessmentOf(j,t), resourceEstimate: estimateResources(s,c,j,false,plan), settlement: settlement(s,c,j), overdue: active(j) && s.absoluteSlot > j.deadline,
        }; }),
        pending: card ? { ...card, actors:s.jobs.find(j=>j.id===s.pending?.job)?.team.map(m=>m.character)??[], choices: card.choices.map(x => ({ ...x, ...(x.effects ? { effects: x.effects.map(e => ({ ...e })) } : {}) })) } : null,
        ledger: s.ledger.slice(-10).map(x => ({ ...x })),
        resources: s.resources.slice(-10).map(x => ({ ...x, ...demoTitles(c,x.templateId) })) };
}
