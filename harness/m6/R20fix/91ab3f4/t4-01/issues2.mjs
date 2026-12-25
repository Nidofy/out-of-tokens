import {loadMetroContent} from '../../../../../packages/oot-content/dist/index.js';
import {createInitialState,dispatchCommand,enterCity,planCity,cityOrder} from '../../../../../packages/oot-core/dist/index.js';
import assert from 'node:assert/strict';
const c=loadMetroContent(); c.events=[];
function game(u=140,ch=3) {
 let s=createInitialState(c,41);s.absoluteSlot=u;s.cash=60000;s.debtPaid=true;s.campaign.chapter=ch;
 const events=[];enterCity(s,c,events);
 const send=cmd=>{const out=dispatchCommand(s,cmd,c);assert.equal(out.error,null,JSON.stringify(cmd)+' -> '+out.error);s=out.state;events.push(...out.events);return out;};
 const city=()=>s.campaign.city;
 const until=slot=>{while(s.absoluteSlot<slot)send({type:'advance'})};
 const portfolio=()=>Object.values(city().tenders);
 return {state:()=>s,city,send,until,portfolio,events};
}
const g=game();g.until(196);
for(const t of g.portfolio())console.log(t.id,t.templateId,t.publicWinner,g.city().market.publicOutcomes.find(x=>x.tenderId===t.id)?.delivery,t.sealedRivals.map(r=>[r.orgId,r.trust]));
const f=game(126,2); console.log('initial',cityOrder(f.state(),c).orgs,f.events);
f.until(137);const studio=f.city().rivals.boutique;
const t=f.portfolio()[0];
console.log('before cash probe',studio,t.sealedRivals);
studio.cashCents=t.sealedRivals.find(r=>r.orgId==='boutique').costCents;
for(const n of [138,140,168]){
 f.until(n);
 const o=f.city().rivals.boutique;
 console.log('cash probe',n,o.cashCents,o.resting,f.events.filter(e=>e.type.includes('Maintenance')&&e.message.includes('boutique')));
}
const p=game(128,2);console.log('defaults',p.events);
const t0=p.portfolio()[0];
for (const [i,focus] of ['coffee-chat','market-research','tech-dd'].entries()){
 const cmd={type:'city',action:'scout',focus,actorId:'qwen',tenderId:t0.id,expectedVersion:p.portfolio()[0].version};
 console.log('trial',focus,planCity(p.state(),c,'intel',cmd));
 p.send(cmd);p.until(p.state().absoluteSlot+1);if(i===1)p.until(132);
}
console.log('reports',JSON.stringify(p.city().intelligence));
