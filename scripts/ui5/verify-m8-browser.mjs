// Exercise the shipped renderers and the real browser cache. The only game input
// is a public command prefix followed by clicks in a disposable browser profile.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {join} from 'node:path';
import {browserLab,tab,game,row,manifest,out,slots,store,screenshot,assertLayout,waitForAutosave} from '../m7/lab.mjs';
import {engineVersion,officeCommand} from '../../packages/oot-core/dist/index.js';
import {hash} from '../../packages/oot-persistence/dist/index.js';
import {verifyPackage} from '../m7/verify-package.mjs';

const channel=process.env.M7_CHANNEL??'chrome';
assert.ok(['chrome','msedge'].includes(channel));
const folder=process.argv[2],verified=folder?verifyPackage(folder):null;
const sources=new Map(JSON.parse(gunzipSync(readFileSync('harness/m7/0210/native-sources.json.gz'))));
const {seed,commands}=JSON.parse(sources.get('0.19.1/champions-26'));
const g=game(seed,commands.slice(0,1000));
g.send({type:'campaign',action:'visit',id:'workshop'});
for(const id of ['grok','gemini_neon','claude_opus'])g.send({type:'campaign',action:'recruit',id});
const {office}=g.state.campaign;
g.send(officeCommand([...office.items,{id:'new:0',kind:'sofa',slot:'lounge-2'}],office.revision));
assert.equal(g.state.campaign.chapter,4);
const initial=g.snapshot();
const scholars=['bluewhale','claude','gemini','glm','grok','kimi','minimax','qwen','seedance'];
const rigs={bluewhale:'bluewhale',gpt:'gpt_astra_star',gemini_neon:'gemini_neon',claude_opus:'claude_opus'};
const tracks=['jade_canal','midnight_rhodes','agi_pulse','daylight_lofi'];
const furnishings=['whiteboard','gpu-rack','sofa','coffee'];
const report={channel,engineVersion,key:manifest.key,zipSHA256:verified?.zipSHA256??null,
    chapter:4,seed,startCommands:g.log.length,startHash:hash(g.state),mesh:[],audio:[],academy:[],furniture:[],
    csp:[],httpFailures:[],errors:[]};

// Read the actual drawing buffer in the same frame as the game's render loop.
// A canvas that is transparent, static, hidden, or using a fallback does not count.
async function sampleMesh(canvas){
    const frame=await canvas.evaluate(async el=>{
        const gl=el.getContext('webgl');
        if(!gl||gl.isContextLost())throw Error('No live WebGL context');
        const {width,height}=el,rgba=new Uint8Array(width*height*4);
        const bounds=el.getBoundingClientRect(),samples=[];
        for(let n=0;n<60&&samples.length<2;n++){
            await new Promise(requestAnimationFrame);
            gl.readPixels(0,0,width,height,gl.RGBA,gl.UNSIGNED_BYTE,rgba);
            let visible=0,signature=0;
            for(let i=0;i<rgba.length;i+=16){
                if(rgba[i+3]<64)continue;
                visible++;
                signature=Math.imul(signature^rgba[i]^i,16777619)>>>0;
            }
            if(visible>1000&&signature!==samples[0]?.signature)samples.push({visible,signature});
        }
        return {key:el.dataset.rigKey,driver:el.closest('[data-stage-driver]').dataset.stageDriver,
            width,height,display:[bounds.width,bounds.height],context:gl.getParameter(gl.VERSION),samples};
    });
    assert.equal(frame.driver,'spine-webgl');
    assert.equal(frame.samples.length,2,JSON.stringify(frame));
    assert.ok(frame.display.every(x=>x>0));
    return frame;
}

await browserLab(async lab=>{
    const {host,version}=lab;
    // Reproduce a real first visit where the catalog can finish loading before
    // the worker has installed. Only the timing of the local sw.js response varies.
    const allowWorker=process.env.M8_SLOW_SW==='1'?host.delayWorker():null;
    if(verified)assert.equal(host.use(join(folder,verified.name,'web')).key,manifest.key);
    report.browser=version;
    const v=await tab(lab,{rows:[row('auto',initial)],go:false,still:false,sw:true});
    const {page:p,ctx}=v;
    p.setDefaultTimeout(20000);
    await p.exposeFunction('recordCsp',directive=>report.csp.push(directive));
    await p.addInitScript(()=>{
        document.addEventListener('securitypolicyviolation',e=>window.recordCsp(e.violatedDirective));
        // Observe successful Web Audio starts, leaving the native operation intact.
        window.loopStarts=[];
        const start=AudioBufferSourceNode.prototype.start;
        AudioBufferSourceNode.prototype.start=function(...args){
            const result=start.apply(this,args);
            if(this.loop&&this.buffer)window.loopStarts.push({seconds:this.buffer.duration,
                channels:this.buffer.numberOfChannels,rate:this.buffer.sampleRate,state:this.context.state});
            return result;
        };
    });
    const responses=[];
    ctx.on('response',r=>{
        if(!r.url().startsWith(host.url))return;
        const file=new URL(r.url()).pathname.slice(1),status=r.status();
        if(status>=400)report.httpFailures.push({file,status});
        if(file.endsWith('.opus'))responses.push({file,status,mime:r.headers()['content-type']});
    });
    const hero=p.locator('.ui3-profile-stage-hero .ui5-stage-actor');
    const open=async()=>{
        await p.locator('.studio-dock button').first().click();
        await p.locator('.poster-card:visible').first().click();
        await p.locator('.ui2-profile-shell').waitFor();
    };
    const choose=async id=>{
        const appearance=id==='gpt'?'gpt_astra_star':id+'_base';
        const button=p.locator('.ui2-rail-avatar[data-recruited="true"]').filter({has:p.locator('img[data-appearance="'+appearance+'"]')});
        await button.click();
        await p.locator('.ui2-profile-shell[data-character="'+id+'"]').waitFor();
    };
    async function send(button,command){
        await button.click();
        g.send(command);
        const digest=hash(g.state);
        await waitForAutosave(p,digest);
        return digest;
    }
    try{
        await v.start();
        if(allowWorker){
            await p.locator('.workshop canvas[data-desk-layers~="ui5-agi:coffee-back"]').waitFor();
            assert.equal(await p.evaluate(()=>!!navigator.serviceWorker.controller),false);
            report.catalogBeforeWorker=true;
            allowWorker();
        }
        await p.waitForFunction(()=>!!navigator.serviceWorker.controller);
        for(const kind of furnishings){
            const layer='ui5-agi:'+kind+'-back';
            await p.locator('.workshop canvas[data-desk-layers~="'+layer+'"]').waitFor();
            const file='art/ui5/furniture-eras/agi/'+kind+'-back.webp';
            assert.ok(host.requests.some(x=>x.file===file&&x.status===200),file);
            report.furniture.push(layer);
        }
        console.log('Mounted',report.furniture);
        await screenshot(p,'m8-workshop');
        await p.locator('[data-open-jukebox]').click();
        for(const track of tracks){
            const before=await p.evaluate(()=>window.loopStarts.length);
            const stateHash=await send(p.locator('[data-vinyl-track="'+track+'"]'),
                {type:'office',action:'decorTheme',era:'auto',vinylTrack:track});
            await p.locator('.ui5-jukebox-shell[data-playing="true"] .ui5-vinyl-disc.is-spinning').waitFor();
            await p.waitForFunction(n=>window.loopStarts.length>n,before);
            const file='art/ui5/audio/'+track+'.opus';
            const response=responses.find(x=>x.file===file&&x.status===200);
            assert.equal(response?.mime,'audio/ogg; codecs=opus',JSON.stringify(responses));
            const loop=await p.evaluate(()=>window.loopStarts.at(-1));
            assert.ok(loop.seconds>1&&loop.state==='running');
            report.audio.push({track,...response,loop,stateHash});
            console.log('Started',track,loop.seconds);
        }
        await screenshot(p,'m8-vinyl');
        await p.locator('dialog.ui5-jukebox-dialog .dialog-head button').click();
        await open();
        for(const [character,key] of Object.entries(rigs)){
            await choose(character);
            const standard=p.locator('.ui2-stage-controls button').filter({hasText:'标准形态'});
            if(await standard.isVisible())await standard.click();
            const canvas=hero.locator('canvas.ui5-stage-mesh-canvas[data-rig-key="'+key+'"]');
            await canvas.waitFor();
            const sample=await sampleMesh(canvas);
            assert.equal(sample.key,key);
            await p.waitForFunction(el=>getComputedStyle(el).opacity==='0',await hero.locator(':scope > img').elementHandle());
            const rigFiles=new Set(host.requests.filter(x=>x.status===200&&x.file.startsWith('art/ui5/mesh-rigs/'+key+'/')).map(x=>x.file));
            assert.equal(rigFiles.size,9);
            report.mesh.push({...sample,files:rigFiles.size});
            console.log('Rendered',key,sample.samples);
            await screenshot(p,'m8-mesh-'+key);
        }
        const quick=p.locator('[data-outfit]'),drawer=p.locator('[data-wardrobe-toggle]');
        const academy=p.locator('[data-wardrobe-outfit="academy"]'),base=p.locator('[data-wardrobe-outfit="base"]');
        await choose('seedance');
        const cold='./art/ui5/outfits/academy/seedance/portrait.webp';
        assert.equal(await p.evaluate(async url=>!!await caches.match(url),cold),false);
        const saved=(await slots(p)).auto.text;
        await ctx.setOffline(true);
        await p.waitForFunction(()=>!navigator.onLine);
        await quick.click();
        await p.locator('.m7-looks [role="status"]').filter({hasText:'已保留当前外观'}).waitFor();
        assert.equal((await slots(p)).auto.text,saved);
        assert.equal(await hero.getAttribute('data-stage-outfit'),'base');
        report.coldOfflineUnchanged=true;
        await ctx.setOffline(false);
        await p.waitForFunction(()=>navigator.onLine);
        for(const character of scholars){
            await choose(character);
            const added=['bluewhale','kimi','minimax','seedance'].includes(character);
            const prefix=added?'./art/ui5/outfits/academy/'+character+'/':'./art/portraits/academy/'+character+'-';
            const portrait=prefix+(added?'portrait.webp':'base.webp'),avatar=prefix+'avatar.webp';
            const rig='art/ui5/chibi/characters/'+character+'_academy/';
            const change=(button,outfit)=>send(button,{type:'staff',action:'outfit',character,outfit});
            const check=async()=>{
                await hero.locator(':scope > img[src="'+portrait+'"]').waitFor();
                assert.equal(await hero.getAttribute('data-stage-outfit'),'academy');
                for(const src of [avatar,portrait]){
                    const img=p.locator('.m7-looks img[src="'+src+'"]').first();
                    await img.evaluate(el=>el.decode());
                }
                assert.equal(await p.locator('.ui2-rail-avatar[aria-selected=true] img').getAttribute('src'),avatar);
                const cached=await p.evaluate(async dir=>Promise.all(['rig.json','stand_3q.webp','walk_3q.webp','work_front.webp','rest_3q.webp','back_3q.webp']
                    .map(async f=>!!await caches.match('./'+dir+f))),rig);
                assert.ok(cached.every(Boolean),character+' '+cached);
            };
            const quickHash=await change(quick,'academy');
            await check();
            if(character==='kimi'){
                await hero.scrollIntoViewIfNeeded();
                await screenshot(p,'m8-academy-portrait');
            }
            await change(quick,'base');
            await drawer.click();
            const drawerHash=await change(academy,'academy');
            await check();
            assert.equal(await academy.getAttribute('aria-pressed'),'true');
            if(character==='kimi')await screenshot(p,'m8-academy');
            await change(base,'base');
            await drawer.click();
            await hero.locator(':scope > img[src*="/portraits/"]:not([src*="/academy/"])').waitFor();
            report.academy.push({character,quickHash,drawerHash,avatar,portrait,rig});
            console.log('Quick & drawer',character);
        }
        await choose('seedance');
        await ctx.setOffline(true);
        await p.waitForFunction(()=>!navigator.onLine);
        await send(quick,{type:'staff',action:'outfit',character:'seedance',outfit:'academy'});
        await hero.locator(':scope > img[src="'+cold+'"]').evaluate(el=>el.decode());
        report.warmOffline=true;
        report.offlineInventory=await p.evaluate(async src=>{
            const has=async url=>!!(await caches.match(url))?.ok;
            return {catalog:await has('./art/ui5/catalog.json'),portrait:await has(src),
                rig:await has('./art/ui5/chibi/characters/seedance_academy/rig.json')};
        },cold);
        console.log('Before offline reload',report.offlineInventory);
        assert.deepEqual(report.offlineInventory,{catalog:true,portrait:true,rig:true});
        const snapshot=(await slots(p)).auto.text;
        host.setOnline(false);
        const reload=await p.reload();
        assert.ok(reload.fromServiceWorker()&&reload.ok());
        await v.ready();
        assert.equal(await p.evaluate(()=>window.loopStarts.length),0);
        await open();
        await p.waitForFunction(()=>window.loopStarts.some(loop=>loop.state==='running'));
        report.offlineAudio=await p.evaluate(()=>window.loopStarts.at(-1));
        assert.equal(report.offlineAudio.seconds,report.audio.at(-1).loop.seconds);
        await p.locator('.ui2-rail-avatar').filter({has:p.locator('img[data-appearance="seedance_academy"]')}).click();
        await p.locator('.ui2-profile-shell[data-character="seedance"]').waitFor();
        await hero.locator(':scope > img[src="'+cold+'"]').evaluate(el=>el.decode());
        assert.equal((await slots(p)).auto.text,snapshot);
        report.offlineReload=true;
        host.setOnline(true);
        await ctx.setOffline(false);
        await assertLayout(p);
        assert.equal(JSON.parse((await slots(p)).auto.text).commands.length,g.log.length);
        report.endHash=hash(g.state);
    }catch(error){
        console.log('Stage',await hero.evaluateAll(nodes=>nodes.map(n=>[n.dataset.stageOutfit,n.querySelector('img')?.getAttribute('src')])).catch(()=>[]));
        report.failure=String(error.stack).slice(0,1800);
        await screenshot(p,'m8-fail-'+channel).catch(()=>{});
        throw error;
    }finally{
        allowWorker?.();
        host.setOnline(true);
        await v.close();
        report.errors=v.errors;
        report.warnings=v.warnings;
        report.requests=host.requests.length;
        report.httpFailures.push(...host.requests.filter(x=>x.status!==200));
        store(join(out,'m8-'+channel+(report.failure||report.errors.length||report.csp.length||report.httpFailures.length?'-failed':'')+'.json'),report);
    }
    assert.deepEqual([...report.errors,...report.warnings,...report.httpFailures,...report.csp],[]);
    console.log('M8',channel,version,report.key,report.endHash);
});
