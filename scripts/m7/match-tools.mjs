import assert from 'node:assert/strict';
import {stillBounds,fits} from './panel-bounds.mjs';
import {hash,restore} from '../../packages/oot-persistence/dist/index.js';
import {slots,assertLayout,screenshot,c,sha,textButtons} from './lab.mjs';

export async function saveState(page,g,name='auto'){
    const target=hash(g.state);
    for(let i=0;i<100;i++){
        const slot=(await slots(page))[name];
        if(slot&&JSON.parse(slot.text).stateHash===target){
            const restored=restore(c,slot.text);
            assert.equal(hash(restored.state),target);
            return {state:target,revision:slot.revision,raw:sha(slot.text),cursor:g.state.campaign.arena?.rng??null};
        }
        await page.waitForTimeout(80);
    }
    throw Error('Bad '+name+' after '+JSON.stringify(g.log.at(-1)));
}
export async function inspect(page,file){
    await page.evaluate(()=>document.fonts.ready);
    const layout=await assertLayout(page);
    const hud=await page.locator('.arena-shell').evaluate(d=>{
        const body=d.querySelector('.system-body');
        const room=d.querySelector('.arena-room');
        const actions=[...d.querySelectorAll('button:not(:disabled)')];
        const sizes=actions.map(b=>b.getBoundingClientRect()).filter(b=>b.width>0);
        const errors=[...d.querySelectorAll('div,section,button')].filter(e=>e.offsetWidth&&e.scrollWidth>e.clientWidth+2&&getComputedStyle(e).overflowX==='visible').map(x=>x.className||x.tagName);
        return {scroll:Math.max(0,body.scrollHeight-body.clientHeight),overflow:room.scrollWidth-room.clientWidth,errors,
            minActionHeight:Math.min(...sizes.map(x=>x.height)),minActionWidth:Math.min(...sizes.map(x=>x.width))};
    });
    assert.deepEqual(hud.errors,[]);
    assert(hud.overflow<2,JSON.stringify(hud));
    assert(hud.minActionHeight>=43.9&&hud.minActionWidth>=43.9,JSON.stringify(hud));
    if(file)await screenshot(page,file);
    return {layout,hud};
}
export async function ready(page){
    await page.locator('.workshop canvas').first().waitFor();
    await page.locator('.studio-app[data-outfits-ready=true]').waitFor();
}
export async function enroll(page,cmd){
    await ready(page);
    await page.locator('[data-arena-chip]').click();
    await page.locator('.arena-cups [data-cup='+cmd.cup+']').click();
    if(cmd.cup==='tron')await page.locator('[data-format='+(cmd.format??'four')+']').click();
    const selected=await page.locator('[data-rider][aria-pressed=true]').evaluateAll(xs=>xs.map(x=>x.dataset.rider));
    const choose=async id=>page.locator('[data-rider="'+id+'"]').click();
    if(cmd.team.join()!==selected.join()){
        for(const id of selected)await choose(id);
        for(const id of cmd.team)await choose(id);
    }
    await page.locator('[data-tier="'+cmd.tier+'"]').click();
    await page.waitForLoadState('networkidle');
}
export const halfReady=async page=>{
    await page.locator('[data-halftime] [data-move]:enabled').first().waitFor();
    await page.locator('[data-arena-save]:enabled').waitFor();
    await page.waitForLoadState('networkidle');
};
export async function observe(page){
    await page.evaluate(()=>{
        const frames=[];
        const probe=()=>{
            const film=document.querySelector('.arena-film');
            if(!film)return;
            const beat=film.dataset.stage;
            if(frames.at(-1)?.beat===beat)return;
            const field=film.querySelector('.arena-field');
            const layers=[field.querySelector('.arena-back'),field.querySelector('.arena-track')];
            frames.push({beat,at:Math.round(performance.now()),layers:layers.map(el=>getComputedStyle(el).filter),
                cheers:field.querySelectorAll('.arena-cheer span').length,cut:!!field.querySelector('.arena-cut')});
        };
        const observer=new MutationObserver(probe);
        window.finishArenaWatch=()=>{observer.disconnect();return frames;};
        observer.observe(document.querySelector('.arena-room'),{childList:true,subtree:true,attributes:true,attributeFilter:['data-stage']});
    });
}
export async function watch(page,key,mode){
    if(mode==='full'){
        const wait=async n=>page.locator('.arena-film[data-stage="'+n+'"]').waitFor({timeout:20000});
        await wait(0);await page.waitForTimeout(1580);await screenshot(page,key+'-1');
        await wait(1);await page.waitForTimeout(300);await screenshot(page,key+'-2');
        await wait(2);await page.waitForTimeout(3320);await screenshot(page,key+'-3');
        await wait(3);await page.waitForTimeout(200);await screenshot(page,key+'-4');
    }else if(mode==='skip'){
        await page.locator('[data-skip-arena]').click();
    }
    await page.locator('[data-arena-finish]').waitFor();
    const duration=await page.evaluate(()=>performance.now());
    const frames=await page.evaluate(()=>window.finishArenaWatch());
    const start=frames[0].at;
    const ms=Math.round(duration-start);
    for(const frame of frames)frame.at-=start;
    if(mode==='full'){
        assert.deepEqual(frames.map(r=>r.beat),['0','1','2','3']);
        assert(frames.every((r,i)=>Math.abs(r.at-[0,4000,5000,12000][i])<400),JSON.stringify(frames));
        assert(ms>=14600&&ms<16500,String(ms));
        assert(frames[1].cut&&!frames[1].cheers&&frames[1].layers[0]!=='none'&&frames[1].layers[1]==='none');
        assert(frames.every(f=>f.cheers<=2));
    }
    if(mode==='still'){
        assert.equal(await page.locator('.arena-strip figure').count(),3);
        const panels=await stillBounds(page);
        assert.ok(fits(panels),JSON.stringify(panels));
        assert.equal(await page.locator('[data-skip-arena]').count(),0);
    }
    const receipt=await page.locator('.arena-receipt').innerText();
    return {ms,frames,receipt};
}
export async function fail(v,name,e){
    console.log(v.errors.slice(0,5),v.warnings.slice(0,5),(await textButtons(v.page)).slice(-9));
    await screenshot(v.page,name+'-failure');throw e;
}
