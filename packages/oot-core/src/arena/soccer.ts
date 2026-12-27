import type {Soccer,SoccerEnd,Shape,Team} from './types.js';
import {mean,cap} from './metrics.js';

// Final fixture of a three-game round robin. A draw keeps the existing
// league gap. The visible line depth affects transitions, never the draw seed.
const style={
    press:{home:0,away:1,depth:86,space:34,table:3,opponent:4},
    block:{home:1,away:0,depth:25,space:4,table:4,opponent:4},
    compact:{home:1,away:1,depth:54,space:8,table:4,opponent:4}
};
export function soccerStart(team:Team,shape:Shape):Soccer{
    const pace=Math.round(50*mean(team,'speed'))+team.power*3;
    const cohesion=team.kin||team.duo?20:0;
    const technique=cap(Math.round(mean(team,'reason')*4+mean(team,'create')*4)+8+team.power*3,0,80);
    return {cup:'soccer',shape,pace,coordination:technique+cohesion,...style[shape]};
}
export function soccerOption(b:Soccer,move:SoccerEnd['move']){
    if(move==='wall')return {attack:0,target:0};
    if(move==='wing')return {attack:b.pace+b.space,target:79};
    return {attack:b.coordination,target:b.shape==='block'?82:64};
}
export function soccerEnd(b:Soccer,move:SoccerEnd['move']):SoccerEnd{
    const {attack,target}=soccerOption(b,move);
    const goals=move==='wall'?0:attack>=target+12?2:attack>=target?1:0;
    const conceded=move==='wall'?0:b.shape==='block'?(goals?1:2):0;
    const home=b.home+goals,away=b.away+conceded;
    const table=b.table+(home>away?3:home===away?1:0);
    const opponent=b.opponent+(home<away?3:home===away?1:0);
    return {cup:'soccer',move,attack,target,goals,conceded,home,away,table,opponent};
}
