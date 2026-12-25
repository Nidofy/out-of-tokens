import {readFileSync} from 'node:fs';
import {expect,test} from 'vitest';
import {loadCitySlice,loadFullContent,loadMetroContent} from './src/index.js';
import {withMetro} from './src/browser.js';
const raw=()=>{
    const file=(id:string)=>JSON.parse(readFileSync(new URL('../../content/campaign/'+id+'-v2.json',import.meta.url),'utf8'));
    return {data:file('city'),texts:file('city-i18n')};
};
const base=loadFullContent(),slice=loadCitySlice();

test('E01 · six clients, four studios and six offer-only commissions share the versioned registry',()=>{
    const c=loadMetroContent(),spec=c.campaign!.city!,r=spec.rules!;
    expect(withMetro(base,slice,raw())).toEqual(c);
    expect(spec.organizations.map(o=>o.id).sort()).toEqual(['book-house','boutique','budget','collective','commons','infra','launch','museum','tea-chain','wrapper']);
    expect(r.rivals.map(o=>o.id)).toEqual(['budget','boutique','wrapper','collective']);
    expect(r.tenders).toHaveLength(6);
    expect(new Set(spec.organizations.map(x=>x.districtId)).size).toBe(3);
    expect(c.commissions.filter(t=>!t.offerOnly)).toEqual(base.commissions.filter(t=>!t.offerOnly));
    expect(c.commissions.slice(base.commissions.length).every(t=>t.offerOnly)).toBe(true);
    expect(base.campaign?.city).toBeUndefined();
    expect(slice.city.organizations).toHaveLength(4);
    expect(r.market!.focuses).toEqual(['tech-dd','coffee-chat','market-research']);
    expect(r.kinds).toEqual(['public','direct','rescue','subcontract']);
    expect(r.version).not.toBe(slice.rules.version);
    for(const t of r.tenders){
        expect(spec.organizations.filter(o=>o.templateIds.includes(t.templateId))).toHaveLength(1);
        expect(c.commissions.filter(j=>j.id===t.templateId)).toHaveLength(1);
    }
});
const invalid:Record<string,(x:ReturnType<typeof raw>)=>void>={
    duplicate:x=>x.data.clients[0].id='tea-chain',
    rival:x=>x.data.rivals[0].id='collective',
    persona:x=>x.data.clients[0].personaId='vc-lu',
    mismatched:x=>x.data.clients[0].tender.templateId='book-offline',
    unknown:x=>x.data.clients[0].tender.script='auto',
    workload:x=>x.data.clients[0].job.workload=0,
    unsafe:x=>x.data.clients[0].job.reward=1e9,
    missing:x=>delete x.data.clients[1].tender.minTeamSize,
    proof:x=>x.data.clients[0].tender.proofId='ghost',
    price:x=>x.data.clients[0].tender.idealPermille=1200,
    weights:x=>x.data.clients[0].weights[1]++,
    skill:x=>x.data.clients[0].job.weights.media+=0.05,
    range:x=>x.data.market.rescueDelay=[11,8],
    action:x=>x.data.market.focuses[0]='unknown',
    trend:x=>x.data.market.trends[1]=x.data.market.trends[2],
    translation:x=>delete x.texts['launch-brief.failed'].zh,
    placeholder:x=>x.texts['coffee-chat'].en='{price}',
    orphan:x=>x.texts.unknown={zh:'错',en:'Orphan'},
    special:x=>x.data.clients[0].job.offerOnly=false
};
test.each(Object.entries(invalid))('E01 · reject broken market input %s',(_,mutate)=>{
    const x=raw();mutate(x);
    expect(()=>withMetro(base,slice,x)).toThrow();
});
