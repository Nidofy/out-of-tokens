import {demoCandidates} from './tender-directory.js';
import type { Member, State } from '../model.js';

export type CityStream = 'market' | 'rival' | 'client' | 'intel' | 'defense' | 'demo';
export type CityRng = Record<CityStream, { cursor: number; draws: number }>;
export type CityFocus = 'tech-dd' | 'coffee-chat' | 'market-research';
export type DemoStyle = 'experience' | 'technical' | 'local';
export type DemoTier = 'concept' | 'standard' | 'deep';
export type TenderKind = 'public' | 'direct' | 'rescue' | 'subcontract';
export type DemoMember = Member & { role: 'worker' };

type TenderCommand = {
    type: 'city'; tenderId: string; expectedVersion: number;
} & (
    | { action: 'scout'; actorId: string; focus: CityFocus }
    | { action: 'start-demo'; style: DemoStyle; tier: DemoTier; team: DemoMember[]; assetId?: string }
    | { action: 'abandon-demo' }
    | { action: 'submit-bid' | 'revise-bid'; pricePermille: number }
    | { action: 'withdraw-bid' }
    | { action: 'defend-round'; round: number; optionId: string; speakerId?: string; leadId?: string }
    | { action: 'confirm-contract' | 'decline-contract' }
);
export type CityCommand = TenderCommand | {
    type: 'city'; action: 'respond-lead'; leadId: string; expectedVersion: number; choice: 'inspect' | 'keep' | 'rest';
};
export type CityAction = CityCommand['action'];

export interface OrganizationDef {
    id: string; kind: 'enterprise' | 'bigtech-bu' | 'rival-studio';
    name: string; nameEn: string; anchorId: string; portraitId: string; districtId: string;
    templateIds: string[]; personaId: string; policyId?: string;
    preferences: string[]; weights: number[];
}
export interface TenderDefinition {
    templateId:string; major:boolean; minTeamSize:number; localOnly:boolean; maxPermille:number;
    tag:DemoStyle; sample:string; softPermille:[number,number]; idealPermille:number;
    questionId:string; followUp:string;
    proof:{id:string;anyOf:({
        when:'contributor';style?:DemoStyle;skills:Partial<Record<import('../model.js').Skill,number>>;
    }|{when:'research';softwareId:string;sample:string;styles:DemoStyle[]})[]};
}
export interface RivalDefinition {
    id:string; specialty:'low'|DemoStyle; baseQ:number; canLocal:boolean; heads:number;
    cash:number; capacityWP:number; costPerWP:number; reputation:number; relationship:number; trust:number;
    proof:string; proofStyle:DemoStyle|'any'; lowBonus:number;
}
export interface MarketRules {
    trends:string[]; focuses:CityFocus[]; directTrust:number; directDeliveries:number;
    subcontractRelation:number; pressureThreshold:number; maintenanceSlots:number;
    maintenancePermille:number[]; rescuePermille:number; rescueDelay:[number,number];
    cooldown:number; recoveryCents:number;
}
export interface NegotiationRules {
    tiers:{id:DemoTier;ratioPermille:number;quality:number}[];
    phases:{id:string;delivery:'multi'|'retainer';count:number;workload:number;workSlots:number;reward:number;relay:string}[];
    prices:{min:number;max:number;step:number;savings:[number,number];low:number};
    questions:{id:'proof-offline'|'proof-source'|'terms-window';options:string[]}[];
    effects:{id:string;delta:number;wp?:number;advance?:number;slots?:number}[];
}
export type AssetId='retrieval-kit'|'storyboard-kit';
export type CityDirection='tech'|'service'|'open'|'creative'|'warm';
export interface CityLifeRules {
    version:'city-v4';
    lead:{actor:'qwen';templates:string[];minEnergy:number};
    families:{id:AssetId;software:'rag'|'prompt';proof:'dedup'|'storyboard';templates:string[]}[];
    uses:number;preparationPermille:number;scopePermille:number;scopeDelta:number;duoDelta:number;
    directions:CityDirection[];
}
export interface CityRules {
    life?:CityLifeRules;
    negotiation?:NegotiationRules;
    market?:MarketRules;
    version:string; kinds:TenderKind[]; styles:DemoStyle[]; actions:CityAction[];
    pricesPermille:number[]; publicLowPermille:number; fallbackTemplateId:string;
    cadence:{chapter:number;intervalSlots:number;noticeSlots:number;hearingSlots:number;offerSlots:number};
    organizations:({kind:'enterprise'|'bigtech-bu';id:string;trust:number;pressure:OrganizationState['pressures']}|
        {kind:'rival-studio';id:string})[];
    tenders:TenderDefinition[]; rivals:RivalDefinition[];
    demo:{tier:DemoTier;ratioPermille:number;minMembers:number;maxMembers:number};
    scout:{id:CityFocus;energy:number;verifiedAt:number;validSlots:number};
    hearing:{rounds:number;energyPerAttendee:number;options:(
        {id:'accept-scope';scoreDelta:number;extraPermille:number;scopePressure:number}|
        {id:'hold-scope';scoreDelta:number;fulfilledPressure:number}|
        {id:'quote-later'|'written';scoreDelta:number})[]};
    evaluation:{rewardScalePermille:number;rank:{ordinary:number;priority:number;major:number};
        rivalDefense:number;loadCapPercent:number;lowStreakBonus:number;cutoff:number;
        trustDelta:{onTime:number;late:number;breach:number}};
}
export interface CityContent {
    organizations: OrganizationDef[];
    rules?: CityRules;
}
export interface BidSnapshot {
    pricePermille:number;quality:number;evidenceIds:string[];
    heads?:number;ref?:number;trust?:number;recentBreach?:boolean;advancePermille?:300|500;
}

export interface CampaignFallback {
    anchor: number; windowHadNatural: boolean;
    offer?: {
        id: string; templateId: string; issuedAt: number; offerUntil: number;
        status: 'open' | 'declined' | 'accepted' | 'expired'; jobId?: string;
    };
}
export interface FallbackOffer {
    id: string; templateId: string; issuedAt: number; offerUntil: number;
    phaseCount: number; totalWP: number; legal: boolean; reason?: string;
}

// Contract quantities use hundredths of WP. Job.work and public views use natural WP.
export interface ContractPhase {
    workSlots: number; frozenWorkWP: number; extraWork: number; committedWP: number; reworkBaseWP: number;
    originalRewardCents?:number; penaltyBaseCents: number; feeCents: number; factorNum: number; factorDen: number;
    shareNum: number; shareDen: number;
}
export interface ContractTerms {
    scopeAssetId?:AssetId;
    termsVersion: 1; tenderId: string; orgId: string; templateId: string;
    sourceKind: TenderKind; sourceId?: string; sourcePhase?:number; major: boolean; pricePermille: number;
    advancePermille: 200 | 300 | 400 | 500; extraWorkSlots: number; localOnly: boolean; minTeamSize: number;
    evidenceIds: string[]; riskFlags: string[]; phases: ContractPhase[];
}
interface PublicOutcome {
    slot: number; tenderId: string; winnerOrgId: string; priceBandPermille?: [number, number];
    style?: DemoStyle; delivery?: 'on-time' | 'late' | 'failed';
}
export interface MarketOpportunity {
    orgId:string; slot:number; templateId:string; kind:TenderKind;
    expires?:number; sourceId?:string; missingWP?:number; phaseIndex?:number; studioId?:string;
}
export interface MarketState {
    expanded?:boolean; extraIssued?:boolean; localRecognition?:boolean;
    week: number; currentTrend: string[]; nextTrend: string[];
    scheduledOpportunities: MarketOpportunity[];
    publicOutcomes: PublicOutcome[]; posted: number; hearings: number;
}
export interface OrganizationState {
    orgId: string; trust: number; maturity: number; priceSensitivity: number;
    pressures: Record<'scope' | 'deadline' | 'budget' | 'compliance', number>;
    familiarityByActor: Record<string, number>; lastDelivery?: number;
    recentOutcomes: PublicOutcome[]; nextInviteSlot: number; relayAfter?:number; onTimeCount?:number; lastSourceId?:string;
}
export interface RivalProject {
    sourceId: string; phaseIndex: number; phaseStart: number; dueSlot: number; remainingWork: number;
    reservedHeads: number; costCents: number; feeCents: number; rescueIssued: boolean; background?:boolean;
}
export interface RivalStudioState {
    id: string; cashCents: number; capacity: number; projects: RivalProject[]; specialty: string[];
    reputation: number; pressure: number; relation: number; recentActions: string[];
    publicLoad?:'light'|'steady'|'busy'|'full'; resting?:boolean; trustByClient?:Record<string,number>;
    performance?:Record<string,{wins:number;assessed:number}>;
}
// targetWP and normalizedRefWP are hundredths. progress and weighted use Job units.
export interface DemoState {
    savedWP?:number; assetUsedAt?:number; qualifiedAssetId?:AssetId;
    completedAt?:number;contributorVersions?:Record<string,string>;
    partners?:{id:string;key:string;actors:{actorId:string;version:string}[]};
    id: string; style: DemoStyle; tier: DemoTier; team: DemoMember[]; targetWP: number;
    progress: number; weighted: number; defects: number; quality: number;
    evidenceIds: string[]; assetId?: string; referenceSlot: number; referenceContributors: string[];
    normalizedRefWP: number; contributors: string[]; actorSlots: number; proofMatched?:boolean;
}
export interface DefenseState {
    duoReply?:{actorId:string;version:string;key:string;round:number;slot:number};
    round: number; maxRounds: number; promptId: string; evidenceIds: string[];
    speakerId?: string; leadId?: string; answers: string[]; delta: number;
    prompts?:string[]; attendeeSlots?:number;
    draftTerms: ContractTerms; until: number;
}
export interface TenderState {
    earnedAssetId?:AssetId;
    id: string; orgId: string; kind: TenderKind; templateId: string; major: boolean;
    postedAt: number; closeSlot: number; version: number;
    status: 'open' | 'building' | 'ready' | 'submitted' | 'hearing' | 'offered' | 'signed'
        | 'lost' | 'declined' | 'expired' | 'withdrawn' | 'abandoned' | 'fulfilled' | 'failed';
    publicRange?:[number,number];
    publicTags: string[]; phaseWP: number[]; hardLines: string[];
    preferences: { primary: string; secondary: string; idealPricePermille: number };
    sealedRivals: {
        orgId: string; action: string; pricePermille: number; style: DemoStyle; evidenceIds: string[];
        slack?:number;trust?:number;recentBreach?:boolean;quality: number; heads: number; schedule: RivalProject[]; costCents: number; publicHistoryCutoff: number;
    }[];
    demo?: DemoState; submitted?: BidSnapshot;
    directIssued?:boolean; relayScheduled?:boolean; sourceStudio?:string;
    marketResolved?:boolean; publicWinner?:string; followUp?:string;
    trustAtPost?:number; trustDelta?:number; signedAt?:number;
    defense?: DefenseState; scoreReceipt?: { winnerOrgId: string; scores: Record<string, number[]> };
    offer?: { terms: ContractTerms; offerUntil: number }; jobId?: string;
}
export interface CityDeployment {
    id: string; tenderId: string; actor: string; focus: CityFocus; startedAt: number; until: number;
    status: 'active' | 'completed' | 'withdrawn' | 'expired';
}
export interface IntelReport {
    id: string; orgId: string; tenderId: string; kind: CityFocus; sourceActorId: string;
    observedAtSlot: number; expiresAtSlot: number; confidencePermille: number; evidenceId: string;
    payload: { budgetCents?: [number, number]; tags: string[]; constraints: string[]; riskKeys: string[]; intentBand?: string };
}
export interface CityLead {
    id:string;version:number;tenderId:string;actorId:string;actorVersion:string;
    postedAt:number;expiresAt:number;status:'new'|'inspected'|'kept'|'rested';
}
export interface CityWeekReport {
    start:number;end:number;restSlots:number;overtimeSlots:number;
    ordinaryCents:number;cityCents:number;ordinaryPhases:number;cityPhases:number;
    clients:number;onTime:number;directions:CityDirection[];contributors:string[];
    highlight?:{tenderId:string;slot:number;kind:'on-time'|'late'|'failed'|'signed'|'selection'|'lost'|'withdrawn'|'declined'|'expired'};
    story?:{tenderId:string;slot:number;actorId:string;key:string};
}
export interface CityState {
    lastWeek?:CityWeekReport;weekActivity?:{restSlots:number;overtimeSlots:number;attended:string[]};
    lead?:CityLead;
    attendance?: Record<string,{owner:string;position:number;until:number;energyBefore:number;energyAfter:number}>;
    schemaVersion: 1; unlockedAtSlot: number; lastResolvedSlot: number; nextSerial: number;
    rng: CityRng; market: MarketState; organizations: Record<string, OrganizationState>;
    rivals: Record<string, RivalStudioState>; tenders: Record<string, TenderState>;
    deployments: Record<string, CityDeployment>; intelligence: Record<string, IntelReport>;
    assets: Record<string, { templateFamily: string; evidenceIds: string[]; remaining:number }>;
    achievements: { legacyWin: boolean; majorDelivered: boolean };
    receiptIndex?: CityState['history'];
    history: { eventId: string; slot: number; kind: string; tenderId?: string; jobId?: string; amount?:number; orgId?:string; sourceId?:string; missingWP?:number }[];
}

// Only current production holds long-term seats. Serialized map order never sets priority.
export function activeDemos(s:State) {
    const city=s.campaign?.city;
    if(!city?.tenders)return [];
    return demoCandidates(city).filter((t):t is TenderState & {demo:DemoState}=>
        t.status==='building' && !!t.demo && s.absoluteSlot<t.closeSlot && t.demo.progress<t.demo.targetWP/100)
        .sort((a,b)=>a.id<b.id?-1:a.id>b.id?1:0);
}
