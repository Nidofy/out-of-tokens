import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { createInitialState, dispatchCommand, engineVersion } from 'oot-core';
import type { State } from 'oot-core';
import { loadFullContent } from 'oot-content';
import { hash, hashRules, save, restore } from 'oot-persistence';

const c=loadFullContent();
import {loadCityCandidate} from 'oot-content';
const m7=JSON.parse(readFileSync(new URL('../../harness/m7/0210/vectors-'+engineVersion+'.json',import.meta.url),'utf8'));
const seasons=JSON.parse(readFileSync(new URL('../../harness/m7/vectors-0.19.0.json',import.meta.url),'utf8'));
test('M7 standalone campaign identity',()=>{
    const expanded=loadCityCandidate();
    expect(m7).toMatchObject({engineVersion,contentVersion:expanded.version,contentHash:hash(expanded),rulesHash:hashRules(expanded)});
    expect(seasons.engineVersion).toBe('0.19.0');
    expect(seasons.contentVersion).toBe('m7-seasons');
    expect(m7.contentVersion).toBe('m8-living-world');
    for(const key of ['contentHash','rulesHash'])expect(m7[key]).not.toBe(seasons[key]);
});
const old=JSON.parse(readFileSync(new URL('../../harness/m6/R01/b43179d/contract-24ab/before/traces.json',import.meta.url),'utf8'));
const release=JSON.parse(readFileSync(new URL('../../harness/m6/R51a/30f0373/vectors-01/expected.json',import.meta.url),'utf8'));
const patch=JSON.parse(readFileSync(new URL('../../harness/m6/scenarios/vectors-0.17.1.json',import.meta.url),'utf8'));
const expected=JSON.parse(readFileSync(new URL('../../harness/m6/R10/df87a9f/precomputed.json',import.meta.url),'utf8'));

test('A02 same-version save roundtrip, reject previous and development engines',()=>{
    const s=createInitialState(c,41), text=save(c,41,[],s);
    expect(restore(c,text).state).toEqual(s);
    for(const engineVersion of ['0.16.0','0.16.4','0.17.0-dev.r10','0.17.0','0.17.1','0.17.5','0.18.0','0.18.5','0.19.0','0.19.1','0.20.0','0.20.1']) {
        const legacy=JSON.stringify({...JSON.parse(text),engineVersion});
        expect(()=>restore(c,legacy)).toThrow('INCOMPATIBLE_SAVE');
    }
    expect(engineVersion).toBe('0.21.0');
});

test('A01 unchanged complete campaign and rule fingerprints',()=>{
    expect(hash(c)).toBe(old.contentHash);
    expect(hashRules(c)).toBe(old.rulesHash);
    expect(hash({...c,version:'wrong'})).not.toBe(old.contentHash);
    expect(c.campaign).not.toHaveProperty('city');
});

for(const id of ['build-2','guide-1','restart']) {
    test('A02 exact version-only projection, first divergent prefix: '+id,()=>{
        const trace=old.traces[id], actual:string[]=[],patched:string[]=[],prev:string[]=[],dev:string[]=[];
        const priorSeasons:string[]=[];
        const verify=(s:State,i:number)=>{
            if(hash({...s,engineVersion:old.engineVersion})!==trace.steps[i].state) throw Error(id+' prefix '+i);
        };
        let s=createInitialState(c,trace.seed);
        for(let i=0;i<trace.steps.length;i++){
            if(i){
                const result=dispatchCommand(s,trace.commands[i-1],c);
                if(result.error) throw Error(id+' prefix '+i+': '+result.error);
                s=result.state;
            }
            verify(s,i);
            if(i===1) {
                const drift=structuredClone(s);
                drift.rng.board++;
                expect(()=>verify(drift,i)).toThrow(id+' prefix 1');
            }
            dev.push(hash({...s,engineVersion:'0.17.0-dev.r10'}));
            prev.push(hash({...s,engineVersion:'0.17.0'}));
            patched.push(hash({...s,engineVersion:'0.17.1'}));
            priorSeasons.push(hash({...s,engineVersion:seasons.engineVersion}));
            actual.push(hash(s));
        }
        expect({length:dev.length,digest:hash(dev),final:dev.at(-1)}).toEqual(expected.projected[id]);
        expect({length:prev.length,digest:hash(prev),final:prev.at(-1)}).toEqual(release.projected[id]);
        expect({length:patched.length,digest:hash(patched),final:patched.at(-1)}).toEqual(patch.projected[id]);
        expect({length:priorSeasons.length,digest:hash(priorSeasons),final:priorSeasons.at(-1)}).toEqual(seasons.projected[id]);
        expect({length:actual.length,digest:hash(actual),final:actual.at(-1)}).toEqual(m7.projected[id]);
    },30000);
}
