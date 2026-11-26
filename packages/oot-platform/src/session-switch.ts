import type { GameSession } from './session.js';
import type { CheckpointCoordinator } from './checkpoint.js';

/** A owns confirmation/export UI. Caller creates a fresh coordinator with an explicitly read CAS revision. */
export async function switchImportedSession(session: GameSession, coordinator: CheckpointCoordinator,
    text: string, options: { lineageId?: string; confirmed?: true; migrate?: boolean } = {}): Promise<{ lineageId: string; saved: false; migrated?: true }> {
    const unlock = session.lockCommands();
    try {
        // Decode/replay first: a bad import must not abandon any queued progress.
        let commit: () => void;
        let migrated = false;
        try {
            commit = await session.prepareImport(text, options.lineageId);
        } catch (err) {
            if (options.migrate && err instanceof Error && err.message === 'INCOMPATIBLE_SAVE') {
                commit = await session.prepareMigrationImport(text, options.lineageId);
                migrated = true;
            } else {
                throw err;
            }
        }
        if (coordinator.canSwitchWithoutConfirm) {
            const status = await coordinator.drain();
            if (status.kind !== 'saved' && status.kind !== 'idle') throw Error('SWITCH_REQUIRES_CONFIRMATION');
        } else {
            if (options.confirmed !== true) throw Error('SWITCH_REQUIRES_CONFIRMATION');
            await coordinator.abandonPending(true);
        }
        commit();
        coordinator.dispose();
        return { lineageId: session.lineageId, saved: false, ...(migrated ? { migrated: true as const } : {}) };
    } finally { unlock(); }
}
