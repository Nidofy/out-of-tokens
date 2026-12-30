// Extend the immutable 0.20.1 sample archive using the actual shipped engine.
// The prior campaign includes an import root, so preserve its exact source bytes.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFileSync,writeFileSync} from 'node:fs';
import {gunzipSync,gzipSync} from 'node:zlib';
import {withOriginal} from './original.mjs';

const read=file=>JSON.parse(gunzipSync(readFileSync(file)));
const packed=read('harness/m7/0201/native-sources.json.gz');
assert.equal(packed.length,48);
const archive=read('harness/m7/0201/trajectories-tuned.json.gz');
const path='harness/m7/0210/native-sources.json.gz';
await withOriginal('0.20.1',async(exportGame,row)=>{
    assert.equal(row.sourceSHA,'39dbef58c7330eb5a5500a9c9efddaab6d845d51');
    assert.equal(archive.content,row.sourceContentHash);
    function record(name,raw,expected){
        const doc=JSON.parse(raw);
        assert.equal(doc.engineVersion,row.sourceEngine);
        assert.equal(doc.contentVersion,row.sourceContent);
        assert.equal(doc.contentHash,row.sourceContentHash);
        assert.equal(doc.rulesHash,row.sourceRulesHash);
        if(expected)assert.equal(doc.stateHash,expected,name);
        packed.push([row.sourceEngine+'/'+name,raw]);
        console.log(name,doc.commands.length,doc.stateHash);
    }
    for(const name of ['computer','training','review','two-upgrades','book-b','rescue-retry','week-monday',
        'chapter-4','bridge-sun-strip','wardrobe','champions-26']){
        const {seed,commands,hashes}=archive.rows.find(x=>x.name===name);
        const extra=name==='champions-26'?[
            {type:'staff',action:'accessory',character:'gpt',accessory:'acc_champion_crown'},
            {type:'staff',action:'accessory',character:'qwen',accessory:'acc_bluelight_glasses'},
            {type:'office',action:'decorTheme',era:'agi',vinylTrack:'jade_canal'}
        ]:[];
        const prefix=await exportGame(seed,commands);
        assert.equal(JSON.parse(prefix).stateHash,hashes.at(-1),name);
        record(name,extra.length?await exportGame(seed,[...commands,...extra]):prefix);
    }
    const inherited=execFileSync('git',['show',row.sourceSHA+':harness/m7/scenarios/metro/success.json'],{encoding:'utf8'});
    assert.ok(JSON.parse(inherited).baseSnapshot.v2);
    record('metro-success',inherited);
});
if(process.argv.includes('--write'))writeFileSync(path,gzipSync(JSON.stringify(packed),{level:9}));
else assert.deepEqual(packed,read(path));
