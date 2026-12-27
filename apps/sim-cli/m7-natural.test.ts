import {expect,it} from 'vitest';
import {createInitialState} from 'oot-core';
import {loadCityCandidate} from 'oot-content';
import {hash,restore,save} from 'oot-persistence';
import {restoreBrowser} from 'oot-persistence/browser';
import {chapterStarts,episode} from './src/city-episode.js';
import {policyFor} from './src/city-market-policy.js';

it('M7 natural cash opening and live bid decisions survive a full save and both replay hosts',async()=>{
    const c=loadCityCandidate(),seed=710011;
    const {run,starts}=chapterStarts(c,createInitialState(c,seed),2);
    expect(run.error).toBeNull();
    expect(run.reason).toBe('reached');
    const start=starts.get(2)!;
    const next=episode(c,start,100,policyFor('intel'));
    expect(next.error).toBeNull();
    expect(next.reason).toBe('limit');
    expect(next.commands.some(cmd=>cmd.type==='city'&&cmd.action==='scout')).toBe(true);
    expect(next.commands.some(cmd=>cmd.type==='city'&&cmd.action==='submit-bid')).toBe(true);
    const out=save(c,seed,start.prefix.concat(next.commands),next.state);
    expect(hash(restore(c,out).state)).toBe(hash(next.state));
    expect(hash((await restoreBrowser(c,out)).state)).toBe(hash(next.state));
},20000);
