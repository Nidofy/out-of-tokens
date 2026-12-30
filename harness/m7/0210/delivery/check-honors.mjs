// Additional paired replay after import-ui --all. Use exactly the converted
// synthetic bytes that the all-saves run proved were written to manual slots.
// Don't open a default browser profile or read any player's progress.
import assert from 'node:assert/strict';
import {join} from 'node:path';
import {browserLab, c, out, tab, row, slots, store, sha, json, assertLayout, waitForAutosave, screenshot} from '../../../../scripts/m7/lab.mjs';
import {inheritanceCases} from '../../../../scripts/m7/inheritance-cases.mjs';
import {verifyPackage} from '../../../../scripts/m7/verify-package.mjs';
import {hash, convertLegacyNode} from '../../../../packages/oot-persistence/dist/index.js';

const folder=process.argv[2]??'../artifacts/0.21.0',pkg=verifyPackage(folder);
const channel=process.env.M7_CHANNEL??'chrome',sources=new Map(inheritanceCases());
const references=json(join(import.meta.dirname,'import-ui-'+channel+'.json')).filter(item=>item.album);
assert.equal(references.length,4);
const pairs=[],csp=[],failed=[],responses=[];
await browserLab(async lab=>{
    assert.equal(lab.host.use(join(folder,pkg.name,'web')).key,pkg.cacheKey);
    for(const ref of references){
        const {converted,state}=await convertLegacyNode(c,sources.get(ref.original));
        assert.equal(hash(state),ref.expected);
        assert.equal(sha(converted),ref.imported[0].textHash);
        for(const mobile of [false,true]){
            const width=mobile?390:1280,height=mobile?844:720;
            const screen=await tab(lab,{go:false,width,height,english:mobile,dark:mobile,rows:[row('auto',converted)]});
            const {page,errors,warnings}=screen;
            try{
                page.setDefaultTimeout(30000);
                page.on('response',r=>{if(r.status()>=400)responses.push([r.status(),r.url()]);});
                await page.exposeFunction('onCSP',detail=>csp.push(detail));
                await page.addInitScript(()=>document.addEventListener('securitypolicyviolation',e=>window.onCSP(e.violatedDirective)));
                await screen.start();
                const advance=page.locator('.advance-period:enabled').first();
                await advance.waitFor();
                assert.equal((await slots(page)).auto.text,converted);
                async function dismissComic(){
                    const comic=page.locator('dialog.ui3-manga-overlay[open]');
                    if(await comic.isVisible()){
                        await page.keyboard.press('Escape');
                        await comic.waitFor({state:'hidden'});
                    }
                }
                for(const step of ref.steps){
                    await dismissComic();
                    await advance.click();
                    const next=await waitForAutosave(page,step.stateHash);
                    assert.equal(next.state.absoluteSlot,step.slot);
                }
                await dismissComic();
                if(mobile){
                    await page.getByRole('button',{name:'Studio terminal',exact:true}).tap();
                    await page.locator('.ui2-terminal').getByRole('button',{name:'Studio map',exact:true}).tap();
                }else await page.locator('.hud-place').click();
                await page.locator('.ui2-map-pin[data-scene="workshop"]').click();
                const reached=await waitForAutosave(page,ref.visit);
                await dismissComic();
                const canvas=page.locator('.workshop canvas[data-ornaments*="trophy-wulin.webp"]');
                await canvas.waitFor();
                const mounted=await canvas.getAttribute('data-ornaments');
                const trophies=['bridge','tron','soccer','tactics','wulin'].map(id=>'trophy-'+id+'.webp');
                for(const file of trophies)assert.ok(mounted.includes(file));
                const before=(await slots(page)).auto.text;
                await page.locator('.studio-dock button').nth(3).click();
                await page.locator('[data-tab-id=chronicle]').click();
                await page.locator('[data-arena-journal]').click();
                await page.locator('.arena-shelf,[data-hall]').first().waitFor();
                if(await page.locator('[data-hall]').isVisible())await page.locator('[data-hall]').click();
                const shelf=page.locator('.arena-hall .arena-shelf');
                await shelf.waitFor();
                await page.waitForLoadState('networkidle');
                const actual=await shelf.locator('div').evaluateAll(items=>items.map(entry=>{
                    const img=entry.querySelector('img');
                    return [img.src.split('/').pop(),img.naturalWidth,entry.dataset.earned,entry.querySelector('small').textContent];
                }));
                assert.deepEqual(actual.map(r=>r[0]),trophies);
                for(const [,px,won,label] of actual){
                    assert.ok(px>0);
                    assert.equal(won,'true');
                    assert.equal(label,mobile?'Won this run':'本届夺冠');
                }
                const history=await page.locator('.arena-hall [data-replay]').evaluateAll(buttons=>buttons.map(el=>el.dataset.replay));
                assert.deepEqual(history,reached.state.campaign.arena.history.map(r=>r.match.id).reverse());
                const layout=await assertLayout(page);
                if(ref.source==='0.20.1')await screenshot(page,'honors-'+width);
                assert.equal((await slots(page)).auto.text,before);
                assert.deepEqual([...errors,...warnings,...csp,...responses],[]);
                const result={source:ref.source,entry:mobile?'terminal':'hud',width,height,converted:sha(converted),
                    steps:ref.steps.map(r=>r.stateHash),visit:ref.visit,trophies,history,auto:sha(before),layout,errors,warnings};
                pairs.push(result);
                console.log(ref.source,result.entry,history.length,'replays',result.visit);
            }catch(e){
                await screenshot(page,'honors-debug');
                throw e;
            }finally{await screen.close();}
        }
    }
    failed.push(...lab.host.requests.filter(r=>r.status!==200));
    assert.deepEqual([...csp,...failed,...responses],[]);
    assert.equal(pairs.length,8);
    store(join(out,'honors.json'),{channel,browser:lab.version,zipSHA256:pkg.zipSHA256,key:pkg.cacheKey,
        requests:lab.host.requests.length,csp,failed,responses,pairs});
});
