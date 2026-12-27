import type {Team} from './types.js';
export const cap=(n:number,lo:number,hi:number)=>Math.max(lo,Math.min(hi,n));
export const mean=(team:Team,stat:'reason'|'create'|'code'|'speed'|'stability'|'recall')=>
    team.players.reduce((s,a)=>s+a[stat],0)/team.players.length;
