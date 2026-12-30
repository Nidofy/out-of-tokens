// Smoke-test the actual launcher against the current Web build in a
// disposable fixture. Fetch the loopback URL only after this child binds it.
import assert from 'node:assert/strict';
import {spawn,spawnSync} from 'node:child_process';
import {once} from 'node:events';
import {readFileSync,writeFileSync,copyFileSync,mkdirSync,mkdtempSync,readdirSync,realpathSync,rmSync} from 'node:fs';
import {join,dirname,relative,resolve} from 'node:path';
import {createHash} from 'node:crypto';
import {engineVersion} from '../../packages/oot-core/dist/index.js';
import {hash} from '../../packages/oot-persistence/dist/index.js';

const dist='apps/web/dist';
const site=JSON.parse(readFileSync(join(dist,'offline-assets.json')));
const names=readdirSync(dist,{recursive:true,withFileTypes:true}).filter(e=>e.isFile())
    .map(e=>relative(dist,join(e.parentPath,e.name)).replaceAll('\\','/')).sort();
assert.deepEqual(names,[...site.assets,'offline-assets.json','sw.js'].sort());
const sha=b=>createHash('sha256').update(b).digest('hex');
const parent=resolve('harness/m7/0210/.scratch');
mkdirSync(parent,{recursive:true});
const workspace=realpathSync(parent);
assert.equal(workspace,join(realpathSync('.'),'harness','m7','0210','.scratch'));
const dir=mkdtempSync(join(workspace,'launcher-'));
const launcher=join(dir,'start.mjs');
const files={};
function manifest(){
    const inventory=names.map(f=>[f,files['web/'+f]]);
    return {engineVersion,contentVersion:'m8-workshop',files,webFiles:names.length,webHash:hash(inventory),
        cacheKey:site.key,examples:[]};
}
function check(doc,error){
    writeFileSync(join(dir,'manifest.json'),JSON.stringify(doc));
    const r=spawnSync(process.execPath,[launcher,'--check'],{encoding:'utf8',windowsHide:true});
    if(r.error)throw r.error;
    if(error){
        assert.notEqual(r.status,0);
        assert.ok(r.stderr.includes(error),r.stderr);
    }else{
        assert.equal(r.status,0,r.stderr);
        assert.ok(r.stdout.startsWith(engineVersion+' m8-workshop '+names.length+' Web files verified'));
    }
}
const formats=[['headers.opus','audio/ogg; codecs=opus'],['headers.ogg','audio/ogg']];
async function smoke(){
    const child=spawn(process.execPath,[launcher,'--port=0'],{windowsHide:true,stdio:['ignore','pipe','pipe']});
    const stopped=once(child,'close');
    let url;
    let output='',error='';
    child.stderr.on('data',b=>{error+=b;});
    const timeout=setTimeout(()=>child.kill(),20000);
    try{
        for await(const data of child.stdout){
            output+=String(data);
            url=output.match(/http:\/\/127\.0\.0\.1:\d+\//)?.[0];
            if(url)break;
        }
        assert.ok(url,error||output);
        const r=await fetch(url,{redirect:'error',signal:AbortSignal.timeout(5000)});
        assert.equal(r.status,200);
        assert.equal(sha(new Uint8Array(await r.arrayBuffer())),files['web/index.html']);
        for(const [file,type] of formats){
            const res=await fetch(url+file,{signal:AbortSignal.timeout(5000)});
            assert.equal(res.status,200);
            assert.equal(res.headers.get('content-type'),type);
            assert.equal(res.headers.get('x-content-type-options'),'nosniff');
            assert.equal(sha(new Uint8Array(await res.arrayBuffer())),files['web/'+file]);
        }
        return url;
    }finally{
        clearTimeout(timeout);
        if(child.exitCode===null&&child.signalCode===null)child.kill();
        await stopped;
    }
}
try{
    copyFileSync('scripts/m7/start.mjs',launcher);
    for(const name of names){
        const path=join(dir,'web',name);
        mkdirSync(dirname(path),{recursive:true});
        copyFileSync(join(dist,name),path);
        files['web/'+name]=sha(readFileSync(path));
    }
    const correct=manifest();
    check({...correct,webFiles:names.length-1},'INCOMPLETE_OFFLINE_PACK');
    check({...correct,webHash:'0'.repeat(64)},'WEB_CONTENT_MISMATCH');
    // Rehash the fixture after each edit. A stale service-worker key or a
    // missing source must fail even if all file digests have been refreshed.
    const offline=join(dir,'web/offline-assets.json'),original=readFileSync(offline);
    function replace(bytes){
        writeFileSync(offline,bytes);
        files['web/offline-assets.json']=sha(bytes);
    }
    replace(JSON.stringify({...site,assets:[...site.assets].reverse()}));
    check(manifest(),'WEB_CONTENT_MISMATCH');
    replace(JSON.stringify({...site,legacy:site.legacy.slice(1)}));
    check(manifest(),'INCOMPLETE_LEGACY_PACK');
    replace(original);
    check(correct);
    const build={engineVersion,files:names.length,cacheKey:site.key,webHash:correct.webHash,
        legacy:site.legacy.length,rejections:4};
    // HTTP header probe only. Supply no music and never alter the built Web directory.
    for(const [file] of formats){
        const bytes=Buffer.from('MIME test');
        writeFileSync(join(dir,'web',file),bytes);
        files['web/'+file]=sha(bytes);
        site.assets.push(file);names.push(file);
    }
    names.sort();
    site.key='oot-alpha-'+sha(site.assets.map(f=>f+files['web/'+f]).join('|')).slice(0,12);
    replace(JSON.stringify(site));
    check(manifest());
    console.log({...build,formats,url:await smoke()});
}finally{
    const created=realpathSync(dir);
    assert.equal(dirname(created),workspace);
    assert.equal(created,dir);
    rmSync(created,{recursive:true,force:false});
}
