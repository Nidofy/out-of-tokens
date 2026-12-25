// Executable content examples, not a selector installed in the simulation.
import {expect,test} from 'vitest';
import {loadCitySlice,loadFullContent} from './src/index.js';

const {rules:r,templates:[bookJob,teaJob]}=loadCitySlice();
const [book,tea]=r.tenders;
const scale=r.evaluation.rewardScalePermille;
const half=(n:number,d:number)=>Math.sign(n)*Math.floor((Math.abs(n)*2+d)/(2*d));
const sum=(xs:number[])=>xs.reduce((a,b)=>a+b,0);
const clamp=(n:number)=>Math.max(0,Math.min(n,100));
type Style=typeof r.styles[number];
type Person={wp:number;entry:boolean;effectiveVersion:Record<string,number>};
function verified(t:typeof r.tenders[number],style:Style,complete:boolean,team:Person[],search=false){
    if(!complete)return false;
    const actual=team.filter(p=>p.wp>0&&p.entry);
    return actual.length>0&&t.proof.anyOf.some(condition=>{
        if(condition.when==='research')return search&&condition.styles.some(s=>s===style);
        if('style' in condition&&condition.style!==style)return false;
        return actual.some(p=>Object.entries(condition.skills).every(([k,v])=>(p.effectiveVersion[k]??0)>=v));
    });
}
test('E01 · frozen chapter 2 briefs, skill weights, prices, conditions and demo work',()=>{
    expect([bookJob,teaJob].map(t=>[t.reward,t.workload,t.workSlots,t.clarity,...t.qualityLines])).toEqual([
        [2000,40,8,85,60,69,80],[1600,30,6,90,50,65,78]
    ]);
    expect([bookJob,teaJob].map(t=>Object.values(t.weights))).toEqual([[.25,.05,.30,0,0,.40],[.05,.15,.05,.30,.40,.05]]);
    expect(r.tenders.map(t=>[t.minTeamSize,t.tag,t.idealPermille,...t.softPermille])).toEqual([
        [1,'local',1000,900,1100],[1,'experience',900,850,1050]
    ]);
    expect(r.organizations.map(o=>o.weights)).toEqual([[35,25,15,15,10],[30,35,20,10,5],[3,5,1,2,1,2],[5,2,4,4,4,3]]);
    expect(r.organizations.map(o=>o.preferences)).toEqual([['technical','local'],['experience','technical'],['low'],['technical']]);
    expect(r.rivals.map(p=>[p.cash,p.capacityWP,p.costPerWP,p.baseQ,p.heads,p.relationship,p.trust,p.reputation]))
        .toEqual([[2200,8,20,58,2,50,50,10],[3200,6,32,73,2,50,50,10]]);
    expect([bookJob,teaJob].map(t=>Math.ceil(t.workload*r.demo.ratioPermille/1000))).toEqual([8,6]);
    expect(scale).toBe(Math.round(loadFullContent().balance!.rewardScale*1000));
    expect(r.evaluation.rank).toEqual({ordinary:30,priority:60,major:90});
    expect(r.evaluation.rivalDefense).toBe(0);
    expect(r.evaluation.trustDelta).toEqual({onTime:8,late:2,breach:-12});
    expect(r.hearing.options.map(o=>o.scoreDelta)).toEqual([3,1,-1,0]);
    expect(r.hearing.options[1].leadOnly).toBe(true);
    expect(bookJob.workload+Math.ceil(bookJob.workload*r.hearing.options[0].extraPermille/1000)).toBe(50);
});
test('E01 · a single actual contributor must satisfy one complete proof branch',()=>{
    const worker=(effectiveVersion:Person['effectiveVersion'],wp=1,entry=true)=>({effectiveVersion,wp,entry});
    const expert=worker({recall:7});
    expect(verified(book,'local',false,[expert])).toBe(false);
    expect(verified(book,'local',true,[expert])).toBe(true);
    expect(verified(book,'technical',true,[worker({reason:6}),worker({recall:6})])).toBe(false);
    expect(verified(book,'technical',true,[worker({reason:6,recall:6})])).toBe(true);
    expect(verified(book,'local',true,[worker({recall:10},0),worker({recall:10},1,false)],true)).toBe(false);
    for(const style of r.styles)expect(verified(book,style,true,[worker({})],true)).toBe(style!=='experience');
    for(const skill of ['media','create']){
        expect(verified(tea,'local',true,[worker({[skill]:7})])).toBe(false);
        expect(verified(tea,'local',true,[worker({[skill]:8})])).toBe(true);
    }
    expect(verified(tea,'experience',true,[worker({write:7}),worker({create:6})])).toBe(false);
    expect(verified(tea,'technical',true,[worker({write:7,create:6})])).toBe(false);
    expect(verified(tea,'experience',true,[worker({write:7,create:6})])).toBe(true);
});

// Only the public part of a notice is a policy input. Extra studios are test vectors from §6.
type Actor={id:string;cash:number;capacityWP:number;costPerWP:number;specialty:Style|'low';weights:number[];
    proof:string;proofStyle:Style|'any';lowBonus:number;canLocal:boolean;heads:number;baseQ:number};
const budget:Actor={...r.rivals[0],weights:r.organizations[2].weights};
const boutique:Actor={...r.rivals[1],weights:r.organizations[3].weights};
const wrapper:Actor={id:'wrapper',cash:1800,capacityWP:5,costPerWP:18,specialty:'experience',weights:[3,4,2,5,1,3],
    proof:'storyboard',proofStyle:'any',lowBonus:0,canLocal:false,heads:1,baseQ:65};
const collective:Actor={id:'collective',cash:1600,capacityWP:7,costPerWP:21,specialty:'local',weights:[2,2,4,5,3,4],
    proof:'dedup',proofStyle:'any',lowBonus:0,canLocal:true,heads:2,baseQ:68};
function notice(t:typeof r.tenders[number]){
    const job=t.templateId===book.templateId?bookJob:teaJob;
    return {reward:job.reward,wp:job.workload,slots:job.workSlots,tag:t.tag,local:t.localOnly,
        sample:t.sample,rank:t.major?r.evaluation.rank.major:r.evaluation.rank.ordinary,ref:r.publicLowPermille,max:t.maxPermille};
}
const catalog=notice(book),display=notice(tea);
const actions=['pass','low',...r.styles] as const;
function qualityPenalty(used:number,capacity:number){
    if(capacity<=0||100*used>r.evaluation.loadCapPercent*capacity)return null;
    return Math.min(10,half(100*Math.max(0,used-capacity),3*capacity));
}
function passValue(id:string,maxG:number,best:number){
    return id==='boutique'&&maxG<25?Math.max(10,best+13):10;
}
function policy(p:Actor,t:ReturnType<typeof notice>,sales:number[]=[]){
    const cost=t.wp*p.costPerWP,capacity=t.slots*p.capacityWP;
    const gain:number[]=[], utility:(number|null)[]=[10];
    const rate={low:t.ref,experience:r.pricesPermille[1],technical:r.pricesPermille[2],local:r.pricesPermille[1]};
    for(const a of actions){
        if(a==='pass')continue;
        const style=a==='low'?(p.specialty==='low'?t.tag:p.specialty):a;
        const price=rate[a];
        if((!p.canLocal&&(t.local||style==='local'))||price>t.max||cost>p.cash||qualityPenalty(t.wp,capacity)===null){
            utility.push(null);continue;
        }
        const matches=p.specialty==='low'?a==='low':style===p.specialty;
        const sample=p.proof===(t.sample==='catalog-check'?'dedup':'storyboard')&&(p.proofStyle==='any'||p.proofStyle===style);
        const fit=50+25*Number(matches)+10*Number(t.tag===style)+15*Number(sample);
        const income=half(t.reward*100*scale*price,1_000_000);
        const G=clamp(half(100*(income-cost*100),income));
        const features=[G,50,t.rank,fit,-clamp(half(100*t.wp,capacity)),-clamp(half(100*cost,p.cash))];
        const repeat=sales.slice(-3).filter(s=>s<=900).length>=2;
        const bias=a==='low'?p.lowBonus+(repeat?r.evaluation.lowStreakBonus:0):0;
        utility.push(half(sum(p.weights.map((w,i)=>w*features[i]!)),10)+bias);
        gain.push(G);
    }
    if(gain.length)utility[0]=passValue(p.id,Math.max(...gain),Math.max(...utility.slice(1).map(x=>x??-Infinity)));
    const best=Math.max(...utility.map(x=>x??-Infinity));
    const weights=utility.map(x=>x===null?0:Math.max(0,26-best+x)**2);
    return {utility,weights,total:sum(weights)};
}

test('E02 · the nine policy rows match the balance book including low-margin pass',()=>{
    const expected=[
        [0,676,81,100,121],[0,324,144,676,256],[676,0,0,0,0],[0,625,81,100,676],
        [0,676,121,49,36],[81,361,289,676,169],[0,625,676,81,0],[9,625,361,225,676],
        [676,49,0,169,9]
    ];
    for(const t of [catalog,display]){
        for(const p of [budget,boutique,wrapper,collective]){
            const {weights,total}=policy(p,t);
            expect(weights).toEqual(expected.shift());
            if(p.id==='budget'){
                expect(weights[1]!/total).toBeGreaterThanOrEqual(.4);
                expect(weights[1]!/total).toBeLessThanOrEqual(.8);
            }
            if(p.id==='collective')expect(weights[4]).toBe(Math.max(...weights));
        }
    }
    const poor=policy(boutique,{...catalog,reward:1600});
    expect(poor.weights).toEqual(expected.shift());
    expect(poor.weights[0]!/poor.total).toBeGreaterThanOrEqual(.5);
    expect([24,25].map(g=>passValue('boutique',g,43))).toEqual([56,10]);
});
test('E02 · exact load, resources, seats, low streak and private preference controls',()=>{
    const used=[99000,100000,101000,101490,101500,115000,130000,130001,131000];
    expect(used.map(u=>qualityPenalty(u,100000))).toEqual([0,0,0,0,1,5,10,null,null]);
    for(const p of [{...budget,cash:799},{...budget,capacityWP:0},wrapper]){
        expect(policy(p,catalog).weights).toEqual([676,0,0,0,0]);
    }
    const heads=wrapper.heads,slack=display.slots-Math.ceil(display.wp/wrapper.capacityWP);
    expect([heads,slack,100-20*Number(slack<1)-20*Number(heads<tea.minTeamSize)]).toEqual([1,0,80]);
    const low=(history:number[])=>policy(budget,catalog,history).utility[1];
    expect([low([]),low([900,1000]),low([850,900,1000]),low([900,900,900]),low([900,1000,1000,900])]).toEqual([63,63,67,67,63]);
    expect(policy(budget,notice({...book,idealPermille:901}))).toEqual(policy(budget,catalog));
});
function pick(weights:number[],word:number){
    const point=Math.floor(word*sum(weights)/2**32);
    let prefix=0;
    return weights.findIndex(w=>(prefix+=w)>point);
}
test('E02 · prefix sampling, no pass quality, one sealed draw and stable tie order',()=>{
    const weights=[676,256,0];
    expect([675,676].map(i=>pick(weights,Math.ceil(i*2**32/932)))).toEqual([0,1]);
    let draws=0;
    const draw=()=>{draws++;return 2**31};
    function seal(p:Actor){
        const {weights}=policy(p,catalog);
        const action=actions[weights.filter(Boolean).length===1?weights.findIndex(Boolean):pick(weights,draw())];
        if(!action||action==='pass')return null;
        const style=action==='low'?(p.specialty==='low'?catalog.tag:p.specialty):action;
        return {action,q:clamp(p.baseQ+Math.floor(draw()*13/2**32)-6+5*Number(style===p.specialty)
            -qualityPenalty(catalog.wp,catalog.slots*p.capacityWP)!)};
    }
    expect(seal(wrapper)).toBeNull();
    expect(draws).toBe(0);
    const sealed=seal(budget);
    expect(sealed).toEqual({action:'low',q:58});
    for(let i=0;i<3;i++)expect(structuredClone(sealed)).toEqual(sealed);
    expect(draws).toBe(2);
    type Score={id:string;total:number;f:number;c:number;q:number};
    const winner=(scores:Score[])=>scores.filter(x=>x.total>=r.evaluation.cutoff).sort((a,b)=>
        b.total-a.total||b.f-a.f||b.c-a.c||b.q-a.q||(a.id<b.id?-1:a.id>b.id?1:0))[0]?.id;
    const a={id:'boutique',total:82,f:90,c:80,q:80},b={...a,id:'player'};
    expect(winner([b,a])).toBe(a.id);
    for(const k of ['f','c','q'] as const)expect(winner([a,{...b,[k]:b[k]+1}])).toBe(b.id);
    expect(winner([])).toBeUndefined();
    expect(winner([{...a,total:54}])).toBeUndefined();
    expect(draws).toBe(2);
});
test('E02 · price competitiveness under neutral and published narrow bands',()=>{
    const credibility=r.organizations[1].weights[4]!;
    const score=(p:number,ideal:number,ref:number)=>
        r.organizations[1].weights[2]!*(100-half(Math.abs(p-ideal),4))+credibility*(100-15*Number(p<ref));
    const delta=(upper:number,ideal:number)=>{
        const low=upper<=850?850:r.publicLowPermille;
        return (score(low,ideal,low)-score(900,ideal,low))/100;
    };
    expect([delta(1050,900),delta(850,850),delta(850,800)]).toEqual([0,2.6,2.4]);
    expect((score(850,900,900)-score(900,900,900))/100).toBe(-3.35);
});


test('A07/E01/E02 · a free non-contributor counts for delivery, never for proof or reference work',()=>{
    const control={...book,minTeamSize:2};
    const initial={effectiveVersion:{recall:5},wp:8,entry:true,locked:false,local:true,reference:6};
    const idle={effectiveVersion:{recall:10},wp:0,entry:false,locked:false,local:true,reference:9};
    const rows=[idle,{...idle,locked:true},{...idle,local:false}].map(second=>{
        const team=[initial,second];
        const heads=()=>team.filter(p=>!p.locked&&(!control.localOnly||p.local)).length;
        const submit=heads();
        const c=100-20*Number(submit<control.minTeamSize);
        const actual=team.filter(p=>p.wp>0&&p.entry);
        const proof=verified(control,'local',true,team);
        const reference=sum(actual.map(p=>p.reference));
        // Rechecking availability on a changed roster cannot retroactively rewrite the stored value.
        team[1]={...idle,locked:submit===2};
        return [submit,c,proof,reference,heads()];
    });
    expect(rows).toEqual([[2,100,false,6,1],[1,80,false,6,2],[1,80,false,6,2]]);
});
