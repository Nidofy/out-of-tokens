// Independent reference: use exactly the pre-optimization public observer with
// the same content and command log, then compare a complete session import.
import ts from 'typescript';
import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {c,manifest,store,sha,json,out} from './lab.mjs';
import {GameSession} from '../../packages/oot-platform/dist/index.js';
import {hash,replay,save,convertLegacyNode,applyMigrationSnapshot} from '../../packages/oot-persistence/dist/index.js';
import {route} from './origins.mjs';

const baseline='be6610ce76c047e4a67e7a9f9dfa315b2774e35a';
const path='packages/oot-platform/src/receipt-memory.ts';
const observer=execFileSync('git',['show',baseline+':'+path]);
const source=ts.transpileModule(observer.toString(),{
    compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2022}
}).outputText.replace("'oot-core'","'"+new URL('../../packages/oot-core/dist/index.js',import.meta.url).href+"'");
const {rebuildExperience}=await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
const rows=[];
export async function compareJournal(name,seed,commands,base){
    const state=replay(c,seed,commands,base);
    const initial=base?applyMigrationSnapshot(c,base):undefined;
    const original=rebuildExperience(c,seed,commands,initial,base?.v2?.memory).view(state);
    const text=save(c,seed,commands,state,base);
    const session=new GameSession(c,seed);
    await session.importSave(text);
    const {receipts,learning,goal}=session.getExperienceView();
    assert.deepEqual({receipts,learning,goal},original);
    assert.equal(sha(await session.exportSave()),sha(text));
    return {name,seed,commands:commands.length,archive:sha(text),count:receipts.length,
        receipts:hash(receipts),experience:hash(original)};
}
if(process.argv[1]?.replaceAll('\\','/').endsWith('/journal-check.mjs')){
    const data=json('harness/m7/0190/origins/commands.json');
    const endings=['independent','warm-shop','open-source','paperclip','acquired'];
    for(let i=0;i<data.runs.length;i++){
        const r=data.runs[i];
        const ending=endings[i%5];
        const commands=route(data,r,ending);
        rows.push(await compareJournal(r.origin+(r.iron?'-iron-':'-')+ending,data.seed,commands));
    }
    const memory=json('harness/m7/0190/seasons/keepsakes.json');
    rows.push(await compareJournal('two-wipes',memory.seed,memory.commands));
    const old=await convertLegacyNode(c,readFileSync('harness/m7/0190/duty-0185.json','utf8'));
    rows.push(await compareJournal('0.18.5',old.state.seed,[{type:'advance'}],old.baseSnapshot));
    store(out+'/receipt-parity.json',{key:manifest.key,baseline,source:sha(observer),rows});
    console.log('Matched',rows.map(x=>[x.name,x.count]));
}
