import assert from 'node:assert/strict';
import {loadNegotiationContent} from '../../../../../packages/oot-content/dist/index.js';
import {createInitialState,dispatchCommand,enterCity,planCity} from '../../../../../packages/oot-core/dist/index.js';
import {projectCity} from '../../../../../packages/oot-platform/dist/experience-projection.js';
import {restore,hash,hashRules} from '../../../../../packages/oot-persistence/dist/index.js';
import {restoreBrowser} from '../../../../../packages/oot-persistence/dist/browser.js';
import {readFileSync} from 'node:fs';
const p=loadNegotiationContent();
const old=readFileSync('harness/m6/R20fix/91ab3f4/t4-01/8d38153-u154.json','utf8');
const start=readFileSync('harness/m6/scenarios/metro/start.json','utf8');
assert.throws(()=>restore(p,old),/INCOMPATIBLE_SAVE/);
await assert.rejects(restoreBrowser(p,old),/INCOMPATIBLE_SAVE/);
assert.equal(hash(restore(p,start).state),hash((await restoreBrowser(p,start)).state));
console.log('identity',JSON.parse(old).contentVersion,JSON.parse(old).rulesHash,'->',p.version,hashRules(p));
const half=(n,d)=>Math.floor((n*2+d)/(2*d));
const styles=['technical','experience','local'];
const tierdata=[['concept',80,-8],['standard',180,0],['deep',300,5]];
let yes=0,no=0;
for(let i=0;i<6;i++){
 let x=0,z=0;
 for(const style of styles)for(const [tier,wp,bonus] of tierdata){
    const c=structuredClone(p); c.events=[];const r=c.campaign.city.rules;
    r.tenders.unshift(r.tenders.splice(i,1)[0]);
    const def=r.tenders[0];
    const j=c.commissions.find(t=>t.id===def.templateId);
    let s=createInitialState(c,41);s.absoluteSlot=128;s.cash=60000;s.debtPaid=true;s.campaign.chapter=2;enterCity(s,c,[]);
    const t=()=>s.campaign.city.tenders['city:1:1'];
    const key=()=>({tenderId:t().id,expectedVersion:t().version});
    const send=cmd=>{const result=dispatchCommand(s,cmd,c);assert.equal(result.error,null,JSON.stringify(cmd)+' -> '+result.error);s=result.state;};
    const team=[{character:'qwen',role:'worker',mode:'local'}];
    const demo={...key(),style,tier,team};
    const plan=planCity(s,c,'demo',demo);assert.equal(plan.targetWP,Math.max(1,Math.ceil(t().phaseWP[0]*wp/100000)));
    send({...demo,type:'city',action:'start-demo'});
    while(s.absoluteSlot<139 && t().status!=='ready')send({type:'advance'});
    assert.equal(t().status,'ready',def.templateId+style+tier);
    const frozen=hash(s);
    for(let price=800;price<=1400;price+=10){
      const req={...key(),pricePermille:price};
      const q=planCity(s,c,'demo',req);
      const res=dispatchCommand(s,{...req,type:'city',action:'submit-bid'},c);
      if(price>def.maxPermille){assert.equal(q.error,'BUDGET_CAP');assert.equal(res.error,'BUDGET_CAP');assert.equal(res.state,s);assert.deepEqual(res.events,[]);z++;continue}
      assert.equal(q.error,undefined);assert.equal(res.error,null);
      const f=half(j.reward*100*830*price,1000000);
      assert.equal(q.quote.feeCents,f*(j.phases??1));
      assert.equal(q.quote.advanceCents,half(f*3,10));
      assert.equal(q.quote.penaltyCents,half(half(j.reward*100*830,1000)*3,10));
      const score=Math.max(0,100-half(Math.abs(price-t().preferences.idealPricePermille),4));
      assert.ok(q.quote.points[0]<=score&&q.quote.points[1]>=score);
      const b=res.state.campaign.city.tenders['city:1:1'].submitted;
      assert.equal(b.quality,Math.max(0,Math.min(100,Math.round(t().demo.quality)+bonus)));
      x++;
    }
    assert.equal(hash(s),frozen);
 }
 yes+=x;no+=z;
 console.log('template',p.campaign.city.rules.tenders[i].templateId,'allowed',x,'rejected',z);
}
console.log('all',yes,no,yes+no);
