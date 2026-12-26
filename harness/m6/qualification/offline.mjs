import {signPractice,verifyPractice} from './sign.mjs';
import {waitForReading} from './await-reading.mjs';
// Run against an unmodified current Web build and the frozen 0.16.4 Web directory.
// Both applications share a disposable origin. No real profile or network service.
import {serve,sha,json} from '../../phase2/vf5-local.mjs';
import {readdirSync,readFileSync} from 'node:fs';
import {join} from 'node:path';
import assert from 'node:assert/strict';

function build(dir){
    const files=Object.fromEntries(readdirSync(dir,{recursive:true,withFileTypes:true})
        .filter(x=>x.isFile()).map(x=>[join(x.parentPath,x.name).replaceAll('\\','/').slice(dir.replaceAll('\\','/').replace(/\/$/,'').length+1),true]));
    const {assets,coreAssets,deferredAssets,key}=json(join(dir,'offline-assets.json'));
    const all=[...coreAssets,...deferredAssets].sort();
    assert.equal(new Set(all).size,all.length);
    assert.deepEqual(all,[...assets].sort());
    const hashes={};
    const bytes=list=>list.reduce((total,f)=>{
        assert.ok(files[f],f);
        const data=readFileSync(join(dir,f));
        hashes[f]=sha(data);
        return total+data.length;
    },0);
    const report={key,core:bytes(coreAssets),deferred:bytes(deferredAssets),
        nCore:coreAssets.length,nDeferred:deferredAssets.length,n:all.length};
    assert.ok(report.core<=8*1024**2);
    console.log(report,'SHA-256',sha(JSON.stringify(hashes)));
    return {dir,files,report,hashes,coreAssets,deferredAssets,key};
}
const old=build(process.argv[2]),next=build(process.argv[3]??'apps/web/dist');
assert.equal(old.key,'oot-alpha-97dc09de0703');
assert.notEqual(next.key,old.key);
const slots={old:{...old},cold:{...next,files:Object.fromEntries(next.coreAssets.concat('sw.js','offline-assets.json').map(x=>[x,true]))}};
const host=await serve(slots);
const errors=[];
async function go(page,url){
    await page.goto(url+'index.html');
    await page.waitForSelector('.advance-period:enabled');
}
const ready=async(page,b,coreOnly=false)=>{
    const assets=coreOnly?b.coreAssets:Object.keys(b.hashes);

    const checked=await page.evaluate(async({key,assets})=>{
        const reg=await navigator.serviceWorker.ready;
        const cache=await caches.open(key);
        const until=performance.now()+90000,log=[];
        let requests;
        for(;;){
            requests=await cache.keys();
            log.push([requests.length,reg.active?.state]);
            const urls=new Set(requests.map(x=>x.url));
            if(navigator.serviceWorker.controller&&reg.active?.state==='activated'&&
                assets.every(f=>urls.has(new URL(f,reg.scope).href)))break;
            if(performance.now()>until)throw Error('Missing '+assets.filter(f=>!urls.has(new URL(f,reg.scope).href)).slice(0,5)+' '+JSON.stringify(log.slice(-4)));
            await new Promise(r=>setTimeout(r,100));
        }
        console.log('coverage',key,log.length,requests.length,reg.scope);
        const result={};
        for(const request of requests){
            const name=decodeURIComponent(request.url.slice(reg.scope.length));
            if(!assets.includes(name))continue;
            const res=await cache.match(request);
            if(!res?.ok)throw Error('Missing '+name+' '+res?.status+' in '+key+' caches '+await caches.keys()+' initial '+requests.length+' current '+(await cache.keys()).length+' quota '+JSON.stringify(await navigator.storage.estimate()));
            const data=await crypto.subtle.digest('SHA-256',await res.arrayBuffer());
            result[name]=[...new Uint8Array(data)].map(x=>x.toString(16).padStart(2,'0')).join('');
        }
        return result;
    },{key:b.key,assets});
    for(const name of assets)assert.equal(checked[name],b.hashes[name],name);
    console.log('Verified cache',b.key,assets.length);
};
const store=async(page,input)=>page.evaluate(input=>new Promise((resolve,reject)=>{
    const req=indexedDB.open('out-of-tokens-office-2',1);
    req.onupgradeneeded=()=>req.result.createObjectStore('slots',{keyPath:'id'});
    req.onerror=()=>reject(req.error);
    req.onsuccess=()=>{
        const db=req.result,t=db.transaction('slots',input?'readwrite':'readonly'),s=t.objectStore('slots');
        if(input)s.put(input);
        const q=s.getAll();
        t.oncomplete=()=>{db.close();resolve(Object.fromEntries(q.result.map(v=>[v.id,v])))};
        t.onabort=()=>reject(t.error);
    };
}),input);

async function forward(page){
    await page.locator('.advance-period:enabled').click();
    await page.waitForSelector('.ui2-hud-save-pill[data-save-kind=saved]');
    const saved=await waitForReading(async()=>{
        const {auto}=await store(page);
        return auto&&JSON.parse(auto.text).commands.length>0&&auto;
    },'offline checkpoint');
    assert.deepEqual(JSON.parse(saved.text).commands,[{type:'advance'}]);
    return saved;
}
async function limited(context){
    const start=host.requests.length,url=host.url('cold','core');
    const page=await context.newPage();
    await go(page,url);
    await ready(page,next,true);
    const requests=host.requests.slice(start);
    const received=requests.filter(([p])=>next.deferredAssets.includes(p.split('/').slice(3).join('/')));
    assert.equal(received.filter(([,n])=>n===200).length,0);
    const cached=await page.evaluate(async k=>(await (await caches.open(k)).keys()).map(x=>x.url),next.key);
    assert.equal(next.deferredAssets.filter(f=>cached.includes(new URL(f,url).href)).length,0);
    host.stopServing(true);
    await context.setOffline(true);
    const cold=await context.newPage();
    await page.close();
    await go(cold,url);
    const saved=await forward(cold);
    assert.equal(JSON.parse(saved.text).engineVersion,'0.17.0');
    await cold.reload();
    await cold.waitForSelector('.advance-period:enabled');
    assert.equal((await store(cold)).auto.text,saved.text);
    console.log('Cold offline before deferred assets',next.deferredAssets.length,'not cached, '+received.length+' observed requests, save SHA-256',sha(saved.text));
    const file='harness/m6/scenarios/metro/start.json';
    await cold.locator('.ui2-hud-save-pill').click();
    await cold.locator('.save-transfer input[type=file]').first().setInputFiles(file);
    const initial=json(file);
    await waitForReading(async()=>JSON.parse((await store(cold)).auto.text).stateHash===initial.stateHash,
        'offline practice import');
    if(await cold.locator('[data-modal=open]').count())await cold.keyboard.press('Escape');
    await cold.waitForSelector('.advance-period:enabled');
    const open=async()=>{
        await cold.keyboard.press('m');
        await cold.locator('.map-dialog [data-open-city]').click();
        await cold.waitForSelector('.metro');
    };
    await open();
    await signPractice(cold);
    const signed=JSON.parse((await store(cold)).auto.text);
    verifyPractice(signed);
    await cold.reload();await cold.waitForSelector('.advance-period:enabled');
    await open();
    await cold.locator('[data-tender="city:1:1"]').first().click();
    await cold.waitForSelector('[data-result=signed]');
    assert.equal(JSON.parse((await store(cold)).auto.text).stateHash,signed.stateHash);
    const after=await cold.evaluate(async k=>(await (await caches.open(k)).keys()).map(x=>x.url),next.key);
    assert.ok(next.deferredAssets.every(f=>!after.includes(new URL(f,url).href)));
    assert.ok(host.requests.slice(start).every(([p,n])=>n!==200||!next.deferredAssets.includes(p.split('/').slice(3).join('/'))));
    console.log('Core only, both hearing answers, contract and cold reload, no deferred files',
        signed.commands.length,signed.stateHash);
    host.stopServing(false);
    await context.setOffline(false);
}
async function upgrade(context){
    const url=host.url('old','production');
    const page=await context.newPage(),other=await context.newPage();
    await go(page,url);
    await ready(page,old);
    const before=await forward(page);
    const doc=JSON.parse(before.text);
    assert.equal(doc.engineVersion,'0.16.4');
    console.log('Old auto',before.revision,doc.commands.length,sha(before.text));
    await go(other,url);
    assert.equal((await store(other)).auto.text,before.text);
    assert.equal(await other.locator('.update-chip').count(),0);
    Object.assign(slots.old,next);
    await page.evaluate(async()=>{await (await navigator.serviceWorker.getRegistration()).update()});
    await page.waitForSelector('.update-chip');
    await other.waitForSelector('.update-chip');
    const waiting=await page.evaluate(async()=>{
        const r=await navigator.serviceWorker.getRegistration();
        return {ready:r.waiting?.state,active:r.active?.state,keys:await caches.keys()};
    });
    assert.equal(waiting.ready,'installed');
    assert.equal(waiting.active,'activated');
    assert.deepEqual(waiting.keys.sort(),[old.key,next.key].sort());
    await ready(page,old);
    console.log('Explicit activation required',waiting);
    const activate=async p=>{
        await p.locator('.update-chip').click();
        await p.locator('.system-update button').waitFor({timeout:15000});
        await Promise.all([p.waitForEvent('framenavigated',{predicate:f=>f===p.mainFrame()}),
            p.locator('.system-update button').click()]);
        await p.waitForSelector('.advance-period:enabled');
    };
    await activate(page);
    await ready(page,next);
    const temporary='oot-previous-'+next.key;
    assert.deepEqual((await page.evaluate(()=>caches.keys())).sort(),[next.key,temporary].sort());
    const oldPanels=old.coreAssets.find(url=>url.startsWith('assets/secondary-panels-'));
    const summary=await page.evaluate(async({temporary,key,url})=>{
        const bridge=await caches.open(temporary);
        const urls=(await bridge.keys()).map(x=>x.url);
        return {urls,newCacheContainsPriorChunk:!!await (await caches.open(key)).match(url),
            status:(await fetch(url)).status};
    },{temporary,key:next.key,url:oldPanels});
    assert.ok(summary.urls.some(x=>x.endsWith(oldPanels)));
    assert.ok(summary.urls.every(x=>x.endsWith('/__active_windows__')||/\/assets\/[\w-]+\.(js|css)$/.test(x)));
    assert.equal(summary.newCacheContainsPriorChunk,false);
    assert.equal(summary.status,404);
    console.log('Isolated old chunks',summary.urls.length-1,'unavailable to fresh document');
    assert.deepEqual((await store(page)).auto,before);
    console.log('First tab updated, previous save intact');
    await activate(other);
    assert.equal(await other.locator('.update-chip').count(),0);
    await waitForReading(()=>other.evaluate(async old=>!await caches.has(old),temporary),'bridge retired');
    assert.deepEqual(await other.evaluate(()=>caches.keys()),[next.key]);
    assert.deepEqual((await store(other)).auto,before);
    console.log('Other tab refreshed, cached update cleared');
    host.stopServing(true);
    await context.setOffline(true);
    const cold=await context.newPage();
    await other.close();
    await page.close();
    await go(cold,url);
    await cold.locator('.ui2-hud-save-pill').click();
    await cold.locator('[data-slot=auto] [data-verify-slot]').click();
    await cold.waitForSelector('[data-step=review]');
    await cold.locator('[data-target=manual-1]').click();
    await cold.locator('[data-confirm-migration]').click();
    await cold.waitForSelector('[data-step=saved]');
    const rows=await store(cold);
    assert.deepEqual(rows.auto,before);
    assert.ok(rows['manual-1']?.text);
    console.log('Cold offline, reviewed and converted a different slot',sha(rows['manual-1'].text));
}
import {createRequire} from 'node:module';
import {homedir,tmpdir} from 'node:os';
import {mkdtempSync,rmSync} from 'node:fs';
import {resolve,relative} from 'node:path';
const require=createRequire(import.meta.url);
const {chromium}=require(process.env.PHASE2_PLAYWRIGHT||join(homedir(),
    '.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright'));
const temp=mkdtempSync(join(tmpdir(),'oot6-'));
try{
    for(const test of [limited,upgrade]){
        const context=await chromium.launchPersistentContext(join(temp,test.name),{
            channel:'chrome',headless:true,viewport:{width:1280,height:720}});
        context.on('page',p=>p.on('console',m=>{if(m.text().startsWith('coverage'))console.log(m.text())}).on('pageerror',e=>errors.push(e.message)));
        context.setDefaultTimeout(45000);
        console.log(test.name,context.browser().version());
        try{await test(context)}
        catch(e){
            console.error('requests',host.requests.filter(x=>x[1]!==200).slice(-6),errors);
            for(const p of context.pages())console.error((await p.locator('body').innerText().catch(()=>'')).slice(-360));
            throw e;
        }finally{await context.close()}
    }
    assert.deepEqual(errors,[]);
    console.log('Production update and cold core PASS');
}finally{
    await host.close();
    assert.match(relative(resolve(tmpdir()),resolve(temp)),/^oot6-[\da-z]{6}$/i);
    rmSync(temp,{recursive:true,force:true,maxRetries:5});
}
