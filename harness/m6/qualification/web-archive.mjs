import {signPractice,verifyPractice} from './sign.mjs';
// The smoke test runs an extracted distribution, with one isolated browser
// context per example. Never write to an existing game profile.
import {readdirSync,readFileSync,mkdirSync,writeFileSync} from 'node:fs';
import {join,resolve,relative} from 'node:path';
import {createHash} from 'node:crypto';
import {spawn,execFileSync} from 'node:child_process';
import {once} from 'node:events';
import assert from 'node:assert/strict';
import {browserWindow} from '../scenarios/runtime.mjs';

// The optional touch path isolates emulated input from offline installation.
const [folder,evidence]=process.argv.slice(2,4).map(x=>resolve(x));
const input=process.argv[4]??'desktop';
assert.ok(['desktop','touch-chrome','touch-webkit'].includes(input));
const touch=input!=='desktop';
const get=file=>JSON.parse(readFileSync(file,'utf8'));
const manifest=get(join(folder,'manifest.json'));
assert.equal(manifest.engineVersion,'0.17.0');
const files=readdirSync(folder,{recursive:true,withFileTypes:true}).filter(x=>x.isFile())
    .map(e=>relative(folder,join(e.parentPath,e.name)).replaceAll('\\','/')).sort();
assert.deepEqual(files,['manifest.json',...Object.keys(manifest.files)].sort());
for(const [file,sum] of Object.entries(manifest.files)){
    const hash=createHash('sha256').update(readFileSync(join(folder,file))).digest('hex');
    assert.equal(hash,sum,file);
}
if(process.platform==='win32'){
    const checked=execFileSync('cmd.exe',['/d','/c','start.cmd','--check'],
        {cwd:folder,windowsHide:true,encoding:'utf8'});
    assert.ok(checked.includes(manifest.contentVersion)&&checked.includes('files verified'));
}
mkdirSync(evidence);
const url='http://127.0.0.1:4179/';
const server=spawn(process.execPath,[join(folder,'start.mjs')],{cwd:folder,windowsHide:true,stdio:['ignore','pipe','inherit']});
const ended=once(server,'exit');
const dump=(name,data)=>writeFileSync(join(evidence,name+'.json'),JSON.stringify(data,null,2)+'\n',{flag:'wx'});
const outcomes=[];
const errors=[];
let win;
async function stored(page){
    await page.locator('.ui2-hud-save-pill[data-save-kind=saved]').waitFor({state:'visible'});
    const row=await page.evaluate(()=>new Promise((ok,fail)=>{
        const r=indexedDB.open('out-of-tokens-office-2');
        r.onerror=()=>fail(r.error);
        r.onsuccess=()=>{
            const db=r.result,q=db.transaction('slots').objectStore('slots').get('auto');
            q.onsuccess=()=>{db.close();ok(q.result)};
            q.onerror=()=>fail(q.error);
        };
    }));
    assert.equal(row?.id,'auto');
    return JSON.parse(row.text);
}
async function restored(page,expected){
    const data=await stored(page);
    assert.equal(data.stateHash,expected.stateHash);
    assert.equal(data.engineVersion,expected.engineVersion);
    assert.deepEqual(data.commands,expected.commands);
    return data;
}
async function play(name){
    const portrait={width:390,height:844},landscape={width:844,height:390};
    const english=input==='touch-webkit';
    const ctx=await win.browser.newContext(touch?
        {viewport:portrait,deviceScaleFactor:2,isMobile:true,hasTouch:true,serviceWorkers:'block'}:
        {viewport:{width:1280,height:800}});
    const page=await ctx.newPage();
    let taps=0;
    if(touch)await page.addInitScript(en=>{
        if(location.protocol!=='http:')return;
        localStorage.setItem('oot-display-locale',en?'1':'0');
        localStorage.setItem('oot-display-theme',en?'1':'0');
        window.taps=0;
        addEventListener('pointerdown',e=>{
            if(e.isTrusted&&e.pointerType==='touch')window.taps++;
        },true);
    },english);
    const activate=async element=>{
        if(!touch)return element.click();
        const before=await page.evaluate(()=>window.taps);
        await element.tap();
        assert.equal(await page.evaluate(()=>window.taps),before+1,'trusted touch');
        taps++;
    };
    page.setDefaultTimeout(30000);
    page.on('pageerror',e=>errors.push(String(e)));
    const show=sel=>page.locator(sel).first().waitFor({state:'visible'});
    const click=sel=>activate(page.locator(sel).first());
    const openMap=async()=>{
        if(!touch)await page.keyboard.press('m');
        else if(await page.locator('.hud-place').isVisible())await click('.hud-place');
        else{
            await click('.ui2-hud-icon[aria-label="'+(english?'Studio terminal':'工作室终端')+'"]');
            await activate(page.locator('.ui2-terminal').getByRole('button',{name:english?'Studio map':'园区地图'}));
        }
        await click('.map-dialog [data-open-city]');await show('.metro');
    };
    const shot=async key=>{
        if(touch){
            if(key==='hearing'||key==='signed')
                await page.setViewportSize(key==='hearing'?landscape:portrait);
            await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
            const metrics=await page.locator('.metro').evaluate(e=>{
                const surface=e.closest('.system-body');
                return {width:innerWidth,height:innerHeight,overflow:surface.scrollWidth-surface.clientWidth,
                    pointers:navigator.maxTouchPoints,ratio:devicePixelRatio};
            });
            console.log(key,metrics);
            assert.ok(taps>0);
            assert.equal(metrics.ratio,2);
            assert.ok(metrics.overflow<=1);
            const expected=key==='hearing'?landscape:portrait;
            assert.equal(metrics.width,expected.width);
            assert.equal(metrics.height,expected.height);
        }
        await page.screenshot({path:join(evidence,key+'.png')});
    };
    const cmd=action=>click('[data-act="'+action+'"]');
    try{
        await page.goto(url);await show('.advance-period:enabled');
        const file=join(folder,'examples',name+'.json'),initial=get(file);
        await click('.ui2-hud-save-pill');
        const box=page.locator('.save-transfer input[type=file]').first();
        await page.locator('.save-transfer label:first-of-type input[type=file]:enabled')
            .waitFor({state:'attached'});
        // The WebKit driver can intermittently lose the host path before File.text().
        // Use exactly the same file bytes and still import through the real input.
        await box.setInputFiles(input==='touch-webkit'?
            {name:name+'.json',buffer:readFileSync(file),mimeType:'application/json'}:file);
        await restored(page,initial);
        if(await page.locator('[data-modal=open]').count()){
            if(touch)await click('.saves-dialog .dialog-head button');
            else await page.keyboard.press('Escape');
        }
        await show('.advance-period:enabled');
        if(!touch){
            await page.waitForFunction(()=>navigator.serviceWorker.controller?.state==='activated',
                undefined,{timeout:90000});
            await ctx.setOffline(true);
        }
        await page.reload();await show('.advance-period:enabled');
        await restored(page,initial);
        await openMap();
        const result={name,hash:initial.stateHash,entry:initial.commands.length,offline:!touch};
        await shot(name);
        if(name==='chapter-4'){
            const names=()=>page.locator('.metro-orgs [data-org]').evaluateAll(nodes=>nodes.map(n=>n.dataset.org));
            result.orgs=await names();
            assert.equal(result.entry,698);
            assert.equal(await page.locator('.metro-orgs [data-district]').count(),3);
            assert.equal(new Set(result.orgs).size,10);
            for(const mode of ['districts','list']){
                await click('[data-directory-mode='+mode+']');
                assert.deepEqual(await names(),result.orgs);
            }
            await click('.metro-tasks [data-tender="city:1:4"]');
            await show('.metro-brief');
            const headline=await page.locator('.metro-hero').innerText();
            assert.match(headline,english?/Field repair index/:/离线维修手册/);
            assert.match(headline,/20 \+ 20 \+ 20 WP/);
            assert.match(headline,/184/);
            await show('[data-act=scout]:enabled');
            await show('[data-act=start-demo]:enabled');
            await shot('major-project');
            await restored(page,initial);
        }
        if(name==='first-tender'){
            await signPractice(page,shot,activate);
            const signed=await stored(page);
            const expected=verifyPractice(signed);
            result.signedHash=signed.stateHash;
            await page.reload();await show('.advance-period:enabled');
            await restored(page,signed);
            await openMap();
            await click('[data-tender="city:1:1"]');await show('[data-result=signed]');
            result.signedAt=signed.commands.length;
            await cmd('assign');await show('.commission-log');
            await click('button.stage-hub-advance');
            for(const actor of ['Kimi','Qwen']){
                const field='select[aria-label^="'+actor+' "]';
                await page.selectOption(field+':has(option[value=worker])','worker');
                assert.equal(await page.locator(field+':has(option[value=local])').inputValue(),'local');
            }
            await click('.commission-detail button.primary:visible');await show('[data-modal=closed]');
            await click('.advance-period');await click('.ui2-choice-card');
            for(let i=0;i<7;i++)await click('.advance-period');
            if(touch)await click('.studio-dock button:nth-child(2)');
            else await page.keyboard.press('2');
            await click('.commission-card');
            await click('.commission-detail button.primary:visible');await show('.ui2-delivery-dialog');
            await click('.ui2-delivery-dialog .dialog-head button');await show('[data-modal=closed]');
            await restored(page,expected);
            await page.reload();await show('.advance-period:enabled');await restored(page,expected);
            await click('.studio-dock button:nth-child(2)');await show('[data-modal=open]');
            await click('.commission-directory [data-open-city]');await click('[data-tender="city:1:1"]');
            await show('[data-result=fulfilled]');await shot('fulfilled');
            result.deliveredAt=expected.commands.length;
            result.deliveredHash=expected.stateHash;
        }
        if(touch)result.trustedTaps=taps;
        outcomes.push(result);
        console.log(result);
    }catch(error){
        dump('error',{name,error:String(error),errors,save:await page.locator('.ui2-hud-save-pill').getAttribute('data-save-kind',{timeout:1000}).catch(()=>null),
            text:(await page.locator('body').innerText().catch(()=>'')).slice(0,1400)});
        await page.screenshot({path:join(evidence,'failure.png')}).catch(()=>{});
        throw error;
    }finally{await ctx.close()}
}
try{
    const ready=await Promise.race([once(server.stdout,'data'),ended.then(()=>null)]);
    assert.ok(ready&&String(ready[0]).includes(url),'LOCAL_GAME_NOT_STARTED');
    for(const file of ['examples/first-tender.json','manifest.json','start.mjs'])
        assert.equal((await fetch(url+file)).status,404);
    assert.equal((await fetch(url,{method:'POST'})).status,405);
    assert.equal((await fetch(url+'sw.js',{method:'HEAD'})).status,200);
    win=await browserWindow(input==='touch-webkit'?'webkit':'chrome');
    for(const name of ['chapter-2','chapter-4','first-tender'])await play(name);
    assert.deepEqual(errors,[]);
    dump('summary',{input,engine:win.engine,version:win.version,source:manifest.sourceCommit,files:files.length,outcomes,errors});
}finally{
    if(server.exitCode===null&&!server.signalCode)server.kill();
    await ended;
    await win?.close();
}
