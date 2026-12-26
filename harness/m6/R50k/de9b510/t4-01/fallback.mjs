import assert from 'node:assert/strict';
import {createInitialState,dispatchCommand,enterCity,getViewModel} from './tree/packages/oot-core/dist/index.js';
import {loadCityCandidate} from './tree/packages/oot-content/dist/index.js';
import {meters} from './tree/apps/sim-cli/dist/city-measures.js';
// Use the preexisting synthetic chapter-3 emergency fixture from apps/sim-cli/city-routes.test.ts.
const c=loadCityCandidate();c.events=[];
let s=createInitialState(c,41);s.absoluteSlot=128;s.campaign.chapter=3;s.campaign.chapterStarted=128;
s.cash=60000;s.reputation=50;s.debtPaid=true;
s.campaign.software.push('search','rag','prompt');s.campaign.hardware.network=2;
for(const j of c.commissions)if(j.delivery!=='oneshot'&&!j.offerOnly)j.offerOnly=true;
enterCity(s,c,[]);
const m=meters(c,s),commands=[];
const send=cmd=>{const r=dispatchCommand(s,cmd,c);assert.equal(r.error,null);m.audit(s,cmd,r,{},commands.length);commands.push(cmd);s=r.state};
while(s.absoluteSlot<156)send({type:'advance'});
const id=getViewModel(s,c).fallbackOffer.id,job='job:'+id;
send({type:'campaign',action:'accept-fallback',id});
send({type:'assign',job,team:[{character:'qwen',role:'worker',mode:'local'},{character:'bluewhale',role:'reviewer',mode:'local'}]});
for(let i=0;i<25;i++){
 const j=s.jobs.find(k=>k.id===job);
 if(j.status==='delivered')break;
 if(j.status!=='review'){send({type:'advance'});continue;}
 const pass=getViewModel(s,c).jobs.find(x=>x.id===job).passQuality;
 send({type:j.quality<pass&&!j.reworked&&s.absoluteSlot<=j.deadline?'rework':'deliver',job});
}
const x=m.finish({state:s,commands,error:null,reason:'limit'});
assert.equal(s.absoluteSlot,169);assert.equal(s.ledger.filter(p=>p.reason==='delivery:'+job).length,2);
assert.deepEqual(x.details.completed,[{slot:169,id:job,kind:'fallback'}]);assert.deepEqual(x.details.deliveries,[]);
console.log('PASS two fallback phases counted as one terminal non-city job',JSON.stringify(x.details.completed));
