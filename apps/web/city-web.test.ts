import {test,expect} from 'vitest';
import {readFileSync} from 'node:fs';
import {classifyColdStartError} from './src/use-game.js';
import {protectedSource,readSaveFile,readLegacyFile,shouldReleaseHeldAuto} from './src/legacy-transfer.js';
import {cityTitle,crewPortraitChain,orgEmblemArt,pickFulfilledActor,preemptedPairMember,resolveHearingMood,showOnTimeThanks} from './src/city-desk.js';
import {defaultMemberMode} from './src/commission-workbench.js';
import {restoreDialogFocus,saveSlotRows} from './src/dialog.js';
import {nextFeedback} from './src/presentation-events.js';
import {resolveReasonCopy} from './src/experience-ui-copy.js';
import {filterValidLastTeamMembers} from './src/experience-ui-state.js';
import {createSaveEncoder} from './src/save-encoder-host.js';
import {campaignContent,content} from './src/content.js';
import {digestText,hashBrowser,restoreBrowser} from 'oot-persistence/browser';
import type {CityPreview,CityPublicView,GameView,StoredSave} from 'oot-platform';

test('A11 · incompatible autosave retains migration, unrelated startup errors only allow export',()=>{
    expect(classifyColdStartError(Error('INCOMPATIBLE_SAVE'))).toMatchObject({
        kind:'incompatible-save',held:true,storageUnavailable:false,migratable:true});
    for(const e of [Error('HASH_MISMATCH'),Error('STORAGE_BLOCKED'),'INCOMPATIBLE_SAVE',null])
        expect(classifyColdStartError(e)).toMatchObject({kind:'storage-unavailable',storageUnavailable:true,migratable:false});
});
const fixture=(name:string)=>readFileSync(new URL('../../harness/m7/scenarios/metro/'+name+'.json',import.meta.url),'utf8');
test('A01 · standalone browser and CLI use identical full content, original loader is isolated',async()=>{
    const c=campaignContent(),start=fixture('start');
    expect(await hashBrowser(c)).toBe(JSON.parse(start).contentHash);
    expect(content.version).toBe('office-2');
    await expect(restoreBrowser(content,start)).rejects.toThrow('INCOMPATIBLE_SAVE');
    const r=await restoreBrowser(c,fixture('success'));
    expect(r.state.absoluteSlot).toBe(149);
});
test('A11 · unreadable files fail before parsing on both import paths',async()=>{
    const text=fixture('start');
    expect(await readSaveFile(new File([text],'valid.json'))).toBe(text);
    for(const read of [readSaveFile,readLegacyFile]){
        const missing=()=>Promise.reject(new DOMException('local file detail','NotFoundError'));
        const bad=(size:number)=>Object.defineProperty(
            Object.assign(new File(['{}'],'missing.json'),{text:missing,arrayBuffer:missing}),'size',{value:size});
        await expect(read(bad(8000000))).rejects.toThrow(/^SAVE_FILE_UNREADABLE$/);
        for(const size of [0,8000001])await expect(read(bad(size))).rejects.toThrow(/^INVALID_SAVE_SIZE$/);
        await expect(read(new File(['{}'],'ok.json'))).resolves.toBe('{}');
    }
    await expect(readLegacyFile(new File([new Uint8Array([0xff])],'bad.json'))).rejects.toThrow(/^BAD_JSON$/);
});
test('A11 · protect the exact legacy record across rotations, never just the old slot label',async()=>{
    const text=fixture('start'),v=JSON.parse(text).baseSnapshot.v2;
    const fixtures=JSON.parse(readFileSync(new URL('../../tools/m6-legacy-export/fixtures.json',import.meta.url),'utf8'));
    const raw=JSON.stringify(fixtures['0.16.4'].loss);
    const otherRaw=JSON.stringify(fixtures['0.16.0'].week);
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

    // R15-T4-01: loading a migrated backup-1 while auto holds a different 0.16 save must keep auto held.
    const autoLegacy:StoredSave={id:'auto',text:raw,revision:1,savedAt:1};
    const backupLegacy:StoredSave={id:'backup-1',text:otherRaw,revision:1,savedAt:1};
    const backupHash=await digestText(otherRaw);
    expect(await shouldReleaseHeldAuto(true,backupLegacy,autoLegacy,backupHash)).toBe(false);
    expect(await shouldReleaseHeldAuto(true,autoLegacy,autoLegacy,v.sourceTextHash)).toBe(true);
    expect(await shouldReleaseHeldAuto(false,backupLegacy,autoLegacy,backupHash)).toBe(true);
    expect(await shouldReleaseHeldAuto(true,null,autoLegacy,v.sourceTextHash)).toBe(false);
});
test('R15-T4-02/03/04 · on-time praise guard, localized city errors, cloud-only mode, held rotating slot guard',()=>{
    const baseCity={
        orgs:[{orgId:'book-house',publicHistory:[{tenderId:'city:1:1',slot:154,winnerOrgId:'player',delivery:'on-time'}]}]
    } as unknown as CityPublicView;
    const lateCity={
        orgs:[{orgId:'book-house',publicHistory:[{tenderId:'city:1:1',slot:155,winnerOrgId:'player',delivery:'late'}]}]
    } as unknown as CityPublicView;
    const row={orgId:'book-house',tenderId:'city:1:1'};
    expect(showOnTimeThanks(baseCity,row,{outcome:'fulfilled',slot:154},{deadline:154})).toBe(true);
    expect(showOnTimeThanks(lateCity,row,{outcome:'fulfilled',slot:155},{deadline:154})).toBe(false);
    expect(showOnTimeThanks(baseCity,row,{outcome:'selected',slot:150},{deadline:154})).toBe(false);

    for(const code of ['NO_WORKSTATION','NO_MEETING_SEAT','HARD_CONSTRAINT','DEMO_CLOSED','STALE_ROUND','OFFER_EXPIRED','FALLBACK_INELIGIBLE']){
        expect(cityTitle(code,false)).not.toBe(code);
        expect(cityTitle(code,true)).not.toBe(code);
    }
    expect(defaultMemberMode(['cloud'],true)).toBe('cloud');
    expect(defaultMemberMode(['local','cloud'],true)).toBe('local');
    expect(defaultMemberMode(['local','cloud'],false)).toBe('cloud');
    expect(defaultMemberMode(['local'],false)).toBe('local');

    const recs:StoredSave[]=[
        {id:'auto',text:'{}',revision:1,savedAt:1},
        {id:'backup-1',text:'{}',revision:1,savedAt:1},
        {id:'manual-1',text:'{}',revision:1,savedAt:1}
    ];
    const heldRows=saveSlotRows(recs,false,true);
    expect(heldRows.find(r=>r.id==='auto')?.canLoad).toBe(false);
    expect(heldRows.find(r=>r.id==='backup-1')?.canLoad).toBe(false);
    expect(heldRows.find(r=>r.id==='manual-1')?.canLoad).toBe(true);

    const coldErr={id:1,code:'INCOMPATIBLE_SAVE',target:{surface:'global' as const},error:true,receipt:null};
    const savesErr={id:2,code:'INCOMPATIBLE_SAVE',target:{surface:'saves' as const},error:true,receipt:null};
    const savesOk={id:3,code:'SAVED',target:{surface:'saves' as const},error:false,receipt:null};
    expect(nextFeedback(coldErr,savesErr,true)).toBe(savesErr);
    expect(nextFeedback(coldErr,savesOk,true)).toBe(coldErr);
});
test('R16 · zero-byte existing org emblem mapping, portrait fallback chain, preemption & S6/S7 helpers',()=>{
    expect(orgEmblemArt('book-house')).toBe('./art/story/client-book-zhou.webp');
    expect(orgEmblemArt('tea-chain')).toBe('./art/story/client-tea-lin.webp');
    expect(orgEmblemArt('budget')).toBe('./art/cards/rival-budget.webp');
    expect(orgEmblemArt('boutique')).toBe('./art/cards/rival-boutique.webp');
    for(const [id,asset] of [['museum','curator-su'],['infra','tech-yan'],['commons','oss-zhe'],['launch','vc-lu']] as const){
        expect(orgEmblemArt(id)).toBe('./art/story/client-'+asset+'.webp');
        expect(cityTitle(id,true)).not.toBe(id);
        expect(cityTitle(id,false)).not.toBe(cityTitle(id,true));
    }
    expect(orgEmblemArt('wrapper')).toBe('./art/cards/rival-wrapper.webp');
    expect(orgEmblemArt('collective')).toBeNull();
    expect(orgEmblemArt('constructor')).toBeNull();
    expect(orgEmblemArt('unknown-org')).toBeNull();

    // R16-T4-02: expression (deferred) falls back to default avatar (core)
    expect(crewPortraitChain('bluewhale','focused')).toEqual([
        './art/portraits/expressions/bluewhale-focused.webp',
        './art/portraits/avatars/bluewhale.webp'
    ]);

    // R16-T4-03: detect single-slot pair preemption by lexicographic worker ID order
    expect(preemptedPairMember('qwen','mistral',1)).toBe('qwen');
    expect(preemptedPairMember('mistral','qwen',1)).toBe('qwen');
    expect(preemptedPairMember('kimi','qwen',2)).toBeNull();
    expect(preemptedPairMember('qwen','',1)).toBeNull();

    // R16-T4-04: fulfilled receipt picks executing actor over actors[0]; hearing mood routes happy/flustered/focused
    const mockView={
        actors:[{id:'bluewhale'},{id:'kimi'},{id:'qwen'}],
        jobs:[{id:'job:city:1:1',team:[{character:'kimi'},{character:'qwen'}]}],
        resources:[{job:'job:city:1:1',character:'qwen'}]
    } as unknown as Pick<GameView,'actors'|'jobs'|'resources'>;
    expect(pickFulfilledActor(mockView,{jobId:'job:city:1:1'},[{character:'qwen'}])).toBe('kimi');
    expect(pickFulfilledActor({...mockView,jobs:[]},{jobId:'job:city:1:1'},[])).toBe('qwen');
    expect(pickFulfilledActor({...mockView,jobs:[],resources:[]},undefined,[{character:'qwen'}])).toBe('qwen');
    expect(pickFulfilledActor({...mockView,jobs:[],resources:[]},undefined,[])).toBe('bluewhale');

    const okPreview=[{signability:{canSignNow:true,slackAfter:0}}] as unknown as Pick<CityPreview,'signability'>[];
    const negSlack=[{signability:{canSignNow:true,slackAfter:-1}}] as unknown as Pick<CityPreview,'signability'>[];
    const blocked=[{signability:{canSignNow:false,slackAfter:1}}] as unknown as Pick<CityPreview,'signability'>[];
    expect(resolveHearingMood(500,'verified',okPreview)).toBe('happy');
    expect(resolveHearingMood(500,'none',okPreview)).toBe('focused');
    expect(resolveHearingMood(500,'verified',negSlack)).toBe('flustered');
    expect(resolveHearingMood(500,'verified',blocked)).toBe('flustered');
    expect(resolveHearingMood(-10,'verified',okPreview)).toBe('flustered');
});

test('R20-F01 · old development rules are rejected before any command is replayed',async()=>{
    const text=readFileSync(new URL('../../harness/m6/R20fix/91ab3f4/t4-01/8d38153-u154.json',import.meta.url),'utf8');
    await expect(restoreBrowser(campaignContent(),text)).rejects.toThrow('INCOMPATIBLE_SAVE');
});

test('0.17.1 · stacked dialog focus, localized city error codes, localOnly last-team reuse, and save encoder fallback',async()=>{
    // M6-REV-03: closing nested dialog restores focus to parent trigger or parent dialog heading, never stranding on body.
    const focused:string[]=[];
    const makeEl=(id:string,opts:{connected?:boolean;blocked?:boolean;containsActive?:boolean;heading?:{id:string}}={})=>{
        const heading=opts.heading?{isConnected:true,closest:()=>null,focus:()=>focused.push(opts.heading!.id),getClientRects:()=>[1]}:null;
        return {
            isConnected:opts.connected??true,
            closest:()=>opts.blocked?{}:null,
            focus:()=>focused.push(id),
            contains:()=>!!opts.containsActive,
            querySelector:()=>heading
        };
    };
    const parentTrigger=makeEl('parent-trigger');
    const parentDialog=makeEl('parent-dialog',{heading:{id:'parent-heading'}});
    expect(restoreDialogFocus(parentTrigger,null,[parentDialog])).toBe(parentTrigger);
    expect(focused).toEqual(['parent-trigger']);
    // If previous trigger is detached or inside inert/closed dialog, focus topmost open dialog heading instead.
    const inertTrigger=makeEl('inert-trigger',{blocked:true});
    restoreDialogFocus(inertTrigger,null,[parentDialog]);
    expect(focused.at(-1)).toBe('parent-heading');
    // If a replacement modal already owns focus, do not steal it.
    const replacement=makeEl('replacement',{containsActive:true});
    expect(restoreDialogFocus(parentTrigger,null,[replacement])).toBeNull();
    expect(focused).toHaveLength(2);

    // M6-REV-12: every city error code resolves to localized ZH and EN copy.
    for(const code of ['STALE_TENDER','ALREADY_SCOUTED','INVALID_PRICE','INVALID_OPTION','SPEAKER_REQUIRED',
        'CONTRACT_EXISTS','INVALID_CONTRACT','LEGACY_BID_DISABLED','ASSET_MISMATCH','ASSET_NO_SAVING','ASSET_EMPTY',
        'ASSET_ALREADY_USED','EVIDENCE_REQUIRED','ALREADY_VERIFIED','ADVANCE_LIMIT','STALE_LEAD','UNKNOWN_LEAD',
        'LEAD_CLOSED','INSUFFICIENT_ENERGY','NOT_ENOUGH_ENERGY','NO_OFFICE']){
        expect(resolveReasonCopy(code,false)).not.toBe(code);
        expect(resolveReasonCopy(code,true)).not.toBe(code);
    }

    // M6-REV-13: localOnly last-team reuse converts dual-mode members to local and drops cloud-only members.
    const mockView={
        campaign:{chapter:2,software:[]},
        actors:[
            {id:'qwen',busy:false,location:'workshop',modes:['local','cloud']},
            {id:'claude',busy:false,location:'workshop',modes:['cloud']}
        ]
    } as unknown as GameView;
    const reused=filterValidLastTeamMembers([
        {character:'qwen',role:'worker',mode:'cloud'},
        {character:'claude',role:'reviewer',mode:'cloud'}
    ],mockView,true);
    expect(reused.valid).toEqual([{character:'qwen',role:'worker',mode:'local'}]);
    expect(reused.dropped).toEqual(['claude']);

    // M6-REV-15: save encoder terminates failed worker on onmessageerror / postMessage throw and rejects after dispose.
    const origWorker=globalThis.Worker;
    let terminated=0;
    const saved=JSON.parse(fixture('start'));
    const input={content:campaignContent(),seed:saved.seed,commands:[],state:(await restoreBrowser(campaignContent(),fixture('start'))).state,baseSnapshot:saved.baseSnapshot};
    try{
        globalThis.Worker=class FakeWorker{
            onmessage:((e:MessageEvent)=>void)|null=null;
            onerror:((e:Event)=>void)|null=null;
            onmessageerror:((e:MessageEvent)=>void)|null=null;
            postMessage(){queueMicrotask(()=>this.onmessageerror?.({} as MessageEvent));}
            terminate(){terminated++;}
        } as unknown as typeof Worker;
        const enc1=createSaveEncoder();
        const text1=await enc1.encode(input);
        expect(JSON.parse(text1).engineVersion).toBe('0.18.0');
        expect(terminated).toBe(1);
        enc1.dispose();
        await expect(enc1.encode(input)).rejects.toThrow('ENCODER_DISPOSED');

        globalThis.Worker=class ThrowingWorker{
            onmessage:((e:MessageEvent)=>void)|null=null;
            onerror:((e:Event)=>void)|null=null;
            onmessageerror:((e:MessageEvent)=>void)|null=null;
            postMessage(){throw Error('DATA_CLONE_ERROR');}
            terminate(){terminated++;}
        } as unknown as typeof Worker;
        const enc2=createSaveEncoder();
        const text2=await enc2.encode(input);
        expect(text2).toBe(text1);
        expect(terminated).toBe(2);
        enc2.dispose();
    }finally{
        globalThis.Worker=origWorker;
    }
});
