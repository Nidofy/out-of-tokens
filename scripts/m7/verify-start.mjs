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
    return {engineVersion,contentVersion:'m8-living-world',files,webFiles:names.length,webHash:hash(inventory),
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
        assert.ok(r.stdout.startsWith(engineVersion+' m8-living-world '+names.length+' Web files verified'));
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
        const policy=r.headers.get('content-security-policy');
        assert.ok(policy?.includes("default-src 'self'")&&policy.includes("object-src 'none'")&&
            policy.includes("script-src 'self' blob:")&&!policy.includes("'unsafe-eval'"));
        for(const [file,type] of formats){
            const res=await fetch(url+file,{signal:AbortSignal.timeout(5000)});
            assert.equal(res.status,200);
            assert.equal(res.headers.get('content-type'),type);
            assert.equal(res.headers.get('x-content-type-options'),'nosniff');
            assert.equal(res.headers.get('content-security-policy'),policy);
            const head=await fetch(url+file,{method:'HEAD',signal:AbortSignal.timeout(5000)});
            assert.equal(head.status,200);
            assert.equal(head.headers.get('content-type'),type);
            assert.equal(head.headers.get('content-length'),res.headers.get('content-length'));
            assert.equal((await head.arrayBuffer()).byteLength,0);
            assert.equal(sha(new Uint8Array(await res.arrayBuffer())),files['web/'+file]);
        }
        return {policy,status:200,formats,methods:['GET','HEAD'],nosniff:true};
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
    for(const [key,value,code] of [
        ['targetContent','m7-seasons','INCOMPLETE_LEGACY_PACK'],
        ['sourceSHA',site.legacy.at(-2).sourceSHA,'MISMATCHED_LEGACY_SOURCE'],
        ['sourceContentHash','0'.repeat(64),'MISMATCHED_LEGACY_SOURCE'],
        ['sourceRulesHash','0'.repeat(64),'MISMATCHED_LEGACY_SOURCE']
    ]){
        const wrong={...site.legacy.at(-1),[key]:value};
        replace(JSON.stringify({...site,legacy:site.legacy.with(-1,wrong)}));
        check(manifest(),code);
    }
    replace(original);
    check(correct);
    const build={engineVersion,files:names.length,cacheKey:site.key,webHash:correct.webHash,
        legacy:site.legacy.length,rejections:8};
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
    const measured=site.coreAssets.reduce((total,f)=>total+readFileSync(join(dist,f)).length,0);
    assert.equal(measured,site.coreBytes);
    assert.ok(measured<=6200000&&site.largestWarm<=4500000);
    const record={...build,coreBytes:measured,largestWarm:site.largestWarm,fullBytes:site.fullBytes,
        headersOnly:true,...await smoke()};
    if(process.argv.includes('--write'))writeFileSync('harness/m7/0210/launcher.json',JSON.stringify(record,null,2)+'\n');
    else assert.deepEqual(record,JSON.parse(readFileSync('harness/m7/0210/launcher.json')));
    console.log(record);
}finally{
    const created=realpathSync(dir);
    assert.equal(dirname(created),workspace);
    assert.equal(created,dir);
    rmSync(created,{recursive:true,force:false});
}
