import assert from 'node:assert/strict';
import {browserLab,tab,assertLayout,manifest,json,store,out,chapter,row,textButtons,slots} from './lab.mjs';

const m=manifest,root=m.key;
const report={key:root,core:m.coreBytes,full:m.fullBytes,worstWarm:m.largestWarm};
const older='../artifacts/0.17.1/Out-of-Tokens-0.17.1-web-preview/web';
const current=chapter(710011,2);
const sample=current.snapshot();
const ids=current.state.actors.filter(a=>!current.state.campaign.duty||current.state.campaign.duty.front.includes(a.id))
    .map(a=>a.id==='gpt'&&current.state.campaign.duty&&!current.state.campaign.duty.dragon?'gpt_astra_star':a.id);
const tracks=['garage','incubator','office','campus','lab'];
const prefix=m.assets.includes('art/scenes/office.webp')?'art/scenes/':'art/';
const rooms=[prefix+'office.webp',prefix+'office-night.webp'];
const sockets=json('apps/web/public/art/arena/appearance-toppers.json').byAppearanceId;
const toppers=ids=>ids.map(id=>sockets[id==='gpt'?'gpt_astra_dragon':id==='gpt_astra_star'?id:id+'_base']?.topper).filter(Boolean).map(p=>'art/'+p);
const expected=m.warmAssets.filter(f=>rooms.includes(f)||toppers(ids).includes(f)||ids.some(id=>f.startsWith('art/chibi/characters/'+id+'/')||f==='art/portraits/avatars/'+id+'.webp'||f==='art/portraits/base/'+id+'.webp'));
const loaded=async(page,key=root)=>page.evaluate(async key=>Array.from(await (await caches.open(key)).keys(),r=>new URL(r.url).pathname.slice(1)),key);
const measure=req=>({bytes:req.reduce((s,x)=>s+x.bytes,0),calls:req.length,files:new Set(req.map(x=>x.file)).size,failed:req.filter(r=>r.status!==200)});
async function until(page,condition,label,limit=200){
    for(let i=0;i<limit;i++){
        if(await condition())return;
        await page.waitForTimeout(100);
    }
    throw Error('Timeout '+label);
}
async function call(page,data){
    return page.evaluate(data=>new Promise((resolve,reject)=>{
        const {port1,port2}=new MessageChannel();
        const timer=setTimeout(()=>reject(Error('No response from worker')),30000);
        port1.onmessage=({data})=>{if(data.progress!==undefined)return;clearTimeout(timer);port1.close();resolve(data);};
        navigator.serviceWorker.controller.postMessage(data,[port2]);
    }),data);
}
async function installed(page){
    await page.evaluate(()=>navigator.serviceWorker.ready.then(()=>true));
    await page.waitForFunction(()=>!!navigator.serviceWorker.controller);
}
async function check(view,name){
    await view.page.waitForLoadState('networkidle');
    const layout=await assertLayout(view.page);
    report[name]={layout,errors:view.errors.slice(),warnings:[...new Set(view.warnings)].slice(0,8)};
    assert.deepEqual(view.errors,[]);
    console.log(name,layout.width,'OK');
}
async function before(lab){
    const v=await tab(lab,{go:false,width:390,height:844,rows:[row('auto',sample)]});
    const {page,ctx}=v;
    try{
        await page.evaluate(()=>navigator.serviceWorker.register('sw.js').then(()=>true));
        await installed(page);
        assert.deepEqual((await loaded(page)).sort(),m.coreAssets.slice().sort());
        assert.equal(lab.host.requests.filter(r=>m.deferredAssets.includes(r.file)).length,0);
        report.install=measure(lab.host.requests);
        await ctx.setOffline(true);lab.host.setOnline(false);
        await page.addInitScript(()=>{
            window.warmNetwork=[navigator.onLine];
            for(const event of ['online','offline'])addEventListener(event,()=>window.warmNetwork.push(navigator.onLine));
        });
        await v.start();
        await page.locator('.advance-period:enabled').waitFor();
        assert.equal((await slots(page)).auto.text,sample);
        await check(v,'beforeWarmOffline');
        const cache=await loaded(page);
        assert(!expected.some(f=>cache.includes(f)),'fallback must never poison actual cache entries');
        assert.equal(await page.evaluate(()=>navigator.onLine),false);
        lab.host.setOnline(true);await ctx.setOffline(false);
        try{
            await until(page,async()=>{const list=await loaded(page);return expected.every(f=>list.includes(f));},'reconnect warm');
        }finally{
            const cached=await loaded(page);
            report.reconnect={network:await page.evaluate(()=>window.warmNetwork),expected:expected.length,
                missing:expected.filter(f=>!cached.includes(f)),requests:measure(lab.host.requests.slice(report.install.calls))};
            console.log('Reconnect',report.reconnect);
        }
        assert.deepEqual(report.reconnect.network,[false,true]);
        assert.deepEqual(report.reconnect.requests.failed,[]);
        await page.reload();await v.ready();
        await check(v,'reconnected');
    }catch(e){console.log(v.errors,(await textButtons(page)).slice(0,8));throw e;}
    finally{lab.host.setOnline(true);await v.close();}
}
async function initial(lab){
    const start=lab.host.requests.length;
    const v=await tab(lab,{rows:[row('manual-1',sample)]});
    const {page,ctx}=v;
    try{
        await installed(page);
        await page.waitForLoadState('networkidle');
        await check(v,'firstPlay');
        const first=lab.host.requests.slice(start);
        report.first=measure(first);
        report.first.warm=first.filter(r=>m.warmAssets.includes(r.file)).map(r=>r.file);
        assert(report.first.warm.every(f=>toppers(['bluewhale','qwen','llama','mistral']).includes(f)||/^art\/portraits\/base\/(qwen|bluewhale|mistral|llama)\.webp$/.test(f)));
        assert(!first.some(r=>r.file.startsWith('assets/legacy/')));
        const cached=await loaded(page);
        assert(m.coreAssets.every(f=>cached.includes(f)));
        await page.locator('.ui2-hud-save-pill').first().click();
        await page.locator('.save-row[data-slot="manual-1"] button[aria-label^="载入"]').click();
        await until(page,async()=>{const list=await loaded(page);return expected.every(f=>list.includes(f));},'load manual 1');
        const list=await loaded(page);
        assert.deepEqual(list.filter(f=>m.warmAssets.includes(f)).sort(),expected.slice().sort());
        assert.equal((await call(page,{type:'WARM_MANIFEST',chapter:1,actors:['qwen','qwen_flagship']})).ok,false);
        const warm=await call(page,{type:'WARM_MANIFEST',chapter:2,actors:ids});
        assert(warm.ok&&warm.total===expected.length&&warm.bytes<=4500000);
        assert.equal((await call(page,{type:'WARM_MANIFEST',chapter:5,actors:ids})).ok,false);
        assert.equal((await call(page,{type:'WARM_MANIFEST',chapter:1,actors:['../assets']})).ok,false);
        assert.equal((await call(page,{type:'WARM_MANIFEST',chapter:1,actors:Array(13).fill('qwen')})).ok,false);
        report.saveSwitch={warm,ids,room:tracks[2],unrelated:0};
        if(!await page.locator('dialog.saves-dialog[open]').count())await page.locator('.ui2-hud-save-pill').first().click();
        const fullStart=lab.host.requests.length;
        await page.locator('[data-full-offline]').click();
        await page.getByText('本版本已可完整离线使用',{exact:false}).waitFor({timeout:65000});
        const complete=await loaded(page);
        assert.deepEqual(complete.sort(),m.assets.slice().sort());
        report.fill=measure(lab.host.requests.slice(fullStart));
        await check(v,'allPacks');
        await ctx.setOffline(true);
        lab.host.setOnline(false);
        const cold=await ctx.newPage();
        cold.on('console',msg=>{if(msg.type()==='error'||/content security policy/i.test(msg.text()))v.errors.push(msg.text());});
        cold.on('pageerror',e=>v.errors.push(e.message));
        await page.close();
        await cold.goto(lab.host.url);
        await cold.locator('.workshop canvas').waitFor();
        await cold.locator('.advance-period:enabled').waitFor();
        await cold.locator('.ui2-hud-save-pill').first().click();
        await cold.locator('dialog.saves-dialog .save-row').first().waitFor();
        await check({...v,page:cold},'cold');
        await cold.close();
    }catch(e){
        if(!page.isClosed())console.log('debug',v.errors,(await textButtons(page)).slice(-12),(await loaded(page)).filter(f=>m.warmAssets.includes(f)));
        throw e;
    }finally{lab.host.setOnline(true);await v.close();}
}
async function bridge(lab){
    const prior=lab.host.use(older);
    const old=prior.coreAssets.find(f=>f.includes('secondary-panels-')&&f.endsWith('.js')&&!m.assets.includes(f));
    assert(old);
    const v=await tab(lab,{go:false});
    const {page,ctx}=v;
    try{
        await page.evaluate(()=>navigator.serviceWorker.register('sw.js').then(()=>true));
        await installed(page);
        await until(page,async()=>(await loaded(page,prior.key)).length===prior.assets.length,'legacy activation');
        await page.goto(lab.host.url);
        await v.ready();
        const sibling=await ctx.newPage();
        await sibling.goto(lab.host.url+'probe.html');
        lab.host.use();
        await page.evaluate(async()=>{
            const reg=await navigator.serviceWorker.getRegistration();
            await reg.update();
            const incoming=reg.installing??reg.waiting;
            if(!incoming)throw Error('No upgrade found');
            if(incoming.state!=='installed')await new Promise(r=>incoming.addEventListener('statechange',()=>{if(incoming.state==='installed')r();}));
            const changed=new Promise(r=>navigator.serviceWorker.addEventListener('controllerchange',()=>r(true),{once:true}));
            incoming.postMessage({type:'ACTIVATE'});
            await changed;
            if(incoming.state!=='activated')await new Promise(r=>incoming.addEventListener('statechange',()=>{if(incoming.state==='activated')r();}));
            return true;
        });
        const bridgeKey='oot-previous-'+root;
        const protectedUrls=await loaded(page,bridgeKey);
        console.log('cutover',old,protectedUrls.length,await page.evaluate(()=>caches.keys()));
        assert(protectedUrls.includes(old));
        assert(!protectedUrls.some(f=>f.startsWith('assets/legacy/')||f==='index.html'));
        const fresh=await ctx.newPage();await fresh.goto(lab.host.url+'probe.html');
        lab.host.setOnline(false);await ctx.setOffline(true);
        const useOld=p=>p.evaluate(async f=>{try{return Object.keys(await import('./'+f)).length>0}catch(e){return e.message}},old);
        const canRead=p=>p.evaluate(async f=>{try{return (await fetch(f)).ok}catch{return false}},old);
        assert(await canRead(page));assert(await canRead(sibling));assert.equal(await canRead(fresh),false);
        const canImport=await useOld(page);
        assert.equal(canImport,true);await sibling.close();await page.close();
        await fresh.goto(lab.host.url);
        await fresh.locator('.workshop canvas').waitFor();
        await until(fresh,async()=>!(await fresh.evaluate(()=>caches.keys())).includes(bridgeKey),'bridge retire');
        report.bridge={previous:prior.key,old,oldWindows:2,newWindowDenied:true,retired:true,canImport};
        console.log('bridge',report.bridge);
    }finally{lab.host.use();lab.host.setOnline(true);await v.close();}
}
await browserLab(async lab=>{
    report.browser=lab.version;
    try{
        if(!process.argv.includes('--skip-before'))await before(lab);
        if(!process.argv.includes('--bridge-only'))await initial(lab);
        if(!process.argv.includes('--skip-bridge'))await bridge(lab);
        console.log(JSON.stringify({core:m.coreBytes,first:report.first,full:m.fullBytes,saveSwitch:report.saveSwitch}));
        store(out+'/x04.json',report);
    }catch(e){store(out+'/x04-failed.json',{...report,failure:String(e)});throw e;}
});
