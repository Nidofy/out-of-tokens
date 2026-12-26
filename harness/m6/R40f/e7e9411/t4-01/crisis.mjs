import assert from 'node:assert/strict';
import {createInitialState,dispatchCommand,enterCity,getViewModel} from '../../../../../packages/oot-core/dist/index.js';
import {loadLivingCityContent} from '../../../../../packages/oot-content/dist/index.js';
import {projectCity} from '../../../../../packages/oot-platform/dist/experience-projection.js';
const c=loadLivingCityContent();
c.events=[];
const x=c.commissions.filter(t=>t.delivery!=='oneshot'&&!t.offerOnly);
for(const t of x) if((t.workload+(t.requirements??[]).reduce((n,r)=>n+r.work,0))*(t.phases??1)<=40)t.offerOnly=true;
let s=createInitialState(c,41);
Object.assign(s,{absoluteSlot:128,cash:-1,debtPaid:true,reputation:50,loanGraceUntil:190});
Object.assign(s.campaign,{chapter:3,chapterStarted:128});
s.campaign.hardware.network=2;
enterCity(s,c,[]);
const send=(cmd,expected=null)=>{
 const old=JSON.stringify(s),out=dispatchCommand(s,cmd,c);
 assert.equal(out.error,expected,JSON.stringify({cmd,slot:s.absoluteSlot,actual:out.error}));
 if(expected){assert.equal(out.state,s);assert.equal(JSON.stringify(s)===old,true);assert.deepEqual(out.events,[])}
 s=out.state;
};
const tested=new Set();
while(s.absoluteSlot<156){
 assert.equal(getViewModel(s,c).fallbackOffer,null);
 for(const j of s.jobs.filter(j=>j.status==='posted'&&j.posted>=128)){
  if(x.some(t=>t.id===j.template&&!t.offerOnly)&&!tested.has(j.id)){
    send({type:'accept',job:j.id},'CRISIS_SMALL_ONLY');tested.add(j.id);
  }
 }
 send({type:'advance'});
}
const board=s.rng.board,vm=getViewModel(s,c),offer=vm.fallbackOffer;
assert.ok(tested.size>0);
assert.equal(offer.id,'fallback:1:128');assert.equal(offer.legal,true);assert.equal(offer.totalWP,40);
const publicCity=projectCity(s,c,{contract:1,contentVersion:c.version,lineageId:'audit',revision:1});
assert.doesNotMatch(JSON.stringify(publicCity),/fallback/);
assert.equal(Object.hasOwn(vm.campaign,'fallback'),false);
send({type:'campaign',action:'accept-fallback',id:offer.id});
send({type:'campaign',action:'accept-fallback',id:offer.id},'FALLBACK_CLOSED');
assert.equal(board,s.rng.board);
assert.equal(s.jobs.filter(j=>j.status==='posted').length,5);
assert.equal(s.jobs.filter(j=>j.id==='job:'+offer.id).length,1);
console.log('PASS 3rd chapter crisis fixture, loan grace until 190, tested blocked natural offers',tested.size,JSON.stringify(offer),'board',board,'cash',s.cash);
