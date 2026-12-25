import type { CityRng, CityStream } from './model.js';

// One implementation for both the original simulation and the six opt-in streams.
export function mix(n:number): number {
    n=Math.imul(n ^ (n >>> 16),0x21f0aaad);
    n=Math.imul(n ^ (n >>> 15),0x735a2d97);
    return (n ^ (n >>> 15)) >>> 0 || 1;
}
export function xorshift32(x:number): number {
    x ^= x << 13;
    x ^= x >>> 17;
    x ^= x << 5;
    return x >>> 0;
}
export function createCityRng(seed:number): CityRng {
    const stream=(salt:number)=>({cursor:mix(seed ^ salt),draws:0});
    return {
        market:stream(0x4d360001), rival:stream(0x4d360002), client:stream(0x4d360003),
        intel:stream(0x4d360004), defense:stream(0x4d360005), demo:stream(0x4d360006),
    };
}
export function drawCity(rng:CityRng, name:CityStream): number {
    const stream=rng[name];
    stream.cursor=xorshift32(stream.cursor);
    stream.draws++;
    return stream.cursor;
}
