import {readFileSync} from 'node:fs';
import {expect,test} from 'vitest';
import {loadNegotiationContent,loadLivingCityContent} from './src/index.js';
import {withCityLife} from './src/browser.js';

const base=loadNegotiationContent();
const input=()=>({
    data:JSON.parse(readFileSync(new URL('../../content/campaign/city-v4.json',import.meta.url),'utf8')),
    texts:JSON.parse(readFileSync(new URL('../../content/campaign/city-i18n-v4.json',import.meta.url),'utf8'))
});
test('R40 · two bounded families, five paths, unchanged ordinary jobs and existing duos',()=>{
    const c=loadLivingCityContent(),r=c.campaign!.city!.rules!;
    expect(c.version).toBe('office-2-city-v5.1');
    expect(r.life?.families.flatMap(f=>f.templates).sort()).toEqual(r.tenders.map(t=>t.templateId).sort());
    expect(r.life?.directions).toEqual(['tech','service','open','creative','warm']);
    expect(r.actions).toContain('respond-lead');
    expect(c.campaign!.living).toEqual(base.campaign!.living);
    expect(c.commissions).toEqual(base.commissions);
    expect(c.campaign!.software).toEqual(base.campaign!.software);
    expect(base.campaign!.city!.rules!.life).toBeUndefined();
    expect(()=>withCityLife(c,input())).toThrow('INVALID_NEGOTIATION_BASE');
});
const negative:Record<string,(x:ReturnType<typeof input>)=>void>={
    'forced dispatch':x=>x.data.lead.assign='qwen',
    'wrong community':x=>x.data.lead.templates[0]='tea-window',
    'unbounded reuse':x=>x.data.uses=999,
    'duplicate source':x=>x.data.families[0].templates[0]='commons-schema',
    'cross-family template':x=>x.data.families[1].templates[1]='book-offline',
    'incompatible software':x=>x.data.families[1].software='rag',
    'fake command':x=>x.data.families[0].handler='run',
    'no translation':x=>delete x.texts['window-qwen.qwq'].en,
    'unknown key':x=>x.texts.bonus={zh:'加分',en:'Special'},
    'html':x=>x.texts['window-title'].zh='<b>tea</b>',
    'duplicate path':x=>x.data.directions[0]='warm'
};
for(const [label,change] of Object.entries(negative))test('E01 · reject '+label,()=>{
    const v=input();change(v);
    expect(()=>withCityLife(base,v)).toThrow();
});
