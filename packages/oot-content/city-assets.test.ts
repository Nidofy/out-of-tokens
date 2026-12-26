import {expect,test} from 'vitest';
import {createInitialState,dispatchCommand,enterCity,planCity} from 'oot-core';
import {loadLivingCityContent} from './src/index.js';

const kit='retrieval-kit';
const team=['qwen','bluewhale'].map(character=>({character,role:'worker',mode:'local'} as const));
function game(index=0,seed=41,software=true){
    const c=loadLivingCityContent(),r=c.campaign!.city!.rules!;c.events=[];
    r.tenders.unshift(r.tenders.splice(index,1)[0]!);
    let s=createInitialState(c,seed);
    s.absoluteSlot=128;s.campaign!.chapter=2;s.cash=60000;s.debtPaid=true;
    if(software)s.campaign!.software.push('search','rag','prompt');
    enterCity(s,c,[]);
    const city=()=>s.campaign!.city!,t=()=>city().tenders['city:1:1']!,key=()=>({tenderId:t().id,expectedVersion:t().version});
    const send=(cmd:unknown,error?:string)=>{
        const old=s,copy=JSON.stringify(old),res=dispatchCommand(s,cmd,c);
        expect(res.error,JSON.stringify(cmd)).toBe(error??null);
        expect(JSON.stringify(old)).toBe(copy);
        if(error){expect(res.state).toBe(s);expect(res.events).toEqual([])}
        s=res.state;
        return res.events.map(e=>e.type);
    };
    const to=(slot:number)=>{while(s.absoluteSlot<slot)send({type:'advance'})};
    const act=(action:string,args:object={},error?:string)=>send({type:'city',...key(),action,...args},error);
    const inventory=(remaining=2,source='poc:prior')=>{
        city().assets[kit]={templateFamily:kit,evidenceIds:[source],remaining};
    };
    const draft={style:index===1?'experience':'local',tier:'deep',team:[team[0]!]} as const;
    const submit=(use=false,price=r.tenders[0]!.maxPermille)=>{
        act('start-demo',{...draft,...(use?{assetId:kit}:{})});
        to(137);act('submit-bid',{pricePermille:price});
    };
    const answer=(round:number,optionId:string,error?:string)=>act('defend-round',
        {round,optionId,...(optionId==='written'?{}:{speakerId:'qwen'})},error);
    const lose=()=>{
        submit();to(140);answer(1,'hold-scope');
        if(t().status==='hearing')answer(2,'written');
        expect(t().status).toBe('lost');
    };
    return {c,s:()=>s,city,t,send,to,key,act,inventory,draft,submit,answer,lose};
}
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
    city().assets[kit]!.remaining=0;act('confirm-contract',{},'ASSET_EMPTY');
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
