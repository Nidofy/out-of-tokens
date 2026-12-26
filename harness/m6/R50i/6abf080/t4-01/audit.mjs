import assert from 'node:assert/strict';
import {gunzipSync} from 'node:zlib';
import {readFileSync} from 'node:fs';
import {loadCityCandidate} from './tree/packages/oot-content/dist/index.js';
import {hash,replay} from './tree/packages/oot-persistence/dist/index.js';
import {dispatchCommand} from './tree/packages/oot-core/dist/index.js';
const pack=JSON.parse(gunzipSync(readFileSync('../matrix41/seeds/41.json.gz')));
assert.equal(pack.seed,41);
const c=loadCityCandidate(),starts=new Map(),meta={commands:0,credits:0,projects:0,workers:0,missedFirst:0,badCash:0,bankrupt:0};
const cents=x=>Math.round(x*100);
const liquid=s=>cents(s.cash)-cents(s.loan)-s.jobs.filter(j=>['accepted','working','review','waiting'].includes(j.status)).reduce((n,j)=>n+cents(j.advance),0);
for(const t of pack.trials){
 const {origin,score}=t;
 const key=t.scenario+'-'+t.policy;
 if(!starts.has(origin.prefix))starts.set(origin.prefix,replay(c,41,pack.prefix.slice(0,origin.prefix)));
 const a=starts.get(origin.prefix);let state=a;
 assert.equal(hash(a),origin.hash);assert.equal(liquid(a),score.begin);
 let deaths=0,slots=0,rest=0,scouts=0,decisions=0,ot=0,steps=origin.inSlot,work=0;
 const full=[],city=[],allIncome=[];
 for(const cmd of t.commands){
  assert.ok(steps<32);assert.notEqual(cmd.type,'loan');
  const result=dispatchCommand(state,cmd,c);
  assert.equal(result.error,null);meta.commands++;
  const x=result.state;
  for(const e of result.events){if(e.type==='BidEvaluated')decisions++;if(e.type==='IntelReported')scouts++;}
  if(x.absoluteSlot!==state.absoluteSlot){
    assert.equal(x.absoluteSlot-state.absoluteSlot,1);slots+=state.actors.length;
    const worked=new Set(x.resources.slice(state.resources.length).filter(r=>r.units>0).map(r=>r.character));
    work+=worked.size;ot+=state.overtime.length;
    for(const person of state.actors)if(person.busyUntil<=state.absoluteSlot&&!state.overtime.includes(person.id)&&!worked.has(person.id))rest++;
    steps=0;
  } else steps++;
  if(cmd.type==='deliver'){
   const j=x.jobs.find(j=>j.id===cmd.job);
   if(j.status==='delivered'){full.push([x.absoluteSlot,j.id]);if(j.cityTerms)city.push(x.absoluteSlot);}
  }
  if(x.bankrupt)deaths++;
  state=x;
 }
 assert.equal(hash(state),t.endHash,key);
 assert.equal(score.finish,liquid(state));assert.equal(score.delta,liquid(state)-liquid(a));
 assert.equal(score.slots,slots);assert.equal(score.rest,rest);assert.equal(score.overtime,ot);assert.equal(!!deaths,score.bankrupt);
 if(deaths)meta.bankrupt++;
 assert.equal(score.details.events.filter(x=>x[1]==='BidEvaluated').length,decisions);
 assert.equal(score.scouts,scouts);
 assert.equal(Object.values(score.details.roles).reduce((n,v)=>n+v.work,0),work);meta.workers+=work;
 assert.deepEqual(score.details.deliveries,city);
 if(full.length&&city[0]!==full[0][0])meta.missedFirst++;
 const ledger=score.details.ledger;
 assert.equal(ledger.begin,score.begin);assert.equal(ledger.finish,score.finish);
 const entries=state.ledger.slice(a.ledger.length),usage=state.resources.slice(a.resources.length);
 const add=(xs,fn)=>xs.reduce((n,x)=>n+fn(x),0);
 assert.equal(ledger.flow,add(entries,x=>cents(x.amount)));assert.equal(ledger.flow,cents(state.cash)-cents(a.cash));
 assert.equal(ledger.paid,add(usage,x=>cents(x.purchased)));assert.equal(ledger.free,add(usage,x=>cents(x.quota)));
 assert.equal(ledger.power,add(usage,x=>cents(x.electricity)));
 assert.equal(ledger.inventory,ledger.buys*2+cents(a.purchased)-ledger.paid);
 assert.equal(ledger.inventory,cents(state.purchased));
 for(const e of ledger.entries){
   const key='job:'+e.id,rows=entries.filter(x=>x.reason.endsWith(':'+key));
   const own=usage.filter(r=>r.job===key||r.job==='demo:'+e.id);
   const j=state.jobs.find(j=>j.id===key),due=j&&!['breached','delivered'].includes(j.status)?cents(j.advance):0;
   assert.equal(e.contribution*2,2*add(rows,r=>cents(r.amount))-2*due-add(own,r=>cents(r.purchased)+2*cents(r.electricity)));
   meta.projects++;
 }
 meta.credits+=entries.length;
 console.log(key,'first-two-all',JSON.stringify(full.slice(0,2)),'reported',JSON.stringify(city.slice(0,2)),'participation',score.slots,'delta',score.delta);
}
console.log('PASS replay and controls',JSON.stringify(meta));
