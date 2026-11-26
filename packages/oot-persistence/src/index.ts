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
    const decoded = decodeSnapshotForMigration(text);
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
