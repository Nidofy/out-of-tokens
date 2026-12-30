// Only the pinned synthetic exports. Never read a browser profile or rewrite source evidence.
import {inheritanceCases} from './inheritance-cases.mjs';
import {writeFileSync,readFileSync} from 'node:fs';
import {runBrowsers,legacyHost} from './browser-core.mjs';
import assert from 'node:assert/strict';
import {loadCityCandidate} from '../../packages/oot-content/dist/index.js';
import {convertLegacyNode,hash,restore} from '../../packages/oot-persistence/dist/index.js';
import {restoreBrowser,digestText} from '../../packages/oot-persistence/dist/browser.js';
import {IDBFactory} from 'fake-indexeddb';
import {BrowserSaves,GameSession} from '../../packages/oot-platform/dist/index.js';
import {continueImport} from './continue-import.mjs';
import {engineVersion,wardrobeView} from '../../packages/oot-core/dist/index.js';
import {migrationTarget,assertTarget} from '../../tools/m6-legacy-export/target.mjs';

const c=loadCityCandidate(),cases=inheritanceCases();
const target=migrationTarget(c,JSON.parse(readFileSync('apps/web/dist/offline-assets.json')).legacy);
assert.equal(cases.length,81);
const official=version=>JSON.parse(readFileSync('harness/m7/'+(version==='0.19.0'?'0190/delivery/package-smoke':'0191/delivery/package-smoke-chrome')+'.json')).rows;
const targets=new Map(),continuations=new Map();
const results=[];
const auto=await new GameSession(c,730001,'current').exportSave();
async function verifySlots(text,converted){
    const db=new BrowserSaves('node-inheritance',new IDBFactory());
    try{
        await db.write('auto',auto,0,'boundary',{lineageId:'current'});
        const before=await db.list();
        const put=()=>db.writeMigration('manual-1',converted,'imported',text,()=>true,new AbortController().signal);
        assert.equal(await put(),1);
        await assert.rejects(put(),/SAVE_CONFLICT/);
        const after=await db.list();
        assert.equal(after[0].text,converted);
        assert.equal(after[0].revision,1);
        assert.deepEqual(after.slice(1),before.slice(1));
    }finally{await db.close();}
}
for(const [name,text] of cases){
    const input=JSON.parse(text);
    assert.throws(()=>restore(c,text),/INCOMPATIBLE_SAVE/);
    const {converted,state,baseSnapshot:{v2}}=await convertLegacyNode(c,text);
    assertTarget(JSON.parse(converted),target);
    assert.equal(v2.sourceEngine,input.engineVersion);
    assert.equal(v2.sourceStateHash,input.stateHash);
    assert.equal(v2.targetEngine,engineVersion);
    assert.equal(state.engineVersion,engineVersion);
    assert.equal(state.contentVersion,c.version);
    assert.equal(hash(restore(c,converted).state),hash(state));
    assert.equal(hash((await restoreBrowser(c,converted)).state),hash(state));
    assert.equal((await convertLegacyNode(c,text)).converted,converted);
    assert.equal(hash(v2.fullState??v2.sourceArchive),input.stateHash);
    if(v2.mapping===2){
        assert.ok(v2.resets.length>0&&!v2.fullState);
        assert.ok(v2.sourceArchive.jobs&&v2.sourceArchive.rng);
    }else{
        assert.equal(v2.resets.length,0);
        assert.ok(Array.isArray(v2.memory.receipts));
    }
    const receipts=v2.memory?.receipts??[];
    assert.ok(Buffer.byteLength(converted)<=8000000,name+' save exceeds file cap');
    const proof={bytes:Buffer.byteLength(converted),targetHash:hash(state),textHash:await digestText(converted),receiptHash:hash(receipts),receipts:receipts.length};
    await verifySlots(text,converted);
    targets.set(name,proof);
    const game=new GameSession(c,730002);
    await game.importSave(converted);
    const next=await continueImport(c,game);
    assert.equal(next.priorReceipts,receipts.length);
    assert.equal(next.sourceHash,input.stateHash);
    continuations.set(name,next);
    if(v2.mapping===4){
        const sample=name.split('/')[1],p=state.campaign;
        // Every original field, including all streams, phase locks, prizes and raw album entries.
        const roundtrip=structuredClone(state);
        const nativeWardrobe=['0.20.0','0.20.1'].includes(input.engineVersion);
        if(nativeWardrobe){
            assert.deepEqual(p.wardrobe,v2.fullState.campaign.wardrobe);
            assert.deepEqual(p.wardrobeProgress,v2.fullState.campaign.wardrobeProgress);
            if(sample==='champions-26'){
                assert.equal(p.wardrobe.accessories.gpt,'acc_champion_crown');
                assert.equal(p.wardrobe.accessories.qwen,'acc_bluelight_glasses');
                assert.equal(p.wardrobe.vinylTrack,'jade_canal');
                assert.equal(p.wardrobe.furnitureEra,'agi');
            }
        }else{
            delete roundtrip.campaign.wardrobe;
            delete roundtrip.campaign.wardrobeProgress;
        }
        roundtrip.engineVersion=input.engineVersion;
        roundtrip.contentVersion=input.contentVersion;
        assert.equal(hash(roundtrip),input.stateHash);
        const original=!nativeWardrobe&&official(input.engineVersion).find(x=>x.key===sample);
        if(original)assert.equal(original.imported,input.stateHash);
        if(sample==='computer')assert.ok(Object.values(p.office.reservations).some(r=>r.zone==='work'));
        if(sample==='training')assert.ok(p.relations.qwen.training);
        if(sample==='review')assert.ok(state.jobs.some(j=>j.status==='review'));
        if(sample==='two-upgrades')assert.equal(p.researchedVersions.length,2);
        if(sample==='seasons-20'){
            assert.equal(Object.keys(p.arena.album).length,20);
            assert.equal(input.commands.length,5350);
            assert.deepEqual(wardrobeView(state,c).unlockedOutfits.qwen.filter(x=>x.startsWith('season_')).length,4);
            const ref=JSON.parse(readFileSync('harness/m7/0190/performance/reference.json'));
            assert.equal(receipts.length,ref.count);
            assert.equal(hash(receipts),ref.receipts);
        }
        if(sample==='champions-26'){
            assert.equal(receipts.length,1664);
            assert.deepEqual(receipts.map(r=>r.occurrence),Array.from(receipts.keys()));
            assert.equal(state.actors.length,26);
            assert.ok(p.duty.dragon);
            assert.equal(p.duty.academy.length,5);
            const wardrobe=wardrobeView(state,c);
            assert.equal(wardrobe.outfits.gpt,'astra_dragon');
            for(const id of p.duty.academy)assert.equal(wardrobe.outfits[id],'academy');
            for(const cup of ['bridge','soccer','tron','tactics','boss'])assert.ok(p.arena.prizes.includes(cup));
            assert.ok(wardrobe.unlockedAccessories.includes('acc_champion_crown'));
        }
    }
    results.push({name,source:v2.sourceEngine,sourceHash:input.stateHash,mapping:v2.mapping,...proof});
    console.log(name,proof.receipts,proof.targetHash);
}
for(const v of ['0.19.0','0.19.1','0.20.0','0.20.1']){
    if(v.startsWith('0.19.')){
        const expected=new Set(official(v).map(x=>x.key));
        assert.equal(expected.size,15);
        for(const key of expected)assert.ok(targets.has(v+'/'+key));
    }
    const invalid=JSON.parse(cases.find(([name])=>name.startsWith(v+'/'))[1]);
    invalid.stateHash='0'.repeat(64);
    await assert.rejects(convertLegacyNode(c,JSON.stringify(invalid)),/HASH_MISMATCH/);
}
assert.deepEqual([...new Set(results.map(x=>x.source))].sort(),['0.16.0','0.16.4','0.17.1','0.17.5','0.18.0','0.18.5','0.19.0','0.19.1','0.20.0','0.20.1']);
const host=legacyHost(),timings=[];
const browsers=await runBrowsers('scripts/m7/inheritance-probe.mjs',async(page,engine)=>{
    await page.evaluate(([content,url])=>M7Probe.initialize(content,url),[c,host.url]);
    const hashes=[];
    for(const [name,text] of cases){
        console.log(engine,name);
        const {proof,timing,continued}=await page.evaluate(raw=>M7Probe.convert(raw),text);
        assert.equal(timing.timeoutMs,JSON.parse(text).commands.length>=10000?60000:15000);
        timings.push({engine,name,...timing});
        assert.deepEqual(proof,targets.get(name),name+' '+engine);
        assert.deepEqual(continued,continuations.get(name),name+' continued '+engine);
        hashes.push(proof);
    }
    return {matched:hashes.length,autoUnchanged:hashes.length,occupiedRejected:hashes.length,digest:hash(hashes)};
},host.assets);
const summary={engineVersion,target,node:{matched:targets.size,autoUnchanged:targets.size,occupiedRejected:targets.size},count:results.length,digest:hash([...targets.values()]),browsers,results};
const resumed={count:continuations.size,digest:hash([...continuations]),results:Object.fromEntries(continuations)};
const resumedPath='harness/m7/0210/continuations.json';
if(process.argv.includes('--record-continuations'))writeFileSync(resumedPath,JSON.stringify(resumed,null,2)+'\n');
else assert.deepEqual(resumed,JSON.parse(readFileSync(resumedPath)));
console.log('Continued and restored',resumed.count,resumed.digest);
const slowest=timings.slice().sort((a,b)=>b.prepareMs-a.prepareMs)[0];
console.log('Slowest production preview',slowest);
if(process.argv.includes('--timings'))writeFileSync('harness/m7/0210/inheritance-timing.json',
    JSON.stringify({host:host.url,timeoutMs:15000,longTimeoutMs:60000,slowest,timings},null,2)+'\n');
if(process.argv.includes('--write'))writeFileSync('harness/m7/0210/inheritance.json',JSON.stringify(summary,null,2)+'\n');
else{
    const expected=JSON.parse(readFileSync('harness/m7/0210/inheritance.json'));
    assert.deepEqual(target,expected.target);
    assert.deepEqual(results,expected.results);
    assert.equal(summary.digest,expected.digest);
}
console.log(JSON.stringify({count:summary.count,digest:summary.digest,browsers},null,2));
