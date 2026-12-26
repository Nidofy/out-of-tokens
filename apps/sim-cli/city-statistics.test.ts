import {expect,test} from 'vitest';
import {comparisons,generator,holm,infer,resample} from './src/city-statistics.js';
import type {Sample} from './src/city-statistics.js';
import {policies} from './src/city-work-policy.js';

test('B01 · arithmetic in cents, both tails including ties and plus-one correction',()=>{
    const rng=generator(1);
    expect([rng(),rng(),rng()]).toEqual([270369,67634689,2647435461]);
    const swaps=[0,0,0,2**31,2**31,0,2**31,2**31],bootstrap=[0,0,0,2**31,2**31,2**31];
    const pair=resample([2,8],()=>bootstrap.shift()!,()=>swaps.shift()!,{bootstrap:3,permutations:4});
    expect(pair).toEqual({low:2,high:8,extreme:2,p:3/5});
    expect(swaps).toHaveLength(0);
    expect(()=>resample([.1],rng,rng)).toThrow('INVALID_CENTS');
    expect(resample([],rng,rng).p).toBe(1);
});
test('B01 · Holm step-down stops at the first miss and restores original order',()=>{
    const family=holm([.024,.001,.017,.025]);
    expect(family.map(x=>x.reject)).toEqual([false,true,false,false]);
    expect(family.map(x=>x.adjusted.toFixed(3))).toEqual(['0.051','0.004','0.051','0.051']);
    expect(holm([.025,.05]).map(x=>x.reject)).toEqual([true,true]);
});
test('B01 · 108 comparisons, per-seed pairing, censored input, fixed RNG consumption',()=>{
    const settings={...infer,bootstrap:100,permutations:1000};
    const rows:Sample[]=policies.flatMap((policy,i)=>[1,2,3].map(seed=>({
        seed,scenario:'chapter2',policy,delta:policy==='cash'&&seed===3?null:i*seed
    })));
    const pairs=comparisons(rows,[3,1,2],settings);
    expect(pairs).toHaveLength(108);
    expect(pairs[0]).toMatchObject({a:'blind',b:'cash',mean:1.5,median:1.5,n:2,missing:1});
    expect(pairs.slice(36).every(x=>x.n===0&&x.p===1&&!x.reject)).toBe(true);
    expect(comparisons([...rows].reverse(),[1,2,3],settings)).toEqual(pairs);
    expect(()=>comparisons(rows.concat(rows),[1],settings)).toThrow('DUPLICATE_RUN');
    expect(()=>comparisons(rows,[1,1],settings)).toThrow('REPEATED_SEED');
});
