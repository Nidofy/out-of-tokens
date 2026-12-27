import {z} from 'zod';
import type {Content,Origin} from 'oot-core';

const key=z.string().trim().min(1);
const ids=z.array(key).refine(xs=>new Set(xs).size===xs.length);
const origins=z.array(z.strictObject({
    id:z.enum(['garage','star','audit','spectrum','rescue']),
    name:key,nameEn:key,xp:z.number().int().nonnegative(),cash:z.number().int().positive(),
    initial:ids.length(4),roster:ids.min(15).max(16),hook:key,hookEn:key
})).length(5);

export function addOrigins(c:Content,raw:unknown){
    const p=c.campaign!,choices:Origin[]=origins.parse(raw);
    const cast=Object.keys(p.families!.familyId);
    const local=new Set(c.versions.filter(v=>v.modes.includes('local')).map(v=>v.character));
    if(choices.map(x=>x.id).join()!=='garage,star,audit,spectrum,rescue'||
        choices.map(x=>x.xp).join()!=='0,12,15,15,20'||
        choices.map(x=>x.cash).join()!=='5000,5000,5000,5000,5400'||
        choices[0]!.initial.join()!==p.initial.join()||cast.length!==26||
        choices.some(o=>o.initial.some(id=>!o.roster.includes(id))||o.roster.some(id=>!cast.includes(id))||
            o.roster.filter(id=>local.has(id)).length<5)||
        !cast.every(id=>choices.some(o=>o.roster.includes(id))))throw Error('INVALID_ORIGINS');
    p.origins=choices;
    // The base schema partitions the garage starters from its hires. Other
    // origins and endless mode need an explicit price for each of those four.
    for(const [i,character] of p.initial.entries())p.recruits.push({character,cost:300+i*50,reputation:2,minChapter:1});
}
