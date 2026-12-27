import assert from 'node:assert/strict';
import {browserLab,tab,game,row,out,c,json,store,screenshot,slots,assertLayout,textButtons,manifest} from './lab.mjs';
import {restore,hash} from '../../packages/oot-persistence/dist/index.js';
const raw=json('harness/m7/0190/origins/commands.json'),g=game(raw.seed,raw.entry.map(i=>raw.dictionary[i]));
const act=(action,id)=>g.send({type:'campaign',action,id});
act('endless','continue');
for(const t of c.campaign.recruits)if(!g.state.actors.some(a=>a.id===t.character))act('recruit',t.character);
act('visit','workshop');
const extra=['gpt_luna','gpt_terra','claude_fable','claude_haiku','gemini_helium','gemini_hydrogen','qwen_coder','kimi_k2','glm_air','mistral_large'];
const academy=['grok','qwen','glm','claude','gemini'];
const result={seed:raw.seed,key:manifest.key,slot:g.state.absoluteSlot,actors:g.state.actors.map(a=>a.id),cash:g.state.cash,academy:{},portraits:{}};
assert.equal(result.actors.length,26);
const read=async page=>restore(c,(await slots(page)).auto.text).state;
async function sync(page){
    const expected=hash(g.state);
    for(let n=0;n<70;n++){
        if(hash(await read(page))===expected)return expected;
        await page.waitForTimeout(70);
    }
    assert.equal(hash(await read(page)),expected);
}
await browserLab(async lab=>{
    const v=await tab(lab,{width:390,height:844,english:true,dark:true,rows:[row('auto',g.snapshot())]});
    const {page,errors,warnings,ctx}=v;
    const css=selector=>page.locator(selector).first();
    async function wait(){
        await css('.advance-period:enabled').waitFor();
        await css('.studio-app[data-outfits-ready=true]').waitFor();
        await page.waitForFunction(()=>!!navigator.serviceWorker.controller);
    }
    async function capture(name){
        result[name+'Layout']=await assertLayout(page);await screenshot(page,'390-'+name);
    }
    async function inspect(id,look=id+'_base'){
        await page.locator('.ui2-profile-shell[data-character="'+id+'"]').waitFor();
        await page.locator('.ui2-stage-art[data-appearance="'+look+'"] img').first().waitFor();
        const data=await page.evaluate(async()=>{
            const nodes=['.ui2-rail-avatar[aria-selected=true] img','.ui2-stage-art','.m7-pawn','.m7-cut'].map(q=>document.querySelector(q));
            const imgs=nodes.flatMap(n=>n.tagName==='IMG'?[n]:[...n.querySelectorAll('img')]);
            await Promise.all(imgs.map(async i=>{i.loading='eager';await i.decode();}));
            return {looks:nodes.map(n=>n.dataset.appearance),sources:imgs.map(i=>[i.getAttribute('src'),i.naturalWidth,i.naturalHeight])};
        });
        assert.deepEqual(data.looks,Array(4).fill(look));
        assert(data.sources.every(([,w,h])=>w&&h));
        await assertLayout(page);
        return data.sources;
    }
    const profile=async(id,look=id+'_base')=>{
        if(!await page.locator('.ui2-profile-shell').count()){
            await page.keyboard.press('1');
            assert.equal(await page.locator('.poster-card[data-character]').count(),26);
            await page.locator('.poster-card[data-character="'+id+'"]').click();
        }else await page.locator('.ui2-rail-avatar').filter({has:page.locator('img[data-appearance="'+look+'"]')}).click();
        return inspect(id,look);
    };
    const close=async()=>{await css('.stage-hub-close').click();await page.locator('.ui2-profile-shell').waitFor({state:'hidden'});};
    try{
        await wait();
        await css('.ui2-hud-save-pill').click();
        await css('[data-full-offline]').click();
        await page.getByText(/All files available offline/).first().waitFor({timeout:60000});
        result.stored=await page.evaluate(async key=>(await(await caches.open(key)).keys()).length,manifest.key);
        await ctx.setOffline(true);lab.host.setOnline(false);
        await page.reload();await v.ready();await wait();
        for(const id of extra){
            result.portraits[id]=await profile(id);
            if(id==='gpt_terra')await capture('terra');
        }
        for(const id of academy){
            result.academy[id]={before:await profile(id)};
            await css('[data-outfit]').click();
            g.send({type:'staff',action:'academy',character:id,enabled:true});
            result.academy[id].hash=await sync(page);
            result.academy[id].after=await inspect(id,id+'_academy');
            if(id==='glm')await capture('academy');
        }
        await close();
        await page.reload();await v.ready();await wait();result.reloaded=await sync(page);
        for(const id of academy)assert.deepEqual(await profile(id,id+'_academy'),result.academy[id].after);
        await close();
        await page.keyboard.press('4');
        const image=css('.career-reunion img');await image.scrollIntoViewIfNeeded();
        result.cg=await image.evaluate(async img=>{await img.decode();return [img.naturalWidth,img.naturalHeight,img.getAttribute('src')];});
        assert.match(result.cg[2],/endless-26-reunion/);
        assert(result.cg[0]>600&&result.cg[1]>300);
        await capture('reunion');
        assert.deepEqual(errors,[]);assert.deepEqual(warnings,[]);
        store(out+'/reunion.json',{...result,errors,warnings});
        console.log(result.actors.length,result.cg,result.reloaded);
    }catch(err){
        console.log(errors.slice(-4),warnings.slice(-4),(await textButtons(page)).slice(-8));
        await screenshot(page,'reunion-failure');throw err;
    }finally{lab.host.setOnline(true);await v.close();}
});
