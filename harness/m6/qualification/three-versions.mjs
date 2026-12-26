import {waitForReading} from './await-reading.mjs';
// Simulate three consecutive installs with the real worker and generated,
// content-distinct module names. Only the separate upgrade test runs the old game.
import {readFileSync,mkdirSync,writeFileSync,mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,resolve,relative} from 'node:path';
import assert from 'node:assert/strict';
import {serve} from '../../phase2/vf5-local.mjs';
import {browserWindow} from '../scenarios/runtime.mjs';

const script=readFileSync('apps/web/build/offline-worker.js','utf8').replaceAll('\r','');
const root=mkdtempSync(join(tmpdir(),'oot-updates-'));
const releases={};
const folder={};
const index='index.html',shared='assets/panel-11223344.css';
const panel=id=>'assets/secondary-panels-'+id.repeat(8)+'.js';
for(const id of ['a','b','c']){
    const dir=join(root,id);
    mkdirSync(join(dir,'assets'),{recursive:true});
    const core=[index,panel(id),...(id==='c'?[]:[shared])];
    writeFileSync(join(dir,index),'<title>Test '+id+'</title>');
    const config='const CACHE="oot-alpha-'+id+'",CORE='+JSON.stringify(core)+',DEFERRED=[];\n';
    writeFileSync(join(dir,'sw.js'),config+script);
    for(const file of core.slice(1))writeFileSync(join(dir,file),'/* '+file+' */');
    releases[id]={dir,files:Object.fromEntries([...core,'sw.js'].map(k=>[k,true]))};
}
Object.assign(folder,releases.a);
const server=await serve({test:folder}),url=server.url('test','active');
let chrome;
try{
    chrome=await browserWindow('chrome');
    const a=chrome.page,ctx=a.context();
    const activate=async id=>{
        Object.assign(folder,releases[id]);
        const result=await a.evaluate(async()=>{
            const reg=await navigator.serviceWorker.getRegistration();
            const before=navigator.serviceWorker.controller;
            await reg.update();
            const until=performance.now()+25000;
            for(;;){
                if(before!==navigator.serviceWorker.controller&&reg.active?.state==='activated')
                    return 'activated';
                if(reg.waiting?.state==='installed')reg.waiting.postMessage({type:'ACTIVATE'});
                if(performance.now()>until)
                    throw Error('UPDATE_TIMEOUT '+[reg.installing?.state,reg.waiting?.state,reg.active?.state]);
                await new Promise(r=>setTimeout(r,50));
            }
        });
        console.log('version',id,result);
        const next=await ctx.newPage();
        await next.goto(url);
        assert.equal(await next.title(),'Test '+id);
        return next;
    };
    await a.goto(url);
    await a.evaluate(async()=>{
        await navigator.serviceWorker.register('./sw.js');
        await navigator.serviceWorker.ready;
    });
    await a.waitForFunction(()=>!!navigator.serviceWorker.controller);
    const b=await activate('b'),c=await activate('c');
    server.stopServing(true);
    await ctx.setOffline(true);
    const load=async(page,file)=>page.evaluate(async file=>{
        try{
            const r=await fetch(file,{cache:'no-store'});
            return r.ok?await r.text():null;
        }catch{return null}
    },file);
    const hit=async(page,file)=>assert.equal(await load(page,file),'/* '+file+' */');
    const miss=async(page,file)=>assert.equal(await load(page,file),null);
    await hit(a,panel('a'));await hit(a,shared);
    await hit(b,panel('b'));await hit(b,shared);
    await miss(a,panel('b'));await miss(b,panel('a'));
    await miss(c,panel('a'));await miss(c,panel('b'));await miss(c,shared);
    console.log('Chrome',chrome.version,'offline A and B can load their own and shared modules. No cross-version fallback.');
    const bridge='oot-previous-oot-alpha-c';
    const keys=async()=>c.evaluate(async()=>(await caches.keys()).sort());
    assert.deepEqual(await keys(),['oot-alpha-c',bridge]);
    await a.close();
    await hit(c,panel('c'));
    await waitForReading(()=>c.evaluate(async([key,file])=>await caches.has(key)&&
        !(await (await caches.open(key)).match(file)),[bridge,panel('a')]),'remove A while B remains');
    await hit(b,panel('b'));await hit(b,shared);
    await b.close();
    await hit(c,panel('c'));
    await waitForReading(()=>c.evaluate(async key=>!await caches.has(key),bridge),'remove shared bridge');
    assert.deepEqual(await keys(),['oot-alpha-c']);
    console.log('A retired alone, then B. Only the active cache remains.');
}finally{
    await chrome?.close();await server.close();
    assert.match(relative(resolve(tmpdir()),resolve(root)),/^oot-updates-[a-z0-9]{6}$/i);
    rmSync(root,{recursive:true,force:true,maxRetries:3});
}
