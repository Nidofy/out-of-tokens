import type { Content, State } from 'oot-core';
import { createCheckpointWriter, saveBrowser, savePrefixBrowser } from 'oot-persistence/browser';
import type { MigrationSnapshot } from 'oot-persistence/browser';

export const EXPERIENCE_CONTRACT = 1 as const;
export interface RevisionIdentity {
    contract: typeof EXPERIENCE_CONTRACT;
    contentVersion: string;
    revision: number;
    lineageId: string;
}
export interface WorkerSnapshot extends RevisionIdentity { seed: number; state: State }
export interface SaveInput { content: Content; seed: number; commands: readonly unknown[]; state: State; throughCommand?: number; baseSnapshot?: MigrationSnapshot }
export interface CheckpointSnapshot extends WorkerSnapshot { input: SaveInput }
export interface SaveEncoder { encode(input: SaveInput): Promise<string> }
function encoder(write:ReturnType<typeof createCheckpointWriter>):SaveEncoder {
    return {encode: input => {
        const count = input.throughCommand;
        if(count===undefined&&!input.state)return Promise.reject(Error('STATE_LOG_MISMATCH'));
        if (count !== undefined && (!Number.isSafeInteger(count) || count < 0 || count > input.commands.length)) return Promise.reject(Error('INVALID_CHECKPOINT_PREFIX'));
        const commands = count === undefined ? [...input.commands] : input.commands.slice(0, count);
        return write(input.content,input.seed,commands,count===undefined?input.state:undefined,input.baseSnapshot);
    }};
}
export const defaultSaveEncoder=encoder((content,seed,commands,state,base)=>state
    ?saveBrowser(content,seed,commands,state,base):savePrefixBrowser(content,seed,commands,base));
export const createWorkerSaveEncoder=()=>encoder(createCheckpointWriter());
export function matchesRevision(a: RevisionIdentity, b: RevisionIdentity): boolean {
    return a.contract === b.contract && a.contentVersion === b.contentVersion && a.revision === b.revision && a.lineageId === b.lineageId;
}
export type CheckpointReason = 'command' | 'host-checkpoint' | 'day-end' | 'restart' | 'import' | 'load';
export type SaveStatus = RevisionIdentity & (
    | { kind: 'idle' | 'dirty' | 'saving' }
    | { kind: 'saved'; savedAt: number }
    | { kind: 'paused'; cause: 'external-change' | 'conflict' | 'auto-paused' }
    | { kind: 'error'; code: string; exportable: true }
);
