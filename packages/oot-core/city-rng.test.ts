import { expect, test } from 'vitest';
import { createCityRng, drawCity } from './src/city/rng.js';
import type { CityStream } from './src/city/model.js';

const keys: CityStream[]=['market','rival','client','intel','defense','demo'];
// Frozen R01 vectors, independent of the code generating the streams.
const initial=[125026141,4006182752,1120054131,2064429805,1567939776,2864005820];
const first=[1671218481,3850822066,3795112965,1199434981,461064566,1589295725];
const second=[2624163116,262606890,1849508799,2798060341,954448860,924109910];

test('A02 exact uint32 vectors, salt cancellation and per-stream counters',()=>{
    const rng=createCityRng(41);
    expect(Object.keys(rng)).toEqual(keys);
    expect(keys.map(k=>rng[k].cursor)).toEqual(initial);
    expect(keys.map(k=>drawCity(rng,k))).toEqual(first);
    expect(keys.map(k=>drawCity(rng,k))).toEqual(second);
    expect(keys.map(k=>rng[k].draws)).toEqual([2,2,2,2,2,2]);
    expect(keys.map(k=>rng[k].cursor)).toEqual(second);
    expect(createCityRng(0x4d360001).market).toEqual({cursor:1,draws:0});
    const resumed=JSON.parse(JSON.stringify(rng));
    for(const k of keys) expect(drawCity(resumed,k)).toBe(drawCity(rng,k));
});

test.each(keys)('A02 only %s advances',stream=>{
    const rng=createCityRng(41), base=structuredClone(rng);
    expect(drawCity(rng,stream)).toBe(first[keys.indexOf(stream)]);
    for(const k of keys) if(k!==stream) expect(rng[k]).toEqual(base[k]);
    expect(rng[stream].draws).toBe(1);
});
