import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {expect,it} from 'vitest';
import {loadCityCandidate} from 'oot-content';
import {createInitialState,dispatchCommand,engineVersion,isOutfitUnlocked,wardrobeView} from 'oot-core';
import {convertLegacyNode,hash,identifyLegacy,legacySources,restore,save} from 'oot-persistence';

const c=loadCityCandidate();
const samples=new Map<string,string>(JSON.parse(gunzipSync(readFileSync(
    new URL('../../../harness/m7/0210/native-sources.json.gz',import.meta.url))).toString()));
const scholars=['grok','claude','glm','gemini','qwen','bluewhale','kimi','minimax','seedance'];

it('exposes the same nine academy outfits through the legacy and modern commands',()=>{
    let s=createInitialState(c,730010);
    const all=Object.keys(c.campaign!.families!.familyId);
    for(const id of all)if(!s.actors.some(a=>a.id===id)){
        s.actors.push({...s.actors[0]!,id,version:c.versions.find(v=>v.character===id)!.id});
        s.campaign!.relations[id]=structuredClone(s.campaign!.relations.qwen!);
    }
    const initial=structuredClone(s);
    for(const character of all){
        const eligible=scholars.includes(character);
        expect(isOutfitUnlocked(s,c,character,'academy')).toBe(eligible);
        const before=hash(s);
        const old=dispatchCommand(s,{type:'staff',action:'academy',character,enabled:true},c);
        const current=dispatchCommand(s,{type:'staff',action:'outfit',character,outfit:'academy'},c);
        expect(hash(s)).toBe(before);
        if(!eligible){
            expect(old.error).toBeTruthy();
            expect(current.error).toBe('OUTFIT_LOCKED');
            expect(old.state).toBe(s);expect(current.state).toBe(s);
        }else{
            expect(old.error).toBeNull();expect(current.error).toBeNull();
            expect(current.state).toEqual(old.state);
            s=current.state;
        }
    }
    expect(wardrobeView(s,c)!.outfits).toMatchObject(Object.fromEntries(scholars.map(id=>[id,'academy'])));
    expect(s.campaign!.duty!.academy!.slice().sort()).toEqual(scholars.slice().sort());
    expect(s.rng).toEqual(initial.rng);
    expect(s.ledger).toEqual(initial.ledger);
});

it('binds 0.20.1 to the sealed product, and preserves an in-flight native log and wardrobe',async()=>{
    const text=samples.get('0.20.1/wardrobe')!;
    expect(legacySources).toHaveLength(10);
    expect(identifyLegacy(text)).toEqual({
        sourceEngine:'0.20.1',sourceSHA:'39dbef58c7330eb5a5500a9c9efddaab6d845d51',
        sourceContent:'m7-seasons',sourceContentHash:'1ae8d9348115d68469ad3879d52a59af3f5b72bcb2213196424a7dcba77fb830',
        sourceRulesHash:'3bb3f3d5cf1962d4201478b662cbe6e721cb540688aca3e497a217e76e9332c9',
        targetEngine:engineVersion,targetContent:c.version,protocol:1,mapping:4
    });
    for(const patch of [{contentHash:'0'.repeat(64)},{rulesHash:'0'.repeat(64)},{engineVersion:'0.20.2'}])
        expect(()=>identifyLegacy(JSON.stringify({...JSON.parse(text),...patch}))).toThrow('INCOMPATIBLE_SAVE');
    for(const name of ['wardrobe','computer','metro-success']){
        const raw=samples.get('0.20.1/'+name)!;
        const {state,baseSnapshot,converted}=await convertLegacyNode(c,raw);
        expect(state.contentVersion).toBe(c.version);
        expect(hash({...state,engineVersion:'0.20.1',contentVersion:'m7-seasons'})).toBe(JSON.parse(raw).stateHash);
        expect(hash(restore(c,converted).state)).toBe(hash(state));
        const cmd={type:'office',action:'decorTheme',era:'studio',vinylTrack:'jade_canal'} as const;
        const next=dispatchCommand(state,cmd,c);
        expect(next.error).toBeNull();
        expect(hash(restore(c,save(c,state.seed,[cmd],next.state,baseSnapshot)).state)).toBe(hash(next.state));
        expect(hash(baseSnapshot.v2!.fullState)).toBe(JSON.parse(raw).stateHash);
    }
},30000);
