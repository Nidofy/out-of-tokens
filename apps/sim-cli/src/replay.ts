import { readFileSync } from 'node:fs';
import { loadContent } from 'oot-content';
import { restore, hash } from 'oot-persistence';
import type { Content } from 'oot-core';

export function verifiedReplay(c: Content, text: string) {
    const r = restore(c, text);
    const digest = hash(r.state);
    return { ...r, digest, message: 'REPLAY_OK ' + digest + ' slot=' + r.state.absoluteSlot };
}

if (import.meta.main) {
    try {
        console.log(verifiedReplay(loadContent(), readFileSync(process.argv[2] ?? 'saves/manual.json', 'utf8')).message);
    }
    catch (e) {
        console.error(e);
        process.exitCode = 1;
    }
}
