import {expect,test} from 'vitest';
import {loadCityCandidate} from 'oot-content';
import {hash,replay} from 'oot-persistence';
import {commandLog,simulateSeed,verifyPack,verifyOrigins} from './src/city-panel.js';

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
    verifyOrigins(c,pack);
    const corrupt=(patch:Partial<typeof example>)=>({...pack,trials:pack.trials.map(x=>x===example?{...x,...patch}:x)});
    for(const patch of [{inSlot:35},{inSlot:0},{prefix:1},{slot:1}]){
        const changed=corrupt({origin:{...example.origin!,...patch}});
        expect(()=>verifyPack(changed,41,'chapter2')).toThrow();
        expect(()=>verifyOrigins(c,changed)).toThrow('REPLAY_ORIGIN');
    }
    expect(()=>verifyPack(corrupt({score:null}),41,'chapter2')).toThrow('INCOMPLETE_RUN');
    expect(()=>verifyPack(corrupt({reason:'unreached-bankrupt'}),41,'chapter2')).toThrow('INCOMPLETE_RUN');
    const x=example.score!;
    for(const patch of [{delta:x.delta+1,begin:x.begin-1},{margin:Infinity},{finish:NaN}])
        expect(()=>verifyPack(corrupt({score:{...x,...patch}}),41,'chapter2')).toThrow('INCONSISTENT_METRICS');
    example.origin={...example.origin!,hash:'changed'};
    expect(()=>verifyPack(pack,41,'chapter2')).toThrow('FORK_MISMATCH');
},45000);
