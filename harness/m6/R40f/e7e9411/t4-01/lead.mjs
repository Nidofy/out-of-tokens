import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {GameSession,defaultSaveEncoder,matchesRevision} from '../../../../../packages/oot-platform/dist/index.js';
import {loadLivingCityContent} from '../../../../../packages/oot-content/dist/index.js';
import {hash,restore} from '../../../../../packages/oot-persistence/dist/index.js';
import {restoreBrowser} from '../../../../../packages/oot-persistence/dist/browser.js';
const fixture=readFileSync('harness/m6/scenarios/metro/start.json','utf8');
const c=loadLivingCityContent();
let compare;
for(const choice of ['ignore','keep','inspect','rest']){
 const g=new GameSession(c,41);await g.importSave(fixture);
 const to=u=>{while(g.view.absoluteSlot<u){const r=g.send({type:'advance'});assert.equal(r.error,null)}};
 to(130);const v=g.getCityView(),before=g.checkpointSnapshot(),raw=await g.exportSave();
 const cmd={type:'city',action:'respond-lead',leadId:v.lead.leadId,expectedVersion:v.lead.leadVersion,choice};
 assert.equal(v.lead.expiresAt,138);
 for(let i=0;i<100;i++){
    const p=g.getCityView();p.lead.kept=true;p.lead.actorId='fake';p.lead.leadVersion=100;
    assert.equal(g.getCityView().lead.actorId,'qwen');
 }
 if(choice!=='ignore'){
   const w=g.workerSnapshot();
   assert.equal(g.send({...cmd,expectedVersion:0}).error,'STALE_LEAD');
   assert.equal(g.send({...cmd,leadId:'__proto__'}).error,'UNKNOWN_LEAD');
   assert.equal(g.send({...cmd,choice:'AUTO'}).error,'INVALID_CITY_COMMAND');
   assert.equal(matchesRevision(w,g.workerSnapshot()),true);
   assert.equal(raw,await g.exportSave());
   assert.equal(g.send(cmd).error,null);
   assert.equal(matchesRevision(w,g.workerSnapshot()),false);
   const updated=await g.exportSave(),after=g.checkpointSnapshot();
   assert.equal(g.send(cmd).error,'STALE_LEAD');
   assert.equal(g.send({...cmd,expectedVersion:2}).error,'LEAD_CLOSED');
   assert.equal(await defaultSaveEncoder.encode(before.input),raw);
   assert.equal(await defaultSaveEncoder.encode(after.input),updated);
   await g.importSave(raw);
   assert.equal(matchesRevision(before,g.workerSnapshot()),false);
   assert.equal(hash(before.state),hash(g.workerSnapshot().state));
   assert.equal(g.getCityView().lead.kept,false);
   await g.importSave(updated);
   assert.equal(matchesRevision(after,g.workerSnapshot()),false);
   assert.equal(hash(after.state),hash(g.workerSnapshot().state));
   assert.equal(!!g.getCityView().lead,choice==='keep');
 }
 to(138);assert.equal(g.getCityView().lead,undefined);to(142);
 const end=await g.exportSave(),n=restore(c,end).state,b=(await restoreBrowser(c,end)).state;
 assert.equal(hash(n),hash(b));
 const city=n.campaign.city;assert.equal(Object.keys(city.deployments).length,0);
 delete city.lead;city.history=city.history.filter(e=>!['LeadKept','LeadInspected','LeadRested'].includes(e.kind));
 const current=hash(n);if(compare)assert.equal(current,compare);else compare=current;
 console.log('lead',choice,'slot',n.absoluteSlot,'normalized',current,'market',city.market.week);
}
