import assert from 'node:assert/strict';
import {expect,test} from 'vitest';
import {fixture} from './city-fixture.js';
import {cloneForPlanning,cloneCity,cloneJob} from './src/city/clone.js';

function walk(source:unknown,copy:unknown){
    if(source===null||typeof source!=='object'){expect(copy).toBe(source);return}
    expect(Object.getPrototypeOf(copy)).toBe(Object.getPrototypeOf(source));
    expect(source).not.toBe(copy);
    expect(Object.keys(copy as object)).toEqual(Object.keys(source));
    for(const k of Object.keys(source))walk(Reflect.get(source,k),Reflect.get(copy as object,k));
}
test('A04 · archived state stays detached down to empty arrays, inherited-name keys and optional properties',()=>{
    const {s}=fixture(),city=s.campaign!.city!;
    const source=JSON.parse('{"__proto__":{"count":2},"constructor":{"count":3}}');
    Object.assign(city.assets,{archived:{templateFamily:'old',remaining:0,evidenceIds:[]}});
    Object.defineProperty(city.assets,'__proto__',{value:source,enumerable:true});
    const copy=cloneForPlanning(s),snapshot=cloneCity(city);
    // Match the data descriptor called 'constructor' as a normal key.
    assert.deepStrictEqual(copy,s);
    assert.deepStrictEqual(snapshot,city);
    expect(Object.getPrototypeOf(snapshot.assets)).toBe(Object.prototype);
    expect(Object.hasOwn(snapshot.assets,'__proto__')).toBe(true);
    walk(s,copy);walk(city,snapshot);
    expect(s.jobs.length).toBeGreaterThan(0);
    for(const job of s.jobs){
        const j=cloneJob(job);
        expect(j).toStrictEqual(job);walk(job,j);
    }
});
