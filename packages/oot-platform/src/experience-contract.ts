import type { CityFocus, DemoMember, DemoStyle, DemoTier, Command, Member, Scene, forecastAssignment, getViewModel } from 'oot-core';
import type { RevisionIdentity, WorkerSnapshot } from './checkpoint-contract.js';

/** Shared contract v1. GameSession implements every method; Worker uses the same pure services. */
export type Condition = 'no-event-interference' | 'resources-available' | 'no-new-defects' | 'personal-condition-unchanged';
export type Certainty = { certainty: 'certain' } | { certainty: 'conditional'; conditions: readonly [Condition, ...Condition[]] };
export type Fact<R extends string = string> = Certainty & {
    reason: R; actorId?: string; jobId?: string; amount?: number; electricity?: number; until?: number; title?: string; titleEn?: string; templateId?: string;
    unit?: 'cash' | 'quota' | 'capacity' | 'slots' | 'energy' | 'mood' | 'affinity' | 'research' | 'work';
};
export interface NextPeriodPreview extends RevisionIdentity {
    slot: number; nextSlot: number;
    working: Fact<'contract-work' | 'demo-work' | 'overtime' | 'night-batch' | 'deep-scan'>[];
    resting: Fact<'idle-recover' | 'night-sleep'>[];
    recoverySkipped: Fact<'sleep-skipped-by-activity'>[];
    waiting: Fact<'next-work-slot' | 'clarify-pending' | 'review-pending' | 'pre-review' | 'hotspot'>[];
    stops: Fact<'cloud-quota' | 'local-capacity'>[];
    deadlines: Fact<'due-this-slot' | 'due-next-day'>[];
    bills: Fact<'weekly-bill' | 'debt-due' | 'electricity'>[];
    blocked: null | 'arena-halftime' | 'pending-choice' | 'bankrupt' | 'ending' | 'arranging';
}
export interface ActorActivity {
    actorId: string; occupiedSlots: number; occupiesUntil: number | null;
    skipsNightRecovery: boolean; joinsOvertime: boolean; relocatesTo: Scene | 'expedition' | null;
}
export interface ActivityPreview extends RevisionIdentity {
    legal: boolean; error?: string; cash: number; research: number;
    actors: ActorActivity[]; gains: Fact[]; losses: Fact[];
}
export interface Draft { route?:'audit'|'rewrite'; team: Member[]; draftKey: string }
export interface AssignmentSuggestion {
    id: string; kind: 'save-resources' | 'stable-quality' | 'fast-delivery'; team: Member[];
    forecast: ReturnType<typeof forecastAssignment>; advantages: Fact[]; costs: Fact[];
}
export interface SuggestResult extends RevisionIdentity {
    draftKey: string; suggestions: AssignmentSuggestion[]; evaluated: number; truncated: boolean; none?: Fact;
}
export interface DuoExplanation extends RevisionIdentity {
    jobId: string; draftKey: string;
    duos: { duoId: string; state: 'locked' | 'inactive' | 'active'; reason: string }[];
}
export interface CapacityExplanation extends RevisionIdentity {
    actorId: string; context: number; load: number; overloaded: boolean; activeEfficiency: number;
    stations: { jobId: string; stationId: string | null; efficiency: number; energyCost: number }[];
}
export interface FinanceExplanation extends RevisionIdentity {
    cash: number; loan: number; unfinishedAdvances: number; netSolvency: number; bills: Fact[];
    recentLedgerSummary: { count: number; inflow: number; outflow: number; net: number };
}
export interface ExperienceView extends RevisionIdentity {
    learning: { node: 'accept' | 'assign' | 'advance' | 'deliver' | 'clarify' | 'rest' | 'bill'; observed: boolean }[];
    goal: Fact | null;
    receipts: {
        jobId: string; phase: number; occurrence: number; participants: string[]; facts: Fact[];
        versionNames?: Record<string,string[]>;
        /** Accepted/reworked phase BEFORE the command resets it. Absent on older v1 producers. */
        assessment?: Pick<ReturnType<typeof getViewModel>['jobs'][number], 'quality' | 'passQuality' | 'qualityLines' | 'qualityBreakdown'>;
    }[];
}
export interface ExperienceSession {
    previewNextPeriod(): NextPeriodPreview;
    previewActivity(command: Command): ActivityPreview;
    explainTeamDuos(jobId: string, draft: Draft): DuoExplanation;
    explainActorCapacity(actorId: string): CapacityExplanation;
    explainFinance(): FinanceExplanation;
    suggestAssignments(jobId: string, draft: Draft): SuggestResult;
    getExperienceView(): ExperienceView;
    workerSnapshot(): WorkerSnapshot;
}

// City capability v1 is additive. Old ExperienceSession implementations stay valid.
interface TenderDraft {
    readonly tenderId: string;
    readonly expectedVersion: number;
    readonly draftKey: string;
}
interface DemoChoices {
    readonly style?: DemoStyle;
    readonly tier?: DemoTier;
    readonly team?: readonly Readonly<DemoMember>[];
    readonly assetId?:string;
}
export interface ScoutDraft extends TenderDraft, DemoChoices {
    readonly actorId: string;
    readonly focus: CityFocus;
}
export interface DemoBidDraft extends TenderDraft, DemoChoices {
    readonly pricePermille?: number;
}
export interface AnswerDraft extends TenderDraft {
    readonly round: number;
    readonly optionId: string;
    readonly speakerId?: string;
    readonly leadId?: string;
}
export type ContractDraft = TenderDraft;

/** 绝对槽；金额一律整数分；WP 一律自然 WP（内存百分之一计量 ÷100，两位小数）。 */
export type CitySlot = number;
export type CityCents = number;
export type CityWP = number;
export type CityTenderKind = 'public' | 'direct' | 'rescue' | 'subcontract';
export type CityPublicStatus = 'open' | 'building' | 'ready' | 'submitted' | 'hearing' | 'offered' | 'signed'
  | 'lost' | 'declined' | 'expired' | 'withdrawn' | 'abandoned' | 'fulfilled' | 'failed';
export type CityLoadBand = 'unpublished' | 'light' | 'steady' | 'busy' | 'full';   // 文字档，禁止暴露 650 阈值
export type CityActionName = 'scout' | 'start-demo' | 'abandon-demo' | 'submit-bid' | 'revise-bid' | 'withdraw-bid'
  | 'defend-round' | 'confirm-contract' | 'decline-contract' | 'respond-lead';
export type CityTodoKind = 'submit' | 'hearing' | 'sign' | 'scout-return' | 'demo-ready';
export type CityScoreKey = 'Q' | 'F' | 'P' | 'T' | 'C' | 'D';
export type CitySignReason = 'CRISIS_WP_CAP' | 'NEGATIVE_SLACK' | 'CASH_RECHECK' | 'HARD_LINE' | 'OFFER_CLOSED' | 'CITY_LOCKED'
  | 'ASSET_EMPTY' | 'ASSET_MISMATCH' | 'ASSET_ALREADY_USED';
export interface CityRange {
  readonly key: string; readonly unit: 'cents' | 'permille' | 'score' | 'wp' | 'slots';
  readonly perPhase?:true;
  readonly low: number; readonly high: number; readonly basis: string;
}
export type CityIdentity = Readonly<RevisionIdentity> & {
  readonly cityContract: 1; readonly tenderId: string; readonly tenderVersion: number; readonly draftKey: string;
};
export interface PartnerReply {
  readonly key:string;readonly actorId:string;readonly version:string;readonly round:number;
}
export interface CitySignability {
  readonly duo?:PartnerReply;
  readonly scopeAssetId?:string;
  readonly canSignNow: boolean;
  readonly advanceBefore?:CityCents; readonly advanceAfter?:CityCents; readonly advancePermille?:number;
  readonly slotsBefore?:number; readonly slotsAfter?:number; readonly availableHeads?:number;
  readonly speaker?:{ readonly actorId:string; readonly key:string };
  readonly reason?: CitySignReason;
  readonly totalWPBefore: CityWP;      readonly totalWP: CityWP;       // 本合同全期 committedWP 合计（危机门基数）
  readonly firstPhaseWPBefore: CityWP; readonly firstPhaseWP: CityWP;  // S6 “首期 40 → 50 WP”
  readonly slackBefore: number|null;   readonly slackAfter: number|null;    // 槽，可为负
  readonly crisisCapWP: CityWP | null;                                 // 危机中为 40，否则 null
  readonly scoreDelta: number | null;                                  // previewDefense 必填整数；previewContract 恒 null
}
export type CityPreview = CityIdentity & {
  readonly disabledReason?: import('oot-core').DisabledReason;
  readonly legal: boolean; readonly error?: string;
  readonly costs: readonly Readonly<Fact>[]; readonly constraints: readonly Readonly<Fact>[]; readonly alternatives: readonly Readonly<Fact>[];
  readonly targetWP?:CityWP; readonly savedWP?:CityWP;
  readonly quote?:{readonly feeCents:CityCents;readonly advanceCents:CityCents;readonly penaltyCents:CityCents;
                    readonly points:readonly [number,number];readonly belowLow:boolean};
  readonly publicRange?: readonly [number, number];
  readonly signability?: CitySignability;          // 答辩与签约有可计算条款时必填
  readonly opportunity?: { readonly actorSlots: number; readonly displacedWP?: CityWP; readonly basis: string };
  readonly scoutTiming?: { readonly reportAt: CitySlot; readonly lastSubmitSlot: CitySlot; readonly remainingWorkSlots: number;
                           readonly earliestReadySlot: CitySlot | null; readonly risk?: string };
};
export interface CityTenderView {
  readonly tenderId: string; readonly tenderVersion: number; readonly orgId: string; readonly kind: CityTenderKind;
  readonly templateId: string; readonly major: boolean; readonly status: CityPublicStatus;
  readonly postedAt: CitySlot; readonly closeSlot: CitySlot; readonly lastSubmitSlot: CitySlot;
  readonly deliverableKey: string; readonly phaseWP: readonly CityWP[];
  readonly publicTags: readonly string[]; readonly hardLines: readonly string[]; readonly minTeamSize: number;
  readonly priceRangePermille: readonly [number, number]; readonly publicLowPermille?: number;
  readonly rawRewardCents: CityCents; readonly ruleFactorPermille: number; readonly evaluationKeys: readonly string[];
  readonly actions: readonly CityActionName[];
  readonly scoutFocuses?:readonly ('tech-dd'|'coffee-chat'|'market-research')[];
  readonly submittedPricePermille?:number;
  readonly pricing?:{readonly min:number;readonly max:number;readonly step:number};
  readonly templateHint?:{readonly id:string;readonly software:string;readonly researched:boolean;readonly pass:number;
                          readonly rawQuality?:number;readonly qualified?:boolean};
  readonly asset?:{readonly id:string;readonly remaining:number;readonly savedWP?:CityWP;readonly usedAt?:CitySlot};
  readonly tiers?:readonly {readonly id:'concept'|'standard'|'deep';readonly ratioPermille:number;readonly quality:number}[];
  readonly tier?:'concept'|'standard'|'deep';
  readonly workSlots?:number;
  readonly sourceStudio?:string;
  readonly partners?:{readonly id:string;readonly actors:readonly {readonly actorId:string;readonly version:string}[]};
  readonly duoReply?:PartnerReply;
  readonly investment?: { readonly actorSlots: number; readonly spentCents: CityCents; readonly quotaUsed: number;
                          readonly demoProgressWP?: CityWP; readonly demoTargetWP?: CityWP;
                          readonly offlineRun?:true; readonly localCommitment?:true;
                          readonly evidence: 'none' | 'pending' | 'verified' };
  readonly hearing?: { readonly round: number; readonly maxRounds: number; readonly promptId: string;
                       readonly autoWrittenAt: CitySlot; readonly options?:readonly string[]; readonly delta?:number;
                       readonly attending?:{readonly speakerId:string;readonly leadId?:string} };        // DefenseState.until，S6 自动书面应答时点
}
export interface CityOrgView {
  readonly orgId: string; readonly role: 'client' | 'rival'; readonly districtId: string;
  readonly lastCooperation?: { readonly slot: CitySlot; readonly tenderId: string;
                               readonly outcome: 'fulfilled' | 'failed' | 'lost' | 'declined' };
  readonly trust?: { readonly value: number;
                     readonly changes: readonly { readonly slot: CitySlot; readonly delta: number;
                                                  readonly reasonKey: string; readonly jobId?: string }[] };
  readonly publicLoad?: CityLoadBand;                               // 仅 rival；未发布即 'unpublished'
  readonly publicHistory: readonly { readonly slot: CitySlot; readonly tenderId: string; readonly winnerOrgId: string;
                                     readonly priceBandPermille?: readonly [number, number];
                                     readonly delivery?: 'on-time' | 'late' | 'failed' }[];
}
export interface CityContractPhaseView {
  readonly index: number; readonly workSlots: number; readonly committedWP: CityWP;
  readonly settledCents?:CityCents; readonly settlementSlot?:CitySlot;
  /** Actual phase cash including its advance. Excludes operating expenses. */
  readonly collectedCents?:CityCents;
  /** Successful settlement versus the agreed fee. Includes rating, delay and CRM. */
  readonly adjustmentCents?:CityCents;
  readonly feeCents: CityCents; readonly advanceCents: CityCents;    // 仅 index 0 非零
  readonly normalFinalCents: CityCents;                              // feeCents − advanceCents，不含评级/资源
  readonly breachRefundCents: CityCents; readonly breachPenaltyCents: CityCents;
  readonly reworkWP: CityWP; readonly status: 'pending' | 'accepted' | 'waiting' | 'active' | 'review' | 'delivered' | 'failed' | 'cancelled';
  readonly resumeAt?:CitySlot;
}
export interface CityContractSummary {
  readonly scopeAssetId?:string;
  readonly tenderId: string; readonly tenderVersion: number; readonly jobId?: string;
  readonly orgId: string; readonly templateId: string; readonly major: boolean;
  readonly sourceKind: CityTenderKind; readonly sourceId?: string; readonly sourcePhase?:number;
  readonly status: 'offered' | 'signed' | 'fulfilled' | 'failed';
  readonly shareWP: { readonly taken: CityWP; readonly total: CityWP };   // w / W；公开与直签相等
  readonly pricePermille: number; readonly advancePermille: 200 | 300 | 400 | 500; readonly totalFeeCents: CityCents;
  readonly phases: readonly CityContractPhaseView[];
  readonly localOnly: boolean; readonly minTeamSize: number; readonly extraWorkSlots: number;
  readonly offerUntil?: CitySlot; readonly deadline?: CitySlot;
}
export interface CityReceiptView {
  readonly eventId: string; readonly tenderId: string; readonly slot: CitySlot; readonly jobId?: string;
  readonly outcome: 'selected' | 'not-selected' | 'signed' | 'declined' | 'expired' | 'withdrawn' | 'fulfilled' | 'failed';
  readonly headlineKey: string; readonly actionableKeys: readonly string[];   // 最大可行动原因优先
  readonly own?: { readonly total: number;
                   readonly parts: readonly { readonly key: CityScoreKey; readonly value: number; readonly max: number }[] };
  readonly successorOrgId?:string; readonly duoReply?:PartnerReply;
  readonly winner?: { readonly orgId: string; readonly total: number };       // 仅评标后获准披露
  readonly cost: { readonly actorSlots: number; readonly spentCents: CityCents; readonly quotaUsed: number;
                   readonly bidFeeCents: CityCents };
  readonly reusable: readonly { readonly kind: 'evidence' | 'asset'; readonly id: string }[];
  readonly advanceCents: CityCents;                                           // selected 恒 0；signed 为实付
  readonly trustDelta?: number;                                               // 仅 fulfilled / failed
}
export interface CityReportView {
  readonly start:number;readonly end:number;readonly restSlots:number;readonly overtimeSlots:number;
  readonly ordinaryCents:number;readonly cityCents:number;readonly ordinaryPhases:number;readonly cityPhases:number;
  readonly clients:number;readonly onTime:number;readonly directions:readonly string[];readonly contributors:readonly string[];
  readonly highlight?:{readonly tenderId:string;readonly slot:number;readonly kind:string};
  readonly story?:{readonly tenderId:string;readonly slot:number;readonly actorId:string;readonly key:string};
}
export interface CityPublicView extends Readonly<RevisionIdentity> {
  readonly cityContract: 1; readonly slot: CitySlot;
  readonly lastWeek?:CityReportView;
  readonly previousDemoTeam?:readonly Readonly<DemoMember>[];
  readonly assets?:readonly {readonly id:string;readonly remaining:number;readonly sources:readonly string[]}[];
  readonly lead?:{readonly leadId:string;readonly leadVersion:number;readonly tenderId:string;readonly actorId:string;
    readonly actorVersion:string;readonly postedAt:CitySlot;readonly expiresAt:CitySlot;readonly kept:boolean};
  readonly week: { readonly start: CitySlot; readonly trendKeys: readonly string[]; readonly nextWeekKeys: readonly string[] };
  readonly todos: readonly { readonly tenderId: string; readonly kind: CityTodoKind; readonly dueSlot: CitySlot }[];
  readonly tenders: readonly CityTenderView[]; readonly orgs: readonly CityOrgView[];
  readonly deployments: readonly { readonly id: string; readonly actorId: string; readonly tenderId: string;
                                   readonly focus: string; readonly until: CitySlot }[];
  readonly reports: readonly { readonly id: string; readonly orgId: string; readonly tenderId: string; readonly kind: string;
                               readonly observedAtSlot: CitySlot; readonly expiresAtSlot: CitySlot;
                               readonly confidencePermille: number; readonly ranges: readonly CityRange[];
                               readonly sourceActorId?: string; readonly evidenceId?: string; readonly tags?: readonly string[];
                               readonly constraints?: readonly string[]; readonly riskKeys?: readonly string[];
                               readonly expired: boolean }[];
  readonly news: readonly { readonly eventId: string; readonly slot: CitySlot; readonly kind: string;
                            readonly tenderId?: string; readonly jobId?: string; readonly orgId?:string; readonly sourceId?:string; readonly facts: readonly Readonly<Fact>[] }[];
  readonly receipts: readonly CityReceiptView[]; readonly contracts: readonly CityContractSummary[];
}
export interface CityExperience {
  readonly cityContract: 1;
  getCityView(): CityPublicView | null;
  previewIntelAction(input: ScoutDraft): CityPreview;   previewDemoBid(input: DemoBidDraft): CityPreview;
  previewDefense(input: AnswerDraft): CityPreview;      previewContract(input: ContractDraft): CityPreview;
}
