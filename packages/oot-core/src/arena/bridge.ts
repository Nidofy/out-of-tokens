import type {Bridge,BridgeEnd,Team,Trial,Weather} from './types.js';
import {mean,cap} from './metrics.js';

// Every span has its own load test and reference cost. A failed span pays
// zero points, so savings cannot compensate for losing the critical support.
const prices=[80,95,105,110,90,114,130,120] as const;
const profiles:Record<Weather,number[]>={
    sun:[7,8,9,8],breeze:[9,11,12,10],gale:[12,13,15,13]
};
function span(level:number,load:number,limit:number,unit:number):Trial{
    const base=prices[level]!;
    const cost=Math.round(base*unit/100);
    const rivalCost=Math.round(base*.97);
    const score=(price:number)=>Math.round(1000*base/price);
    const rivalLimit=14;
    return {load,cost,limit,points:limit>=load?score(cost):0,
        rivalCost,rivalLimit,rivalPoints:rivalLimit>=load?score(rivalCost):0};
}
function total(trials:Trial[]){
    return {home:trials.reduce((n,r)=>n+r.points,0),away:trials.reduce((n,r)=>n+r.rivalPoints,0)};
}
export function bridgeStart(team:Team,weather:Weather):Bridge{
    const reason=mean(team,'reason');
    const cost=Math.round(107-reason-team.power);
    const limit=cap(10+Math.floor(reason/2)+team.power,13,16);
    const trials=[6,7,8,9].map((load,n)=>span(n,load,limit,cost));
    return {cup:'bridge',weather,limit,cost,required:[...profiles[weather]],trials,...total(trials)};
}
export function bridgeOption(team:Team,b:Bridge,move:BridgeEnd['move']){
    const creative=mean(team,'create');
    if(move==='strip')return {percent:-22,limit:b.limit-4};
    if(move==='guard')return {percent:8,limit:b.limit+3};
    return {percent:-Math.round(creative*1.7),limit:Math.min(14,7+Math.round(creative*.9)+team.power)};
}
export function bridgeEnd(team:Team,b:Bridge,move:BridgeEnd['move']):BridgeEnd{
    const {percent,limit}=bridgeOption(team,b,move);
    const unit=b.cost*(100+percent)/100;
    const trials=[...b.trials,...b.required.map((load,i)=>span(4+i,load,limit,unit))];
    const failed=trials.flatMap((s,i)=>s.points?[]:[i+1]);
    return {cup:'bridge',move,percent,limit,failed,trials,...total(trials)};
}
