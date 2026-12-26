import { HostSaves, type SaveStorage } from './host-storage.js';
import type { StoredSave, WritePolicy } from './storage.js';
import { defaultSaveEncoder, matchesRevision } from './checkpoint-contract.js';
import type { CheckpointSnapshot, CheckpointReason, SaveEncoder, SaveStatus } from './checkpoint-contract.js';

type Pending = { snapshot: CheckpointSnapshot; policy: WritePolicy };
/** One coordinator per lineage. Dispose it after a successful switch; never reuse its CAS token. */
export class CheckpointCoordinator {
    private pending: Pending | null = null;
    private active: Promise<void> | null = null;
    private expectedRevision: number;
    // A cold import may have noncanonical whitespace. Keep its exact text only
    // while the imported revision remains current, never across a new command.
    private loadedHostText: string | undefined;
    // Keep only the uncertain host POST, including an older day boundary.
    // The current pending snapshot can already include later commands.
    private unconfirmed: { text: string; revision: number } | null = null;
    private reconciling = false;
    private status: SaveStatus;
    private listeners = new Set<(status: SaveStatus) => void>();
    private disposed = false;
    private lastBoundaryRevision = -1;
    private boundaries: { revision: number; commandCount: number }[] = [];
    private readonly external = () => this.pause('external-change');
    constructor(private readonly capture: () => CheckpointSnapshot, private readonly storage: SaveStorage,
        source: number | { loadedAuto: StoredSave }, private readonly encoder: SaveEncoder = defaultSaveEncoder) {
        const snapshot = capture();
        // Revision-only bindings include fresh sessions and manual switches.
        // Only a successful import of this very autosave acknowledges its contents.
        if (typeof source === 'number') {
            this.expectedRevision = source;
            this.status = { ...this.identity(snapshot), kind: 'idle' };
        } else {
            const row = source.loadedAuto;
            if (row.id !== 'auto' || !Number.isSafeInteger(row.revision) || row.revision < 1) throw Error('INVALID_AUTOSAVE');
            this.expectedRevision = row.revision;
            if (storage instanceof HostSaves) this.loadedHostText = row.text;
            this.status = { ...this.identity(snapshot), kind: 'saved', savedAt: row.savedAt };
        }
        storage.onExternalChange = this.external;
    }
    private identity(s: CheckpointSnapshot) {
        return { contract: s.contract, contentVersion: s.contentVersion, lineageId: s.lineageId, revision: s.revision };
    }
    get lineageId() { return this.status.lineageId; }
    get currentStatus(): SaveStatus { return { ...this.status }; }
    get canSwitchWithoutConfirm() { return this.status.kind !== 'paused' && this.status.kind !== 'error'; }
    private publish(status: SaveStatus) {
        this.status = status;
        // Subscriber failure must never turn a committed write into a storage failure.
        for (const listener of this.listeners) { try { listener({ ...status }); } catch { /* observer only */ } }
    }
    subscribe(fn: (status: SaveStatus) => void) { this.listeners.add(fn); fn(this.currentStatus); return () => { this.listeners.delete(fn); }; }
    pause(cause: 'external-change' | 'conflict' | 'auto-paused' = 'auto-paused') {
        this.publish({ ...this.status, kind: 'paused', cause });
    }
    enqueue(reason: CheckpointReason) {
        if (this.disposed) throw Error('COORDINATOR_DISPOSED');
        const snapshot = this.capture();
        if (snapshot.lineageId !== this.lineageId) throw Error('LINEAGE_CHANGED');
        if (snapshot.revision < this.status.revision) throw Error('STALE_CHECKPOINT');
        this.loadedHostText = undefined;
        const policy = reason === 'command' || reason === 'host-checkpoint' ? 'checkpoint' : 'boundary';
        // Preserve boundaries as log-prefix markers, not extra retained State snapshots.
        if (policy === 'boundary' && snapshot.revision > this.lastBoundaryRevision) {
            this.boundaries.push({revision:snapshot.revision,commandCount:snapshot.input.commands.length});
            this.lastBoundaryRevision=snapshot.revision;
        }
        this.pending = { snapshot, policy: 'checkpoint' };
        if (this.canSwitchWithoutConfirm) this.publish({ ...this.identity(snapshot), kind: 'dirty' });
        else this.publish({ ...this.status, revision: snapshot.revision });
        this.start();
    }
    private start() {
        if (this.active || this.reconciling || !this.pending || !this.canSwitchWithoutConfirm || this.disposed) return;
        // Yield the command handler. This is scheduling, not a claim of Worker execution.
        this.active = new Promise<void>(resolve => setTimeout(resolve, 0)).then(async () => {
            while (this.pending && this.canSwitchWithoutConfirm) {
                const boundary = this.boundaries.shift();
                const item: Pending = { snapshot:this.pending.snapshot, policy:boundary?'boundary':'checkpoint' };
                const identity = { ...this.identity(item.snapshot), revision:boundary?.revision??item.snapshot.revision };
                if (!boundary || boundary.revision === item.snapshot.revision) this.pending = null;
                this.publish({ ...this.status, kind: 'saving' });
                try {
                    const text = await this.encoder.encode(boundary ? {...item.snapshot.input,throughCommand:boundary.commandCount} : item.snapshot.input);
                    // External notification during encoding must prevent starting a stale write.
                    if (!this.canSwitchWithoutConfirm) { this.pending ??= item; if(boundary)this.boundaries.unshift(boundary); break; }
                    if (this.storage instanceof HostSaves)
                        this.unconfirmed ??= { text, revision: identity.revision };
                    this.expectedRevision = await this.storage.write('auto', text, this.expectedRevision, item.policy, { lineageId: this.lineageId });
                    this.unconfirmed = null;
                    if (this.canSwitchWithoutConfirm) this.publish(this.pending
                        ? { ...this.status, kind: 'dirty' }
                        : { ...identity, kind: 'saved', savedAt: Date.now() });
                } catch (error) {
                    this.pending ??= item;
                    if(boundary)this.boundaries.unshift(boundary);
                    const code = error instanceof Error ? error.message : 'STORAGE_WRITE_FAILED';
                    if (code === 'SAVE_CONFLICT') this.pause('conflict');
                    else this.publish({ ...this.status, kind: 'error', code, exportable: true });
                }
            }
        }).finally(() => { this.active = null; });
    }
    /** Save-and-close may be followed immediately by disposal. Acknowledge an
     * unchanged host save by reading it instead of rotating away two backups. */
    async checkpointHost(): Promise<SaveStatus> {
        if (!(this.storage instanceof HostSaves)) throw Error('NOT_HOST_STORAGE');
        if (this.active || this.pending) {
            const flushed = await this.drain();
            if (!this.canSwitchWithoutConfirm) return flushed;
        }
        if (this.status.kind === 'saved' && matchesRevision(this.status, this.capture())) {
            await this.reconcileHost();
            const checked = this.currentStatus;
            if (checked.kind === 'saved') return checked;
        }
        if (this.canSwitchWithoutConfirm) this.enqueue('host-checkpoint');
        return this.drain();
    }
    /** Compare against the last acknowledged CAS token. Listing slots is not an acknowledgement. */
    async reconcileHost(empty = false) {
        if (!(this.storage instanceof HostSaves)) throw Error('NOT_HOST_STORAGE');
        if (this.disposed) throw Error('COORDINATOR_DISPOSED');
        if (this.reconciling) throw Error('CHECKPOINT_PENDING');
        this.reconciling = true;
        try {
            if (this.active) await this.active;
            const before = this.capture();
            if (before.lineageId !== this.lineageId) throw Error('LINEAGE_CHANGED');
            const attempt = this.unconfirmed;
            const revision = attempt?.revision ?? before.revision;
            const loaded = matchesRevision(this.status, before) ? this.loadedHostText : undefined;
            if (empty && this.expectedRevision !== 0) throw Error('SAVE_CONFLICT');
            const result = empty
                ? { rows: await this.storage.reconcileEmpty(), revision: 0, committed: false }
                : await this.storage.reconcile('auto', this.expectedRevision,
                    attempt?.text ?? loaded ?? await this.encoder.encode(before.input));
            if (loaded !== undefined && !result.committed) throw Error('SAVE_CONFLICT');
            const live = this.capture();
            if (this.disposed || live.lineageId !== this.lineageId) throw Error('LINEAGE_CHANGED');
            if (result.committed) {
                this.boundaries = this.boundaries.filter(item => item.revision > revision);
                if (this.pending && this.pending.snapshot.revision <= revision) this.pending = null;
            }
            this.expectedRevision = result.revision;
            this.unconfirmed = null;
            const row = result.rows.find(r => r?.id === 'auto');
            if (result.committed && row && live.revision === revision) {
                // A read-only close is not a new save. Avoid triggering the UI's
                // post-save slot refresh just as the host unloads the frame.
                if (this.status.kind !== 'saved' || !matchesRevision(this.status, live) || this.status.savedAt !== row.savedAt)
                    this.publish({ ...this.identity(live), kind: 'saved', savedAt: row.savedAt });
            } else this.publish({ ...this.identity(live), kind: 'dirty' });
            return result;
        } catch (error) {
            if (error instanceof Error && error.message === 'SAVE_CONFLICT') this.pause('conflict');
            throw error;
        } finally {
            this.reconciling = false;
        }
    }
    async drain(): Promise<SaveStatus> {
        this.start();
        if (this.active) await this.active;
        return this.currentStatus;
    }
    async abandonPending(confirmed: true): Promise<void> {
        if (confirmed !== true || this.canSwitchWithoutConfirm) throw Error('ABANDON_NOT_ALLOWED');
        this.pending = null;
        this.boundaries = [];
        if (this.active) await this.active;
        this.pending = null;
        this.boundaries = [];
        this.unconfirmed = null;
    }
    async retry(): Promise<SaveStatus> {
        if (this.status.kind === 'paused') return this.currentStatus; // Never refresh CAS after conflict.
        if (this.status.kind === 'error') this.publish({ ...this.status, kind: 'dirty' });
        return this.drain();
    }
    dispose() {
        if (this.active || this.pending) throw Error('CHECKPOINT_PENDING');
        this.disposed = true;
        if (this.storage.onExternalChange === this.external) this.storage.onExternalChange = null;
        this.listeners.clear();
    }
}
