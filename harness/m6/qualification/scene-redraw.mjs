// Headless city session, ordinary production assets. Instrument an in-memory
// response for call counts only. This is neither a timing sample nor an office lab.
import {assert,json,sha,page,entry,fresh,click,key,show,hide,run,storage,restore,content} from '../R15/4d521b0/web-01/surface.mjs';

const before=process.argv[2]==='before';
assert.ok(process.argv.length===2||(process.argv.length===3&&before));
const dir='apps/web/dist/';
const fixture=json('harness/m6/scenarios/metro/start.json');
const {key:cache,coreAssets}=json(dir+'offline-assets.json');
const counts=()=>page.evaluate(()=>({...window.calls}));
const frames=n=>page.evaluate(n=>new Promise(ok=>{
    function tick(){if(--n===0)ok();else requestAnimationFrame(tick)}
    requestAnimationFrame(tick);
}),n);
const diff=(last,first)=>Object.fromEntries(Object.keys(last).map(k=>[k,last[k]-first[k]]));
const measure=async()=>{const b=await counts();await frames(24);return diff(await counts(),b)};
await run(async()=>{
    const target=coreAssets.find(x=>/^assets\/index-[^/]+\.js$/.test(x));
    assert.ok(target);
    const url=await fresh('redraw',[entry('auto',fixture)],{english:true});
    const source=await (await page.request.get(url+target)).text();
    const game='get view(){return ',city='getCityView(){return ';
    for(const k of [game,city])assert.equal(source.split(k).length,2,k);
    const instrumented=source.replace(game,'get view(){window.calls.game++;return ')
        .replace(city,'getCityView(){window.calls.city++;return ');
    await page.route(url+target,r=>r.fulfill({contentType:'text/javascript',body:instrumented}));
    await page.addInitScript(()=>{
        window.calls={game:0,city:0,clear:0};
        for(const gl of [window.WebGLRenderingContext,window.WebGL2RenderingContext]){
            if(!gl)continue;
            const clear=gl.prototype.clear;
            gl.prototype.clear=function(mask){
                if(this.canvas?.parentElement?.classList.contains('workshop')&&(mask&this.COLOR_BUFFER_BIT))
                    window.calls.clear++;
                return clear.call(this,mask);
            };
        }
    });
    // Hold one optional sprite until the office is paused.
    let pending;
    const leaf=url+'art/furniture/decor-monstera_pot.webp';
    await page.route(leaf,r=>{pending=r},{times:1});
    await page.reload({waitUntil:'domcontentloaded'});
    await show('.advance-period:enabled');
    await page.waitForFunction(()=>window.calls.clear>=24);
    await frames(64);
    assert.ok(pending,'delayed sprite requested');
    const active=await measure();
    const trigger='.studio-dock button',close='.stage-hub[open] .stage-hub-close';
    const first=await counts();
    assert.ok(first.game>0&&first.city>0);
    await click(trigger);
    await show(close);
    await frames(10);
    const paused=await counts();
    await pending.continue();
    await page.waitForLoadState('networkidle');
    await page.waitForFunction(n=>window.calls.clear>n,paused.clear);
    const late=diff(await counts(),paused);
    console.log({late});
    const overlay=await measure();
    await click(close);
    await hide(close);
    await frames(8);
    const resumed=await measure();
    assert.ok(await page.locator(trigger).first().evaluate(el=>el===document.activeElement));
    const toggle=diff(await counts(),first);
    console.log({cache,entry:sha(source),first,active,overlay,resumed,toggle});
    assert.ok(active.clear>0&&resumed.clear>0);
    if(!before){
        assert.ok(late.clear>0);
        assert.equal(overlay.clear,0,'unchanged overlay background');
        assert.deepEqual([toggle.game,toggle.city],[0,0],'opening and closing the roster should reuse the existing projections');
    }
    assert.equal(JSON.parse((await storage()).auto.text).stateHash,fixture.stateHash);
    await click(trigger);
    await show(close);
    await frames(10);
    const original=await counts();
    await page.setViewportSize({width:1160,height:756});
    await frames(12);
    const resize=diff(await counts(),original);
    assert.ok(resize.clear>0);
    const settled=await measure();
    if(!before)assert.equal(settled.clear,0);
    const start=await counts();
    await click('.stage-hub[open] .stage-hub-advance:enabled');
    await page.waitForFunction(last=>window.calls.game>last.game&&window.calls.clear>last.clear,start);
    await show('.ui2-hud-save-pill[data-save-kind=saved]');
    await frames(10);
    const advance=diff(await counts(),start);
    const stored=(await storage()).auto;
    const doc=JSON.parse(stored.text);
    assert.equal(doc.commands.length,fixture.commands.length+1);
    assert.equal(doc.commands.at(-1).type,'advance');
    assert.notEqual(doc.stateHash,fixture.stateHash);
    assert.ok(restore(content,stored.text).state);
    assert.ok(advance.city>0&&advance.clear>0);
    assert.ok(await page.locator(close).isVisible());
    const idle=await measure();
    if(!before)assert.equal(idle.clear,0);
    await key('Escape');
    await hide(close);
    await frames(10);
    const escape=await measure();
    assert.ok(escape.clear>0);
    assert.ok(await page.locator(trigger).first().evaluate(el=>el===document.activeElement));
    console.log({resize,settled,advance,idle,escape,commands:doc.commands.length,hash:doc.stateHash});
});
