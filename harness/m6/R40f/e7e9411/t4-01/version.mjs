import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {loadLivingCityContent as newContent,loadNegotiationContent as previousProfile} from '../../../../../packages/oot-content/dist/index.js';
import {loadNegotiationContent as oldContent} from '../../../../../dist-review/cb1e516/packages/oot-content/dist/index.js';
import {restore as currentRestore,convertLegacyNode,hash,hashRules,legacySources} from '../../../../../packages/oot-persistence/dist/index.js';
import {restoreBrowser as currentBrowser} from '../../../../../packages/oot-persistence/dist/browser.js';
import {restore as oldRestore} from '../../../../../dist-review/cb1e516/packages/oot-persistence/dist/index.js';
import {restoreBrowser as oldBrowser} from '../../../../../dist-review/cb1e516/packages/oot-persistence/dist/browser.js';
const c=newContent(),old=oldContent();
console.log('rules',old.version,hashRules(old),c.version,hashRules(c));assert.notEqual(hashRules(old),hashRules(c));
for(const stem of ['start','success','failure','decline','breach']){
 const fn='harness/m6/scenarios/metro/'+stem+'.json';
 const prev=readFileSync('dist-review/cb1e516/'+fn,'utf8'),next=readFileSync(fn,'utf8');
 assert.equal(hash(oldRestore(old,prev).state),hash((await oldBrowser(old,prev)).state));assert.equal(hash(currentRestore(previousProfile(),prev).state),hash(oldRestore(old,prev).state));
 assert.equal(hash(currentRestore(c,next).state),hash((await currentBrowser(c,next)).state));
 assert.throws(()=>currentRestore(c,prev),/INCOMPATIBLE_SAVE/);
 await assert.rejects(currentBrowser(c,prev),/INCOMPATIBLE_SAVE/);
 assert.throws(()=>oldRestore(old,next),/INCOMPATIBLE_SAVE/);
 await assert.rejects(oldBrowser(old,next),/INCOMPATIBLE_SAVE/);
 assert.deepEqual(JSON.parse(prev).commands,JSON.parse(next).commands);
 console.log('save',stem,'commands',JSON.parse(prev).commands.length,'same revision replay OK. 4 cross revision strict rejections');
}
const docs=JSON.parse(readFileSync('tools/m6-legacy-export/fixtures.json','utf8'));
for(const source of legacySources) {
 assert.equal(source.targetContent,c.version);
 const raw=JSON.stringify(docs[source.sourceEngine].loss),out=await convertLegacyNode(c,raw);
 assert.equal(JSON.parse(out.converted).contentVersion,c.version);
 const state=currentRestore(c,out.converted).state;
 assert.equal(hash(state),hash((await currentBrowser(c,out.converted)).state));
 console.log('migration',source.sourceEngine,c.version,state.absoluteSlot);
}
