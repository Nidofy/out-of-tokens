import {GameSession} from '../../../../../packages/oot-platform/dist/index.js';
import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
import {loadCityCandidate} from '../../../../../packages/oot-content/dist/index.js';
const content=loadCityCandidate(),json=s=>JSON.parse(readFileSync(s,'utf8'));
const root='harness/m6/scenarios/metro/';
const game=new GameSession(content);
const data=name=>json(root+name+'.json');
const send=cmd=>{const out=game.send(cmd);assert.equal(out.error,null,JSON.stringify([cmd,out.error]));};
const to=slot=>{while(game.view.absoluteSlot<slot||game.view.pending)send(game.view.pending?{type:'choose',index:0}:{type:'advance'});};
const doc=async()=>JSON.parse(await game.exportSave());
const view=()=>game.getCityView();
const actOn=(n,action,args={})=>{const row=view().tenders.find(t=>t.tenderId==='city:1:'+n);send({type:'city',action,tenderId:row.tenderId,expectedVersion:row.tenderVersion,...args})};
const load=async name=>await game.importSave(JSON.stringify(typeof name==='string'?data(name):name));

const duo=[{character:'qwen',mode:'cloud',role:'worker'},{character:'kimi',mode:'local',role:'worker'}];
const base=async()=>{
 await load('success');const earlier=view().previousDemoTeam;assert.deepEqual(earlier,duo.slice(1));
 send({type:'campaign',action:'software',id:'prompt'});to(156);
 actOn(2,'start-demo',{team:duo,style:'experience',tier:'standard'});
 assert.deepEqual(view().previousDemoTeam,earlier);console.log('while in progress',view().previousDemoTeam);
 to(163);console.log('finished',view().previousDemoTeam);assert.deepEqual(view().previousDemoTeam,duo);
 actOn(2,'submit-bid',{pricePermille:1100});to(166);actOn(2,'defend-round',{round:1,optionId:'written'});to(184);
 const snapshot=await doc();const row=view().tenders.find(x=>x.tenderId==='city:1:3');
 console.log('open third tender',row.hardLines,row.asset,view().previousDemoTeam);
 assert.deepEqual(view().previousDemoTeam,duo);await load(snapshot);assert.deepEqual(view().previousDemoTeam,duo);
 return snapshot;
};

const baseline=await base();
for(const sides of [[0],[1],[0,1]]){
 await load(baseline);send({type:'accept',job:'184-0'});send({type:'assign',job:'184-0',team:sides.map(i=>({...duo[i],mode:'local'}))});
 console.log('busy',sides,game.view.actors.filter(a=>a.busy).map(a=>a.id));
}
