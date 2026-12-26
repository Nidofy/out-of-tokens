import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {comparisons} from './tree/apps/sim-cli/dist/city-statistics.js';
import {policies} from './tree/apps/sim-cli/dist/city-work-policy.js';
const settings={bootstrap:100,permutations:1000,bootstrapSeed:6121501,permutationSeed:6121502,alpha:0.05};
const rows=policies.flatMap((policy,i)=>[1,2,3].map(seed=>({seed,scenario:'chapter2',policy,delta:policy==='cash'&&seed===3?null:i*seed})));
const tested=comparisons(rows.toReversed(),[3,2,1],settings);
const rng=seed=>{
 let n=BigInt(seed);
 const f=x=>BigInt.asUintN(32,x);
 return ()=>{n=f(n^(n<<13n));n=f(n^(n>>17n));n=f(n^(n<<5n));return n};
};
const b=rng(settings.bootstrapSeed),p=rng(settings.permutationSeed);
const ids=[...policies].sort();
let pos=0,sampled=0;
for(const scenario of ['chapter2','chapter3','chapter4'])for(let i=0;i<ids.length;i++)for(let j=i+1;j<ids.length;j++){
 const a=ids[i],z=ids[j];
 const actual=tested[pos++];assert.equal(actual.a,a);assert.equal(actual.b,z);assert.equal(actual.scenario,scenario);
 const diff=[];
 for(const q of [1,2,3]){
  const find=k=>rows.find(r=>r.seed===q&&r.scenario===scenario&&r.policy===k)?.delta;
  if(find(a)!=null&&find(z)!=null)diff.push(find(a)-find(z));
 }
 assert.equal(actual.n,diff.length);assert.equal(actual.missing,3-diff.length);
 if(!diff.length){assert.equal(actual.p,1);assert.equal(actual.low,null);continue;}
 const means=Array.from({length:settings.bootstrap},()=>diff.map(()=>diff[Number((b()*BigInt(diff.length))>>32n)]).reduce((x,y)=>x+y,0)/diff.length).sort((a,b)=>a-b);
 assert.equal(actual.low,means[2]);assert.equal(actual.high,means[97]);
 const observed=Math.abs(diff.reduce((x,y)=>x+y,0));let g=0;
 for(let k=0;k<settings.permutations;k++)if(Math.abs(diff.map(v=>p()>>31n?v:-v).reduce((x,y)=>x+y,0))>=observed)g++;
 assert.equal(actual.extreme,g);assert.equal(actual.p,(g+1)/1001);sampled++;
}
const sorted=[...tested].sort((a,b)=>a.p-b.p);let peak=0;
for(const [k,v] of sorted.entries()){peak=Math.min(1,Math.max(peak,(sorted.length-k)*v.p));assert.equal(v.adjusted,peak);assert.equal(v.reject,peak<=settings.alpha)}
const actual=readFileSync('../matrix41/pairs.csv','utf8').trim().split('\n');
assert.equal(actual.length,109);
const names=actual[0].split(',');
for(const row of actual.slice(1)){
 const a=Object.fromEntries(row.split(',').map((x,i)=>[names[i],x]));
 assert.equal(a.n,'1');assert.equal(a.p,'1');assert.equal(a.reject,'false');assert.equal(a.extreme,'100000');assert.equal(a.low,a.high);
}
console.log('PASS',pos,'synthetic comparisons with independent 32-bit implementation;',sampled,'sampled; 72 empty; dev matrix singleton 108 comparisons p=1 incl ties');
