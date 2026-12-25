import {test,expect} from 'vitest';
import {readFileSync} from 'node:fs';
import {classifyColdStartError} from './src/use-game.js';
import {protectedSource,readLegacyFile} from './src/legacy-transfer.js';
import {campaignContent,content} from './src/content.js';
import {hashBrowser,restoreBrowser} from 'oot-persistence/browser';
import type {StoredSave} from 'oot-platform';

test('A11 · incompatible autosave retains migration, unrelated startup errors only allow export',()=>{
    expect(classifyColdStartError(Error('INCOMPATIBLE_SAVE'))).toMatchObject({
        kind:'incompatible-save',held:true,storageUnavailable:false,migratable:true});
    for(const e of [Error('HASH_MISMATCH'),Error('STORAGE_BLOCKED'),'INCOMPATIBLE_SAVE',null])
        expect(classifyColdStartError(e)).toMatchObject({kind:'storage-unavailable',storageUnavailable:true,migratable:false});
});
const fixture=(name:string)=>readFileSync(new URL('../../harness/m6/scenarios/'+name+'.json',import.meta.url),'utf8');
test('A01 · standalone browser and CLI use identical full content, original loader is isolated',async()=>{
    const c=campaignContent(),start=fixture('start');
    expect(await hashBrowser(c)).toBe(JSON.parse(start).contentHash);
    expect(content.version).toBe('office-2');
    await expect(restoreBrowser(content,start)).rejects.toThrow('INCOMPATIBLE_SAVE');
    const r=await restoreBrowser(c,fixture('success'));
    expect(r.state.absoluteSlot).toBe(149);
});
test('A11 · protect the exact legacy record across rotations, never just the old slot label',async()=>{
    const text=fixture('start'),v=JSON.parse(text).baseSnapshot.v2;
    const raw=JSON.stringify(JSON.parse(readFileSync(new URL('../../tools/m6-legacy-export/fixtures.json',import.meta.url),'utf8'))['0.16.4'].loss);
    const original:StoredSave={id:'backup-4',text:raw,revision:9,savedAt:1};
    const meta={sourceHash:v.sourceTextHash,slot:'auto' as const,revision:9};
    const rows:StoredSave[]=[{...original,id:'auto',text:'unrelated'},original];
    expect(await protectedSource(meta,rows)).toEqual(original);
    expect(await protectedSource({...meta,slot:'file'},rows)).toBeNull();
    expect(await protectedSource({...meta,slot:'manual-1'},rows)).toBeNull();
    expect(await protectedSource(meta,rows.slice(0,1))).toBeNull();
    await expect(protectedSource({...meta,sourceHash:''},rows)).rejects.toThrow('MIGRATION_STALE');
    expect(await readLegacyFile(new File([raw],'source.json'))).toBe(raw);
    await expect(readLegacyFile(new File([new Uint8Array([0xff])],'bad.json'))).rejects.toThrow();
});
