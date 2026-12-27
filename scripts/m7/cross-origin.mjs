import assert from 'node:assert/strict';
import {browserLab,game,json,manifest,tab,row,slots,store,out,assertLayout,screenshot,c} from './lab.mjs';
import {route} from './origins.mjs';
import {hash,restore} from '../../packages/oot-persistence/dist/index.js';

const d=json('harness/m7/0190/origins/commands.json');
const seed=d.seed,entry=d.entry.map(i=>d.dictionary[i]);
const draft=(id)=>game(seed,[...entry,{type:'career',action:'graduate',origin:id,iron:false}]);
const m=manifest,root=m.key;
const sockets=json('apps/web/public/art/arena/appearance-toppers.json').byAppearanceId;
const toppers=ids=>ids.map(id=>sockets[id==='gpt'?'gpt_astra_dragon':id==='gpt_astra_star'?id:id+'_base']?.topper).filter(Boolean).map(p=>'art/'+p);
const loaded=async(page,key=root)=>page.evaluate(async key=>Array.from(await (await caches.open(key)).keys(),r=>new URL(r.url).pathname.slice(1)),key);
const report={key:root,seed,loads:[]};
const expected=ids=>m.warmAssets.filter(f=>toppers(ids).includes(f)||ids.some(id=>
    f.startsWith('art/chibi/characters/'+id+'/')||f==='art/portraits/avatars/'+id+'.webp'||f==='art/portraits/base/'+id+'.webp'));
const next=async(page,slot,g)=>{
    await page.locator('.advance-period:enabled').first().waitFor();
    await page.locator('.ui2-hud-save-pill').first().click();
    await page.locator('.save-row[data-slot="'+slot+'"] button[aria-label^="载入"]').click();
    await page.waitForTimeout(250);
    const confirm=page.getByRole('button',{name:/^(确认载入|切换并载入)/});
    if(await confirm.count())await confirm.first().click();
    await page.locator('dialog.saves-dialog[open]').waitFor({state:'hidden'});
    await page.locator('.advance-period:enabled').first().waitFor();
    await page.locator('.studio-app[data-outfits-ready=true]').waitFor();
    await page.waitForLoadState('networkidle');
    const target=hash(g.state);
    for(let n=0;n<80;n++){
        const save=(await slots(page)).auto.text;
        if(JSON.parse(save).stateHash===target){
            assert.equal(hash(restore(c,save).state),target);return;
        }
        await page.waitForTimeout(100);
    }
    throw Error('Auto slot not updated for '+g.state.campaign.career.origin);
};
async function testSwitch(lab,deck=[game(seed),draft('star'),draft('audit'),draft('spectrum')]){
    const rows=deck.map((g,i)=>row(i?'manual-'+i:'auto',g.snapshot()));
    const v=await tab(lab,{rows});
    const {page,errors,warnings}=v;
    try{
        let previous=[];
        for(const [index,g] of deck.entries()){
            if(index)await next(page,'manual-'+index,g);
            else await page.locator('.studio-app[data-outfits-ready=true]').waitFor();
            const ids=g.state.actors.map(a=>a.id==='gpt'?'gpt_astra_star':a.id);
            const allowed=expected(ids);
            const warm=(await loaded(page)).filter(f=>m.warmAssets.includes(f));
            const delta=warm.filter(f=>!previous.includes(f));
            assert.deepEqual(delta.sort(),allowed.filter(f=>!previous.includes(f)).sort());
            report.loads.push({origin:g.state.campaign.career.origin,ids,delta,layout:await assertLayout(page)});
            previous=warm;
        }
        assert.deepEqual(errors,[]);assert.deepEqual(warnings,[]);
    }catch(e){await screenshot(page,'switch-failure');throw e;}
    finally{await v.close();}
}
async function archive(lab){
    const g=draft('star');
    g.send({type:'staff',action:'appearance',enabled:true});
    assert.equal(g.state.campaign.duty.dragonChat,'gpt_sol');
    const path=route(d,d.runs.find(x=>x.origin==='star'&&!x.iron),'independent');
    for(const cmd of path.slice(entry.length+1))g.send(cmd);
    g.send({type:'career',action:'graduate',origin:'garage',iron:false});
    assert.deepEqual(g.state.campaign.career.gallery.jadeSpeakers,['gpt_sol']);
    const v=await tab(lab,{width:390,height:844,rows:[row('auto',g.snapshot())]});
    const {page,errors,warnings}=v;
    try{
        await page.locator('.advance-period:enabled').first().waitFor();
        await page.keyboard.press('4');
        await page.locator('.career-log > summary').click();
        const story=page.locator('[data-memory=jade-and-mint]');
        await story.locator('summary').click();
        await story.evaluate(el=>el.scrollIntoView({block:'center'}));
        const lines=await story.locator('p').allTextContents();
        assert.equal(lines.length,4);assert.match(lines[0],/Sol/);
        assert.equal(await story.locator('button').count(),0);
        report.jade={lines,hash:hash(g.state),layout:await assertLayout(page)};
        await screenshot(page,'390-jade');
        assert.deepEqual(errors,[]);assert.deepEqual(warnings,[]);
    }finally{await v.close();}
}
await browserLab(async lab=>{await testSwitch(lab);await testSwitch(lab,[draft('spectrum'),draft('rescue')]);await archive(lab);});
store(out+'/cross-origin.json',report);
console.log(report.loads.map(x=>[x.origin,x.delta.length]),report.jade.hash);
