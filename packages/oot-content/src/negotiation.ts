import {z} from 'zod';
import type {Content} from 'oot-core';

// Limit the data surface to named choices. All consequences execute in Core.
const phase={workload:z.int().min(1).max(80),workSlots:z.int().min(1).max(28),reward:z.int().min(1).max(10000)};
const at=(id:string)=>z.strictObject({id:z.literal(id),max:z.int().min(800).max(1400).multipleOf(10)});
const offer=(id:'proof-offline'|'proof-source')=>z.strictObject({id:z.literal(id),
    options:z.tuple([z.literal('show-proof'),z.literal('retest'),z.literal('state-limits'),z.literal('written')])});
const terms=z.strictObject({
    version:z.literal('city-v3'),
    prices:z.strictObject({min:z.literal(800),max:z.literal(1400),step:z.literal(10),
        savings:z.tuple([z.literal(800),z.literal(850)]),low:z.literal(850)}),
    ceilings:z.tuple([at('book-offline'),at('tea-window'),at('museum-silent'),at('infra-index'),at('commons-schema'),at('launch-brief')]),
    tiers:z.tuple([
        z.strictObject({id:z.literal('concept'),ratioPermille:z.int().min(50).max(100),quality:z.literal(-8)}),
        z.strictObject({id:z.literal('standard'),ratioPermille:z.int().min(150).max(200),quality:z.literal(0)}),
        z.strictObject({id:z.literal('deep'),ratioPermille:z.int().min(250).max(350),quality:z.literal(5)})
    ]),
    phases:z.tuple([
        z.strictObject({id:z.literal('infra-index'),delivery:z.literal('retainer'),count:z.literal(3),...phase,relay:z.literal('infra-module')}),
        z.strictObject({id:z.literal('launch-brief'),delivery:z.literal('multi'),count:z.literal(2),...phase,relay:z.literal('launch-module')})
    ]),
    questions:z.tuple([offer('proof-offline'),offer('proof-source'),z.strictObject({id:z.literal('terms-window'),
        options:z.tuple([z.literal('raise-advance'),z.literal('trade-buffer'),z.literal('keep-terms'),z.literal('written')])})]),
    effects:z.tuple([
        z.strictObject({id:z.literal('show-proof'),delta:z.literal(2)}),
        z.strictObject({id:z.literal('retest'),delta:z.literal(1),wp:z.literal(3)}),
        z.strictObject({id:z.literal('state-limits'),delta:z.literal(0)}),
        z.strictObject({id:z.literal('raise-advance'),delta:z.literal(-2),advance:z.literal(100)}),
        z.strictObject({id:z.literal('trade-buffer'),delta:z.literal(0),advance:z.literal(-100),slots:z.literal(1)}),
        z.strictObject({id:z.literal('keep-terms'),delta:z.literal(0)})
    ])
});
const words=z.string().trim().min(1).regex(/^[^{}]+$/);
const schema=z.strictObject({data:terms,texts:z.record(z.string(),z.strictObject({zh:words,en:words}))});

export function withNegotiations(base:Content,input:unknown):Content{
    const {data,texts}=schema.parse(input),c=structuredClone(base),r=c.campaign?.city?.rules;
    if(c.version!=='office-2-city-v3'||r?.version!=='city-v2'||!r.market)throw Error('INVALID_METRO_BASE');
    const keys=['concept','deep','visit-later','explain-retest','show-frames',
        ...data.questions.map(q=>q.id),...data.effects.map(e=>e.id),...data.phases.flatMap(p=>[p.relay,p.relay+'.brief'])];
    if(Object.keys(texts).length!==keys.length||keys.some(k=>!Object.hasOwn(texts,k)))throw Error('CITY_TEXT_KEYS');
    const {min,max,step}=data.prices;
    r.pricesPermille=Array.from({length:1+(max-min)/step},(_,i)=>min+i*step);
    for(const entry of data.ceilings){
        const d=r.tenders.find(t=>t.templateId===entry.id);
        if(!d||d.softPermille[1]>entry.max||d.softPermille[0]<min||d.idealPermille<d.softPermille[0]||
            d.idealPermille>d.softPermille[1])throw Error('CITY_PRICE '+entry.id);
        d.maxPermille=entry.max;
    }
    for(const p of data.phases){
        const j=c.commissions.find(t=>t.id===p.id);
        if(!j?.offerOnly||j.requirements?.length||c.commissions.some(t=>t.id===p.relay))throw Error('CITY_PHASE_REFERENCE');
        const {workload,workSlots,reward,delivery,count:phases}=p;
        if(!Number.isSafeInteger(reward*100*workload*100*r.evaluation.rewardScalePermille*1500*2))throw Error('CITY_PRODUCT');
        Object.assign(j,{workload,workSlots,reward,delivery,phases});
        const name=texts[p.relay]!,brief=texts[p.relay+'.brief']!;
        c.commissions.push({...structuredClone(j),id:p.relay,delivery:'oneshot',phases:1,
            title:name.zh,titleEn:name.en,description:brief.zh,descriptionEn:brief.en});
    }
    r.version=data.version;
    r.demo.ratioPermille=data.tiers[1].ratioPermille;
    r.hearing.rounds=data.questions.length;
    r.negotiation={tiers:data.tiers,phases:data.phases,prices:data.prices,questions:data.questions,effects:data.effects};
    c.version='office-2-city-v4.1';
    return c;
}
