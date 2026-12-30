import {readFileSync} from 'node:fs';
import {engineVersion} from 'oot-core';
import { expect } from 'vitest';
import type { State } from 'oot-core';
import { hash } from 'oot-persistence';

// The 0.16.0 fixtures and their recorded hashes stay immutable. These traces
// don't issue overtime or earn extra rest. Check all three complete states.
const current = new Map([
    ['build-2', 'e4c857f5740f8a286e53939bbdb1d0989cbabc651e9a54587782947314a9ac04'],
    ['guide-1', '8a0f2eb01f94a2f413558657aed15c50e218e5cecaf590232bf376c2e9099c02'],
]);

// Precomputed on unchanged 0.16.4 by replacing only engineVersion (R10 evidence).
const r10 = new Map([
    ['build-2', '92e1ab75790e5bfa3a8e7d1d877c339c56f178b535372f334851246876be3ba8'],
    ['guide-1', 'bc0cc7d38fd881ac338951682a626ab842f939d94c7c2d2e3d82bcc9c072f658'],
]);

const release = new Map([
    ['build-2', 'b689097fccba7e1edee0441baa7bf6199a3d0fb8ac55efc83bb52086d7b06dda'],
    ['guide-1', '3d84d407ba6a4ad0e1577d768291e4ea5bf2a65733d7c5db1b5ce2825d5466ff'],
]);

const patch = new Map([
    ['build-2', 'c5dc2a4a2624aca1d32fedc24d3ce032fbc5112fb426d10aab6478a86c435ce8'],
    ['guide-1', 'b2a16f2166047754410d56fd12fc1c66ed75d17a48bfd3cd00440f76de45a24a'],
]);

export function assertNatural(name: string, state: State, original: string) {
    expect(state.engineVersion).toBe(engineVersion);
    const m7=JSON.parse(readFileSync(new URL('../../../harness/m7/0210/vectors-'+engineVersion+'.json',import.meta.url),'utf8'));
    expect(hash({ ...state, engineVersion: '0.16.0' })).toBe(original);
    expect(hash({ ...state, engineVersion: '0.16.4' })).toBe(current.get(name));
    expect(hash({ ...state, engineVersion:'0.17.0-dev.r10' })).toBe(r10.get(name));
    expect(hash({ ...state, engineVersion:'0.17.0' })).toBe(release.get(name));
    expect(hash({...state,engineVersion:'0.17.1'})).toBe(patch.get(name));
    expect(hash(state)).toBe(m7.projected[name].final);
}
