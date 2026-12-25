import {readFileSync,existsSync} from 'node:fs';
import {expect,test} from 'vitest';
import type {CityContent,Content} from 'oot-core';
import {loadCitySlice,loadFullContent} from './src/index.js';
import {validateCitySlice,cityFingerprints} from './src/browser.js';

function source(){
    const read=(name:string)=>JSON.parse(readFileSync(new URL('../../content/campaign/'+name+'-v1.json',import.meta.url),'utf8'));
    return {rules:read('city'),templates:read('commissions-city'),texts:read('city-i18n')};
}

test('E01 · Node, Web and DSH share a validated input without connecting office-2',async()=>{
    const base=loadFullContent(), original=structuredClone(base);
    const withoutScale=structuredClone(base);
    delete withoutScale.balance;
    expect(()=>validateCitySlice(source(),withoutScale)).toThrow('CITY_SCALE');
    const node=loadCitySlice();
    const web=validateCitySlice(source(),base);
    const dsh=validateCitySlice(JSON.parse(JSON.stringify(source())),base);
    expect(node).toEqual(web);
    expect(dsh).toEqual(web);
    expect(await cityFingerprints(node)).toEqual(await cityFingerprints(dsh));
    const city:CityContent=node.city;
    const jobs:Content['commissions']=node.commissions;
    expect(city.organizations.map(x=>x.id)).toEqual(['book-house','tea-chain','budget','boutique']);
    expect(jobs.map(t=>t.id)).toEqual(['book-offline','tea-window','fallback-archive']);
    for(const org of city.organizations){
        const path=org.kind==='rival-studio'?'cards':'story';
        expect(existsSync(new URL('../../apps/web/public/art/'+path+'/'+org.portraitId+'.webp',import.meta.url))).toBe(true);
    }
    expect(base).toEqual(original);
    expect(base.version).toBe('office-2');
    expect(base.campaign?.city).toBeUndefined();
    expect(loadFullContent().commissions.some(t=>jobs.some(j=>j.id===t.id))).toBe(false);
    expect(jobs.every(t=>t.offerOnly && !t.requirements?.length)).toBe(true);
    const fallback=jobs[2]!, guide=base.commissions.find(t=>t.id==='guide')!;
    expect(fallback).toMatchObject({delivery:'multi',phases:2,minChapter:3,workload:20,workSlots:guide.workSlots,reward:guide.reward});
    expect(fallback.workload*fallback.phases!).toBe(40);
    expect(node.rules.tenders.map(t=>t.templateId)).not.toContain(fallback.id);
});

const bad:Record<string,(x:ReturnType<typeof source>)=>void>={
    duplicate:x=>x.rules.organizations[1].id='book-house',
    reused:x=>x.templates[1].id='guide',
    template:x=>x.rules.organizations[0].templateIds[0]='tea-window',
    persona:x=>x.rules.organizations[0].personaId='tea-lin',
    portrait:x=>x.rules.organizations[1].portraitId='client-book-zhou',
    anchor:x=>x.rules.organizations[2].anchorId='missing',
    policy:x=>x.rules.organizations[3].policyId='budget',
    tag:x=>x.rules.tenders[0].tag='technical',
    proof:x=>x.rules.tenders[0].proof.anyOf[2].softwareId='ghost',
    sameActor:x=>x.rules.tenders[0].proof.anyOf[1].skills={reason:6},
    work:x=>x.templates[0].workload=40.001,
    nonpositive:x=>x.templates[1].workload=0,
    overflow:x=>x.templates[0].reward=Number.MAX_SAFE_INTEGER,
    amount:x=>x.templates[0].reward=10_000_000_000,
    team:x=>delete x.rules.tenders[0].minTeamSize,
    role:x=>x.rules.demo.role='planner',
    unknownClause:x=>x.rules.tenders[0].retainer=true,
    option:x=>x.rules.hearing.options[1].addPhase=true,
    question:x=>x.rules.tenders[1].questionId='scope-import',
    weights:x=>x.rules.organizations[0].weights[0]=36,
    skillSum:x=>x.templates[1].weights.media=0.3,
    scale:x=>x.rules.evaluation.rewardScalePermille=900,
    earned:x=>x.rules.evaluation.trustDelta.onTime=16,
    lowStyle:x=>x.rules.evaluation.lowStyle='private-preference',
    q:x=>x.rules.rivals[0].baseQ=101,
    low:x=>x.rules.publicLowPermille=850,
    price:x=>x.rules.pricesPermille[0]=800,
    budget:x=>x.rules.tenders[1].idealPermille=1100,
    pool:x=>x.templates[2].offerOnly=false,
    fallback:x=>x.templates[2].workload=21,
    translated:x=>delete x.texts['tea-window'].en,
    missing:x=>delete x.texts['catalog-check'],
    param:x=>x.texts['tech-dd.report'].en='Verified.',
    both:x=>x.texts['tech-dd.report']={zh:'{bad}',en:'{bad}'},
    whitespace:x=>x.texts['book-offline.brief'].zh='   ',
    extra:x=>x.rules.actions.push('respond-lead')
};
test.each(Object.entries(bad))('E01 · rejects %s',(_,mutate)=>{
    const input=source();
    mutate(input);
    expect(()=>validateCitySlice(input,loadFullContent())).toThrow();
});
test('E01 · rules include actions, evidence, pricing and all numeric inputs; text is separate',async()=>{
    const sign=async(raw:ReturnType<typeof source>)=>cityFingerprints(validateCitySlice(raw,loadFullContent()));
    const expected=await sign(source());
    const raw=source();
    raw.texts['book-offline'].en+='!';
    const changed=await sign(raw);
    expect(changed.rulesHash).toBe(expected.rulesHash);
    expect(changed.textHash).not.toBe(expected.textHash);
    for(const mutate of [
        (x:ReturnType<typeof source>)=>x.rules.tenders[0].proof.anyOf[0].skills.recall++,
        (x:ReturnType<typeof source>)=>x.rules.rivals[0].cash++,
        (x:ReturnType<typeof source>)=>x.rules.tenders[0].idealPermille++,
        (x:ReturnType<typeof source>)=>x.templates[0].reward++,
    ]){
        const x=source();mutate(x);
        const h=await sign(x);
        expect(h.rulesHash).not.toBe(expected.rulesHash);
        expect(h.textHash).toBe(expected.textHash);
    }
    const x=source();
    x.texts=Object.fromEntries(Object.entries(x.texts).reverse());
    expect(await sign(x)).toEqual(expected);
});


test('E01 · public organization definitions contain exactly the declared fields and own their arrays',()=>{
    const {city,rules}=loadCitySlice();
    const before=structuredClone(rules);
    for(const [i,org] of city.organizations.entries()){
        const keys=['id','kind','name','nameEn','anchorId','portraitId','districtId','templateIds','personaId','preferences','weights'];
        if(org.kind==='rival-studio')keys.push('policyId');
        expect(Object.keys(org).sort()).toEqual(keys.sort());
        for(const field of ['templateIds','preferences','weights'] as const){
            expect(org[field]).toEqual(rules.organizations[i]![field]);
            expect(org[field]).not.toBe(rules.organizations[i]![field]);
            org[field].splice(0);
        }
        expect(org).not.toHaveProperty('pressure');
        expect(org).not.toHaveProperty('trust');
    }
    expect(rules).toEqual(before);
    expect(rules.organizations[0]).toMatchObject({trust:50,pressure:{budget:500}});
});
test('E01 · reject unsafe partial fee numerator before dividing',()=>{
    const raw=source();
    raw.templates[0].reward=20000;
    expect(()=>validateCitySlice(raw,loadFullContent())).toThrow('CITY_PRODUCT');
});
