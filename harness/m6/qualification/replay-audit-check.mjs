// node --test harness/m6/qualification/replay-audit-check.mjs
import assert from 'node:assert/strict';
import {test} from 'node:test';
import {cpSync,mkdtempSync,readFileSync,writeFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {reconcile} from './replay-route.mjs';

const source='harness/m6/R51l/e1aa1aa/record-01/replay';
const run=dir=>JSON.parse(execFileSync(process.execPath,
    [fileURLToPath(new URL('./replay-audit.mjs',import.meta.url)),dir,'development'],{stdio:'pipe'}));
test('three development journals, observer and included trace agree',()=>{
    const out=run(source);
    assert.deepEqual([out.replayed,out.n,out.commands,out.windows],[41,1,1486,180]);
    assert.equal(out.candidate,null);
});
test('matched checkbox cannot override a changed browser record, wrong journal or missing seed',()=>{
    const folder=mkdtempSync(join(tmpdir(),'x01-probe-'));
    cpSync(source,folder,{recursive:true});
    const file=join(folder,'chrome','journal.jsonl');
    const row=JSON.parse(readFileSync(file));
    assert.equal(row.match,true);
    const reject=()=>assert.throws(()=>run(folder),e=>e.status===1&&e.stderr.includes('AssertionError'));
    writeFileSync(file,JSON.stringify({...row,final:'0'.repeat(64)})+'\n');
    reject();
    writeFileSync(file,JSON.stringify({...row,seed:42})+'\n');
    reject();
    writeFileSync(file,JSON.stringify(row)+'\n');
    const manifest=join(folder,'webkit','manifest.json');
    writeFileSync(manifest,JSON.stringify({...JSON.parse(readFileSync(manifest)),source:'0'.repeat(64)}));
    reject();
});
test('matrix comparison includes the full prefix and falls back only for a missing origin',()=>{
    const packs=[{seed:41,digest:'record'}];
    const early='a'.repeat(64),late='b'.repeat(64),opening='c'.repeat(64),chapter='d'.repeat(64);
    const second={seed:41,scenario:'chapter2',initial:chapter,prefix:9,commands:44,final:late,source:'record'};
    const start={...second,scenario:'natural',initial:opening,prefix:0,commands:12,final:early};
    const valid=['limit',9,chapter,35,late],missing=['unreached-bankrupt','','','',''];
    const matrix=values=>[
        'seed,scenario,policy,reason,prefix,initial,commands,final',
        ['41,natural,intel,limit,0',opening,12,early].join(','),
        ['41,chapter2,intel',...values].join(','),
        ...Array(43).fill('41,stress,cash,limit,9,other,20,other')
    ].join('\n');
    assert.equal(reconcile([second],packs,matrix(valid)),0);
    assert.equal(reconcile([start],packs,matrix(missing)),1);
    for(const bad of [start,{...second,source:'wrong'},{...second,commands:35},{...second,final:early},
        {...second,initial:opening},{...second,prefix:8}])
        assert.throws(()=>reconcile([bad],packs,matrix(valid)));
    assert.throws(()=>reconcile([second],packs,matrix(missing)));
    for(const cells of [valid.slice().with(0,'unreached-bankrupt'),missing.slice().with(0,'unreached-fictional')])
        assert.throws(()=>reconcile([start],packs,matrix(cells)));
    for(let i=1;i<5;i++){
        assert.throws(()=>reconcile([start],packs,matrix(missing.with(i,valid[i]))));
        assert.throws(()=>reconcile([second],packs,matrix(valid.with(i,''))));
    }
});
