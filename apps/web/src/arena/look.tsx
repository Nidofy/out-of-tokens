import type {ArenaPlayer} from 'oot-core';
import type {GameView} from 'oot-platform';
import {Pawn} from '../appearance-strip.js';
import {isFlagshipVersion} from '../art/portrait-resolver.js';
import {appearances} from '../art/appearance.js';
import {names} from '../presentation.js';
export const rig=(player:ArenaPlayer)=>player.look==='gpt_astra_star'?player.look:player.id;
export const expression=(player:ArenaPlayer,face:string)=>'./art/portraits/expressions/'+rig(player)+'-'+face+'.webp';
export function portrait(player:ArenaPlayer){
    if(player.look.endsWith('_academy'))return './art/portraits/academy/'+player.id+'-base.webp';
    return './art/portraits/'+(isFlagshipVersion(player.id,player.version)?'flagship':'base')+'/'+rig(player)+'.webp';
}
export function Token({player,view,face}:{player:ArenaPlayer;view:GameView;face?:string}){
    const look=player.look;
    const src=face&&!look.endsWith('_academy')?expression(player,face):'./art/'+appearances[look]!.avatar;
    return <Pawn id={player.id} view={view} expression={src} snapshot={{look,advanced:isFlagshipVersion(player.id,player.version)}}/>;
}
export function MedalFace({player,basin,won}:{player:ArenaPlayer;basin:boolean;won:boolean}){
    return <img data-face={basin?'iron_basin':won?'happy':'speechless'} src={expression(player,basin?'iron_basin':won?'happy':'speechless')} alt={names[player.id]??player.id}/>;
}
