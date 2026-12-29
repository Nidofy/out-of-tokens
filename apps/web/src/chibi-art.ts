import {additionalRigs} from './portraits-art.js';
export const chibiCharacters = [
    'bluewhale', 'qwen', 'llama', 'mistral', 'gpt', 'claude',
    'kimi', 'gemini', 'grok', 'glm', 'minimax', 'seedance',
] as const;
export const chibiFxIds = [
    'emote-focus', 'emote-sweat', 'emote-crash', 'emote-zzz',
    'emote-excited', 'emote-daze', 'prop-code_bit', 'prop-coffee_cup',
    'emote-slack', 'emote-anger', 'emote-dizzy', 'emote-heart', 'emote-alert', 'emote-spark',
    'prop-doc_page', 'prop-smoke_puff', 'prop-dust_step', 'prop-heal_leaf',
] as const;

export function hasChibiRig(characterId: string): boolean {
    return additionalRigs.includes(characterId)||chibiCharacters.some(id => id === characterId);
}

/** Academy workshop rigs ship with the UI 5.0 art drop under `art/ui5/chibi/characters/<id>_academy/`. */
export function chibiCharacterBase(characterId: string): string {
    return characterId.endsWith('_academy')
        ? `./art/ui5/chibi/characters/${characterId}/`
        : `./art/chibi/characters/${characterId}/`;
}

export function chibiRigPath(characterId: string): string | null {
    return hasChibiRig(characterId) ? `${chibiCharacterBase(characterId)}rig.json` : null;
}

export function chibiFxArt(id: string): string {
    const safeId = chibiFxIds.find(candidate => candidate === id) ?? 'emote-excited';
    return `./art/chibi/fx/${safeId}.webp`;
}
