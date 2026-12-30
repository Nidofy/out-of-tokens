// Exercise a stale UI5 catalog and all 15 same-URL Neon assets in a disposable
// profile. The only 0.20.1 inputs are Git blobs and a synthetic save. No old
// distribution or real browser profile is opened. This is a cache fixture,
// not an assertion about every possible service worker update sequence.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {browserLab,tab,manifest,slots,row,store,out,sha,json} from '../../../../scripts/m7/lab.mjs';
import {inheritanceCases} from '../../../../scripts/m7/inheritance-cases.mjs';
import {verifyPackage} from '../../../../scripts/m7/verify-package.mjs';

const arg=process.argv[2],release=arg?verifyPackage(arg):null;
const dir=release?join(arg,release.name,'web'):'apps/web/dist';
const gitBlob=p=>execFileSync('git',['show','d4ef5b4bb975f0aa5fa7fb25a077290f423175c9:'+p],{maxBuffer:8<<20,windowsHide:true});
const prior=JSON.parse(gitBlob('harness/m7/0201/release-target.json'));
const manual=new Map(inheritanceCases()).get('0.20.1/wardrobe');
assert.equal(JSON.parse(manual).contentHash,prior.contentHash);
const neon=json('art/art-batch-31/neon-remaster-map.json').assets;
const inputs=['art/ui5/catalog.json',...neon.map(a=>'art/'+a.file)].map((name,i)=>{
    const data=gitBlob('apps/web/public/'+name);
    const fresh=readFileSync(join(dir,name));
    const before=sha(data),after=sha(fresh);
    assert.notEqual(after,before);
    if(i)assert.deepEqual([before,after],[neon[i-1].oldSha256,neon[i-1].newSha256]);
    else assert.deepEqual([JSON.parse(data).assets.length,JSON.parse(fresh).assets.length],[651,1061]);
    return {name,before,after,bytes:data.toString('base64')};
});
assert.equal(inputs.length,16);
const compare=async (page,files)=>page.evaluate(async files=>{
    const result=[];
    for(const path of files){
        const res=await fetch(path,{cache:'no-store'});
        if(res.status!==200)throw Error(path+' '+res.status);
        const data=new Uint8Array(await crypto.subtle.digest('SHA-256',await res.arrayBuffer()));
        result.push([...data].map(x=>x.toString(16).padStart(2,'0')).join(''));
    }
    return result;
},files);
await browserLab(async lab=>{
    const {host,version}=lab;
    const {key}=host.use(dir);
    assert.equal(key,manifest.key);
    const v=await tab(lab,{go:false,rows:[row('manual-1',manual)]});
    const {page,ctx,errors,warnings}=v,csp=[],failed=[];
    try{
        await page.exposeFunction('reportUpgradeCsp',s=>csp.push(s));
        await page.addInitScript(()=>document.addEventListener('securitypolicyviolation',e=>window.reportUpgradeCsp(e.violatedDirective)));
        ctx.on('response',r=>{if(r.url().startsWith('http')&&!r.ok())failed.push([r.status(),r.url()]);});
        const held=(await slots(page))['manual-1'];
        const cached=await page.evaluate(async({key,inputs})=>{
            const cache=await caches.open(key);
            for(const {name,bytes} of inputs){
                const body=Uint8Array.from(atob(bytes),x=>x.charCodeAt(0));
                await cache.put(name,new Response(body,{headers:{'Content-Type':name.endsWith('.json')?'application/json':'image/webp'}}));
            }
            return [(await cache.keys()).length,(await (await caches.match(inputs[0].name)).json()).assets.length];
        },{key:prior.cacheKey,inputs});
        assert.deepEqual(cached,[16,651]);
        await page.evaluate(async()=>{await navigator.serviceWorker.register('sw.js');await navigator.serviceWorker.ready;});
        await page.waitForFunction(()=>!!navigator.serviceWorker.controller);
        const cleared=await page.evaluate(async({key,names})=>!await caches.has(key)&&(await Promise.all(names.map(p=>caches.match(p)))).every(x=>!x),
            {key:prior.cacheKey,names:inputs.map(r=>r.name)});
        assert.ok(cleared);
        await v.start();
        await page.waitForLoadState('networkidle');
        const names=inputs.map(r=>r.name),expected=inputs.map(r=>r.after);
        assert.deepEqual(await compare(page,names),expected);
        await page.waitForFunction(async({key,names})=>{
            const cache=await caches.open(key);
            return (await Promise.all(names.map(path=>cache.match(path)))).every(x=>x?.ok);
        },{key,names});
        const onlineRequests=host.requests.length;
        await ctx.setOffline(true);
        host.setOnline(false);
        assert.deepEqual(await compare(page,names),expected);
        assert.deepEqual((await slots(page))['manual-1'],held);
        assert.equal(host.requests.length,onlineRequests);
        assert.deepEqual([...errors,...warnings,...csp,...failed,...host.requests.filter(r=>r.status!==200)],[]);
        store(join(out,'upgrade.json'),{channel:process.env.M7_CHANNEL,browser:version,key,previous:prior.cacheKey,
            zipSHA256:release?.zipSHA256??null,source:'Git cache fixture',entries:[651,1061],cleared,
            files:inputs.map(({name,before,after})=>({name,before,after})),onlineRequests,offlineMatched:expected.length,
            unchangedManualSHA256:sha(manual),errors,warnings,csp,failed});
        console.log('Retired old catalog and Neon images. Fresh hashes matched online and offline.',version,key,onlineRequests);
    }finally{host.setOnline(true);await v.close();}
});
