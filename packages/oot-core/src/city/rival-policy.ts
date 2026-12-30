import type {DemoStyle} from './model.js';
import {requireCity as check} from './invariants.js';

type Action='pass'|'low'|DemoStyle;
export interface RivalDecisionContext {
    self:{id:string;weights:number[];specialty:'low'|DemoStyle;costPerWP:number;capacityWP:number;
        cashCents:number;lockedCents:number;canLocal:boolean;heads:number;proof:string;proofStyle:DemoStyle|'any';
        baseQ:number;lowBonus:number;performance:Record<string,{assessed:number;wins:number}>};
    notice:{publicTag:DemoStyle;sample:string;localOnly:boolean;workWP:number;workSlots:number;
        scheduledWP:number;phaseCount?:number;firstScheduledWP?:number;minTeamSize:number;rank:number;rewardCents:number;scale:number;
        prices:number[];maxPrice:number;low:number;streakBonus:number;passDiscount?:number;loadCap:number};
    market:{prices:number[]};
}
export interface ActionWeight {
    action:Action;style:DemoStyle;price:number;proof:boolean;weight:number;utility:number;
    costCents:number;feeCents:number;slack:number;penalty:number;
}
const clamp=(x:number)=>Math.min(100,Math.max(0,x));
const half=(n:number,d:number)=>Math.sign(n)*Math.floor((2*Math.abs(n)+d)/(2*d));
const pct=(n:number,d:number)=>d?clamp(half(n*100,d)):n?100:0;
export function loadPenalty(used:number,capacity:number,cap=130){
    return !capacity||100*used>cap*capacity?null:Math.min(10,half(100*Math.max(0,used-capacity),3*capacity));
}
// The scorer never receives the state, client preferences, other bids, or an RNG.
export function evaluate({self:p,notice:t,market}:Readonly<RivalDecisionContext>):readonly ActionWeight[]{
    const cash=p.cashCents-p.lockedCents,cap=t.workSlots*p.capacityWP*100;
    const used=t.scheduledWP+t.workWP,cost=t.workWP*p.costPerWP*(t.phaseCount??1);
    const pressure=half(pct(t.scheduledWP,cap)+pct(p.lockedCents,p.cashCents),2);
    const pass:ActionWeight={action:'pass',style:t.publicTag,price:0,proof:false,weight:0,utility:10+half(pressure,5)-(t.passDiscount??0),
        costCents:0,feeCents:0,slack:0,penalty:0};
    const out=[pass],penalty=loadPenalty(used,cap,t.loadCap);
    let maxMargin=-1;
    if(penalty!==null&&cash>=cost&&p.heads>0){
        const ref=Math.floor((cap-(t.firstScheduledWP??t.scheduledWP))/t.workSlots);
        const slack=ref>0?t.workSlots-Math.ceil(t.workWP/ref):-1;
        const prices={low:t.low,experience:1000,technical:1100,local:1000};
        for(const a of ['low','experience','technical','local'] as const){
            const price=prices[a],style=a==='low'?(p.specialty==='low'?t.publicTag:p.specialty):a;
            if(price>t.maxPrice||!t.prices.includes(price)||(!p.canLocal&&(t.localOnly||style==='local'))||
                out.some(x=>x.price===price&&x.style===style))continue;
            const proof=p.proof===(t.sample==='catalog-check'?'dedup':t.sample)&&(p.proofStyle==='any'||p.proofStyle===style);
            const fit=50+25*Number(p.specialty==='low'?a==='low':p.specialty===style)+
                10*Number(t.publicTag===style)+15*Number(proof);
            const fee=half(t.rewardCents*t.scale*price,1000000)*(t.phaseCount??1);
            if(fee<=0)continue;
            const g=pct(fee-cost,fee),h=p.performance[a];
            const features=[g,pct((h?.wins??0)+1,(h?.assessed??0)+2),t.rank,fit,-pct(used,cap),-pct(cost,cash)];
            const streak=market.prices.slice(-3).filter(v=>v<=900).length>=2;
            const bias=a==='low'?p.lowBonus+(streak?t.streakBonus:0):0;
            const utility=half(p.weights.reduce((n,w,i)=>n+w*features[i]!,0),10)+bias;
            out.push({action:a,style,price,proof,utility,weight:0,costCents:cost,feeCents:fee,slack,penalty});
            maxMargin=Math.max(maxMargin,g);
        }
    }
    if(out.length>1&&p.id==='boutique'&&maxMargin<25)
        pass.utility=Math.max(pass.utility,Math.max(...out.slice(1).map(v=>v.utility))+13);
    const m=Math.max(...out.map(v=>v.utility));
    for(const x of out)x.weight=Math.max(0,26-m+x.utility)**2;
    return out;
}
export function choose<T extends {weight:number}>(options:readonly T[],draw:()=>number):T{
    const positive=options.filter(x=>x.weight>0);
    check(positive.length,'INVALID_POLICY');
    if(positive.length===1)return positive[0]!;
    const total=positive.reduce((n,item)=>n+item.weight,0);
    let point=Math.floor(draw()*total/4294967296);
    for(const item of positive)if((point-=item.weight)<0)return item;
    throw Error('INVALID_DRAW');
}
export const quality=(base:number,specialty:string,choice:ActionWeight,draw:()=>number)=>
    clamp(base+Math.floor(draw()*13/4294967296)-6+5*Number(specialty===choice.style)-choice.penalty);
