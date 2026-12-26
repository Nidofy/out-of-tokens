import {readFileSync} from 'node:fs';
import {expect,test} from 'vitest';
import {loadMetroContent,loadNegotiationContent} from './src/index.js';
import {withNegotiations} from './src/browser.js';

const base=loadMetroContent();
const input=()=>({
    data:JSON.parse(readFileSync(new URL('../../content/campaign/city-v3.json',import.meta.url),'utf8')),
    texts:JSON.parse(readFileSync(new URL('../../content/campaign/city-i18n-v3.json',import.meta.url),'utf8'))
});
test('E01 · three tiers, six caps and two isolated relay templates',()=>{
    const c=loadNegotiationContent(),r=c.campaign!.city!.rules!;
    expect(c.version).toBe('office-2-city-v4.1');
    expect(base.version).toBe('office-2-city-v3');
    expect(r.pricesPermille).toEqual(Array.from({length:61},(_,i)=>800+i*10));
    expect(r.tenders.map(d=>d.maxPermille)).toEqual([1100,1100,1200,1400,1100,1400]);
    expect(r.negotiation!.tiers.map(x=>[x.id,x.ratioPermille,x.quality])).toEqual([
        ['concept',80,-8],['standard',180,0],['deep',300,5]]);
    expect(c.commissions.filter(t=>!t.offerOnly)).toEqual(base.commissions.filter(t=>!t.offerOnly));
    for(const d of r.negotiation!.phases){
        const source=c.commissions.find(t=>t.id===d.id)!;
        expect(source).toMatchObject({phases:d.count,delivery:d.delivery,offerOnly:true});
        expect(c.commissions.find(t=>t.id===d.relay)).toMatchObject({
            offerOnly:true,delivery:'oneshot',phases:1,reward:source.reward,workload:source.workload,requirements:[]});
    }
    expect(()=>withNegotiations(c,input())).toThrow('INVALID_METRO_BASE');
});

const negatives:Record<string,(x:ReturnType<typeof input>)=>void>={
    'ignored property':x=>x.data.tiers[1].apply='script',
    'double concept':x=>x.data.tiers[1].id='concept',
    'outsized tier':x=>x.data.tiers[2].ratioPermille=400,
    'illegal price step':x=>x.data.prices.step=5,
    'low based on private price':x=>x.data.prices.low='ideal',
    'cap below soft ceiling':x=>x.data.ceilings[0].max=850,
    'duplicate client':x=>x.data.ceilings[1]=x.data.ceilings[0],
    'overflow':x=>{x.data.phases[0].workload=80;x.data.phases[0].reward=10000},
    'recursive relay':x=>x.data.phases[1].relay='launch-brief',
    'unknown effect':x=>x.data.effects[0].quality=3,
    'no written fallback':x=>x.data.questions[0].options.pop(),
    'foreign effect':x=>x.data.questions[0].options[0]='raise-advance',
    'missing English':x=>x.texts['retest'].en='  ',
    'mismatched placeholder':x=>x.texts['terms-window'].zh='{actor}',
    'missing prompt':x=>delete x.texts['proof-source'],
    'unreferenced text':x=>x.texts['invented']={zh:'错',en:'Extra'}
};
test.each(Object.keys(negatives))('E01 · reject %s before play',key=>{
    const raw=input();negatives[key]!(raw);
    expect(()=>withNegotiations(base,raw)).toThrow();
});
