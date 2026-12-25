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
export interface CityContent {
    organizations: OrganizationDef[];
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
    penaltyBaseCents: number; feeCents: number; factorNum: number; factorDen: number;
    shareNum: number; shareDen: number;
}
export interface ContractTerms {
    termsVersion: 1; tenderId: string; orgId: string; templateId: string;
    sourceKind: TenderKind; sourceId?: string; major: boolean; pricePermille: number;
    advancePermille: 300 | 500; extraWorkSlots: number; localOnly: boolean; minTeamSize: number;
    evidenceIds: string[]; riskFlags: string[]; phases: ContractPhase[];
}
interface PublicOutcome {
    slot: number; tenderId: string; winnerOrgId: string; priceBandPermille?: [number, number];
    style?: DemoStyle; delivery?: 'on-time' | 'late' | 'failed';
}
export interface MarketState {
    week: number; currentTrend: string[]; nextTrend: string[];
    scheduledOpportunities: { orgId: string; slot: number; templateId: string; kind: TenderKind }[];
    publicOutcomes: PublicOutcome[]; posted: number; hearings: number;
}
export interface OrganizationState {
    orgId: string; trust: number; maturity: number; priceSensitivity: number;
    pressures: Record<'scope' | 'deadline' | 'budget' | 'compliance', number>;
    familiarityByActor: Record<string, number>; lastDelivery?: number;
    recentOutcomes: PublicOutcome[]; nextInviteSlot: number;
}
export interface RivalProject {
    sourceId: string; phaseIndex: number; phaseStart: number; dueSlot: number; remainingWork: number;
    reservedHeads: number; costCents: number; feeCents: number; rescueIssued: boolean;
}
export interface RivalStudioState {
    id: string; cashCents: number; capacity: number; projects: RivalProject[]; specialty: string[];
    reputation: number; pressure: number; relation: number; recentActions: string[];
}
// targetWP and normalizedRefWP are hundredths. progress and weighted use Job units.
export interface DemoState {
    id: string; style: DemoStyle; tier: DemoTier; team: DemoMember[]; targetWP: number;
    progress: number; weighted: number; defects: number; quality: number;
    evidenceIds: string[]; assetId?: string; referenceSlot: number; referenceContributors: string[];
    normalizedRefWP: number; contributors: string[]; actorSlots: number;
}
export interface DefenseState {
    round: number; maxRounds: number; promptId: string; evidenceIds: string[];
    speakerId?: string; leadId?: string; answers: string[]; delta: number;
    draftTerms: ContractTerms; until: number;
}
export interface TenderState {
    id: string; orgId: string; kind: TenderKind; templateId: string; major: boolean;
    postedAt: number; closeSlot: number; version: number;
    status: 'open' | 'building' | 'ready' | 'submitted' | 'hearing' | 'offered' | 'signed'
        | 'lost' | 'declined' | 'expired' | 'withdrawn' | 'abandoned' | 'fulfilled' | 'failed';
    publicTags: string[]; phaseWP: number[]; hardLines: string[];
    preferences: { primary: string; secondary: string; idealPricePermille: number };
    sealedRivals: {
        orgId: string; action: string; pricePermille: number; style: DemoStyle; evidenceIds: string[];
        quality: number; heads: number; schedule: RivalProject[]; costCents: number; publicHistoryCutoff: number;
    }[];
    demo?: DemoState; submitted?: { pricePermille: number; quality: number; evidenceIds: string[] };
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
export interface CityState {
    attendance?: Record<string,{owner:string;position:number;until:number;energyBefore:number;energyAfter:number}>;
    schemaVersion: 1; unlockedAtSlot: number; lastResolvedSlot: number; nextSerial: number;
    rng: CityRng; market: MarketState; organizations: Record<string, OrganizationState>;
    rivals: Record<string, RivalStudioState>; tenders: Record<string, TenderState>;
    deployments: Record<string, CityDeployment>; intelligence: Record<string, IntelReport>;
    assets: Record<string, { templateFamily: string; evidenceIds: string[] }>;
    achievements: { legacyWin: boolean; majorDelivered: boolean };
    history: { eventId: string; slot: number; kind: string; tenderId?: string; jobId?: string }[];
}

// Only current production holds long-term seats. Serialized map order never sets priority.
export function activeDemos(s:State) {
    const tenders=s.campaign?.city?.tenders;
    if(!tenders)return [];
    return Object.values(tenders).filter((t):t is TenderState & {demo:DemoState}=>
        t.status==='building' && !!t.demo && s.absoluteSlot<t.closeSlot && t.demo.progress<t.demo.targetWP/100)
        .sort((a,b)=>a.id<b.id?-1:a.id>b.id?1:0);
}
