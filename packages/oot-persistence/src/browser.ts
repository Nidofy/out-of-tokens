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
    // Capture before the first await so later UI commands cannot alter this save.
    const log = structuredClone(commands), snapshotState = structuredClone(state), base = baseSnapshot ? structuredClone(baseSnapshot) : undefined;
    const migSnapshot = extractMigrationSnapshot(snapshotState);
    const [replayed, stateHash, contentHash, rulesHash, snapshotHash] = await Promise.all([
        hashBrowser(replay(c, seed, log, base)),
        hashBrowser(snapshotState),
        hashBrowser(c),
        hashRulesBrowser(c),
        hashBrowser(migSnapshot),
    ]);
    if (replayed !== stateHash)
        throw Error('STATE_LOG_MISMATCH');
    return encode(c, seed, log, contentHash, stateHash, {
        rulesHash,
        snapshot: migSnapshot,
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
    const decoded = decodeSnapshotForMigration(text);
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
