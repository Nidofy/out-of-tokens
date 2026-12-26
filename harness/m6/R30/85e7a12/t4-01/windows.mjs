import assert from 'node:assert/strict';
import {loadNegotiationContent} from '../../../../../packages/oot-content/dist/index.js';
import {createInitialState,dispatchCommand,enterCity,planCity} from '../../../../../packages/oot-core/dist/index.js';
import {projectCity} from '../../../../../packages/oot-platform/dist/experience-projection.js';
import {context} from '../../../../../packages/oot-core/dist/city/rival-economy.js';
import {evaluate} from '../../../../../packages/oot-core/dist/city/rival-policy.js';
import {peak} from '../../../../../packages/oot-core/dist/city/windows.js';
const c=loadNegotiationContent(); c.events=[];const r=c.campaign.city.rules;
r.tenders.unshift(r.tenders.splice(3,1)[0]);
let s=createInitialState(c,41);s.absoluteSlot=140;s.cash=60000;s.debtPaid=true;s.campaign.chapter=3;enterCity(s,c,[]);
const city=()=>s.campaign.city;
const notices=()=>Object.values(city().tenders);
const send=cmd=>{const next=dispatchCommand(s,cmd,c);assert.equal(next.error,null,JSON.stringify(cmd)+' -> '+next.error);s=next.state;};
const until=n=>{while(s.absoluteSlot<n)send({type:'advance'})};
const job=c.commissions.find(j=>j.id==='infra-index');
const v=context(c,city(),notices()[0],'budget');
for(const [cash,lock] of [[120000,1],[120000,0],[180000,60000],[180000,60001]]) {
 v.self.cashCents=cash;v.self.lockedCents=lock;const options=evaluate(v);
 assert.equal(options.length>1,cash-lock>=120000);
 for(const o of options.slice(1)){assert.equal(o.costCents,120000);assert.equal(o.feeCents,3*Math.round(1280*83*o.price/1000));}
 console.log('cash',cash,lock,options.length);
}
let count=0;
for(const delivery of ['multi','retainer'])for(const now of [126,128,139,140])for(const cap of [500,600,800])for(const k of [0,1,2,3,4,5,6,7]){
 const n=delivery==='multi'?2:3;
 const queue=Array.from({length:5},(_,i)=>({sourceId:String.fromCharCode(68-i),remainingWork:300+327*i+10*k,phaseIndex:0,phaseStart:now+7+13*i+k,dueSlot:now+17+14*i+k,reservedHeads:i%3}));
 const expected={scheduledWP:0,start:now+12,phase:0,heads:0,firstScheduledWP:0};
 for(let a=now+12;a<=now+20;a++){
  let start=a;
  const q=structuredClone(queue).sort((x,y)=>x.dueSlot-y.dueSlot);
  const loads=new Map();
  for(let slot=now;slot<now+100;slot++)if(slot%4<2){
    let left=cap,heads=0;
    for(const p of q)if(p.remainingWork&&p.phaseStart<=slot&&p.dueSlot>slot&&left){
      const use=Math.min(p.remainingWork,left);heads+=p.reservedHeads;left-=use;p.remainingWork-=use;
    }
    loads.set(slot,[cap-left,heads]);
  }
  for(let phase=0;phase<n;phase++){
    const window=Array.from(loads).filter(([slot])=>slot>=start).slice(0,6);
    const amt=window.reduce((sum,[slot,[used,heads]])=>sum+used,0);
    if(amt>expected.scheduledWP){expected.scheduledWP=amt;expected.start=a;expected.phase=phase;}
    if(!phase)expected.firstScheduledWP=Math.max(expected.firstScheduledWP,amt);
    expected.heads=Math.max(expected.heads,...window.map(([slot,[used,h]])=>h));
    start=delivery==='multi'?window.at(-1)[0]+2:start+28;
  }
 }
 const actual=peak(queue,now,now+12,now+20,{...job,delivery},cap,Array(n).fill(2000));
 assert.deepEqual(actual,expected);count++;
}
console.log('independent windows',count,'award points',count*9);
for(const offset of [140,196]){
 until(offset);const source=notices().find(t=>t.postedAt===offset&&t.kind==='public');assert.equal(source.templateId,'infra-index');
 const studio=city().rivals.budget;source.marketResolved=true;source.status='expired';source.publicWinner='budget';studio.relation=60;
 studio.projects=[{sourceId:source.id,phaseStart:offset,dueSlot:offset+1,phaseIndex:1,remainingWork:1200,costCents:40000,feeCents:106240,reservedHeads:1,rescueIssued:false}];
 until(offset+1);
 const sub=notices().find(t=>t.kind==='subcontract'&&t.postedAt===offset+1);assert.ok(sub);
 assert.equal(sub.templateId,'infra-module');assert.deepEqual(sub.phaseWP,[400]);assert.equal(sub.offer.terms.sourcePhase,1);
 const phase=sub.offer.terms.phases[0];
 assert.deepEqual([phase.shareNum,phase.shareDen,phase.feeCents],[400,2000,21248]);
 const job='job:'+sub.id;
 send({type:'city',action:'confirm-contract',tenderId:sub.id,expectedVersion:sub.version});
 send({type:'assign',job,team:[{character:'qwen',role:'worker',mode:'local'},{character:'bluewhale',role:'reviewer',mode:'local'}]});
 until(offset+2);send({type:'deliver',job});
 console.log('relay',sub.id,city().organizations.infra.trust,s.ledger.filter(x=>x.reason.endsWith(':'+job)).map(x=>x.amount));
}
until(224);
const direct=notices().find(t=>t.kind==='direct');assert.ok(direct);assert.equal(direct.templateId,'infra-index');
const origin=city().tenders[direct.offer.terms.sourceId];assert.equal(origin.kind,'subcontract');
const vm=projectCity(s,c,{contract:1,contentVersion:c.version,lineageId:'audit',revision:1});
const v0=vm.contracts.find(a=>a.tenderId===direct.id);
console.log('direct after relay',direct.id,origin.id,direct.templateId,direct.phaseWP,v0.totalFeeCents);
assert.equal(v0.totalFeeCents,318720);
const cmd={type:'city',action:'confirm-contract',tenderId:direct.id,expectedVersion:direct.version};
const before=s.cash;send(cmd);assert.equal(Math.round(100*(s.cash-before)),31872);
assert.equal(dispatchCommand(s,cmd,c).error,'STALE_TENDER');
const j=s.jobs.find(j=>j.id==='job:'+direct.id);
until(j.deadline+Math.floor(j.duration/2)+1);
console.log('automatic breach',s.absoluteSlot,city().tenders[direct.id].status,s.ledger.filter(x=>x.reason.endsWith(':'+j.id)).map(x=>x.amount));
assert.equal(city().tenders[direct.id].status,'failed');
assert.deepEqual(s.ledger.filter(x=>x.reason.endsWith(':'+j.id)).map(x=>x.amount),[318.72,-637.44]);
