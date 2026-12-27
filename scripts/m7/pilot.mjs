import {browserLab,tab,textButtons,chapter,screenshot,slots,row,assertLayout,c,store,out,manifest} from './lab.mjs';
import {restore,hash} from '../../packages/oot-persistence/dist/index.js';
import assert from 'node:assert/strict';
const pilot=['gpt_sol','claude_opus','gemini_neon','bluewhale_flash'];
const deck=()=> {
    const g=chapter(710011,2);
    for(const id of pilot)g.send({type:'campaign',action:'recruit',id});
    const front=['bluewhale','gpt','claude','llama','mistral',...pilot];
    g.send({type:'staff',action:'roster',front,aides:[]});
    g.send({type:'campaign',action:'visit',id:'workshop'});
    return g;
};
const results=[];
const read=async page=>restore(c,(await slots(page)).auto.text).state;
async function sync(page,g){
    for(let n=0;n<45;n++){
        const state=await read(page);
        if(hash(state)===hash(g.state))return hash(state);
        await page.waitForTimeout(80);
    }
    const actual=await read(page);
    console.log(actual.campaign.duty,actual.absoluteSlot);
    assert.equal(hash(actual),hash(g.state));
}
const cached=async page=>page.evaluate(async key=>Array.from(await(await caches.open(key)).keys(),x=>new URL(x.url).pathname.slice(1)),manifest.key);
const warm=async page=>{
    const expected=pilot.flatMap(id=>['art/portraits/avatars/'+id+'.webp','art/portraits/base/'+id+'.webp','art/chibi/characters/'+id+'/rig.json',
        ...['stand_3q','walk_3q','work_front','rest_3q','back_3q'].map(n=>'art/chibi/characters/'+id+'/'+n+'.webp')]);
    expected.push(...['star_knot','claude_lapis','bluewhale_fin'].map(id=>'art/arena/toppers/dango-top-'+id+'.webp'));
    await page.waitForFunction(async({key,expected})=>{
        const files=new Set(Array.from(await(await caches.open(key)).keys(),x=>new URL(x.url).pathname.slice(1)));
        return expected.every(f=>files.has(f));
    },{key:manifest.key,expected});
    return expected.length;
};
const astro='gpt_astra_star',dragon='gpt_astra_dragon';
const profile=async(page,id)=>{
    if(!await page.locator('.ui2-profile-shell').count()){
        await page.keyboard.press('1');
        await page.locator('.poster-card[data-character="'+id+'"]').click();
    }else await page.locator('.ui2-rail-avatar').filter({has:page.locator('img[data-appearance="'+(id==='gpt'?astro:id+'_base')+'"]')}).click();
    await page.locator('.ui2-profile-shell[data-character="'+id+'"]').waitFor();
    await page.locator('.ui2-stage-art img').first().waitFor();
};
const verify=async(page,key)=>{
    const data=await page.evaluate(async()=>{
        const nodes=['.ui2-rail-avatar[aria-selected=true] img','.ui2-stage-art','.m7-pawn','.m7-cut'].map(q=>document.querySelector(q));
        const imgs=[...nodes.flatMap(n=>n.tagName==='IMG'?[n]:[...n.querySelectorAll('img')])];
        await Promise.all(imgs.map(async i=>{i.loading='eager';await i.decode();}));
        return {looks:nodes.map(n=>n.dataset.appearance),icon:nodes[0].getBoundingClientRect().width,
            sources:imgs.map(i=>[i.getAttribute('src'),i.naturalWidth,i.naturalHeight])};
    });
    assert.deepEqual(data.looks,[key,key,key,key]);assert.equal(data.icon,40);
    for(const [path,w,h] of data.sources){
        const dims=path.includes('/toppers/')?[128,128]:path.includes('/avatars/')?[256,256]:[768,1024];
        assert.deepEqual([w,h],dims,path);
    }
    if(key.startsWith('gemini')||key==='llama_base')assert(!data.sources.some(([s])=>s.includes('/toppers/')));
    await assertLayout(page);
    return data;
};
async function run(v,lab,mode,g){
    const {page,errors,ctx}=v;
    const result={mode,key:manifest.key,pre:hash(g.state),errors};results.push(result);
    const snap=async label=>{
        await page.waitForLoadState('networkidle');await screenshot(page,mode+'-'+label);
        result[label+'Layout']=await assertLayout(page);
    };
    const go=(cmd)=>{g.send(cmd);return sync(page,g);};
    const css=s=>page.locator(s).first();
    try{
        await page.waitForFunction(()=>!!navigator.serviceWorker.controller);
        await css('.advance-period:enabled').waitFor();
        await css('.studio-app[data-outfits-ready=true]').waitFor();
        result.prewarmed=await warm(page);
        const hits=await cached(page);
        assert(!hits.some(x=>x.endsWith('/gpt.webp')||x.includes('/gpt/')),'warmed an unused outfit');
        result.neighborLeaks=hits.filter(f=>/\/(?:grok|glm|minimax|seedance|gemini)(?:\/|\.webp)/.test(f));
        assert.deepEqual(result.neighborLeaks,[]);
        result.offlineRoster={};
        if(mode==='390-en'){
            await ctx.setOffline(true);lab.host.setOnline(false);
            await page.reload();await v.ready();await css('.advance-period:enabled').waitFor();
            await css('.studio-app[data-outfits-ready=true]').waitFor();
            await snap('offline-team');
            const final=await cached(page);
            result.cached={pre:hits.length,post:final.length,evicted:hits.filter(x=>!final.includes(x))};
            console.log(result.cached);
            assert.deepEqual(result.cached.evicted,[]);
            for(const id of pilot){
                await profile(page,id);result.offlineRoster[id]=await verify(page,id+'_base');
                if(id==='gemini_neon')await snap('neon');
            }
            await profile(page,'gpt');
            const before=await verify(page,astro);
            await css('[data-outfit]').click();
            await css('.m7-looks [role=status]').waitFor();
            result.retained=await verify(page,astro);assert.deepEqual(result.retained,before);
            assert.equal(result.pre,hash(await read(page)));
            await snap('retained');
            await css('.ui2-subtabs button').first().click();
            await page.locator('.ui2-action-card').filter({has:page.getByText('Chat',{exact:true})}).click();
            const bark=css('.ui2-bark-avatar').first();
            await bark.waitFor();
            result.starChat=await bark.evaluate(async el=>{await el.decode();return new URL(el.src).pathname;});
            assert.match(result.starChat,/gpt_astra_star-happy\.webp$/);
            await go({type:'campaign',action:'chat',id:'gpt'});
            lab.host.setOnline(true);await ctx.setOffline(false);
        }else{
            await snap('workshop');
            await profile(page,'gpt');
            await page.waitForLoadState('networkidle');
            result.star=await verify(page,astro);
            await snap('star');
        }
        await css('[data-outfit]').click();
        await css('.m7-pawn[data-appearance='+dragon+']').waitFor();
        result.after=await go({type:'staff',action:'appearance',enabled:true});
        result.dragon=await verify(page,dragon);
        assert(result.dragon.sources.some(([path])=>path.includes('dragon_horn')));
        await snap('dragon');
        await css('.stage-hub-close').click();
        await page.locator('.ui2-profile-shell').waitFor({state:'hidden'});
        if(mode==='1280-zh'){
            const text=[];
            for(const copy of ['大姐今天长龙角啦！','下季也给你订一对！']){
                await page.getByText(copy,{exact:true}).waitFor({timeout:6000});text.push(copy);
                if(text.length===2)await snap('relay');
            }
            result.relay=text;
            await page.keyboard.press('c');
            await page.getByText('龙角与薄荷星结',{exact:true}).first().click();
            assert.equal(await page.locator('.ui2-chat-row').count(),4);
            assert.equal(await page.locator('.ui2-chat-replies button').count(),0);
            await snap('archive');
            await page.keyboard.press('Escape');
        }
        await page.keyboard.press('3');
        await page.getByText(/周计划 · 工具箱|Weekly plan · Gear/).first().click();
        await css('.m7-tabs button:last-child').click();
        await css('.m7-person').waitFor();
        assert(await css('[data-person=llama]').isDisabled());
        await css('[data-person=bluewhale_flash]').selectOption('aide');
        await css('[data-save-roster]').click();
        const front=g.state.campaign.duty.front;
        const roster={type:'staff',action:'roster',front:g.state.actors.map(a=>a.id).filter(id=>front.includes(id)&&id!=='bluewhale_flash'),aides:['bluewhale_flash']};
        result.afterRoster=await go(roster);
        await css('[data-person=bluewhale_flash]').selectOption('rest');
        assert(await css('.m7-staff [aria-live]').innerText().then(t=>t.includes('10%')));
        await css('.m7-staff .button-row button:last-child').click();
        await css('[data-person=bluewhale_flash]').scrollIntoViewIfNeeded();
        await snap('roster');
        await css('.stage-hub-close').click();
        await page.reload();await v.ready();
        await css('.advance-period:enabled').waitFor();
        result.reloaded=await sync(page,g);
        assert.deepEqual(errors,[]);
        console.log(mode,'pass',result.reloaded);
    }catch(e){
        console.log(mode,errors,await textButtons(page).then(x=>x.slice(-12)));
        await screenshot(page,mode+'-debug');throw e;
    }finally{
        lab.host.setOnline(true);store(out+'/pilot.json',results);
        await v.close();
    }
}
await browserLab(async lab=>{
    for(const mode of process.argv.includes('--phone')?['390-en']:['1280-zh','390-en']){
        const g=deck();
        const v=await tab(lab,{rows:[row('auto',g.snapshot())],...(mode==='390-en'?{width:390,height:844,dark:true,english:true}:{still:false})});
        await run(v,lab,mode,g);
    }
});
