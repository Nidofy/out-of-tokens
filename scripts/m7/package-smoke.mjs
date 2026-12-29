// Use the distribution's own loopback launcher and real file picker. Each
// example starts in a disposable, unshared profile with no preloaded saves.
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {join,resolve,basename} from 'node:path';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {browserLab,manifest,c,out,store,slots,json,assertLayout,screenshot} from './lab.mjs';
import {compareBooks} from './package-scenarios.mjs';
import {playJob} from './package-jobs.mjs';
import {stillBounds,fits} from './panel-bounds.mjs';
import {verifyPackage} from './verify-package.mjs';
import {restore,hash} from '../../packages/oot-persistence/dist/index.js';
import {dispatchCommand} from '../../packages/oot-core/dist/index.js';

const folder=process.argv[2];
assert(folder,'Usage: node scripts/m7/package-smoke.mjs FOLDER');
const check=verifyPackage(folder);
assert.equal(check.cacheKey,manifest.key);
const root=resolve(folder,check.name);
const meta=json(join(root,'manifest.json'));
assert.equal(meta.examples.length,15);
const bookFiles=['book-a','book-b'].map(k=>readFileSync(join(root,'examples/'+k+'.json'),'utf8'));
const [a,b]=bookFiles.map(raw=>JSON.parse(raw).commands);
assert.deepEqual([...a.slice(0,-2),a.at(-1),a.at(-2)],b);
const normalized=hash(compareBooks(...bookFiles.map(raw=>restore(c,raw).state)));
const launcher=spawn(process.execPath,[join(root,'start.mjs'),'--port=0'],{windowsHide:true,stdio:['ignore','pipe','pipe']});
const stopped=once(launcher,'exit');
const findServer=async child=>{
    let log='';
    const timer=setTimeout(()=>child.kill(),15000);
    child.stderr.on('data',data=>{log+=data;});
    try{
        for await(const data of child.stdout){
            log+=data;
            const url=log.match(/http:\/\/127\.0\.0\.1:\d+\//)?.[0];
            if(url)return url;
        }
        throw Error('Could not start package '+log);
    }finally{clearTimeout(timer);}
};
const rows=[];
const moves={'bridge-sun':'strip','bridge-gale':'guard','soccer-press':'wing','tron-corner':'edge','tactics-swap':'switch','boss-partners':'combo'};
const settle=async(page,expected)=>{
    for(let n=0;n<150;n++){
        const raw=(await slots(page)).auto?.text;
        if(raw&&JSON.parse(raw).stateHash===expected){
            assert.equal(hash(restore(c,raw).state),expected);
            return raw;
        }
        await page.waitForTimeout(80);
    }
    throw Error('Import did not persist. '+(await page.locator('body').innerText()).slice(-420));
};
async function test({browser},url,example,index,route){
    const key=basename(example.file,'.json');
    const mobile=index%2===0,english=index%4===1||index%4===2,dark=index%8>=4;
    const width=mobile?390:1280,height=mobile?844:720;
    const ctx=await browser.newContext({viewport:{width,height},deviceScaleFactor:1,locale:english?'en-US':'zh-CN',
        isMobile:mobile,hasTouch:mobile,colorScheme:dark?'dark':'light',reducedMotion:'reduce'});
    const errors=[],warnings=[],failed=[];
    const item={key,width,height,dark,english,requests:0,errors,warnings,failed};
    const page=await ctx.newPage();
    page.setDefaultTimeout(15000);
    await page.exposeFunction('reportPolicyViolation',directive=>errors.push('CSP '+directive));
    await page.addInitScript(()=>document.addEventListener('securitypolicyviolation',e=>window.reportPolicyViolation(e.violatedDirective)));
    page.on('console',m=>{
        if(m.type()==='error'||/Content Security Policy|Content-Security-Policy/i.test(m.text()))errors.push(m.text().slice(0,300));
        else if(m.type()==='warning')warnings.push(m.text().slice(0,200));
    });
    page.on('pageerror',e=>errors.push(e.message));
    ctx.on('response',r=>{
        if(!r.url().startsWith('http'))return;
        item.requests++;
        if(!r.url().startsWith(url)||!r.ok())failed.push([r.status(),r.url()]);
    });
    ctx.on('requestfailed',r=>failed.push([r.failure()?.errorText,r.url()]));
    const done=async()=>{
        await page.locator('.workshop canvas').first().waitFor();
        await page.locator('.studio-app[data-outfits-ready=true]').waitFor();
        await page.waitForLoadState('networkidle');
    };
    try{
        await page.addInitScript(({english,dark})=>{
            for(const [k,v] of Object.entries({locale:english,theme:dark,motion:true}))
                localStorage.setItem('oot-display-'+k,v?'1':'0');
        },{english,dark});
        const response=await page.goto(url);
        assert.equal(response.status(),200);
        assert.match(response.headers()['content-security-policy'],/frame-ancestors 'none'/);
        await page.locator('.advance-period:enabled').first().waitFor();
        await page.waitForFunction(()=>!!navigator.serviceWorker.controller);
        await done();
        await page.locator('.ui2-hud-save-pill').first().click();
        const input=page.locator('.save-transfer input').first();
        await input.waitFor({state:'attached'});
        const source=join(root,example.file);
        const original=restore(c,readFileSync(source,'utf8'));
        assert.equal(hash(original.state),example.stateHash);
        await input.setInputFiles(source);
        const confirm=page.locator('.ui2-switch-confirm-dialog .primary');
        if(await confirm.isVisible())await confirm.click();
        await settle(page,example.stateHash);
        item.imported=example.stateHash;
        await done();
        await page.reload();
        await done();
        await settle(page,example.stateHash);
        item.reloaded=true;
        if(!example.cup){
            assert.equal(original.state.campaign.scene,key.startsWith('book-')?'library':'workshop');
            const locations=page.locator('.scene-tools button[aria-expanded]');
            const count=await locations.textContent();
            item.inView=original.state.actors.length-Number(count.match(/·\s*(\d+)/u)?.[1]);
            assert.ok(item.inView>0,key+' must open with a visible teammate');
        }
        if(route){
            item.job=await playJob(page,key,route,original.state,example.commands);
        }
        if(example.cup){
            const match=original.state.campaign.arena.active.match;
            const play={type:'arena',action:'play',id:match.id,move:moves[key]};
            await page.locator('[data-halftime="'+match.id+'"]').waitFor();
            await page.locator('[data-move='+play.move+']:enabled').click();
            const r=dispatchCommand(original.state,play,c);
            assert.equal(r.error,null);
            await page.locator('[data-arena-finish]').waitFor();
            item.settled=hash(r.state);
            await settle(page,item.settled);
            const result=r.state.campaign.arena.history.at(-1);
            item.score=await page.locator('[data-score]').getAttribute('data-score');
            assert.equal(item.score,result.end.home+'-'+result.end.away);
            assert.equal(result.won,true);
            item.panels=await stillBounds(page);
            assert.ok(fits(item.panels),JSON.stringify(item.panels));
        }
        await page.waitForLoadState('networkidle');
        item.layout=await assertLayout(page);
        item.display=await page.evaluate(()=>({
            width:innerWidth,height:innerHeight,lang:document.documentElement.lang,
            theme:document.documentElement.dataset.theme
        }));
        assert.deepEqual(item.display,{width,height,lang:english?'en':'zh-CN',theme:dark?'dark':'light'});
        if(['boss-partners','bridge-sun','bridge-gale','soccer-press','chapter-2','star-iron','graduation','chapter-4'].includes(key))await screenshot(page,'package-'+key);
        if(index===0){
            await page.locator('.ui2-hud-save-pill').first().click();
            await page.locator('[data-full-offline]').click();
            await page.getByText('本版本已可完整离线使用',{exact:false}).waitFor({timeout:65000});
            const cached=await page.evaluate(async key=>(await (await caches.open(key)).keys()).map(r=>new URL(r.url).pathname.slice(1)).sort(),manifest.key);
            assert.deepEqual(cached,[...manifest.assets].sort());
            item.offlineFiles=cached.length;
            await ctx.setOffline(true);
            await page.reload();await done();
            await settle(page,example.stateHash);
            item.offlineReload=true;
            await ctx.setOffline(false);
        }
        assert.deepEqual(errors,[]);assert.deepEqual(warnings,[]);assert.deepEqual(failed,[]);
        rows.push(item);
        console.log(key,route??'',item.requests,item.job?.net??item.score??'saved',item.offlineReload??'');
    }catch(e){
        console.error(key,errors.slice(0,2),warnings.slice(0,2),failed.slice(0,2));
        await screenshot(page,'debug-package-'+key);
        throw e;
    }finally{await ctx.close();}
}
try{
    const url=await findServer(launcher);
    const endpoints=[];
    for(const [file,status] of [['manifest.json',404],['start.mjs',404],['examples/graduation.json',404],['sw.js',200]]){
        const res=await fetch(url+file,{method:'HEAD'});
        assert.equal(res.status,status);
        endpoints.push([file,status]);
    }
    await browserLab(async lab=>{
        const queue=[...meta.examples.entries()];
        for(const [index,x] of [...queue.slice(10),...queue.slice(0,10)]){
            const routes=x.file.includes('/book-')?['audit','rewrite']:x.file.includes('/rescue-')?['swap','keep']:[null];
            for(const [n,route] of routes.entries())await test(lab,url,x,n?index+3:index,route);
        }
        const amount=(key,route)=>rows.find(r=>r.key===key&&r.job.route===route).job.net;
        const delta=(key,a,b)=>Math.round(100*(amount(key,a)-amount(key,b)))/100;
        const comparisons={
            normalized,
            earlyAudit:delta('book-a','audit','rewrite'),laterRewrite:delta('book-b','rewrite','audit'),
            loopSwap:delta('rescue-loop','swap','keep'),retryKeep:delta('rescue-retry','keep','swap')
        };
        for(const value of Object.values(comparisons).slice(1))assert.ok(value>0);
        assert.equal(new Set(rows.map(row=>JSON.stringify(row.display))).size,8);
        const requests=rows.reduce((n,x)=>n+x.requests,0);
        store(out+'/package-smoke.json',{browser:lab.version,check,endpoints,requests,comparisons,rows});
        console.log('Package smoke',rows.length,requests);
    });
}finally{
    if(launcher.exitCode===null)launcher.kill();
    await stopped;
}
