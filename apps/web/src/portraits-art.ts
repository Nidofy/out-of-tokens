export const portraitCharacters = [
    'bluewhale', 'qwen', 'llama', 'mistral', 'gpt', 'claude',
    'kimi', 'gemini', 'grok', 'glm', 'minimax', 'seedance',
] as const;

// Original public tuple remains stable for the archival catalog.
export const academyLooks=['claude','qwen','glm','gemini','grok'].map(id=>id+'_academy');
export const additionalRigs = [...academyLooks,'gpt_luna','gpt_terra','claude_fable','claude_haiku','gemini_helium','gemini_hydrogen','qwen_coder','kimi_k2','glm_air','mistral_large','gpt_astra_star','gpt_sol','claude_opus','gemini_neon','bluewhale_flash'];
const cast:readonly string[]=[...portraitCharacters,...additionalRigs];
function portraitPath(directory: 'base' | 'flagship' | 'avatars', id: string): string | null {
    if(academyLooks.includes(id))return './art/portraits/academy/'+id.slice(0,-8)+(directory==='avatars'?'-avatar.webp':'-base.webp');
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
    if(academyLooks.includes(id))return avatarPortraitArt(id);
    if (!cast.includes(id) || !portraitEmotions.some(state => state === emotion)) return null;
    return `./art/portraits/expressions/${id}-${emotion}.webp`;
}
