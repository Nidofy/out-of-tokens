import {expect,test} from 'vitest';
import {loadCityCandidate} from 'oot-content';
import {hash,replay} from 'oot-persistence';
import {commandLog,simulateSeed,verifyPack} from './src/city-panel.js';

test('B01 · natural B2 pack is complete, replayable and rejects duplicates, omissions or drift',()=>{
    const c=loadCityCandidate(),pack=simulateSeed(c,41,'chapter2');
    verifyPack(pack,41,'chapter2');
    expect(pack.trials).toHaveLength(9);
    expect(pack.trials.every(x=>x.reason==='limit'&&x.score&&x.origin)).toBe(true);
    const example=pack.trials.find(x=>x.policy==='intel')!;
    const commands=commandLog(pack,example);
    expect(hash(replay(c,41,commands))).toBe(example.endHash);
    expect(hash(replay(c,41,commands.slice(0,example.origin!.prefix)))).toBe(example.origin!.hash);
    expect(()=>verifyPack({...pack,trials:pack.trials.slice(1)},41,'chapter2')).toThrow('MISSING_RUN');
    expect(()=>verifyPack({...pack,trials:[...pack.trials,example]},41,'chapter2')).toThrow('EXTRA_RUN');
    example.origin={...example.origin!,hash:'changed'};
    expect(()=>verifyPack(pack,41,'chapter2')).toThrow('FORK_MISMATCH');
},45000);
