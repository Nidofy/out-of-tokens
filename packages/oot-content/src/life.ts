import {z} from 'zod';
import type {Content,CityLifeRules} from 'oot-core';

const family=(id:'retrieval-kit'|'storyboard-kit',software:'rag'|'prompt',proof:'dedup'|'storyboard')=>
    z.strictObject({id:z.literal(id),software:z.literal(software),proof:z.literal(proof),templates:z.array(z.string()).length(3)});
const life=z.strictObject({
    version:z.literal('city-v4'),
    lead:z.strictObject({actor:z.literal('qwen'),minEnergy:z.literal(30),
        templates:z.tuple([z.literal('book-offline'),z.literal('commons-schema')])}),
    families:z.tuple([family('retrieval-kit','rag','dedup'),family('storyboard-kit','prompt','storyboard')]),
    uses:z.literal(2),preparationPermille:z.literal(200),scopePermille:z.literal(50),
    scopeDelta:z.literal(2),duoDelta:z.literal(1),
    directions:z.tuple([z.literal('tech'),z.literal('service'),z.literal('open'),z.literal('creative'),z.literal('warm')])
});
const line=z.string().trim().min(1).max(250).regex(/^[^{}<>]+$/);
const schema=z.strictObject({data:life,texts:z.record(z.string(),z.strictObject({zh:line,en:line}))});

export function withCityLife(base:Content,input:unknown):Content{
    const {data,texts}=schema.parse(input);
    const c=structuredClone(base),campaign=c.campaign,r=campaign?.city?.rules;
    if(c.version!=='office-2-city-v4.1'||r?.version!=='city-v3'||!r.negotiation||!campaign?.living)
        throw Error('INVALID_NEGOTIATION_BASE');
    const keys=['window-title','window-qwen.2.5','window-qwen.qwq','inspect','keep','rest','reuse-scope',
        'duo-retrieval','duo-storyboard','story-tech','story-creative','story-open','story-return',
        ...data.families.map(a=>a.id),...data.directions.map(x=>'path-'+x)];
    if(Object.keys(texts).length!==keys.length||keys.some(k=>!Object.hasOwn(texts,k)))throw Error('CITY_LIFE_TEXT_KEYS');
    const seen=new Set<string>();
    for(const f of data.families){
        if(!campaign.software.some(s=>s.id===f.software))throw Error('CITY_SOFTWARE_REFERENCE');
        for(const id of f.templates){
            const d=r.tenders.find(t=>t.templateId===id);
            if(!d||seen.has(id)||d.proof.id!==f.proof||
                !c.commissions.find(j=>j.id===id&&j.offerOnly&&j.qualityLines?.length))throw Error('CITY_FAMILY_REFERENCE');
            seen.add(id);
        }
    }
    if(seen.size!==r.tenders.length||!data.lead.templates.every(id=>r.tenders.some(t=>t.templateId===id&&t.localOnly))||
        !['qwen.2.5','qwen.qwq'].every(id=>c.versions.some(v=>v.id===id)))throw Error('CITY_LEAD_REFERENCE');
    r.life=data satisfies CityLifeRules;
    r.version=data.version;
    r.actions.push('respond-lead');
    c.version='office-2-city-v5.1';
    return c;
}
