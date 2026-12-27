import {engineVersion} from 'oot-core';
import {digestBytes,digestText} from './legacy-export.js';
import type {LegacyRequest,LegacyAsset,LegacyResponse,LegacySource} from './legacy-export.js';
import {sameOrigin} from './migration-v2.js';
import {identifyLegacy} from './legacy-export.js';
import type { Content, State } from 'oot-core';
import {
    stable,
    replay,
    encode,
    decode,
    simulationContent,
    extractMigrationSnapshot,
    applyMigrationSnapshot,
    decodeSnapshotForMigration,
} from './shared.js';
import type { MigrationSnapshot } from './shared.js';

export { replay, simulationContent, extractMigrationSnapshot, applyMigrationSnapshot } from './shared.js';
export type { MigrationSnapshot, MigrationCampaignSnapshot, MigrationRelationSnapshot } from './shared.js';

export async function hashBrowser(value: unknown): Promise<string> {
    if (!globalThis.crypto?.subtle)
        throw Error('SECURE_CONTEXT_REQUIRED');
    const digest = await globalThis.crypto.subtle.digest('SHA-256', new TextEncoder().encode(stable(value)));
    return Array.from(new Uint8Array(digest), n => n.toString(16).padStart(2, '0')).join('');
}

export const hashRulesBrowser = (c: Content) => hashBrowser(simulationContent(c));

export async function saveBrowser(
    c: Content,
    seed: number,
    commands: unknown[],
    state: State,
    baseSnapshot?: MigrationSnapshot
): Promise<string> {
    return encodeReplay(c,seed,commands,baseSnapshot,{state});
}

// A boundary owns an exact command prefix. Its caller has no trustworthy
// snapshot for that revision. Derive one once from the detached log.
export async function savePrefixBrowser(c:Content,seed:number,commands:unknown[],base?:MigrationSnapshot) {
    return encodeReplay(c,seed,commands,base);
}
async function encodeReplay(c:Content,seed:number,commands:unknown[],baseSnapshot:MigrationSnapshot|undefined,
    supplied?:{state:State}):Promise<string>{
    const log = structuredClone(commands), base = baseSnapshot ? structuredClone(baseSnapshot) : undefined;
    const computed = replay(c,seed,log,base);
    const snapshotState = supplied ? structuredClone(supplied.state) : computed;
    const migSnapshot = extractMigrationSnapshot(snapshotState);
    const fromLog = hashBrowser(computed);
    const [replayed, stateHash, contentHash, rulesHash, snapshotHash] = await Promise.all([
        fromLog,
        supplied ? hashBrowser(snapshotState) : fromLog,
        hashBrowser(c),
        hashRulesBrowser(c),
        hashBrowser(migSnapshot),
    ]);
    if (replayed !== stateHash)
        throw Error('STATE_LOG_MISMATCH');
    return encode(c, seed, log, contentHash, stateHash, {
        rulesHash,
        snapshot: migSnapshot,
        ...(base?.v2?{baseSnapshotHash:await hashBrowser(base)} : {}),
        snapshotHash,
        ...(base ? { baseSnapshot: base } : {}),
    });
}

export async function restoreBrowser(c: Content, text: string): Promise<{
    state: State;
    commands: unknown[];
    baseSnapshot?: MigrationSnapshot;
}> {
    const [contentHash, rulesHash] = await Promise.all([hashBrowser(c), hashRulesBrowser(c)]);
    const data = decode(c, text, contentHash, rulesHash);
    if(data.baseSnapshot?.v2&&await hashBrowser(data.baseSnapshot)!==data.baseSnapshotHash) throw Error('HASH_MISMATCH');
    const v=data.baseSnapshot?.v2;
    if(v?.fullState&&await hashBrowser(v.fullState)!==v.sourceStateHash)throw Error('HASH_MISMATCH');
    const state = replay(c, data.seed, data.commands, data.baseSnapshot);
    if (await hashBrowser(state) !== data.stateHash)
        throw Error('HASH_MISMATCH');
    return { state, commands: data.commands, ...(data.baseSnapshot ? { baseSnapshot: data.baseSnapshot } : {}) };
}

export async function migrateSaveBrowser(c: Content, text: string): Promise<{
    state: State;
    baseSnapshot: MigrationSnapshot;
    fromEngineVersion: string;
    fromContentVersion: string;
}> {
    if(c.campaign?.city?.rules){
        identifyLegacy(text);
        throw Error('MIGRATION_UNAVAILABLE');
    }
    const decoded = decodeSnapshotForMigration(text);
    if(decoded.snapshot.v2)throw Error('MIGRATION_UNAVAILABLE');
    if (await hashBrowser(decoded.snapshot) !== decoded.snapshotHash)
        throw Error('HASH_MISMATCH');
    const state = applyMigrationSnapshot(c, decoded.snapshot);
    const normalized = extractMigrationSnapshot(state);
    return {
        state,
        baseSnapshot: normalized,
        fromEngineVersion: decoded.fromEngineVersion,
        fromContentVersion: decoded.fromContentVersion,
    };
}

export {legacySources,identifyLegacy,legacyPreview,digestBytes,digestText} from './legacy-export.js';
export type {LegacySource,LegacyRequest,LegacyResponse,LegacyAsset,MigrationV2} from './legacy-export.js';


export async function legacyRequest(c:Content,text:string,requestId:string):Promise<LegacyRequest>{
    const source=identifyLegacy(text);
    if(!requestId||!c.campaign?.city?.rules||source.targetEngine!==engineVersion||source.targetContent!==c.version)
        throw Error('INCOMPATIBLE_SAVE');
    return {text,requestId,sourceTextHash:await digestText(text),source};
}
export async function verifyLegacyAsset(source:LegacySource,asset:LegacyAsset,bytes:ArrayBuffer){
    if(!sameOrigin(asset,source)||asset.path!=='assets/legacy/'+source.sourceSHA.slice(0,12)+'/'+asset.hash+'.js'||
        bytes.byteLength!==asset.bytes||await digestBytes(bytes)!==asset.hash)throw Error('LEGACY_RESOURCE_MISMATCH');
}
export async function finishLegacy(c:Content,request:LegacyRequest,reply:LegacyResponse|{requestId:string;error:string}){
    const {text,requestId,sourceTextHash}=request;
    const row=identifyLegacy(text);
    if(reply.requestId!==requestId||!sameOrigin(request.source,row)||await digestText(text)!==sourceTextHash)
        throw Error('MIGRATION_STALE');
    if('error' in reply)throw Error(reply.error);
    const baseSnapshot=structuredClone(reply.snapshot),v=baseSnapshot.v2;
    const original=JSON.parse(text);
    if(!v||!sameOrigin(v,row)||v.sourceTextHash!==sourceTextHash||v.sourceStateHash!==original.stateHash||
        baseSnapshot.seed!==original.seed||await hashBrowser(baseSnapshot)!==reply.snapshotHash)throw Error('HASH_MISMATCH');
    if(row.mapping===3&&(!v.fullState||await hashBrowser(v.fullState)!==v.sourceStateHash))throw Error('HASH_MISMATCH');
    if(row.mapping===2&&(v.netCents<0||v.bankrupt))throw Object.assign(Error('MIGRATION_UNAVAILABLE'),{netCents:v.netCents,bankrupt:v.bankrupt});
    const state=applyMigrationSnapshot(c,baseSnapshot);
    const converted=await saveBrowser(c,state.seed,[],state,baseSnapshot);
    return {state,baseSnapshot,converted,snapshotHash:reply.snapshotHash};
}
