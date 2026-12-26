// Exercise the built host handler, client and iframe in a disposable directory.
// This is a connection/request fixture, not a DSH installation or auth test.
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {once} from 'node:events';
import {createHash} from 'node:crypto';
import {mkdirSync,readFileSync,readdirSync,writeFileSync} from 'node:fs';
import {join,resolve,relative} from 'node:path';
import {loadCityCandidate,loadFullContent} from '../../../packages/oot-content/dist/index.js';
import {hash,hashRules,restore} from '../../../packages/oot-persistence/dist/index.js';
import {apply,inject} from '../../../apps/dsh/dist/index.js';
import {browserWindow} from '../scenarios/runtime.mjs';

const out=resolve(process.argv[2]);
mkdirSync(out);
const dump=(file,data)=>writeFileSync(join(out,file+'.json'),JSON.stringify(data,null,2)+'\n',{flag:'wx'});
const sha=data=>createHash('sha256').update(data).digest('hex');
const parse=path=>JSON.parse(readFileSync(path,'utf8'));
const profile=join(out,'profile');
mkdirSync(profile);
const packageInfo=parse('apps/dsh/package.json');
const signature=content=>({content:content.version,contentHash:hash(content),rulesHash:hashRules(content)});
const base=loadFullContent(),campaign=loadCityCandidate();
const bundle='apps/dsh/dist';
assert.deepEqual(inject,['connection','profileContext']);
assert.deepEqual(parse(join(bundle,'content.json')),base);
const inventory=dir=>readdirSync(dir,{recursive:true,withFileTypes:true}).filter(x=>x.isFile())
    .map(f=>relative(dir,join(f.parentPath,f.name)).replaceAll('\\','/')).sort()
    .map(f=>[f,sha(readFileSync(join(dir,f)))]);
const list=inventory('apps/web/dist');
assert.deepEqual(inventory(join(bundle,'web')),list);
const builds={web:{files:list.length,sum:hash(list)},sharedDistribution:true,
    standalone:signature(campaign),hosted:signature(base),adapter:packageInfo.version,
    required:packageInfo.engines.dsh,realDSH:false,authentication:'connection/request fixture only'};
assert.notEqual(builds.standalone.contentHash,builds.hosted.contentHash);
dump('builds',builds);
console.log(builds);

const html=`<!doctype html><html lang="zh"><meta charset="utf-8"><title>Host fixture</title>
<header data-conversation-header-corner><button id="other">Neighbor</button></header>
<script type="module">
import {apply} from './client.js';
let status='disconnected',change,reset,detach;
window.hostTest={signals:[],set(value){status=value;change();reset()},async remove(){await detach();return !change}};
window.addEventListener('message',e=>{
 if(e.origin===location.origin&&e.data?.type?.startsWith('oot:'))
  window.hostTest.signals.push({type:e.data.type,id:e.data.id,ok:e.data.ok});
});
apply({
    get(name){if(name!=='connection')throw Error(name);
        return {state:{getSnapshot:()=>status,subscribe(fn){change=fn;return()=>{change=null}}}}},
    on(name,fn){if(name!=='connection/reset')throw Error(name);reset=fn},
    effect(factory){detach=factory()}
});
</script></html>`;
let serve,dispose;
await apply({profileContext:{dir:profile},
    effect(factory){dispose=factory()},
    on(event,handler){assert.equal(event,'connection/request');serve=handler}});
assert.ok(serve&&dispose);
const traffic=[],errors=[];
const server=createServer(async(req,res)=>{
    try{
        if(req.url==='/fixture'||req.url==='/client.js'){
            const isPage=req.url==='/fixture';
            res.writeHead(200,{'Content-Type':isPage?'text/html':'text/javascript'});
            res.end(isPage?html:readFileSync(join(bundle,'client.js')));return;
        }
        if(req.url==='/out-of-tokens/api/saves'){
            const row={method:req.method};traffic.push(row);
            res.once('finish',()=>{row.status=res.statusCode});
        }
        await serve(req,res,()=>{res.writeHead(404);res.end()});
    }catch(e){errors.push(String(e));res.destroy()}
});
server.listen(0,'127.0.0.1');
await once(server,'listening');
const url='http://127.0.0.1:'+server.address().port;
const api=url+'/out-of-tokens/api/saves';
const journal=[];
const rows=async()=>{
    const reply=await fetch(api);
    assert.equal(reply.status,200);
    const {records}=await reply.json();
    assert.equal(records.length,9);
    return records.find(x=>x?.id==='auto');
};
async function check(expected,stage){
    const row=await rows();
    const loaded=restore(base,row.text),save=JSON.parse(row.text);
    assert.deepEqual(save.commands,Array.from({length:expected},()=>({type:'advance'})));
    assert.equal(save.stateHash,hash(loaded.state));
    assert.equal(save.contentVersion,builds.hosted.content);
    assert.equal(save.contentHash,builds.hosted.contentHash);
    assert.equal(save.rulesHash,builds.hosted.rulesHash);
    journal.push({stage,revision:row.revision,commands:save.commands.length,state:save.stateHash});
    return row;
}
const writes=()=>traffic.filter(x=>x.method==='POST').length;
let win;
try{
    win=await browserWindow('chrome');
    const {page}=win;
    page.setDefaultTimeout(20000);
    page.on('pageerror',e=>errors.push(e.message));
    let lose=false,dropped=0,delay=false,miss=false;
    const attempted=[];
    await page.route(api,async route=>{
        if(route.request().method()!=='POST')return route.continue();
        const {text,expectedRevision}=route.request().postDataJSON();
        attempted.push({expectedRevision,commands:JSON.parse(text).commands.length,sha:sha(text)});
        if(miss){miss=false;return route.abort('failed')}
        if(delay){
            delay=false;
            const reply=await route.fetch();
            assert.equal(reply.status(),200);
            await select('.studio-app').evaluate(el=>el.setAttribute('data-write-held',''));
            await select('[data-checkpoint-seen]').waitFor();
            await route.fulfill({response:reply});
            return;
        }
        if(!lose)return route.continue();
        lose=false;
        const r=await route.fetch();
        assert.equal(r.status(),200);
        dropped++;
        await route.abort('failed');
    });
    const connect=value=>page.evaluate(value=>window.hostTest.set(value),value);
    const launch=page.locator('[data-oot-launcher]'),panel=page.locator('[data-oot-panel]');
    const close=panel.locator('button').first(),status=panel.locator('[role=status]');
    const frame=page.frameLocator('[data-oot-panel] iframe');
    const select=sel=>frame.locator(sel).first(),move=select('.advance-period:enabled');
    const pill='.ui2-hud-save-pill',saved=select(pill+'[data-save-kind=saved]');
    const mounted=async()=>{
        await page.goto(url+'/fixture');
        await launch.waitFor();
        assert.equal(await page.locator('[data-conversation-header-corner] [data-oot-launcher]').count(),1);
        await launch.click();assert.ok(!await panel.isVisible());
        await connect('connected');await launch.click();await panel.waitFor();
        await move.waitFor();await page.waitForFunction(()=>window.hostTest.signals.some(x=>x.type==='oot:ready'));
    };
    const detach=async(acknowledged=true)=>{
        assert.ok(await page.evaluate(()=>window.hostTest.remove()));
        assert.equal(await launch.count(),0);
        assert.equal(await panel.count(),0);
        assert.ok(await page.locator('#other').isVisible());
        const signals=await page.evaluate(()=>window.hostTest.signals);
        assert.equal(signals.at(-1)?.ok,acknowledged);
        return signals;
    };
    assert.equal(await rows(),undefined);
    await mounted();
    await move.click();await saved.waitFor();
    const first=await check(1,'advanced');
    assert.equal(first.revision,1);
    await connect('disconnected');assert.match(await status.innerText(),/Disconnected/);
    await connect('connected');
    lose=true;
    await move.click();
    await select(pill+'[data-save-kind=paused],'+pill+'[data-save-kind=error]').waitFor();
    assert.equal(dropped,1);
    const lost=await check(2,'committed-response-lost');
    assert.equal(lost.revision,2);
    await close.click();
    await status.filter({hasText:'Save unconfirmed'}).waitFor();
    assert.ok(await panel.isVisible());
    assert.equal(writes(),2);
    await select(pill).click();
    await frame.getByRole('button',{name:/只读核对自动档|Reconcile autosave/}).click();
    await saved.waitFor();
    assert.deepEqual(await check(2,'reconciled'),lost);
    assert.equal(writes(),2);
    await page.keyboard.press('Escape');
    await close.click();await panel.waitFor({state:'hidden'});
    const firstSignals=await detach();
    const backups=()=>parse(join(profile,'out-of-tokens','v1','slots.json')).slots;
    const history=backups();
    for(let i=1;i<=5;i++){
        await mounted();await saved.waitFor();
        await close.click();await panel.waitFor({state:'hidden'});
        await detach();
        assert.deepEqual(await check(2,'cold-close-'+i),lost);
        assert.equal(writes(),2);
        assert.deepEqual(backups(),history);
    }
    await mounted();await saved.waitFor();
    assert.deepEqual(await check(2,'remounted'),lost);
    // Hold the POST response until the still-saving iframe actually receives
    // the close request. No timing or network speed assumptions.
    await select('.studio-app').evaluate(el=>{
        window.addEventListener('message',e=>{
            if(e.source===parent&&e.data?.type==='oot:checkpoint')el.setAttribute('data-checkpoint-seen','');
        });
    });
    delay=true;
    await move.click();await select('[data-write-held]').waitFor();
    await check(3,'committed-before-close');
    await close.click();await panel.waitFor({state:'hidden'});
    const secondSignals=await detach();
    const last=await check(3,'unloaded');
    assert.equal(last.revision,3);assert.equal(writes(),3);
    assert.deepEqual(errors,[]);
    assert.ok(traffic.every(x=>x.status===200));
    assert.deepEqual(readdirSync(profile),['out-of-tokens']);
    const envelope=parse(join(profile,'out-of-tokens','v1','slots.json'));
    assert.deepEqual(envelope.slots.auto,last);
    // A preview that ends in cancellation cannot acknowledge a lost POST.
    // Lose one request before it reaches the service, another response after
    // the newer snapshot reaches the service. Retain both commands.
    // First cross a real day boundary. Its prefix must be confirmed before
    // the newer command. Then exercise coalescing inside one day.
    const retrySignals=[];
    let newest=last;
    for(const count of [3,5]){
        const before=attempted.length,prior=writes(),initial=newest;
        const boundary=count===3;
        await mounted();await saved.waitFor();
        miss=true;
        await move.click();await select(pill+'[data-save-kind=error]').waitFor();
        await move.click();
        await select(pill).click();
        const saves=select('.saves-dialog');
        await select('[data-slot=auto] .save-actions button').click();
        const prompt=select('.ui2-switch-confirm-dialog');
        await prompt.waitFor();
        await select('.ui2-switch-confirm-actions button:last-child').click();
        await prompt.waitFor({state:'hidden'});
        const retry=saves.getByRole('button',{name:/重试保存|Retry save/}).first();
        await retry.click();
        await saves.locator('.ui2-save-banner').filter({hasText:/只读核对自动档|Reconcile autosave/}).waitFor();
        assert.equal(attempted.length,before+1);
        assert.deepEqual(await check(count,'preview-cancelled'),initial);
        await frame.getByRole('button',{name:/只读核对自动档|Reconcile autosave/}).click();
        await select(pill+'[data-save-kind=dirty]').waitFor();
        assert.equal(writes(),prior);
        await page.keyboard.press('Escape');
        lose=true;
        await close.click();
        await status.filter({hasText:'Save unconfirmed'}).waitFor();
        const sent=boundary?count+1:count+2;
        const lostAgain=await check(sent,'second-response-lost');
        assert.equal(lostAgain.revision,initial.revision+1);
        assert.deepEqual(attempted.slice(-2).map(x=>x.commands),[count+1,sent]);
        assert.equal(sha(lostAgain.text),attempted.at(-1).sha);
        await select(pill).click();
        await frame.getByRole('button',{name:/只读核对自动档|Reconcile autosave/}).click();
        if(boundary)await select(pill+'[data-save-kind=dirty]').waitFor();
        else await saved.waitFor();
        assert.equal(writes(),prior+1);
        await page.keyboard.press('Escape');
        await close.click();await panel.waitFor({state:'hidden'});
        retrySignals.push(await detach());
        newest=await check(count+2,'second-reconciled');
        assert.equal(newest.revision,lostAgain.revision+Number(boundary));
        if(boundary)assert.equal(backups()['backup-1'].text,lostAgain.text);
        else assert.deepEqual(newest,lostAgain);
        assert.equal(writes(),prior+1+Number(boundary));
    }
    assert.equal(dropped,3);
    // Another owner now wins the CAS race. Inspecting the slots must not
    // silently move this panel to the other owner's revision.
    await mounted();await saved.waitFor();
    const remote=await fetch(api,{method:'POST',headers:{'content-type':'application/json'},
        body:JSON.stringify({id:'auto',text:first.text,expectedRevision:newest.revision})});
    assert.equal(remote.status,200);
    const committed=await check(1,'different-writer');
    assert.equal(committed.revision,newest.revision+1);
    await move.click();
    await select(pill+'[data-save-kind=paused]').waitFor();
    await select(pill).click();
    await frame.getByRole('button',{name:/只读核对自动档|Reconcile autosave/}).click();
    await select('.saves-dialog').getByText(/存档已被更新|Save changed elsewhere/).first().waitFor();
    await page.keyboard.press('Escape');
    await close.click();
    await status.filter({hasText:'Save unconfirmed'}).waitFor();
    const conflictSignals=await detach(false);
    assert.deepEqual(await check(1,'conflict-preserved'),committed);
    assert.deepEqual(traffic.filter(x=>x.method==='POST').map(x=>x.status),[200,200,200,200,200,200,200,409]);
    assert.deepEqual(errors,[]);
    dump('result',{browser:win.version,traffic,journal,dropped,attempted,firstSignals,secondSignals,retrySignals,conflictSignals,errors});
    console.log(journal,'fixture disconnect, uncertain save, read-only reconcile, conflict and unmount PASS');
}catch(e){
    dump('failure',{traffic,journal,errors,problem:String(e),signals:await win?.page.evaluate(()=>window.hostTest?.signals).catch(()=>[])});
    await win?.page.screenshot({path:join(out,'failure.png')}).catch(()=>{});
    throw e;
}finally{
    try{await win?.close()}finally{
        server.close();server.closeAllConnections();
        await dispose();
    }
}
