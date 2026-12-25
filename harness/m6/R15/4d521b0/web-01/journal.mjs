// Integration test only. Run two actual content variants in a disposable origin.
// The bootstrap seeds isolated IndexedDB before rendering the unmodified app.
import {serve,openWindow} from '../../../../phase2/vf5-local.mjs';
import assert from 'node:assert/strict';
import {readdirSync,readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import {loadCityCandidate,loadFullContent} from '../../../../../packages/oot-content/dist/index.js';
import {convertLegacyNode,save,replay} from '../../../../../packages/oot-persistence/dist/index.js';
const {build}=await import(pathToFileURL(createRequire(resolve('apps/web/package.json')).resolve('vite')));
const dir='apps/web/dist',files=Object.fromEntries(readdirSync(dir,{recursive:true}).map(f=>[f.replaceAll('\\','/'),true]));
const manifest=JSON.parse(readFileSync(dir+'/offline-assets.json'));
const {seed,commands}=JSON.parse(readFileSync('apps/sim-cli/fixtures/commission-natural-build-2.json'));
const base=loadFullContent();
const previous=save(base,seed,commands,replay(base,seed,commands));
const source=JSON.parse(readFileSync('tools/m6-legacy-export/fixtures.json'))['0.16.4'].loss;
const {converted}=await convertLegacyNode(loadCityCandidate(),JSON.stringify(source));
const boot=`
import {content} from './content.js';
import {BrowserSaves,GameSession} from 'oot-platform';
// Standalone Web opens the original storage namespace with the new catalog.
const store=new BrowserSaves('out-of-tokens-'+content.version);
const entry=await store.read('auto');
if(entry?.text!==window.record)await store.write('auto',window.record,entry?.revision??0);
await store.close();
const send=GameSession.prototype.send,read=GameSession.prototype.getCityView;
window.attempts=0;
const experience=GameSession.prototype.getExperienceView;
GameSession.prototype.getExperienceView=function(){window.current=this;return experience.call(this)};
GameSession.prototype.send=function(cmd){
 if(cmd.action==='bid')window.attempts++;
 return send.call(this,cmd);
};
GameSession.prototype.getCityView=function(){
 window.current=this;
 return window.mask?null:read.call(this);
};
window.active=()=>window.current&&!!read.call(window.current);
window.checkAlternate=async english=>{
 const {h,render}=await import('preact');
 const {JournalHub}=await import('./journal-hub.js');
 const root=document.createElement('div'),session=window.current;
 document.body.appendChild(root);
 render(h(JournalHub,{view:session.view,english,locked:false,tab:'bids',cityActive:window.active(),
    setTab:()=>{},send:async cmd=>{if(cmd.action==='bid')window.attempts++;return false},
    finance:session.explainFinance(),experienceView:session.getExperienceView()}),root);
 const result=[root.querySelectorAll('[role=tab]').length,root.querySelectorAll('.ui2-bids-pane').length,
    root.querySelector('[aria-selected=true]')?.textContent];
 render(null,root);root.remove();return result;
};
`;
const {output}=await build({configFile:false,root:resolve('apps/web'),base:'./',publicDir:false,logLevel:'error',
    define:{__OOT_LEGACY__:JSON.stringify(manifest.legacy)},
    esbuild:{jsx:'automatic',jsxImportSource:'preact'},
    build:{write:false,target:'es2022'},plugins:[{name:'test-session',enforce:'pre',
        transform(code,id){if(id.endsWith('/src/main.tsx'))return boot+code;
            // Only the reference arm opts out of the new Web default. Same isolation as the embedded catalog.
            if(id.endsWith('/src/use-game.ts'))return code.replace('activeContent=hosted||lab?',"activeContent=window.variant==='original'||hosted||lab?")}
    }]});
const material=new Map(output.map(f=>[f.fileName,f.type==='asset'?Buffer.from(f.source):Buffer.from(f.code)]));
const host=await serve({web:{dir,files}});
let win;
try{
 win=await openWindow(true);
 const ctx=await win.browser.newContext({serviceWorkers:'block',viewport:{width:1280,height:720}});
 const errors=[];
 for(const variant of ['original','stale','candidate'])for(const en of [false,true]){
    const page=await ctx.newPage(),url=host.url('web',variant+en);
    page.setDefaultTimeout(6000);
    page.on('console',msg=>{if(msg.type()==='error')console.log(msg.text().slice(0,120))});
    page.on('requestfailed',r=>{if(!page.isClosed())console.log('request failed',r.url().slice(-64))});
    page.on('pageerror',e=>{errors.push(e.message);console.log(e.message.slice(0,180))});
    await page.route(url+'**',async route=>{
        const path=route.request().url().slice(url.length).split('?')[0]||'index.html';
        if(!material.has(path))return route.continue();
        await route.fulfill({body:material.get(path),contentType:path.endsWith('.html')?'text/html':
            path.endsWith('.css')?'text/css':'text/javascript'});
    });
    await page.addInitScript(({en,variant,record})=>{
        localStorage.setItem('oot-display-locale',en?'1':'0');
        localStorage.setItem('oot-display-motion','1');
        Object.assign(window,{variant,mask:variant==='stale',record});
    },{variant,en,record:variant==='original'?previous:converted});
    const open=async()=>{
        await page.locator('.studio-app').waitFor();
        await page.waitForFunction(()=>window.current?.view.campaign.chapter===2);
        assert.equal(await page.evaluate(()=>window.active()),variant!=='original');
        await page.keyboard.press('4');
        await page.getByRole('tab',{name:en?'Chronicle':'事务所履历',exact:true}).waitFor();
        await page.locator('.ui2-hub-content').waitFor({state:'attached'});
    };
    const bid=page.getByRole('tab',{name:en?'Rival bids':'对手竞标',exact:true});
    await page.goto(url);
    await open();
    if(variant!=='candidate'){
        await page.locator('.ui2-hub-content').waitFor({state:'attached'}).catch(async e=>{console.log((await page.locator('body').innerText()).slice(-250));throw e});
        await bid.click();
        await page.locator('.ui2-bids-pane').waitFor({state:'attached'});
        assert.match(await page.locator('.ui2-bids-pane').innerText(),/¥60/);
    }
    if(variant==='stale'){
        await page.evaluate(()=>{
            window.mask=false;
            // A stale event handler must recheck the live session even before the next render.
            const button=document.querySelector('.ui2-bid-row button:not(:disabled)');
            if(!button)throw Error('missing actionable legacy button');
            button.click();
        });
        await page.keyboard.press('Escape');
        await page.locator('.studio-app[data-panel="closed"]').waitFor();
        await open();
    }
    if(variant!=='original'){
        assert.equal(await bid.count(),0);
        assert.equal(await page.locator('.ui2-bids-pane').count(),0);
        assert.doesNotMatch(await page.locator('.ui2-hub-content').innerText(),/Rival bids|投标费|Fee ¥60|对手竞标/);
        assert.equal(await page.evaluate(()=>window.attempts),0);
        if(variant==='candidate'){
            await page.reload();await open();
            assert.equal(await bid.count(),0);assert.equal(await page.evaluate(()=>window.attempts),0);
        }
    }
    const alt=await page.evaluate(en=>window.checkAlternate(en),en);
    assert.deepEqual(alt,variant==='original'?[4,1,en?'Rival bids':'对手竞标']:[3,0,en?'Chronicle':'事务所履历']);
    assert.equal(await page.evaluate(()=>window.attempts),0);
    console.log(variant,en?'en':'zh','key 4',await bid.count(),'bid dispatched',await page.evaluate(()=>window.attempts));
    await page.close();
 }
 assert.deepEqual(errors,[]);
 console.log('PASS',win.env.browser);
}finally{await win?.close();await host.close()}
