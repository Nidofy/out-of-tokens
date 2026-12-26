import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {loadFullContent,loadLivingCityContent} from '../../../../../packages/oot-content/dist/index.js';
import {createInitialState,dispatchCommand} from '../../../../../packages/oot-core/dist/index.js';
import {hash} from '../../../../../packages/oot-persistence/dist/index.js';
const old=JSON.parse(readFileSync('harness/m6/R01/b43179d/contract-24ab/before/traces.json','utf8'));
const base=loadFullContent(), c=loadLivingCityContent();
for(const [name,row] of Object.entries(old.traces)) {
 let a=createInitialState(base,row.seed),b=createInitialState(c,row.seed);
 let n=0;
 for(let i=0;i<row.steps.length;i++){
  if(i){
   const left=dispatchCommand(a,row.commands[i-1],base);
   const right=dispatchCommand(b,row.commands[i-1],c);
   assert.equal(left.error,right.error);a=left.state;b=right.state;
   if(b.campaign.chapter>=2)break;
   assert.deepEqual(left.events,right.events);
  }
  assert.equal(b.campaign.city,undefined);
  assert.equal(hash({...b,contentVersion:a.contentVersion}),hash(a));
  assert.equal(hash({...b,contentVersion:a.contentVersion,engineVersion:old.engineVersion}),row.steps[i].state);n++;
 }
 console.log(name,'pre-city prefixes',n,'all',row.steps.length,'terminal chapter',b.campaign.chapter);
}
