import {legacyRequest,verifyLegacyAsset,finishLegacy} from './browser.js';
import type {LegacyAsset,LegacyResponse} from './legacy-export.js';
import {identifyLegacy} from './legacy-export.js';
import { createHash } from 'node:crypto';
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

export const hash = (value: unknown) => createHash('sha256').update(stable(value)).digest('hex');
export const hashRules = (c: Content) => hash(simulationContent(c));

export function save(c: Content, seed: number, commands: unknown[], state: State, baseSnapshot?: MigrationSnapshot): string {
    if (hash(replay(c, seed, commands, baseSnapshot)) !== hash(state))
        throw Error('STATE_LOG_MISMATCH');
    const snapshot = extractMigrationSnapshot(state);
    return encode(c, seed, commands, hash(c), hash(state), {
        rulesHash: hashRules(c),
        snapshot,
        ...(baseSnapshot?.v2?{baseSnapshotHash:hash(baseSnapshot)} : {}),
        snapshotHash: hash(snapshot),
        ...(baseSnapshot ? { baseSnapshot } : {}),
    });
}

export function restore(c: Content, text: string): {
    state: State;
    commands: unknown[];
    baseSnapshot?: MigrationSnapshot;
} {
    const data = decode(c, text, hash(c), hashRules(c));
    if(data.baseSnapshot?.v2&&hash(data.baseSnapshot)!==data.baseSnapshotHash) throw Error('HASH_MISMATCH');
    const v=data.baseSnapshot?.v2;
    if(v&&hash(v.mapping===2?v.sourceArchive??null:v.fullState??null)!==v.sourceStateHash)throw Error('HASH_MISMATCH');
    const state = replay(c, data.seed, data.commands, data.baseSnapshot);
    if (hash(state) !== data.stateHash)
        throw Error('HASH_MISMATCH');
    return { state, commands: data.commands, ...(data.baseSnapshot ? { baseSnapshot: data.baseSnapshot } : {}) };
}

export function migrateSave(c: Content, text: string): {
    state: State;
    baseSnapshot: MigrationSnapshot;
    fromEngineVersion: string;
    fromContentVersion: string;
} {
    if(c.campaign?.city?.rules){
        identifyLegacy(text);
        throw Error('MIGRATION_UNAVAILABLE');
    }
    const decoded = decodeSnapshotForMigration(text);
    if(decoded.snapshot.v2)throw Error('MIGRATION_UNAVAILABLE');
    if (hash(decoded.snapshot) !== decoded.snapshotHash)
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


// Node uses the same closed browser bundle, in a fresh worker with no current-game imports.
// The local build manifest is a trusted release input, never a field in the save.
export async function convertLegacyNode(c:Content,text:string,timeoutMs?:number) {
    const {readFile}=await import('node:fs/promises');
    const {Worker}=await import('node:worker_threads');
    const request=await legacyRequest(c,text,crypto.randomUUID());
    const root=new URL('../../../apps/web/dist/',import.meta.url);
    const manifest=JSON.parse(await readFile(new URL('offline-assets.json',root),'utf8'));
    const asset=manifest.legacy.find((x:LegacyAsset)=>x.sourceSHA===request.source.sourceSHA) as LegacyAsset|undefined;
    if(!asset||!/^assets\/legacy\/[a-f0-9]{12}\/[a-f0-9]{64}\.js$/.test(asset.path))throw Error('MIGRATION_UNAVAILABLE');
    const bytes=Uint8Array.from(await readFile(new URL(asset.path,root))).buffer;
    await verifyLegacyAsset(request.source,asset,bytes);
    const bootstrap="const {parentPort}=require('node:worker_threads');globalThis.self=globalThis;"+
        "self.postMessage=x=>parentPort.postMessage(x);parentPort.on('message',data=>self.onmessage({data}));\n";
    const worker=new Worker(bootstrap+new TextDecoder().decode(bytes),{eval:true,execArgv:[]});
    try{
        const reply=await new Promise<LegacyResponse>((resolve,reject)=>{
            // A multi-season native log can contain 12k+ commands and a full receipt journal.
            const limit=timeoutMs??(request.source.mapping===4&&text.length>256_000?90_000:15_000);
            const timer=setTimeout(()=>reject(Error('MIGRATION_TIMEOUT')),limit);
            worker.once('message',r=>{clearTimeout(timer);resolve(r)});
            worker.once('error',()=>{clearTimeout(timer);reject(Error('MIGRATION_UNAVAILABLE'))});
            worker.postMessage(request);
        });
        return await finishLegacy(c,request,reply);
    }finally{await worker.terminate()}
}
