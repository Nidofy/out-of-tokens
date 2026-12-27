import assert from 'node:assert/strict';
import {browserLab,tab,game,row,out,c,json,store,screenshot,slots,assertLayout,textButtons,manifest} from './lab.mjs';
import {restore,hash} from '../../packages/oot-persistence/dist/index.js';

const raw=json('harness/m7/0190/origins/commands.json');
const entry=raw.entry.map(i=>raw.dictionary[i]);
const seed=raw.seed;
const results=[];
async function saved(page,g){
    for(let n=0;n<100;n++){
        const raw=(await slots(page)).auto?.text;
        if(raw&&JSON.parse(raw).stateHash===hash(g.state)){
            assert.equal(hash(restore(c,raw).state),hash(g.state));
            return hash(g.state);
        }
        await page.waitForTimeout(100);
    }
    throw Error('Save diverged after '+JSON.stringify(g.log.at(-1)));
}
const journal=async page=>{
    await page.locator('.workshop canvas').first().waitFor();
    await page.keyboard.press('4');
    await page.getByRole('tab',{name:/远征与终局|Expeditions & endings/}).click();
};
await browserLab(async lab=>{
    for(const width of [1280,390]){
        const phone=width===390,origin=phone?'star':'spectrum',iron=true;
        const old=game(seed,entry),g=game(seed,entry.slice(0,-1)),initial=old.snapshot();
        const result={width,origin,iron};
        const v=await tab(lab,{width,height:phone?844:720,dark:phone,english:phone,rows:[row('auto',g.snapshot()),row('manual-1',initial)]});
        const {page,errors,warnings}=v;
        const shot=async name=>{
            await page.waitForLoadState('networkidle');
            result[name]=await assertLayout(page);await screenshot(page,width+'-'+name);
        };
        try{
            await page.locator('.advance-period:enabled').first().waitFor();
            await journal(page);
            const end=page.locator('[data-ending=independent]');
            await end.click();g.send(entry.at(-1));await saved(page,g);
            if(phone){await page.locator('[data-endless]').click();g.send({type:'campaign',action:'endless',id:'continue'});await saved(page,g);}
            await page.locator('.career-graduate > summary').click();
            await page.locator('[data-origin='+origin+']').click();
            await page.locator('[data-iron]').check();
            const go=page.locator('[data-graduate]');
            await go.evaluate(el=>el.scrollIntoView({block:'end'}));
            await shot('founder');
            await go.click();g.send({type:'career',action:'graduate',origin,iron});
            result.next=await saved(page,g);
            const p=g.state.campaign;
            assert.equal(g.state.loan,0);assert.equal(g.state.cash,3600);assert.equal(p.career.chronicle.length,1);
            assert.equal(p.career.origin,origin);assert.equal(g.state.founderXP,28);
            assert.equal(p.research,4);result.history=p.career.chronicle;
            await page.reload();await v.ready();await page.locator('.advance-period:enabled').first().waitFor();
            result.reloaded=await saved(page,g);
            await page.locator('.studio-app[data-outfits-ready=true]').waitFor();
            await page.keyboard.press('4');
            await page.locator('.career-roster > summary').click();
            assert.equal(await page.locator('[data-roster-id]').count(),16);
            await shot('roster');
            await page.locator('.career-roster > summary').click();
            await page.locator('.career-log > summary').click();
            await page.locator('.career-entry').first().scrollIntoViewIfNeeded();
            await shot('chronicle');
            await page.locator('.stage-hub-close').first().click();
            await page.locator('.ui2-hud-save-pill').first().click();
            assert.equal((await slots(page))['manual-1'].text,initial);
            await page.locator('.save-row[data-slot="manual-1"] button[aria-label^="'+(phone?'Load':'载入')+'"]').first().click();
            await page.waitForTimeout(250);
            const confirm=page.getByRole('button',{name:/^(确认载入|Confirm load|Confirm switch|切换并载入)/});
            if(await confirm.count())await confirm.first().click();
            await page.locator('dialog.saves-dialog[open]').waitFor({state:'hidden'});
            result.returned=await saved(page,old);
            await journal(page);
            await page.locator('.career-graduate > summary').click();
            await page.locator('[data-origin='+origin+']').click();
            await page.locator('[data-iron]').check();
            await page.locator('[data-graduate]').click();
            old.send({type:'career',action:'graduate',origin,iron});
            result.direct=await saved(page,old);
            assert.equal(old.state.founderXP,28);
            assert.deepEqual(old.state.campaign.career.chronicle,result.history);
            assert.equal(hash(g.state),hash(old.state));
            assert.deepEqual(errors,[]);assert.deepEqual(warnings,[]);
            results.push({...result,errors,warnings});console.log(width,origin,result.direct);
        }catch(err){
            console.log(errors,warnings,(await textButtons(page)).slice(-8));await screenshot(page,'founder-failure');throw err;
        }finally{await v.close();}
    }
});
store(out+'/founder.json',{seed,key:manifest.key,results});
