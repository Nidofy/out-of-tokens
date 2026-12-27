export const portraitCharacters = [
    'bluewhale', 'qwen', 'llama', 'mistral', 'gpt', 'claude',
    'kimi', 'gemini', 'grok', 'glm', 'minimax', 'seedance',
] as const;

// Original public tuple remains stable for the archival catalog.
export const additionalRigs = ['gpt_astra_star','gpt_sol','claude_opus','gemini_neon','bluewhale_flash'];
const cast:readonly string[]=[...portraitCharacters,...additionalRigs];
function portraitPath(directory: 'base' | 'flagship' | 'avatars', id: string): string | null {
    return cast.includes(id) ? `./art/portraits/${directory}/${id}.webp` : null;
}

export function basePortraitArt(id: string): string | null {
    return portraitPath('base', id);
}

export function flagshipPortraitArt(id: string): string | null {
    return portraitPath('flagship', id);
}

export function avatarPortraitArt(id: string): string | null {
    return portraitPath('avatars', id);
}

export const portraitEmotions = ['happy', 'flustered', 'focused'] as const;

export function expressionAvatarArt(id: string, emotion: string): string | null {
    if (!cast.includes(id) || !portraitEmotions.some(state => state === emotion)) return null;
    return `./art/portraits/expressions/${id}-${emotion}.webp`;
}
