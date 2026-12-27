import {out,store,manifest,browserLab,tab,row,screenshot,slots,c} from './lab.mjs';
import {hash,restore} from '../../packages/oot-persistence/dist/index.js';
import {selected,startAt,paid,last,entry,decide} from './cross-cups.mjs';
import {saveState,inspect,ready,enroll,halfReady,observe,watch,fail} from './match-tools.mjs';
import assert from 'node:assert/strict';

const sample=[
    ['sun','strip',1280,'full'],['gale','strip',1280,'full'],
    ['gale','guard',390,'full'],['press','wing',390,'full'],
    ['sun','guard',390,'still'],['gale','strip',390,'still'],
    ['block','wall',1280,'still'],['block','wing',390,'still'],
    ['press','wall',1280,'still'],['breeze','cable',390,'still'],
    ['paid','guard',1280,'skip'],['paid','guard',390,'still'],['paid','guard',1280,'full']
];
const rows=[];
async function run(lab,[name,move,width,mode]){
    const phone=width===390,high=name==='paid',scrub=high&&mode==='still';
    const key=[name,move,width,mode].join('-');
    const test=selected(name),g=high?paid():startAt(test);
    const cmd=entry(high?'bridge':test.cup,high?'full':'quick');
    const english=phone,dark=phone;
    const v=await tab(lab,{width,height:phone?844:720,english,dark,still:mode==='still'&&!scrub,rows:[row('auto',g.snapshot())]});
    const {page,ctx,errors,warnings}=v;
    const result={name,move,mode,width,english,dark,seed:g.state.seed,cmd,key,checks:{}};
    const shot=async(label,save=true)=>result.checks[label]=await inspect(page,save?key+'-'+label:null);
    try{
        if(scrub)await page.emulateMedia({reducedMotion:'reduce'});
        await enroll(page,cmd);
        await shot('entry',high||name==='sun'&&mode==='full');
        await page.locator('[data-enter-arena]').click();
        g.send(cmd);
        await halfReady(page);
        result.paid=await saveState(page,g);
        await shot('half',mode!=='skip');
        assert.equal(await page.locator('.arena-warning').count(),0);
        if(high){
            await page.locator('[data-arena-save]').click();
            await page.locator('.save-row[data-slot="manual-1"] button[aria-label^="'+(english?'Save':'保存')+'"]').click();
            result.manual=await saveState(page,g,'manual-1');
            assert.equal(result.paid.state,result.manual.state);
            await page.locator('dialog.saves-dialog .dialog-head button').first().click();
            if(scrub){
                await ctx.setOffline(true);lab.host.setOnline(false);
            }
            await page.reload();await ready(page);await halfReady(page);
            result.returned=await saveState(page,g);
            assert.deepEqual(result.returned,result.paid);
            assert.equal(await page.locator('[data-halftime]').getAttribute('data-halftime'),g.state.campaign.arena.active.match.id);
        }
        await observe(page);
        await page.locator('[data-move='+move+']:enabled').click();
        g.send(decide(g,move));
        result.film=await watch(page,key,mode);
        result.finished=await saveState(page,g);
        await shot('report',mode!=='full');
        assert.equal(await page.locator('.arena-receipt').getAttribute('data-basin'),String(last(g).basin));
        await page.locator('[data-arena-finish]').click();
        await page.locator('[data-replay]').first().waitFor();
        if(scrub){
            await shot('honors');
            await page.locator('[data-replay]').first().click();
            await page.locator('.arena-strip').waitFor();
            assert.deepEqual(await saveState(page,g),result.finished);
            result.replayOffline=true;
        }
        assert.equal(await page.locator('[data-enter-arena]').count(),0);
        assert.deepEqual(errors,[]);assert.deepEqual(warnings,[]);
        rows.push({...result,errors,warnings});
        console.log(key,result.film.ms,result.finished.state.slice(0,10),result.film.receipt);
    }catch(e){
        store(out+'/'+key+'-failure.json',{...result,error:String(e),errors,warnings});
        await fail(v,key,e);
    }finally{lab.host.setOnline(true);await v.close();}
}
const filter=process.env.M7_CASE;
await browserLab(async lab=>{
    for(const spec of sample)if(!filter||new RegExp(filter).test(spec.join('-')))await run(lab,spec);
    if(!filter){
        for(const names of [['paid','guard']]){
            const group=rows.filter(x=>x.name===names[0]&&x.move===names[1]);
            assert.equal(new Set(group.map(x=>x.finished.raw)).size,1);
            assert.equal(new Set(group.map(x=>x.paid.raw)).size,1);
        }
    }
    store(out+'/arena-browser.json',{key:manifest.key,browser:lab.version,rows});
});
