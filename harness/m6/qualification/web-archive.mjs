// The smoke test runs an extracted distribution, with one isolated browser
// context per example. Never write to an existing game profile.
import {readdirSync,readFileSync,mkdirSync,writeFileSync} from 'node:fs';
import {join,resolve,relative} from 'node:path';
import {createHash} from 'node:crypto';
import {spawn,execFileSync} from 'node:child_process';
import {once} from 'node:events';
import assert from 'node:assert/strict';
import {browserWindow} from '../scenarios/runtime.mjs';

const [folder,evidence]=process.argv.slice(2).map(x=>resolve(x));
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
    const ctx=await win.browser.newContext({viewport:{width:1280,height:800}});
    const page=await ctx.newPage();
    page.setDefaultTimeout(30000);
    page.on('pageerror',e=>errors.push(String(e)));
    const show=sel=>page.locator(sel).first().waitFor({state:'visible'});
    const click=sel=>page.locator(sel).first().click();
    const shot=key=>page.screenshot({path:join(evidence,key+'.png')});
    const cmd=action=>click('[data-act="'+action+'"]');
    const advance=async count=>{for(let i=0;i<count;i++)await cmd('advance')};
    const field=async(key,value)=>{
        const option=page.locator('[data-field="'+key+'"] [data-option="'+value+'"]');
        if(await option.count())return option.first().click();
        return page.selectOption('select[data-field="'+key+'"]',value);
    };
    try{
        await page.goto(url);await show('.advance-period:enabled');
        const file=join(folder,'examples',name+'.json'),initial=get(file);
        await click('.ui2-hud-save-pill');
        await page.locator('.save-transfer input[type=file]').first().setInputFiles(file);
        await restored(page,initial);
        if(await page.locator('[data-modal=open]').count())await page.keyboard.press('Escape');
        await show('.advance-period:enabled');
        await page.waitForFunction(()=>navigator.serviceWorker.controller?.state==='activated',
            undefined,{timeout:90000});
        await ctx.setOffline(true);
        await page.reload();await show('.advance-period:enabled');
        await restored(page,initial);
        await page.keyboard.press('m');
        await click('.map-dialog [data-open-city]');await show('.metro');
        const result={name,hash:initial.stateHash,entry:initial.commands.length,offline:true};
        await shot(name);
        if(name==='first-tender'){
            await click('[data-tender="city:1:1"]');
            await advance(2);await field('scout','qwen');await cmd('scout');await advance(1);
            await show('[data-report]');await field('first','kimi');
            await cmd('start-demo');await advance(5);await cmd('submit-bid');await advance(6);
            await field('speaker','qwen');await shot('hearing');
            await click('[data-answer="accept-scope"]');await show('[data-answer=show-proof]');
            await click('[data-answer=written]');await show('[data-result=selected]');
            assert.match(await page.locator('[data-result]').innerText(),/¥0/);
            await cmd('confirm-contract');await show('[data-result=signed]');
            await shot('signed');
            const expected=get('harness/m6/scenarios/metro/success.json');
            const index=expected.commands.findIndex(k=>k.action==='confirm-contract');
            assert.ok(index>=0);
            const signed=await stored(page);
            assert.deepEqual(signed.commands,expected.commands.slice(0,index+1));
            result.signedHash=signed.stateHash;
            await page.reload();await show('.advance-period:enabled');
            await restored(page,signed);
            await page.keyboard.press('m');await click('.map-dialog [data-open-city]');
            await click('[data-tender="city:1:1"]');await show('[data-result=signed]');
            result.signedAt=index+1;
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
            await page.keyboard.press('2');await click('.commission-card');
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
        outcomes.push(result);
        console.log(result);
    }catch(error){
        dump('error',{name,error:String(error),errors,save:await page.locator('.ui2-hud-save-pill').getAttribute('data-save-kind',{timeout:1000}).catch(()=>null),
            text:(await page.locator('body').innerText().catch(()=>'')).slice(0,1400)});
        await shot('failure').catch(()=>{});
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
    win=await browserWindow('chrome');
    for(const name of ['chapter-2','first-tender'])await play(name);
    assert.deepEqual(errors,[]);
    dump('summary',{version:win.version,source:manifest.sourceCommit,files:files.length,outcomes,errors});
}finally{
    if(server.exitCode===null&&!server.signalCode)server.kill();
    await ended;
    await win?.close();
}
