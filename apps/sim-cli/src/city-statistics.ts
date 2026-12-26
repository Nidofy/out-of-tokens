import {order,policies} from './city-work-policy.js';
import type {Policy} from './city-work-policy.js';

export type Panel='chapter2'|'chapter3'|'chapter4';
export const panels:Panel[]=['chapter2','chapter3','chapter4'];
export interface Sample {scenario:string;policy:Policy;seed:number;delta:number|null}
export const average=(xs:number[])=>xs.length?xs.reduce((a,b)=>a+b,0)/xs.length:null;
const sorted=(xs:number[])=>[...xs].sort((a,b)=>a-b);
export const nearest=(xs:number[],p:number)=>xs.length?sorted(xs)[Math.max(0,Math.ceil(xs.length*p)-1)]!:null;
export function median(xs:number[]){
    if(!xs.length)return null;
    const values=sorted(xs),i=xs.length>>1;
    return xs.length%2?values[i]!:(values[i-1]!+values[i]!)/2;
}
export function describe(xs:number[]){
    return {n:xs.length,mean:average(xs),median:median(xs),p10:nearest(xs,.1),p90:nearest(xs,.9)};
}
// Analysis has no access to an engine RNG. Keep one independent continuous
// stream per method and run tests in canonical order after all workers join.
export function generator(seed:number){
    let x=seed>>>0;
    if(!x)throw Error('ZERO_ANALYSIS_SEED');
    return ()=>{
        x^=x<<13;x^=x>>>17;x^=x<<5;
        return x>>>0;
    };
}
export const infer={bootstrap:10000,permutations:100000,bootstrapSeed:6121501,permutationSeed:6121502,alpha:.05};
export function resample(xs:number[],boot:()=>number,swap:()=>number,
    settings:Pick<typeof infer,'bootstrap'|'permutations'>=infer){
    const n=xs.length;
    if(!n)return {low:null,high:null,extreme:null,p:1};
    const observed=Math.abs(xs.reduce((a,b)=>a+b,0));
    if(!xs.every(Number.isSafeInteger)||!Number.isSafeInteger(xs.reduce((s,x)=>s+Math.abs(x),0)))
        throw Error('INVALID_CENTS');
    const means:number[]=[];
    for(let i=0;i<settings.bootstrap;i++){
        let z=0;
        for(let j=0;j<n;j++)z+=xs[Math.floor(boot()/4294967296*n)]!;
        means.push(z/n);
    }
    let extreme=0;
    for(let i=0;i<settings.permutations;i++){
        let z=0;
        for(let j=0;j<n;j++)z+=swap()>=2147483648?xs[j]!:-xs[j]!;
        if(Math.abs(z)>=observed)extreme++;
    }
    return {low:nearest(means,.025),high:nearest(means,.975),extreme,p:(extreme+1)/(settings.permutations+1)};
}
export function holm(ps:number[],alpha=infer.alpha){
    const ranked=ps.map((p,i)=>({i,p})).sort((a,b)=>a.p-b.p||a.i-b.i);
    const output:{adjusted:number;reject:boolean}[]=[];
    let peak=0,pass=true;
    for(const [k,{i,p}] of ranked.entries()){
        if(!(p>=0&&p<=1))throw Error('INVALID_P');
        peak=Math.max(peak,Math.min(1,p*(ps.length-k)));
        pass=pass&&p<=alpha/(ps.length-k);
        output[i]={adjusted:peak,reject:pass};
    }
    return output;
}
export function comparisons(rows:Sample[],seeds:number[],settings=infer){
    const index=new Map<string,number|null>();
    const key=(panel:string,p:Policy,seed:number)=>panel+'/'+p+'/'+seed;
    const ids=[...policies].sort(order),requested=sorted(seeds);
    if(new Set(seeds).size!==seeds.length)throw Error('REPEATED_SEED');
    for(const x of rows){
        const id=key(x.scenario,x.policy,x.seed);
        if(index.has(id))throw Error('DUPLICATE_RUN');
        index.set(id,x.delta);
    }
    const boot=generator(settings.bootstrapSeed),swap=generator(settings.permutationSeed),pairs=[];
    for(const scenario of panels)for(const [i,a] of ids.entries())for(const b of ids.slice(i+1)){
        const differences:number[]=[];
        for(const seed of requested){
            const left=index.get(key(scenario,a,seed)),right=index.get(key(scenario,b,seed));
            if(left!=null&&right!=null)differences.push(left-right);
        }
        pairs.push({scenario,a,b,missing:requested.length-differences.length,...describe(differences),
            ...resample(differences,boot,swap,settings)});
    }
    const family=holm(pairs.map(x=>x.p),settings.alpha);
    return pairs.map((pair,i)=>({...pair,...family[i]!}));
}
