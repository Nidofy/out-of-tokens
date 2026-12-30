import {readFileSync} from 'node:fs';
import {loadCityCandidate} from 'oot-content';
import {convertLegacyNode,applyMigrationSnapshot} from 'oot-persistence';
import { describe, expect, it } from 'vitest';
import { IDBFactory } from 'fake-indexeddb';
import { loadFullContent } from 'oot-content';
import { capacityForCompute, createInitialState, dispatchCommand } from 'oot-core';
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

        expect(()=>restore(candidate,legacyText)).toThrow('INCOMPATIBLE_SAVE');
        expect(()=>migrateSave(candidate,legacyText)).toThrow('INCOMPATIBLE_SAVE');
        await expect(migrateSaveBrowser(candidate,legacyText)).rejects.toThrow('INCOMPATIBLE_SAVE');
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

const originals=JSON.parse(readFileSync(new URL('../../tools/m6-legacy-export/fixtures.json',import.meta.url),'utf8'));
const candidate=loadCityCandidate();

describe.each(['0.16.0','0.16.4'])('original %s, isolated export',version=>{
    const input=(name:string)=>JSON.stringify(originals[version][name]);
    it('normalizes both historic branches once and keeps project proof without route or jobs',async()=>{
        for(const name of ['win','loss']){
            const text=input(name);
            expect(()=>restore(candidate,text)).toThrow('INCOMPATIBLE_SAVE');
            await expect(restoreBrowser(candidate,text)).rejects.toThrow('INCOMPATIBLE_SAVE');
            const {state,baseSnapshot,converted}=await convertLegacyNode(candidate,text);
            const p=state.campaign!;
            expect(state).toMatchObject({absoluteSlot:126,cash:5440.52,loan:0,electricity:0,quota:16.92});
            expect(p.office).toMatchObject({nextId:8,reservations:{},revision:0});
            expect(p.office!.items).toHaveLength(7);
            expect(p.office!.items.filter(i=>i.slot?.startsWith('work-'))).toHaveLength(4);
            expect(p.completedProjectIds).toContain('incubator');
            expect(p.projects).toEqual({});
            expect(p.city!.achievements.legacyWin).toBe(name==='win');
            expect(p.city!.lastResolvedSlot).toBe(126);
            expect(Object.keys(p.city!.tenders)).toEqual(['city:1:1']);
            expect(state.jobs).toHaveLength(5);
            expect(state.jobs.every(j=>j.posted===126&&j.status==='posted')).toBe(true);
            expect(state.rng.board).toBe(createInitialState(candidate,state.seed).rng.board);
            expect(hash(restore(candidate,converted).state)).toBe(hash(state));
            expect(hash((await restoreBrowser(candidate,converted)).state)).toBe(hash(state));
            const session=new GameSession(candidate,42);
            await session.importSave(converted);
            expect(session.view.projects.find(x=>x.id==='incubator')).toMatchObject({completed:true,route:null,job:null});
            for(const action of ['project-start','project-next']){
                const r=dispatchCommand(state,{type:'campaign',action,id:'incubator',target:'build'},candidate);
                expect(r.error).toBeTruthy();expect(r.state).toBe(state);
            }
            expect(session.send({type:'advance'}).error).toBeNull();
            expect(hash(restore(candidate,await session.exportSave()).state)).toBe(hash(session.workerSnapshot().state));
            expect(baseSnapshot.v2.sourceEngine).toBe(version);
            const wrong=JSON.parse(converted);
            wrong.baseSnapshot.v2.phase=true;
            expect(()=>restore(candidate,JSON.stringify(wrong))).toThrow('HASH_MISMATCH');
            wrong.migrationVersion=3;
            await expect(restoreBrowser(candidate,JSON.stringify(wrong))).rejects.toThrow('INCOMPATIBLE_SAVE');
        }
    });
    it('keeps the verified pre-city state through play without reactivating its jobs or debts',async()=>{
        const text=input('advance'),{state,baseSnapshot}=await convertLegacyNode(candidate,text);
        const original=JSON.parse(text),archive=baseSnapshot.v2.sourceArchive!;
        expect(hash(archive)).toBe(original.stateHash);
        expect(archive).toMatchObject({engineVersion:version,loan:5000});
        expect(state.loan).toBe(0);
        const command={type:'advance'},next=dispatchCommand(state,command,candidate);
        const log=save(candidate,state.seed,[command],next.state,baseSnapshot);
        for(const copy of [restore(candidate,log),await restoreBrowser(candidate,log)])
            expect(hash(copy.baseSnapshot!.v2!.sourceArchive)).toBe(original.stateHash);
        const wrong=JSON.parse(log);
        wrong.baseSnapshot.v2.sourceArchive.cash+=1;
        wrong.baseSnapshotHash=hash(wrong.baseSnapshot);
        expect(()=>restore(candidate,JSON.stringify(wrong))).toThrow('HASH_MISMATCH');
        await expect(restoreBrowser(candidate,JSON.stringify(wrong))).rejects.toThrow('HASH_MISMATCH');
    });
    it('settles principal, holds balances, bills week before inherited debt, and replays without a second charge',async()=>{
        for(const [name,slot,cash] of [['week',27,2700],['debt',55,-7600]] as const){
            const {state,baseSnapshot}=await convertLegacyNode(candidate,input(name));
            expect(state.absoluteSlot).toBe(slot);
            const command={type:'advance'},r=dispatchCommand(state,command,candidate);
            expect(r.error).toBeNull();
            expect(r.state.cash).toBe(cash);
            expect(r.state.ledger.map(e=>e.reason)).toEqual(slot===55?['weekly','inherited-debt']:['weekly']);
            const stored=save(candidate,state.seed,[command],r.state,baseSnapshot);
            expect(hash((await restoreBrowser(candidate,stored)).state)).toBe(hash(r.state));
        }
        const {state,baseSnapshot}=await convertLegacyNode(candidate,input('advance'));
        expect(state.cash).toBe(5000);
        expect(baseSnapshot.v2).toMatchObject({cashCents:1027390,loanCents:500000,advanceCents:27390,netCents:500000});
    });
    it('rejects fake, inconsistent, unverifiable and summary-only inputs',async()=>{
        const raw=JSON.parse(input('advance'));
        const trial=(patch:object)=>convertLegacyNode(candidate,JSON.stringify({...raw,...patch}));
        for(const p of [{engineVersion:'0.16.1'},{rulesHash:'0'.repeat(64)},{contentVersion:'m0.6-1'},{contentHash:'0'.repeat(64)}])
            await expect(trial(p)).rejects.toThrow('INCOMPATIBLE_SAVE');
        for(const p of [{baseSnapshot:raw.snapshot},{commands:null},{stateHash:undefined}])
            await expect(trial(p)).rejects.toThrow('MIGRATION_UNAVAILABLE');
        const forged={...raw.snapshot,cash:1e7};
        for(const p of [{engineVersion:version==='0.16.0'?'0.16.4':'0.16.0'},{snapshot:forged,snapshotHash:hash(forged)},
            {commands:[]},{snapshotHash:'0'.repeat(64)},{stateHash:'0'.repeat(64)}])
            await expect(trial(p)).rejects.toThrow('HASH_MISMATCH');
        expect((await trial({rulesHash:undefined,snapshot:undefined,snapshotHash:undefined})).state.cash).toBe(5000);
    },15000);
    it('commits only the confirmed empty manual slot with source and destination CAS',async()=>{
        const db=new BrowserSaves('migration-cas',new IDBFactory()),signal=new AbortController();
        try{
            const text=input('advance'),{converted}=await convertLegacyNode(candidate,text);
            for(let i=0;i<7;i++)await db.write('auto',text,i,'boundary',{lineageId:'old-'+i});
            const before=await db.list(),source=(await db.read('backup-1'))!;
            const commit=(s:typeof source|string,id='new')=>db.writeMigration('manual-1',converted,id,s,()=>true,signal.signal);
            await expect(commit({...source,revision:source.revision+1})).rejects.toThrow('SAVE_CONFLICT');
            await expect(commit({...source,meta:{lineageId:'changed'}})).rejects.toThrow('SAVE_CONFLICT');
            await expect(commit(text+' ')).rejects.toThrow('HASH_MISMATCH');
            expect(await db.list()).toEqual(before);
            const results=await Promise.allSettled([commit(source),commit(source,'race')]);
            expect(results.filter(r=>r.status==='fulfilled')).toHaveLength(1);
            expect((await db.list()).slice(1)).toEqual(before.slice(1));
            expect((await db.read('manual-1'))!.meta!.migration!.slot).toBe('backup-1');
            await expect(commit(source)).rejects.toThrow('SAVE_CONFLICT');
            await db.write('auto',input('win'),7);
            await expect(db.writeMigration('manual-2',converted,'new',source,()=>true,signal.signal)).rejects.toThrow('SAVE_CONFLICT');
            signal.abort();
            await expect(db.writeMigration('manual-2',converted,'new',text,()=>true,signal.signal)).rejects.toThrow('MIGRATION_STALE');
            expect(await db.read('manual-2')).toBeNull();
        }finally{await db.close()}
    });
});


it('checks all compute levels, unpaid power, inventory, credentials, clock, and next chapter window',async()=>{
    const {baseSnapshot}=await convertLegacyNode(candidate,JSON.stringify(originals['0.16.4'].advance));
    for(const [compute,capacity] of [120,600,800,3000,10000,24000].entries())for(const enabled of [true,false]){
        expect(capacityForCompute(candidate,compute)).toBe([120,200,800,3000,10000,24000][compute]);
        const snap=structuredClone(baseSnapshot);
        snap.campaign!.hardware.compute=compute;
        if(enabled)snap.campaign!.software.push('vllm');
        snap.v2.electricityCents=321;snap.v2.netCents-=321;snap.cash=4996.79;
        snap.v2.graceWeek=0;
        snap.v2.office.items.push({id:'f6',kind:'basic',slot:null});
        snap.v2.office.nextId++;
        const s=applyMigrationSnapshot(candidate,snap);
        expect(s).toMatchObject({cash:4996.79,loanGraceWeek:0,electricity:0,localCapacity:capacity});
        expect(s.campaign!.office!.items[5]!.slot).toBeNull();
        expect(s.loanGraceUntil).toBeUndefined();
        expect(hash(restore(candidate,save(candidate,s.seed,[],s,snap)).state)).toBe(hash(s));
    }
    for(const patch of [{nextId:5},{items:[{id:'f1',kind:'basic',slot:'server-1'}]},
        {items:[{id:'f1',kind:'basic',slot:null},{id:'f1',kind:'basic',slot:null}]}]){
        const snap=structuredClone(baseSnapshot);Object.assign(snap.v2.office,patch);
        expect(()=>applyMigrationSnapshot(candidate,snap)).toThrow('MIGRATION_UNAVAILABLE');
    }
    for(const patch of [{sourceAbsoluteSlot:56},{bankrupt:true},{debtDue:57},{chatLog:{missing:1}},{advanceCents:0}]){
        const snap=structuredClone(baseSnapshot);Object.assign(snap.v2,patch);
        expect(()=>applyMigrationSnapshot(candidate,snap)).toThrow('MIGRATION_UNAVAILABLE');
    }
    const current=await convertLegacyNode(candidate,JSON.stringify(originals['0.16.0'].loss));
    const third=structuredClone(current.baseSnapshot);
    third.campaign!.chapter=3;third.v2.qualified=false;
    const s=applyMigrationSnapshot(candidate,third);
    expect(s.campaign!.fallback!.anchor).toBe(126);
    expect(s.campaign!.city!.lastResolvedSlot).toBe(126);
    expect(s.jobs).toHaveLength(5);
    expect(s.rng.board).toBe(createInitialState(candidate,s.seed).rng.board);
});

it('0.17.1 · BrowserSaves.list reads all slots in one readonly transaction and applyV2 syncs endless challenge fields',async()=>{
    const factory=new IDBFactory();
    const db=new BrowserSaves('single-tx-list',factory);
    try{
        const raw=JSON.stringify(originals['0.16.4'].advance);
        const {converted,baseSnapshot}=await convertLegacyNode(candidate,raw);
        await db.write('manual-1',converted,0);
        const inner=(db as unknown as {db:Promise<IDBDatabase>}).db;
        const handle=await inner;
        let txCalls=0;
        const origTx=handle.transaction.bind(handle);
        handle.transaction=((...args:Parameters<IDBDatabase['transaction']>)=>{
            txCalls++;
            return origTx(...args);
        }) as IDBDatabase['transaction'];
        const rows=await db.list();
        expect(txCalls).toBe(1);
        expect(rows).toHaveLength(9);
        expect(rows.find(r=>r?.id==='manual-1')?.text).toBe(converted);

        const endlessSnap=structuredClone(baseSnapshot);
        endlessSnap.campaign!.ending='independent';
        endlessSnap.campaign!.endless=true;
        const endlessState=applyMigrationSnapshot(candidate,endlessSnap);
        expect(endlessState.campaign!.finale!.challengeWeek).toBe(Math.floor(endlessSnap.v2.sourceAbsoluteSlot/28));
        expect(endlessState.campaign!.finale!.endlessAt).toBe(endlessSnap.v2.sourceAbsoluteSlot);
    }finally{await db.close();}
});

it('keeps city prose outside rules and seals rules, content versions and actual parameters',async()=>{
    const edited=structuredClone(candidate);
    edited.campaign!.city!.organizations[0]!.name+=' revised';
    expect(hashRules(edited)).toBe(hashRules(candidate));
    const text=await saveBrowser(candidate,9,[],createInitialState(candidate,9));
    expect(restore(edited,text).state.seed).toBe(9);
    edited.campaign!.city!.rules!.hearing.energyPerAttendee++;
    expect(hashRules(edited)).not.toBe(hashRules(candidate));
    expect(()=>restore(edited,text)).toThrow('INCOMPATIBLE_SAVE');
    await expect(restoreBrowser(candidate,JSON.stringify({...JSON.parse(text),rulesHash:'0'.repeat(64)}))).rejects.toThrow('INCOMPATIBLE_SAVE');
});

it('keeps a full legacy inventory editable without raising the purchase limit',async()=>{
    const {baseSnapshot}=await convertLegacyNode(candidate,JSON.stringify(originals['0.16.4'].advance));
    for(const n of [62,63,64]){
        const snap=structuredClone(baseSnapshot),office=snap.v2.office;
        snap.campaign!.hardware.compute=1;
        while(office.items.length<n)office.items.push({id:'f'+office.nextId++,kind:'basic',slot:null});
        const s=applyMigrationSnapshot(candidate,snap),o=s.campaign!.office!;
        expect(o.items).toHaveLength(n+2);
        const upgrade={type:'office',revision:o.revision,items:o.items.map(i=>i.slot==='work-1'?{...i,kind:'standard'}:i)};
        const next=dispatchCommand(s,upgrade,candidate);expect(next.error).toBeNull();
        const text=save(candidate,s.seed,[upgrade],next.state,snap);
        expect(hash(restore(candidate,text).state)).toBe(hash(next.state));
        expect(hash((await restoreBrowser(candidate,text)).state)).toBe(hash(next.state));
        const buy={...upgrade,revision:o.revision+1,items:[...upgrade.items,{id:'new:1',kind:'basic',slot:null}]};
        const rejected=dispatchCommand(next.state,buy,candidate);
        expect(rejected.error).toBe('INVALID_OFFICE');expect(rejected.state).toBe(next.state);
    }
});

it('includes harness gates, policy pairs, seasons and facility chapters in the M7 rule fingerprint',()=>{
    const original=hashRules(candidate);
    const copy=structuredClone(candidate);
    copy.campaign!.studio!.harnesses[0]!.effect+=' revised';
    expect(hashRules(copy)).toBe(original);
    for(const apply of [
        (p:NonNullable<typeof candidate.campaign>)=>p.studio!.harnesses[0]!.rp++,
        (p:NonNullable<typeof candidate.campaign>)=>p.studio!.policies[0]!.pair+='-changed',
        (p:NonNullable<typeof candidate.campaign>)=>p.studio!.plugins[0]!.season++,
        (p:NonNullable<typeof candidate.campaign>)=>p.office!.catalog[0]!.minChapter=3,
    ]){
        const next=structuredClone(candidate);
        apply(next.campaign!);
        expect(hashRules(next)).not.toBe(original);
    }
});
