import {loadMetroContent} from '../../../../../packages/oot-content/dist/index.js';
import {createInitialState,dispatchCommand,enterCity,planCity} from '../../../../../packages/oot-core/dist/index.js';
import assert from 'node:assert/strict';
const c=loadMetroContent(); c.events=[];
let s=createInitialState(c,41); s.absoluteSlot=140;s.cash=60000;s.debtPaid=true;s.campaign.chapter=3;
const events=[];enterCity(s,c,events);
const send=cmd=>{const out=dispatchCommand(s,cmd,c);assert.equal(out.error,null,JSON.stringify(cmd)+' -> '+out.error);s=out.state;return out;};
const city=()=>s.campaign.city;
const until=slot=>{while(s.absoluteSlot<slot)send({type:'advance'})};
const portfolio=()=>Object.values(city().tenders);
for(const offset of [140,196]){
 until(offset);
 const source=portfolio().find(t=>t.postedAt===offset&&t.kind==='public');
 console.log('source',offset,source.id,source.templateId,source.major);
 assert.equal(source.templateId,'book-offline');
 // Mirror fixed E03 delayed() fixture, change only the rival's locked workload and award.
 source.marketResolved=true;source.status='expired';source.publicWinner='budget';
 const studio=city().rivals.budget;studio.relation=60;
 studio.projects=[{sourceId:source.id,phaseStart:offset,dueSlot:offset+1,phaseIndex:0,remainingWork:1200,costCents:1200,feeCents:100000,reservedHeads:1,rescueIssued:false}];
 until(offset+1);
 const relay=portfolio().find(t=>t.postedAt===offset+1&&t.kind==='subcontract');
 assert.ok(relay);
 const cmd={type:'city',action:'confirm-contract',tenderId:relay.id,expectedVersion:relay.version};
 console.log('relay',offset+1,relay.id,relay.major,relay.offer.terms.phases[0].committedWP,planCity(s,c,'contract',cmd));
 send(cmd);
 const job='job:'+relay.id;
 send({type:'assign',job,team:[{character:'qwen',role:'worker',mode:'local'},{character:'bluewhale',role:'reviewer',mode:'local'}]});
 const j=()=>s.jobs.find(x=>x.id===job);
 while(j().status==='working')send({type:'advance'});
 console.log('job',s.absoluteSlot,j().quality,j().deadline);
 send({type:'deliver',job});
 console.log('delivered',s.absoluteSlot,city().tenders[relay.id].status,city().organizations['book-house']);
}
until(224);
console.log('week after eligible',s.absoluteSlot,portfolio().filter(t=>t.kind==='direct').map(t=>t.id),city().organizations['book-house']);
console.log('actions',portfolio().map(t=>[t.id,t.kind,t.templateId,t.status,t.trustDelta]));
