import {expect,test} from 'vitest';
import {planCity} from 'oot-core';
import {game,kit,team} from './city-living-fixture.js';

test.each([[0,'retrieval-kit'],[1,'storyboard-kit']] as const)('E05 · verified family %i from a real lost bid',(index,id)=>{
    const {city,t,lose}=game(index);lose();
    expect(t().earnedAssetId).toBe(id);
    expect(city().assets[id]).toEqual({templateFamily:id,remaining:2,evidenceIds:['poc:city:1:1']});
    expect(city().history.filter(e=>e.kind==='AssetGranted')).toHaveLength(1);
});
test('completed proof is gated by raw quality and research at completion, not by the bid bonus or later purchases',()=>{
    const low=game(0,4);low.lose();
    expect(low.t().demo?.quality).toBe(59.55);
    expect(low.t().submitted!.quality).toBeGreaterThan(60);
    expect(low.city().assets).toEqual({});
    const late=game(0,41,false);late.submit();
    late.s().campaign!.software.push('search','rag');late.to(140);late.answer(1,'hold-scope');late.answer(2,'written');
    expect(late.t().status).toBe('lost');
    expect(late.city().assets).toEqual({});
});
test('same evidence never refreshes and a distinct source refreshes to two without stacking',()=>{
    const a=game();a.inventory(0,'poc:city:1:1');a.lose();
    expect(a.city().assets[kit]!.remaining).toBe(0);
    const b=game();b.inventory();b.lose();
    expect(b.city().assets[kit]).toMatchObject({remaining:2,evidenceIds:['poc:prior','poc:city:1:1']});
});
test('E05 · preview and a blocked slot cost no use, a positive demo charges only once even after cancellation',()=>{
    const {s,c,city,t,inventory,act,draft,key,send,to}=game();
    const start={...draft,assetId:kit};
    act('start-demo',start,'ASSET_EMPTY');
    inventory(1);
    act('start-demo',{...draft,assetId:'storyboard-kit'},'ASSET_MISMATCH');
    act('start-demo',{...start,tier:'concept'},'ASSET_NO_SAVING');
    const before=JSON.stringify(s());
    for(let i=0;i<3;i++)expect(planCity(s(),c,'demo',{...key(),...start})).toMatchObject({targetWP:10,savedWP:2});
    expect(JSON.stringify(s())).toBe(before);
    act('start-demo',start);expect(t().demo).toMatchObject({targetWP:1000,savedWP:200});
    s().localCapacity=0;
    expect(send({type:'advance'})).not.toContain('AssetUsed');
    expect(city().assets[kit]!.remaining).toBe(1);
    s().localCapacity=120;
    expect(send({type:'advance'})).toContain('AssetUsed');
    expect(t().demo?.assetUsedAt).toBe(129);
    to(134);act('abandon-demo');
    expect(city().assets[kit]!.remaining).toBe(0);
    expect(city().history.filter(e=>e.kind==='AssetUsed')).toHaveLength(1);
    const early=game();early.inventory();early.act('start-demo',start);early.act('abandon-demo');
    expect(early.city().assets[kit]!.remaining).toBe(2);
});
test('no double use, no reward on withdrawal and no deduction on a declined quote',()=>{
    const x=game();x.inventory();x.submit(true,1000);x.to(140);
    x.answer(1,'reuse-scope','ASSET_ALREADY_USED');
    const y=game();y.submit();y.act('withdraw-bid');y.to(142);
    expect(y.city().assets).toEqual({});
    const z=game();z.inventory();z.submit(false,1000);z.to(140);
    z.answer(1,'reuse-scope');z.answer(2,'show-proof');z.act('decline-contract');
    expect(z.city().assets[kit]).toMatchObject({remaining:2,evidenceIds:['poc:prior']});
});
test('E05 · scope 40 → 42 WP, one debit only at signature, refresh only on final delivery',()=>{
    const {s,c,t,city,key,submit,answer,to,inventory,act,send}=game(0,5);
    inventory(1);submit(false,1000);to(140);
    const draft={...key(),round:1,optionId:'reuse-scope',speakerId:'qwen'};
    expect(planCity(s(),c,'defense',draft).terms).toMatchObject({totalWP:42,firstPhaseWP:42,scoreDelta:2,scopeAssetId:kit});
    answer(1,'reuse-scope');answer(2,'show-proof');
    expect(planCity(s(),c,'contract',key()).terms!.totalWP).toBe(42);
    expect(city().assets[kit]!.remaining).toBe(1);
    city().assets[kit]!.remaining=0;
    expect(planCity(s(),c,'contract',key())).toMatchObject({error:'ASSET_EMPTY',terms:{canSignNow:false,reason:'ASSET_EMPTY'}});
    act('confirm-contract',{},'ASSET_EMPTY');
    city().assets[kit]!.remaining=1;act('confirm-contract');
    expect(city().assets[kit]!.remaining).toBe(0);
    const job=t().jobId!;
    to(141);send({type:'assign',job,team});to(149);send({type:'deliver',job});
    expect(t().status).toBe('fulfilled');
    expect(city().assets[kit]).toMatchObject({remaining:2,evidenceIds:['poc:prior','poc:city:1:1']});
    expect(city().history.filter(e=>e.kind==='AssetUsed')).toHaveLength(1);
});

test.each(['expire','breach'])('a qualified demo grants no use on %s',route=>{
    const x=game(0,5);x.inventory(1);x.submit(false,1000);x.to(140);
    x.answer(1,'reuse-scope');x.answer(2,'show-proof');
    if(route==='breach')x.act('confirm-contract');
    x.to(165);
    expect(x.t().status).toBe(route==='breach'?'failed':'expired');
    expect(x.city().assets[kit]).toMatchObject({remaining:route==='breach'?0:1,evidenceIds:['poc:prior']});
});
