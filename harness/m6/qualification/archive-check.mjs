// One-shot preview self-check in an unused directory. The standalone loader
// is exercised against a damaged private copy, never the output under test.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {execFileSync,spawnSync} from 'node:child_process';
import {copyFileSync,mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {archive} from '../../../scripts/city/zip.mjs';

const out=resolve(process.argv[2]);
mkdirSync(out);
const name='Out-of-Tokens-0.17.0-web-preview';
const hash=bytes=>createHash('sha256').update(bytes).digest('hex');
const run=dir=>{
    const command=['scripts/city/package.mjs',join(out,dir),'preview'];
    const record=JSON.parse(execFileSync(process.execPath,command,{stdio:['ignore','pipe','pipe'],encoding:'utf8',windowsHide:true}));
    const sum=hash(readFileSync(join(out,dir,name+'.zip')));
    assert.equal(record.sha256,sum);
    assert.equal(readFileSync(join(out,dir,'SHA256SUMS.txt'),'utf8'),sum+'  '+name+'.zip\n');
    return record;
};
const first=run('a');
assert.deepEqual(run('b'),first);
const folder=join(out,'a',name);
const command=join(folder,'start.mjs');
const check=path=>execFileSync(process.execPath,[path,'--check'],{encoding:'utf8',windowsHide:true});
assert.match(check(command),/files verified/);
assert.throws(()=>run('a'),/EEXIST/);
assert.equal(hash(readFileSync(join(out,'a',name+'.zip'))),first.sha256);
const damaged=join(out,'damaged');
mkdirSync(join(damaged,'web'),{recursive:true});
copyFileSync(command,join(damaged,'start.mjs'));
writeFileSync(join(damaged,'manifest.json'),JSON.stringify({files:{'web/index.html':hash('original')}}));
writeFileSync(join(damaged,'web/index.html'),'changed');
const bad=spawnSync(process.execPath,[join(damaged,'start.mjs'),'--check'],{encoding:'utf8',windowsHide:true});
assert.ok(bad.status>0);
assert.match(bad.stderr,/游戏文件校验失败/);
const small=Buffer.from('sample');
for(const unsafe of ['../bad','x/../bad','/absolute','D:/bad','x\\y','empty//file'])
    assert.throws(()=>archive({[unsafe]:small}));
assert.deepEqual(archive({a:small,b:small}),archive({b:small,a:small}));
console.log(first);
console.log('Identical previews, occupied directory refused, changed bytes and unsafe paths rejected');
