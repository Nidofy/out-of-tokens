import {withOriginal} from './original.mjs';
import {existsSync,readFileSync,writeFileSync} from 'node:fs';
import {chapter,c,store} from './lab.mjs';
import {convertLegacyNode,hash,restore} from '../../packages/oot-persistence/dist/index.js';
import assert from 'node:assert/strict';

const file='harness/m7/0190/duty-0185.json';
const seed=710011;
const extra=['gpt_sol','claude_opus','gemini_neon','bluewhale_flash'];
function prefix(){
    const g=chapter(seed,2);
    for(const id of extra)g.send({type:'campaign',action:'recruit',id});
    g.send({type:'staff',action:'roster',front:['bluewhale','gpt','claude','llama','mistral',...extra],aides:[]});
    g.send({type:'staff',action:'appearance',enabled:true});
    return g.log;
}
await withOriginal('0.18.5',async(exportGame,r)=>{
    const commands=existsSync(file)?JSON.parse(readFileSync(file,'utf8')).commands:prefix();
    const source=JSON.stringify(JSON.parse(await exportGame(seed,commands)));
    if(!existsSync(file)&&process.argv.includes('--write'))writeFileSync(file,source+'\n');
    assert.equal(readFileSync(file,'utf8').trim(),source);
    const {state:s,baseSnapshot:b,converted}=await convertLegacyNode(c,source);
    const before=b.v2.fullState;
    assert.equal(hash(before),JSON.parse(source).stateHash);
    assert.equal(hash(restore(c,converted).state),hash(s));
    assert.equal(hash((await convertLegacyNode(c,source)).state),hash(s));
    for(const key of ['actors','resources','jobs','ledger','rng','absoluteSlot','reputation','cash','founderXP'])
        assert.deepEqual(s[key],before[key],key);
    const p=s.campaign;
    for(const key of ['duty','lessonRng','runRosterIds','office','studio','relations','researchedVersions'])
        assert.deepEqual(p[key],before.campaign[key],key);
    assert.equal(p.chapter,2);assert(p.duty.dragon);
    assert.equal(p.runRosterIds.length,16);assert(p.runRosterIds.includes('grok'));
    assert(extra.every(id=>p.duty.front.includes(id)));
    assert.equal(p.career.chronicle.length,0);
    const record={engine:r.sourceEngine,source:hash(before),target:hash(s),slot:s.absoluteSlot,
        duty:p.duty,roster:p.runRosterIds,paid:p.researchedVersions,chapter:p.chapter};
    const report='harness/m7/0190/duty-import.json';
    if(process.argv.includes('--write'))store(report,record);
    else assert.deepEqual(record,JSON.parse(readFileSync(report,'utf8')));
    console.log(r.sourceEngine,s.absoluteSlot,record.target);
});
