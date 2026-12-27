import type {GameView} from 'oot-platform';
import table from '../../public/art/arena/appearance-toppers.json';
import {isFlagshipVersion} from './portrait-resolver.js';

export interface AppearanceVisualSpec {
    appearanceId:string;
    characterId:string;
    avatar:string;
    avatarCropPx:number[];
    topperId:string|null;
    topper:string|null;
    suppressTopEarPatch:boolean;
    topperAnchorPx:number[]|null;
}
export const appearances:Record<string,AppearanceVisualSpec>=table.byAppearanceId;
export function appearanceId(view:GameView,id:string){
    if(id==='gpt')return view.campaign?.duty&&!view.campaign.duty.dragon?'gpt_astra_star':'gpt_astra_dragon';
    return id+'_base';
}
export function rigId(view:GameView,id:string){
    return appearanceId(view,id)==='gpt_astra_star'?'gpt_astra_star':id;
}
export function outfit(view:GameView,id:string){
    const version=view.actors.find(a=>a.id===id)?.version;
    const advanced=isFlagshipVersion(id,version);
    return {rig:rigId(view,id),advanced,spec:appearances[appearanceId(view,id)]!};
}
export function visibleOnDuty(view:GameView,id:string){
    const d=view.campaign?.duty;
    return !d||d.front.includes(id)||!!view.office?.reservations[id];
}
