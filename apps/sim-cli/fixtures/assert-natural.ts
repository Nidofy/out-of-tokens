import { expect } from 'vitest';
import type { State } from 'oot-core';
import { hash } from 'oot-persistence';

// The 0.16.0 fixtures and their recorded hashes stay immutable. These traces
// don't issue overtime or earn extra rest. Check both complete states.
const current = new Map([
    ['build-2', 'e4c857f5740f8a286e53939bbdb1d0989cbabc651e9a54587782947314a9ac04'],
    ['guide-1', '8a0f2eb01f94a2f413558657aed15c50e218e5cecaf590232bf376c2e9099c02'],
]);

export function assertNatural(name: string, state: State, original: string) {
    expect(state.engineVersion).toBe('0.16.4');
    expect(hash({ ...state, engineVersion: '0.16.0' })).toBe(original);
    expect(hash(state)).toBe(current.get(name));
}
