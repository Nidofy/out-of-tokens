import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {loadLivingCityContent as newContent,loadCityCandidate} from '../../../../../packages/oot-content/dist/index.js';
import {loadLivingCityContent as oldContent} from '../../../../../dist-review/e7e9411/packages/oot-content/dist/index.js';
import {restore as currentRestore,convertLegacyNode,hash,hashRules,legacySources} from '../../../../../packages/oot-persistence/dist/index.js';
import {restoreBrowser as currentBrowser} from '../../../../../packages/oot-persistence/dist/browser.js';
import {restore as oldRestore} from '../../../../../dist-review/e7e9411/packages/oot-persistence/dist/index.js';
import {restoreBrowser as oldBrowser} from '../../../../../dist-review/e7e9411/packages/oot-persistence/dist/browser.js';
import {GameSession} from '../../../../../packages/oot-platform/dist/index.js';
const c=newContent(),old=oldContent();
console.log('rules',old.version,hashRules(old),c.version,hashRules(c));assert.notEqual(hashRules(old),hashRules(c));
assert.equal(old.version,'office-2-city-v5');assert.equal(c.version,'office-2-city-v5.1');assert.deepEqual(c,loadCityCandidate());
const g=new GameSession(c,41);
for(const stem of ['start','success','failure','decline','breach']){
 const fn='harness/m6/scenarios/metro/'+stem+'.json';
 const prev=readFileSync('dist-review/e7e9411/'+fn,'utf8'),next=readFileSync(fn,'utf8');
 const before=oldRestore(old,prev).state, after=currentRestore(c,next).state;
 assert.equal(hash(before),hash((await oldBrowser(old,prev)).state));
 assert.equal(hash(after),hash((await currentBrowser(c,next)).state));
 assert.equal(hash({...before,contentVersion:c.version}),hash(after));
 assert.throws(()=>currentRestore(c,prev),/INCOMPATIBLE_SAVE/);
 await assert.rejects(currentBrowser(c,prev),/INCOMPATIBLE_SAVE/);
 assert.throws(()=>oldRestore(old,next),/INCOMPATIBLE_SAVE/);
 await assert.rejects(oldBrowser(old,next),/INCOMPATIBLE_SAVE/);
 assert.deepEqual(JSON.parse(prev).commands,JSON.parse(next).commands);
 await g.importSave(next); const raw=await g.exportSave(),id=g.lineageId;
 await assert.rejects(g.importSave(prev),/INCOMPATIBLE_SAVE/);
 assert.equal(id,g.lineageId);assert.equal(raw,await g.exportSave());
 assert.equal(g.getCityView().contentVersion,c.version);
 console.log('save',stem,'commands',JSON.parse(prev).commands.length,'normalized hash same, 4 cross-version rejections plus a failed import which preserves session');
}
const docs=JSON.parse(readFileSync('tools/m6-legacy-export/fixtures.json','utf8'));
for(const source of legacySources) {
 assert.equal(source.targetContent,c.version);
 for(const outcome of ['loss','win']) {
  const raw=JSON.stringify(docs[source.sourceEngine][outcome]),out=await convertLegacyNode(c,raw);
  assert.equal(JSON.parse(out.converted).contentVersion,c.version);
  const state=currentRestore(c,out.converted).state;
  assert.equal(hash(state),hash((await currentBrowser(c,out.converted)).state));
  assert.equal(state.campaign.city.achievements.legacyWin,outcome==='win');
  console.log('migration',source.sourceEngine,outcome,c.version,state.absoluteSlot);
 }
}
