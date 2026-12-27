// Rebuild only the disposable metro fixtures, always from a verified 0.16.4 export.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {loadCityCandidate} from '../../../../packages/oot-content/dist/index.js';
import {GameSession} from '../../../../packages/oot-platform/dist/index.js';
import {convertLegacyNode,restore,hash} from '../../../../packages/oot-persistence/dist/index.js';
import {restoreBrowser} from '../../../../packages/oot-persistence/dist/browser.js';
import {parseFullLine} from '../../../../apps/sim-cli/dist/console.js';

const c=loadCityCandidate(),file=name=>new URL(name,import.meta.url);
const original=JSON.parse(readFileSync(file('../../../../tools/m6-legacy-export/fixtures.json'),'utf8'))['0.16.4'].loss;
const {converted}=await convertLegacyNode(c,JSON.stringify(original));
assert.throws(()=>restore(c,readFileSync(file('../../../m6/scenarios/metro/start.json'),'utf8')),/INCOMPATIBLE_SAVE/);
async function check(name,text){
    const doc=JSON.parse(text),url=file(name+'.json');
    const node=restore(c,text),browser=await restoreBrowser(c,text);
    assert.deepEqual(browser,node);
    assert.equal(hash(node.state),doc.stateHash);
    if(process.argv.includes('--write'))writeFileSync(url,JSON.stringify(doc,null,2)+'\n');
    else assert.deepEqual(doc,JSON.parse(readFileSync(url,'utf8')));
    console.log(name,doc.commands.length,node.state.absoluteSlot,doc.stateHash);
}
await check('start',converted);
for(const route of ['success','failure','decline','breach']){
    const session=new GameSession(c);
    await session.importSave(converted);
    const lines=readFileSync(file(route+'.txt'),'utf8').trim().split(/\r?\n/);
    for(const line of lines){
        const r=session.send(parseFullLine(line,session));
        assert.equal(r.error,null,route+' '+line+' '+r.error);
    }
    const t=session.getCityView().receipts.at(-1);
    assert.equal(t.outcome,({success:'fulfilled',failure:'not-selected',decline:'declined',breach:'failed'})[route]);
    await check(route,await session.exportSave());
}
