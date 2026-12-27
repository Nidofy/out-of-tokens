export const furnitureKinds = ['basic', 'standard', 'whiteboard', 'coffee', 'sofa', 'server', 'dining', 'reading'] as const;
export const decorPropIds = [
    'decor-studio_cat', 'decor-monstera_pot', 'decor-token_jar', 'decor-vinyl_player',
    'decor-ramen_cart', 'decor-bento_board', 'decor-book_trolley', 'decor-library_owl',
] as const;

type Layer = 'back' | 'front';
const layers: Record<typeof furnitureKinds[number], readonly Layer[]> = {
    basic: ['back', 'front'],
    standard: ['back', 'front'],
    whiteboard: ['back'],
    coffee: ['back'],
    sofa: ['back'],
    server: ['back'],
    dining: ['front'],
    reading: ['front'],
};

export const studioFurniture:Readonly<Record<string,readonly Layer[]>>={
    'dual-coder':['back','front'],'ergo-creative':['back','front'],'focus-pod':['back','front'],
    'arch-board':['back'],'espresso-bar':['back'],'nap-pod':['back'],'rice-cooker':['back'],'cat-tree':['back'],
    'mini-node':['back'],'gpu-rack':['back'],'liquid-rack':['back'],'quantum-cluster':['back']
};
export function furnitureLayerArt(kind: string, layer: Layer): string | null {
    if(Object.hasOwn(studioFurniture,kind))return studioFurniture[kind]!.includes(layer)?'./art/furniture/'+kind+'-'+layer+'.webp':null;
    const id = furnitureKinds.find(candidate => candidate === kind);
    return id && layers[id].includes(layer) ? `./art/furniture/${id}-${layer}.webp` : null;
}

export function furniturePreviewArt(kind: string): string {
    if(Object.hasOwn(studioFurniture,kind))return './art/furniture/'+kind+'-preview.webp';
    const id = furnitureKinds.find(candidate => candidate === kind) ?? 'basic';
    return `./art/furniture/${id}-preview.webp`;
}

export function decorPropArt(id: string): string {
    const prop = decorPropIds.find(candidate => candidate === id) ?? 'decor-studio_cat';
    return `./art/furniture/${prop}.webp`;
}
