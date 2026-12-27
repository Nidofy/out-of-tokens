// Exercise negative cases against one freshly generated preview only. Restore
// original bytes even if an assertion fails, then verify the entire ZIP again.
import {resolve,join} from 'node:path';
import {readFileSync,writeFileSync,realpathSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import assert from 'node:assert/strict';
import {verifyPackage} from './verify-package.mjs';

const root=resolve(import.meta.dirname,'../../../m7-test-web-release');
assert.equal(realpathSync(root),root);
const before=verifyPackage(root);
assert.equal(before.name,'Out-of-Tokens-0.19.0-web-preview');
const dir=join(root,before.name);
assert.equal(realpathSync(dir),dir);
const plan=join(dir,'manifest.json');
function change(file,mutate,check){
    assert.equal(realpathSync(file),file);
    const saved=readFileSync(file);
    try{
        writeFileSync(file,mutate(saved));
        check();
    }finally{writeFileSync(file,saved);}
}
function reject(label,error){
    const proc=spawnSync(process.execPath,[join(dir,'start.mjs'),'--check'],{windowsHide:true,encoding:'utf8'});
    assert.equal(proc.status,1);
    assert(proc.stderr.includes(error),proc.stderr.slice(-200));
    console.log(label,error);
}
change(join(dir,'web/index.html'),bytes=>Buffer.concat([bytes,Buffer.from('!')]),
    ()=>reject('modified-web','游戏文件校验失败'));
change(plan,raw=>{
    const m=JSON.parse(raw);
    delete m.files['web/art/arena/appearance-toppers.json'];
    return JSON.stringify(m);
},()=>reject('incomplete-inventory','INCOMPLETE_OFFLINE_PACK'));
change(plan,raw=>{
    const m=JSON.parse(raw);
    m.examples[0].commands+=1;
    return JSON.stringify(m);
},()=>reject('wrong-example','INCOMPATIBLE_EXAMPLE'));
change(join(root,'SHA256SUMS.txt'),raw=>raw.toString().replace(/^./,raw[0]===48?'1':'0'),
    ()=>assert.throws(()=>verifyPackage(root),{name:'AssertionError'}));
assert.deepEqual(verifyPackage(root),before);
console.log('invalid-checksum rejected, preview restored',before.checked);
