// Independent of the release ZIP gate. Exercise the current Web build via
// import-ui --all --dist first. Archive only synthetic inputs' public results.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {hash} from '../../packages/oot-persistence/dist/index.js';
import {inheritanceCases} from './inheritance-cases.mjs';
import {engineVersion} from '../../packages/oot-core/dist/index.js';

const root='harness/m7/0210/';
const load=name=>JSON.parse(readFileSync(root+name+'.json'));
const write=process.argv.includes('--write');
assert.deepEqual(process.argv.slice(2),write?['--write']:[]);
const inherited=load('inheritance'),launcher=load('launcher');
assert.equal(inherited.engineVersion,engineVersion);
assert.equal(launcher.engineVersion,engineVersion);
const raw=new Map(inheritanceCases());
const prior=new Map(inherited.results.map(r=>[r.name,r]));
assert.equal(raw.size,81);
assert.equal(prior.size,81);
const archive={engineVersion,assembly:'web-dist',key:launcher.cacheKey,webHash:launcher.webHash,
    digest:inherited.digest,channels:{}};
const file='built-imports';
function verify(channel,summary,rows){
    assert.equal(summary.source,'web-dist');
    assert.equal(summary.channel,channel);
    assert.ok(summary.browser);
    assert.equal(summary.digest,inherited.digest);
    assert.equal(summary.key,launcher.cacheKey);
    assert.deepEqual([summary.sources,summary.imports,summary.live,summary.continued],[81,162,16,12]);
    assert.equal(rows.length,81);
    assert.deepEqual(rows.map(r=>r.original).sort(),[...prior.keys()].sort());
    assert.ok(summary.requests>0);
    let live=0,continued=0,albums=0;
    const versions=new Set();
    for(const r of rows){
        const source=JSON.parse(raw.get(r.original)),p=prior.get(r.original);
        assert.equal(r.sourceCommands,source.commands.length);
        assert.deepEqual([r.source,p.sourceHash,r.expected],[p.source,source.stateHash,p.targetHash]);
        assert.deepEqual([...r.errors,...r.warnings,...r.layout.broken],[]);
        assert.equal(r.layout.overflow,0);
        assert.ok(r.layout.dialogs.every(x=>x<=2));
        assert.equal(r.rotatingUnchanged,true);
        assert.equal(r.imported.length,2);
        assert.equal(new Set(r.imported.map(i=>i.id)).size,2);
        for(const i of r.imported){
            assert.match(i.id,/^manual-/);
            assert.deepEqual([i.digest,i.bytes,i.textHash],[p.targetHash,p.bytes,p.textHash]);
        }
        if(r.live){
            assert.equal(r.autoEqualsManual,true);
            assert.equal(r.live,p.targetHash);
            live++;
        }
        if(r.steps){
            assert.ok(r.live);
            assert.equal(r.steps.length,2);
            assert.equal(r.steps[1].slot,r.steps[0].slot+1);
            assert.deepEqual(r.steps.map(t=>t.commands),[1,2]);
            assert.deepEqual(r.steps.map(t=>t.prefixHash),[1,2].map(n=>hash(Array(n).fill({type:'advance'}))));
            assert.ok(r.steps.every(t=>/^[a-f0-9]{64}$/.test(t.stateHash)));
            continued++;
            versions.add(p.source);
        }
        if(r.original.endsWith('/champions-26')){
            assert.ok(r.steps);
            assert.deepEqual([r.album.actors,r.album.receipts,r.album.academy.length],[26,1664,5]);
            for(const cup of ['bridge','tron','tactics','soccer','wulin'])
                assert.ok(r.mounted.includes('trophy-'+cup+'.webp'));
            albums++;
        }
    }
    assert.deepEqual([live,continued,albums,versions.size],[16,12,4,10]);
    return {summary,rows};
}
for(const channel of ['chrome','msedge']){
    const dir='.scratch/dist-'+channel+'/import-';
    const {summary,rows}=write?{summary:load(dir+'summary'),rows:load(dir+'ui')}:load(file).channels[channel];
    archive.channels[channel]=verify(channel,summary,rows);
}
const select=({original,source,expected,imported,live,steps,album,visit})=>({original,source,expected,imported,live,steps,album,visit});
const pair=Object.values(archive.channels).map(x=>x.rows.map(select));
assert.deepEqual(pair[0],pair[1]);
if(write)writeFileSync(root+file+'.json',JSON.stringify(archive,null,2)+'\n');
else assert.deepEqual(load(file),archive);
console.log('Same two manual slots, loads, steps and four champion albums',hash(archive));
