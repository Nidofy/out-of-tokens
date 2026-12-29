import {expect,it} from 'vitest';
import {fixture,formal,worker} from './city-fixture.js';
import {freshStudio,initialWardrobe,previewSpatialSynergy} from './src/index.js';
import {forecastDraft,orderReplayFields} from './src/city/clone.js';
import {scheduleWork} from './src/city/scheduler.js';

it('D-1 keeps a funded job, city streams, ledgers and seats unchanged across repeated hovers',()=>{
    const {s,c,p}=fixture();
    p.studio=freshStudio();
    formal(s,c,[worker()],80);
    const before=JSON.stringify(s);
    const hover=()=>['work-1','work-2','work-3','work-4'].flatMap(slot=>
        s.actors.map(a=>previewSpatialSynergy(s,c,a.id,slot)));
    const first=hover();
    expect(first.some(x=>x.active&&x.actorId==='qwen')).toBe(true);
    expect(first.some(x=>x.error==='SLOT_OCCUPIED')).toBe(true);
    expect(hover()).toEqual(first);
    expect(JSON.stringify(s)).toBe(before);
});

it('D-1 budgets a reserved deep scan without posting it during projection',()=>{
    const {s,c}=fixture();
    c.campaign!.handover={fridayWorkSlots:3,ratio:.5,legacyQualityBaseline:[40,50],hazards:[]};
    const j=formal(s,c,[worker()]);
    j.status='pre-review';
    j.handover={kind:'legacy',legacyQualityBaseline:40,workSlots:3,route:'audit',informed:true,
        cleared:0,detection:0,pendingDeepScan:{character:'qwen',mode:'cloud',slot:0,units:2,energy:3,count:1,rate:.1}};
    const before=JSON.stringify(s),draft=forecastDraft(s);
    const events:never[]=[];
    const plan=scheduleWork(draft,c,{projection:true,events,quality:()=>{throw Error('unexpected draw');},
        multiplier:1,tokenRate:1,target:undefined,eventJob:undefined});
    expect(plan.spent).toMatchObject([{character:'qwen',scan:true,units:2}]);
    expect(draft.tokensUsed).toBe(s.tokensUsed+2);
    expect(draft.resources).toEqual([]);
    expect(events).toEqual([]);
    expect(JSON.stringify(s)).toBe(before);
});

it('D-4 canonicalizes both wardrobe maps without modifying the previous snapshot',()=>{
    const {p:a}=fixture(),{p:b}=fixture();
    const w=a.wardrobe=initialWardrobe();
    w.outfits={qwen:'academy',claude:'base'};
    w.accessories={qwen:'acc_sakura_pin',claude:'acc_bluelight_glasses'};
    b.wardrobe={...w,outfits:{claude:'base',qwen:'academy'},
        accessories:{claude:'acc_bluelight_glasses',qwen:'acc_sakura_pin'}};
    orderReplayFields(a);
    orderReplayFields(b);
    expect(JSON.stringify(a.wardrobe)).toBe(JSON.stringify(b.wardrobe));
    expect(Object.keys(a.wardrobe.outfits)).toEqual(['claude','qwen']);
    expect(Object.keys(a.wardrobe.accessories)).toEqual(['claude','qwen']);
    expect(Object.keys(w.outfits)).toEqual(['qwen','claude']);
});
