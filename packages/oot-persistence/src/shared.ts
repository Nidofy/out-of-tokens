import {applyV2} from './migration-v2.js';
import type {MigrationV2} from './legacy-export.js';
import { createInitialState, replayCommands, engineVersion } from 'oot-core';
import type { Content, Skill, State } from 'oot-core';

export interface MigrationRelationSnapshot {
    xp: number;
    affinity: number;
    bonuses: Record<string, Partial<Record<Skill | 'alignment', number>>>;
    stories: string[];
}

export interface MigrationCampaignSnapshot {
    chapter: number;
    chapterZero: 'pending' | 'passed' | 'missed';
    completed: number[];
    research: number;
    software: string[];
    hardware: Record<'office' | 'compute' | 'storage' | 'network', number>;
    subscription: number;
    recruited: { id: string; version: string }[];
    unlocked: string[];
    relations: Record<string, MigrationRelationSnapshot>;
    duos?: string[];
    gifted?: Record<string, string[]>;
    souvenirs?: string[];
    ending?: string | null;
    endless?: boolean;
}

export interface MigrationSnapshot {
    v2?: MigrationV2;
    seed: number;
    cash: number;
    debtPaid: boolean;
    reputation: number;
    peakReputation: number;
    founderXP: number;
    runs: number;
    discovered: string[];
    campaign?: MigrationCampaignSnapshot;
}

// Same canonical format for historical and current archives. JS default
// string sort compares UTF-16 code units, including numeric-looking keys.
function jsonText(s:string){
    return !/[^\w .:@/-]/.test(s)?'"'+s+'"':JSON.stringify(s);
}
// A single save contains thousands of ledger, resource and job records.
// Reuse sorted, escaped field names only for identical own-key sequences.
// Values are always serialized afresh. No data survives a hash operation.
interface RecordFormat {keys:string[];ordered:string[];prefix:string[]}
function fields(record:Record<string,unknown>,formats:RecordFormat[]):RecordFormat{
    const keys=Object.keys(record);
    const slot=(keys.length*17+(keys[0]?.charCodeAt(0)??0))&127;
    const found=formats[slot];
    if(found&&found.keys.length===keys.length){
        let i=0;
        while(i<keys.length&&keys[i]===found.keys[i])i++;
        if(i===keys.length)return found;
    }
    const ordered=keys.slice().sort();
    const format={keys,ordered,prefix:ordered.map(k=>jsonText(k)+':')};
    if(keys.length<=64)formats[slot]=format;
    return format;
}
export function stable(value: unknown): string {
    return serialize(value,[]);
}
function serialize(value:unknown,formats:RecordFormat[]):string {
    if(value===null)return 'null';
    if(typeof value==='string')return jsonText(value);
    if(typeof value==='number')return Number.isFinite(value)?String(value):'null';
    if(typeof value==='boolean')return value?'true':'false';
    if(typeof value!=='object')return JSON.stringify(value);
    if(Array.isArray(value)){
        let out='[';
        for(let i=0;i<value.length;i++){
            if(i)out+=',';
            out+=value[i]===undefined?'null':serialize(value[i],formats);
        }
        return out+']';
    }
    const record=value as Record<string,unknown>;
    let out='{',comma='';
    const {ordered,prefix}=fields(record,formats);
    for(let i=0;i<ordered.length;i++){
        const child=record[ordered[i]!];
        if(child===undefined)continue;
        out+=comma+prefix[i]!+serialize(child,formats);
        comma=',';
    }
    return out+'}';
}

/**
 * Strips pure narrative/localization/display prose from Content while keeping every
 * structural and numerical field that participates in simulation, RNG, or validation.
 */
export function simulationContent(c: Content): unknown {
    return {
        version: c.version,
        versions: c.versions.map(v => ({
            id: v.id,
            character: v.character,
            skills: v.skills,
            speed: v.speed,
            price: v.price,
            stability: v.stability,
            context: v.context,
            modes: v.modes,
            rhythm: v.rhythm,
        })),
        commissions: c.commissions.map(t => ({
            kind:t.kind,highAssurance:t.highAssurance,
            hazards:t.hazards?.map(({id,bounty})=>({id,bounty})),
            offerOnly: t.offerOnly,
            proposals: t.proposals?.map(p => ({ id: p.id, template: p.template })),
            minChapter: t.minChapter,
            id: t.id,
            weights: t.weights,
            workload: t.workload,
            workSlots: t.workSlots,
            reward: t.reward,
            clarity: t.clarity,
            delivery: t.delivery,
            qualityLines: t.qualityLines,
            phases: t.phases,
            category: t.category,
            client: t.client,
            requirements: t.requirements?.map(r => ({ work: r.work })),
        })),
        events: c.events.map(e => ({
            minChapter: e.minChapter,
            id: e.id,
            trigger: e.trigger,
            cooldown: e.cooldown,
            weight: e.weight,
            choices: e.choices.map(ch => ({
                cost: ch.cost,
                multiplier: ch.multiplier,
                effects: ch.effects,
            })),
        })),
        balance: c.balance,
        campaign: c.campaign ? {
            ...(c.campaign.city?.rules ? {city:{
                rules:c.campaign.city.rules,
                organizations:c.campaign.city.organizations.map(o=>({
                    id:o.id,kind:o.kind,districtId:o.districtId,policyId:o.policyId,templateIds:o.templateIds,
                    preferences:o.preferences,weights:o.weights
                }))
            }} : {}),
            ...(c.campaign.expansion?{expansion:true}:{}),
            ...(c.campaign.arena?{arena:c.campaign.arena}:{}),
            ...(c.campaign.origins?{origins:c.campaign.origins.map(({id,xp,cash,initial,roster})=>({id,xp,cash,initial,roster})),careerRules:2}:{}),
            ...(c.campaign.families?{families:c.campaign.families,staffRules:2}:{}),
            ...(c.campaign.handover?{handover:{...c.campaign.handover,
                hazards:c.campaign.handover.hazards.map(({id,bounty})=>({id,bounty}))}}:{}),
            ...(c.campaign.studio?{studio:{
                harnesses:c.campaign.studio.harnesses.map(({id,cost,rp,chapter,reputation,requires})=>
                    ({id,cost,rp,chapter,reputation,requires})),
                policies:c.campaign.studio.policies.map(({id,pair})=>({id,pair})),
                plugins:c.campaign.studio.plugins.map(({id,skill,season})=>({id,skill,season})),
            }}:{}),
            initial: c.campaign.initial,
            maxHardware: c.campaign.maxHardware,
            maxChapter: c.campaign.maxChapter,
            openingJobs: c.campaign.openingJobs,
            starterJobs: c.campaign.starterJobs,
            recruits: c.campaign.recruits,
            software: c.campaign.software.map(s => ({
                id: s.id,
                cost: s.cost,
                research: s.research,
                requires: s.requires,
            })),
            office: c.campaign.office ? {
                computerVersions: c.campaign.office.computerVersions,
                computerTemplates: c.campaign.office.computerTemplates,
                catalog: c.campaign.office.catalog.map(d => ({
                    id: d.id,
                    zone: d.zone,
                    ...(c.campaign?.studio&&d.minChapter!==undefined?{minChapter:d.minChapter}:{}),
                    price: d.price,
                    seats: d.seats,
                    upgradeFrom: d.upgradeFrom,
                    efficiency: d.efficiency,
                    energyCost: d.energyCost,
                })),
            } : undefined,
            projects: c.campaign.projects?.map(p => ({
                id: p.id,
                chapter: p.chapter,
                requiredForChapter: p.requiredForChapter,
                retryCost: p.retryCost,
                research: p.research,
                ...(p.reputation!==undefined?{reputation:p.reputation}:{}),
                ...(p.oldStreetTrust!==undefined?{oldStreetTrust:p.oldStreetTrust}:{}),
                ...(p.honor?{honor:p.honor}:{}),
                routes: p.routes.map(r => ({
                    id: r.id,
                    steps: r.steps.map(st => ({ template: st.template, quality: st.quality })),
                })),
            })),
            stories: c.campaign.stories?.map(s => ({
                id: s.id,
                character: s.character,
                affinity: s.affinity,
                choices: s.choices.map(ch => ({
                    affinity: ch.affinity,
                    mood: ch.mood,
                    research: ch.research,
                })),
            })),
            living: c.campaign.living ? {
                gifts: c.campaign.living.gifts.map(g => ({
                    id: g.id,
                    cost: g.cost,
                    lovedBy: g.lovedBy,
                    likedBy: g.likedBy,
                })),
                duos: c.campaign.living.duos.map(d => ({
                    id: d.id,
                    actors: d.actors,
                    minDeliveries: d.minDeliveries,
                    bonus: d.bonus,
                })),
                threads: c.campaign.living.threads.map(t => ({
                    id: t.id,
                    trigger: t.trigger,
                    speakers: t.messages.map(m => m.speaker),
                    replyTargets: t.replies.map(r => r.targetActor),
                })),
            } : undefined,
        } : undefined,
    };
}

export function extractMigrationSnapshot(s: State): MigrationSnapshot {
    const p = s.campaign;
    return {
        seed: s.seed,
        cash: Math.max(0, Math.round(s.cash * 100) / 100),
        debtPaid: s.debtPaid,
        reputation: s.reputation,
        peakReputation: s.peakReputation,
        founderXP: s.founderXP,
        runs: s.runs,
        discovered: [...s.discovered],
        ...(p ? {
            campaign: {
                chapter: p.chapter,
                chapterZero: p.chapterZero,
                completed: [...p.completed],
                research: p.research,
                software: [...p.software],
                hardware: { ...p.hardware },
                subscription: p.subscription,
                recruited: s.actors.map(a => ({ id: a.id, version: a.version })),
                unlocked: [...p.unlocked],
                relations: Object.fromEntries(Object.entries(p.relations).map(([id, rel]) => [id, {
                    xp: rel.xp,
                    affinity: rel.affinity,
                    bonuses: structuredClone(rel.bonuses),
                    stories: [...rel.stories],
                }])),
                ...(p.duos ? { duos: [...p.duos] } : {}),
                ...(p.gifted ? { gifted: structuredClone(p.gifted) } : {}),
                ...(p.finale ? {
                    souvenirs: [...p.finale.souvenirs],
                    ending: p.finale.ending,
                    endless: p.finale.endless,
                } : {}),
            },
        } : {}),
    };
}

const clampNum = (v: unknown, min: number, max: number, fallback: number): number =>
    typeof v === 'number' && Number.isFinite(v) ? Math.min(max, Math.max(min, v)) : fallback;

export function applyMigrationSnapshot(c: Content, snap: MigrationSnapshot): State {
    if ('v2' in snap) return applyV2(c,snap);
    if (c.campaign?.city?.rules || 'migrationVersion' in snap) throw Error('MIGRATION_UNAVAILABLE');
    const seed = Number.isSafeInteger(snap.seed) ? snap.seed : 1;
    const base = createInitialState(c, seed);
    base.cash = Math.round(clampNum(snap.cash, 0, 1e9, base.cash) * 100) / 100;
    base.debtPaid = Boolean(snap.debtPaid);
    base.reputation = Math.round(clampNum(snap.reputation, 0, 9999, base.reputation));
    base.peakReputation = Math.max(base.reputation, Math.round(clampNum(snap.peakReputation, 0, 9999, base.peakReputation)));
    base.founderXP = Math.round(clampNum(snap.founderXP, 0, 1e7, base.founderXP));
    base.runs = Math.max(1, Math.round(clampNum(snap.runs, 1, 100000, base.runs)));
    const validEvents = new Set(c.events.map(e => e.id));
    base.discovered = Array.isArray(snap.discovered) ? [...new Set(snap.discovered.filter(id => typeof id === 'string' && validEvents.has(id)))] : [];

    if (base.campaign && c.campaign && snap.campaign) {
        const sp = snap.campaign;
        const maxChapter = c.campaign.maxChapter ?? 4;
        base.campaign.chapter = Math.round(clampNum(sp.chapter, 0, maxChapter, 0));
        base.campaign.chapterZero = sp.chapterZero === 'passed' || sp.chapterZero === 'missed' ? sp.chapterZero : 'pending';
        base.campaign.completed = Array.isArray(sp.completed)
            ? [...new Set(sp.completed.filter(n => Number.isInteger(n) && n >= 0 && n <= maxChapter))].sort((a, b) => a - b)
            : [];
        base.campaign.research = Math.round(clampNum(sp.research, 0, 1e6, 0));
        const validSoftware = new Set(c.campaign.software.map(s => s.id));
        base.campaign.software = Array.isArray(sp.software)
            ? [...new Set(sp.software.filter(id => typeof id === 'string' && validSoftware.has(id)))]
            : [];
        const maxHw = c.campaign.maxHardware;
        for (const k of ['office', 'compute', 'storage', 'network'] as const) {
            base.campaign.hardware[k] = Math.round(clampNum(sp.hardware?.[k], 0, maxHw, base.campaign.hardware[k]));
        }
        base.campaign.subscription = Math.round(clampNum(sp.subscription, 0, 2, 0));
        base.localCapacity = (c.balance?.localCapacity ?? 100) + base.campaign.hardware.compute * 60 + (base.campaign.software.includes('vllm') ? 40 : 0);
        base.electricity = base.campaign.hardware.compute * 20;

        const validVersions = new Set(c.versions.map(v => v.id));
        const unlocked = new Set(base.campaign.unlocked);
        if (Array.isArray(sp.unlocked)) {
            for (const vId of sp.unlocked) {
                if (typeof vId === 'string' && validVersions.has(vId)) unlocked.add(vId);
            }
        }
        base.campaign.unlocked = [...unlocked];

        const knownChars = new Set(c.versions.map(v => v.character));
        const actorMap = new Map(base.actors.map(a => [a.id, a]));
        if (Array.isArray(sp.recruited)) {
            for (const rec of sp.recruited) {
                if (!rec || typeof rec.id !== 'string' || !knownChars.has(rec.id)) continue;
                const fallbackVer = c.versions.find(v => v.character === rec.id && unlocked.has(v.id))?.id ?? c.versions.find(v => v.character === rec.id)!.id;
                const ver = typeof rec.version === 'string' && unlocked.has(rec.version) && c.versions.some(v => v.id === rec.version && v.character === rec.id)
                    ? rec.version
                    : fallbackVer;
                unlocked.add(ver);
                actorMap.set(rec.id, { id: rec.id, version: ver, energy: 100, mood: 80, load: 0, busyUntil: 0 });
            }
        }
        base.campaign.unlocked = [...unlocked];
        base.actors = [...actorMap.values()];

        const validStories = new Set((c.campaign.stories ?? []).map(st => st.id));
        if (sp.relations && typeof sp.relations === 'object') {
            for (const [id, rel] of Object.entries(sp.relations)) {
                const target = base.campaign.relations[id];
                if (!target || !rel) continue;
                target.xp = Math.round(clampNum(rel.xp, 0, 1e6, target.xp));
                target.affinity = Math.round(clampNum(rel.affinity, 0, 100, target.affinity));
                target.stories = Array.isArray(rel.stories) ? [...new Set(rel.stories.filter(sId => typeof sId === 'string' && validStories.has(sId)))] : [];
                if (rel.bonuses && typeof rel.bonuses === 'object') {
                    const cleanBonuses: Record<string, Partial<Record<Skill | 'alignment', number>>> = {};
                    for (const [verId, bMap] of Object.entries(rel.bonuses)) {
                        if (!validVersions.has(verId) || !bMap || typeof bMap !== 'object') continue;
                        const entry: Partial<Record<Skill | 'alignment', number>> = {};
                        for (const sk of ['code', 'write', 'reason', 'create', 'media', 'recall', 'alignment'] as const) {
                            if (typeof bMap[sk] === 'number' && Number.isFinite(bMap[sk])) entry[sk] = clampNum(bMap[sk], 0, 20, 0);
                        }
                        if (Object.keys(entry).length > 0) cleanBonuses[verId] = entry;
                    }
                    target.bonuses = cleanBonuses;
                }
            }
        }

        const validDuos = new Set((c.campaign.living?.duos ?? []).map(d => d.id));
        if (Array.isArray(sp.duos)) {
            const duos = [...new Set(sp.duos.filter(id => typeof id === 'string' && validDuos.has(id)))];
            if (duos.length > 0) base.campaign.duos = duos;
        }
        const validGifts = new Set((c.campaign.living?.gifts ?? []).map(g => g.id));
        if (sp.gifted && typeof sp.gifted === 'object') {
            const gifted: Record<string, string[]> = {};
            for (const [actorId, list] of Object.entries(sp.gifted)) {
                if (!knownChars.has(actorId) || !Array.isArray(list)) continue;
                const items = [...new Set(list.filter(g => typeof g === 'string' && validGifts.has(g)))];
                if (items.length > 0) gifted[actorId] = items;
            }
            if (Object.keys(gifted).length > 0) base.campaign.gifted = gifted;
        }
        if (base.campaign.finale && (sp.souvenirs || sp.ending || sp.endless)) {
            const validWorlds = new Set(['slime', 'castle', 'paper']);
            base.campaign.finale.souvenirs = Array.isArray(sp.souvenirs)
                ? [...new Set(sp.souvenirs.filter(w => typeof w === 'string' && validWorlds.has(w)))]
                : [];
            const validEndings = new Set(['independent', 'acquired', 'open-source', 'warm-shop', 'paperclip']);
            base.campaign.finale.ending = typeof sp.ending === 'string' && validEndings.has(sp.ending) ? sp.ending as typeof base.campaign.finale.ending : null;
            base.campaign.finale.endless = Boolean(sp.endless);
        }
    }
    return base;
}

export function replayStart(c: Content, seed: number, baseSnapshot?: MigrationSnapshot): State {
    if(baseSnapshot?.v2&&baseSnapshot.seed!==seed)throw Error('HASH_MISMATCH');
    return baseSnapshot ? applyMigrationSnapshot(c, baseSnapshot) : createInitialState(c, seed);
}
export function replay(c: Content, seed: number, commands: unknown[], baseSnapshot?: MigrationSnapshot): State {
    return replayCommands(replayStart(c,seed,baseSnapshot),commands,c);
}

export interface EncodeExtras {
    baseSnapshotHash?: string;
    rulesHash?: string;
    snapshot?: MigrationSnapshot;
    snapshotHash?: string;
    baseSnapshot?: MigrationSnapshot;
}

export function encode(
    c: Content,
    seed: number,
    commands: unknown[],
    contentHash: string,
    stateHash: string,
    extras?: EncodeExtras
): string {
    return JSON.stringify({
        schemaVersion: 1,
        engineVersion,
        contentVersion: c.version,
        contentHash,
        ...(extras?.rulesHash ? { rulesHash: extras.rulesHash } : {}),
        seed,
        ...(extras?.baseSnapshot?.v2 ? {migrationVersion:2,baseSnapshotHash:extras.baseSnapshotHash}:{}),
        ...(extras?.baseSnapshot ? { baseSnapshot: extras.baseSnapshot } : {}),
        commands,
        stateHash,
        ...(extras?.snapshot ? { snapshot: extras.snapshot, snapshotHash: extras.snapshotHash } : {}),
    // Native dossiers include every job and receipt. Omit formatting only,
    // keeping the original JSON fields and the existing 8 MB file boundary.
    }, null, extras?.baseSnapshot?.v2?.mapping===4||extras?.baseSnapshot?.v2?.sourceArchive?0:2);
}

const isSha256Hex = (v: unknown): v is string => typeof v === 'string' && /^[a-f0-9]{64}$/.test(v);

export function decode(
    c: Content,
    text: string,
    contentHash: string,
    rulesHash?: string
): {
    seed: number;
    commands: unknown[];
    stateHash: unknown;
    baseSnapshotHash?: string;
    baseSnapshot?: MigrationSnapshot;
} {
    const data: unknown = JSON.parse(text);
    if (!data || typeof data !== 'object')
        throw Error('INVALID_SAVE');
    const v = data as Record<string, unknown>;
    const contentCompatible = v.contentHash === contentHash
        || (rulesHash !== undefined && isSha256Hex(v.contentHash) && isSha256Hex(v.rulesHash) && v.rulesHash === rulesHash);
    if (v.schemaVersion !== 1 || v.engineVersion !== engineVersion || v.contentVersion !== c.version || !contentCompatible)
        throw Error('INCOMPATIBLE_SAVE');
    if (c.campaign?.city?.rules&&'rulesHash' in v&&v.rulesHash!==rulesHash)throw Error('INCOMPATIBLE_SAVE');
    if (typeof v.seed !== 'number' || !Array.isArray(v.commands) || v.commands.length > 100000)
        throw Error('INVALID_SAVE');
    const baseSnapshot = v.baseSnapshot && typeof v.baseSnapshot === 'object' ? v.baseSnapshot as MigrationSnapshot : undefined;
    if ('migrationVersion' in v || baseSnapshot?.v2 || 'baseSnapshotHash' in v || (c.campaign?.city?.rules && 'baseSnapshot' in v)) {
        if (v.migrationVersion!==2 || !baseSnapshot?.v2 || baseSnapshot.v2.migrationVersion!==2 ||
            !isSha256Hex(v.baseSnapshotHash)) throw Error('INCOMPATIBLE_SAVE');
        return {seed:v.seed,commands:v.commands,stateHash:v.stateHash,baseSnapshot,baseSnapshotHash:v.baseSnapshotHash};
    }
    return { seed: v.seed, commands: v.commands, stateHash: v.stateHash, ...(baseSnapshot ? { baseSnapshot } : {}) };
}

export function decodeSnapshotForMigration(text: string): {
    snapshot: MigrationSnapshot;
    snapshotHash: string;
    fromEngineVersion: string;
    fromContentVersion: string;
} {
    const data: unknown = JSON.parse(text);
    if (!data || typeof data !== 'object')
        throw Error('INVALID_SAVE');
    const v = data as Record<string, unknown>;
    if (v.schemaVersion !== 1 || typeof v.engineVersion !== 'string' || typeof v.contentVersion !== 'string')
        throw Error('INCOMPATIBLE_SAVE');
    if (!v.snapshot || typeof v.snapshot !== 'object' || !isSha256Hex(v.snapshotHash))
        throw Error('MIGRATION_UNAVAILABLE');
    return {
        snapshot: v.snapshot as MigrationSnapshot,
        snapshotHash: v.snapshotHash,
        fromEngineVersion: v.engineVersion,
        fromContentVersion: v.contentVersion,
    };
}
