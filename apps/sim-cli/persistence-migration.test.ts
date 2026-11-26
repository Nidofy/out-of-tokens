import { describe, expect, it } from 'vitest';
import { IDBFactory } from 'fake-indexeddb';
import { loadFullContent } from 'oot-content';
import { createInitialState, dispatchCommand } from 'oot-core';
import { hash, hashRules, migrateSave, restore, save } from 'oot-persistence';
import { migrateSaveBrowser, restoreBrowser, saveBrowser } from 'oot-persistence/browser';
import { BrowserSaves, CheckpointCoordinator, GameSession, switchImportedSession } from 'oot-platform';

describe('Persistence rulesHash decoupling & cross-version snapshot inheritance', () => {
    it('loads saves seamlessly when narrative/localization copy changes without altering simulation rules', async () => {
        const baseContent = loadFullContent();
        let state = createInitialState(baseContent, 42);
        const commands = [
            { type: 'accept', job: '0-0' },
            { type: 'assign', job: '0-0', team: [{ character: 'qwen', role: 'worker', mode: 'cloud' }] },
            { type: 'advance' },
        ];
        for (const cmd of commands) {
            const res = dispatchCommand(state, cmd, baseContent);
            expect(res.error).toBeNull();
            state = res.state;
        }
        const savedText = save(baseContent, 42, commands, state);

        // Mutate pure narrative / UI copy across commissions, stories, and living barks
        const copyEdited = structuredClone(baseContent);
        copyEdited.commissions[0]!.title = '全新润色标题（修错别字）';
        copyEdited.commissions[0]!.descriptionEn = 'Polished English commission copy.';
        copyEdited.events[0]!.title = '事件标题文案修订';
        copyEdited.campaign!.stories![0]!.text = '重写后的羁绊剧情段落，数值完全未变。';
        copyEdited.campaign!.living!.barks.qwen!.stage.morning[0] = ['早安，新台词！', 'Morning, updated line!'];

        expect(hash(copyEdited)).not.toBe(hash(baseContent));
        expect(hashRules(copyEdited)).toBe(hashRules(baseContent));

        // Both Node and Browser restore accept the save and reproduce the exact stateHash
        const restoredNode = restore(copyEdited, savedText);
        expect(hash(restoredNode.state)).toBe(hash(state));

        const restoredWeb = await restoreBrowser(copyEdited, savedText);
        expect(hash(restoredWeb.state)).toBe(hash(state));

        // Changing actual numerical rules changes rulesHash and still triggers INCOMPATIBLE_SAVE on strict restore
        const ruleEdited = structuredClone(baseContent);
        ruleEdited.commissions[0]!.reward += 50;
        expect(hashRules(ruleEdited)).not.toBe(hashRules(baseContent));
        expect(() => restore(ruleEdited, savedText)).toThrow('INCOMPATIBLE_SAVE');
    });

    it('rejects malformed non-hex contentHash tampering even when rulesHash is present', async () => {
        const c = loadFullContent();
        const s = createInitialState(c, 7);
        const text = await saveBrowser(c, 7, [], s);
        const tampered = JSON.parse(text) as Record<string, unknown>;
        tampered.contentHash = 'obsolete-content';
        await expect(restoreBrowser(c, JSON.stringify(tampered))).rejects.toThrow('INCOMPATIBLE_SAVE');
    });

    it('migrates studio progression across engine/rule versions via verified snapshot and supports subsequent commands & restart', async () => {
        const oldContent = structuredClone(loadFullContent());
        const sessionOld = new GameSession(oldContent, 11);
        expect(sessionOld.send({ type: 'campaign', action: 'chat', id: 'qwen' }).error).toBeNull();
        expect(sessionOld.send({ type: 'campaign', action: 'gift', id: 'bluewhale', target: 'rice-bento' }).error).toBeNull();
        expect(sessionOld.send({ type: 'campaign', action: 'tea', id: 'all' }).error).toBeNull();
        const exported = await sessionOld.exportSave();

        // Simulate an engine / balance rule upgrade
        const raw = JSON.parse(exported) as Record<string, unknown>;
        raw.engineVersion = '0.15.0-legacy';
        raw.contentVersion = 'm5-0-legacy';
        const legacyText = JSON.stringify(raw, null, 2);

        const nextContent = structuredClone(loadFullContent());
        nextContent.commissions[0]!.workload += 10;

        // Strict restore still explicitly refuses cross-engine replay
        expect(() => restore(nextContent, legacyText)).toThrow('INCOMPATIBLE_SAVE');

        // Explicit snapshot migration verifies snapshotHash and carries over durable progression
        const migratedNode = migrateSave(nextContent, legacyText);
        const migratedWeb = await migrateSaveBrowser(nextContent, legacyText);
        expect(hash(migratedNode.state)).toBe(hash(migratedWeb.state));
        expect(migratedNode.state.campaign!.research).toBe(sessionOld.view.campaign!.research);
        expect(migratedNode.state.campaign!.relations.qwen!.affinity).toBe(sessionOld.view.campaign!.relations.qwen!.affinity);

        // Tampering with snapshot cash is caught by snapshotHash verification
        const forged = JSON.parse(legacyText) as { snapshot: { cash: number } };
        forged.snapshot.cash = 999999;
        expect(() => migrateSave(nextContent, JSON.stringify(forged))).toThrow('HASH_MISMATCH');

        // Full GameSession + CheckpointCoordinator lifecycle after migration (including new commands & restart)
        const storage = new BrowserSaves('migrated-run', new IDBFactory());
        const liveSession = new GameSession(nextContent, 1);
        const coord = new CheckpointCoordinator(() => liveSession.checkpointSnapshot(), storage, 0);

        const switched = await switchImportedSession(liveSession, coord, legacyText, { migrate: true });
        expect(switched.migrated).toBe(true);

        const nextCoord = new CheckpointCoordinator(() => liveSession.checkpointSnapshot(), storage, 0);
        expect(liveSession.send({ type: 'accept', job: '0-0' }).error).toBeNull();
        nextCoord.enqueue('command');
        expect((await nextCoord.drain()).kind).toBe('saved');

        // Re-importing the post-migration save works via normal importSave!
        const postMigrationText = (await storage.read('auto'))!.text;
        const reloadSession = new GameSession(nextContent, 99);
        await reloadSession.importSave(postMigrationText);
        expect(reloadSession.view.jobs.find(j => j.id === '0-0')?.status).toBe('accepted');
        expect(reloadSession.view.campaign!.research).toBe(sessionOld.view.campaign!.research);

        // Advancing multiple commands on a migrated session encodes & replays cleanly without STATE_LOG_MISMATCH
        expect(liveSession.send({ type: 'assign', job: '0-0', team: [{ character: 'qwen', role: 'worker', mode: 'cloud' }] }).error).toBeNull();
        expect(liveSession.send({ type: 'advance' }).error).toBeNull();
        const afterAdvanceSave = await liveSession.exportSave();
        const restoredAfterAdvance = await restoreBrowser(nextContent, afterAdvanceSave);
        expect(hash(restoredAfterAdvance.state)).toBe(hash(liveSession.workerSnapshot().state));

        nextCoord.dispose();
        await storage.close();
    });
});
