// Exercise negative cases against one freshly generated preview only. Restore
// original bytes even if an assertion fails, then verify the entire ZIP again.
import {resolve,join} from 'node:path';
import {readFileSync,writeFileSync,realpathSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import assert from 'node:assert/strict';
import {verifyPackage} from './verify-package.mjs';
import {archive} from '../city/zip.mjs';
import {createHash} from 'node:crypto';

const root=resolve(process.argv[2]??'harness/m7/0210/.scratch/preview');
assert.equal(realpathSync(root),root);
const before=verifyPackage(root);
assert.equal(before.name,'Out-of-Tokens-0.21.0-web-preview');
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

const sum=bytes=>createHash('sha256').update(bytes).digest('hex');
// Even if all individual files, ZIP and outer checksum agree, the release
// must match the checked-in target. No official package is ever edited.
function rebuilt(label,edit,error){
    const m=JSON.parse(readFileSync(plan,'utf8'));
    const file='web/index.html',path=join(dir,file);
    change(path,data=>edit(m,data),()=>{
        m.files[file]=sum(readFileSync(path));
        change(plan,()=>JSON.stringify(m,null,2)+'\n',()=>{
            const name=before.name,zip=join(root,name+'.zip');
            const paths=[...Object.keys(m.files),'manifest.json'];
            const packed=archive(Object.fromEntries(paths.map(f=>[name+'/'+f,readFileSync(join(dir,f))])));
            change(zip,()=>packed,()=>{
                change(join(root,'SHA256SUMS.txt'),()=>sum(packed)+'  '+name+'.zip\n',()=>{
                    assert.throws(()=>verifyPackage(root),e=>e.code==='ERR_ASSERTION'&&e.message.includes(error));
                });
            });
        });
    });
    assert.deepEqual(verifyPackage(root),before);
    console.log(label,error,'preview restored',before.checked);
}
rebuilt('changed-website',(_,data)=>Buffer.concat([data,Buffer.from(' ')]),'WEB_CONTENT_MISMATCH');
rebuilt('unexpected-tool',(m,data)=>{
    m.packagerCommit=m.sourceCommit;
    return data;
},'UNEXPECTED_PREVIEW_SOURCE');
