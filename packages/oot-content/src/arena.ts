import {z} from 'zod';
import type {ArenaRules} from 'oot-core';

const tier=<T extends string>(id:T,energy:number,tokens:number,cash:number,power:number)=>
    z.strictObject({id:z.literal(id),energy:z.literal(energy),tokens:z.literal(tokens),
        cash:z.literal(cash),power:z.literal(power)});
const cup=<T extends string,A extends string,B extends string,C extends string>
    (id:T,min:number,max:number,a:A,b:B,c:C)=>z.strictObject({
        id:z.literal(id),min:z.literal(min),max:z.literal(max),
        moves:z.tuple([z.literal(a),z.literal(b),z.literal(c)])
    });
const arena=z.strictObject({
    revision:z.literal(3),
    cups:z.tuple([
        cup('bridge',1,2,'strip','guard','cable'),
        cup('soccer',2,2,'wall','wing','link'),
        cup('tron',1,1,'cut','edge','dash'),
        cup('tactics',2,2,'bait','fort','switch'),
        cup('boss',3,3,'ward','combo','greed')
    ]),
    fees:z.tuple([
        tier('quick',8,0,0,0),tier('standard',12,60,0,1),tier('local',12,60,0,1),
        tier('full',16,180,150,2),tier('ticket',16,0,0,2)
    ])
});
export function arenaRules(raw:unknown):ArenaRules{return arena.parse(raw);}
