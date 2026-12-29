import {browserLab,tab,screenshot,c,slots,assertLayout,out,store,json,textButtons} from './lab.mjs';
import {restore,hash,convertLegacyNode} from '../../packages/oot-persistence/dist/index.js';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {inheritanceCases} from './inheritance-cases.mjs';
const matrix='harness/m7/0185/migration/';
const report=[];
const cases=inheritanceCases();
const extra=process.argv.includes('--all')?cases.filter(([key])=>!key.startsWith('0185/migration/')):[];
if(process.argv.includes('--all'))assert.equal(extra.length,17);
await browserLab(async lab=>{
 for(const [name,mobile,source] of [['computer',false],['training',true],['review',false],['two-upgrades',true],
    ...extra.map(([key,text],i)=>[key.replaceAll('/','-'),i%2===1,text])]){
    const old=matrix+name+'-source.json',text=source??readFileSync(old,'utf8');
    const target=await convertLegacyNode(c,text);
    const expected=hash(target.state);
    const prior=json(matrix+'matrix.json').cases.find(x=>x.name===name);
    if(prior&&target.state.engineVersion==='0.18.5')assert.equal(expected,prior.targetStateHash);
    const v=await tab(lab,{go:false,...(mobile?{width:390,height:844,english:true,dark:true}:{})});
    const {page,errors}=v,item={name,mobile,expected,errors,imported:[]};
    report.push(item);
    try{
        await page.exposeFunction('reportPolicyViolation',directive=>errors.push('CSP '+directive));
        await page.addInitScript(()=>document.addEventListener('securitypolicyviolation',e=>window.reportPolicyViolation(e.violatedDirective)));
        await v.start();
        await page.locator('.advance-period:enabled').first().waitFor();
        await page.waitForFunction(()=>!!navigator.serviceWorker.controller);
        await page.locator('.ui2-hud-save-pill').first().click();
        const file=page.locator('.save-transfer input').last();
        await file.waitFor({state:'attached'});
        const before=await slots(page);
        for(const n of [1,2]){
            await file.setInputFiles(source?{name:'source.json',mimeType:'application/json',buffer:Buffer.from(text)}:old);
            await page.locator('.migration-flow[data-step=review],.migration-flow[data-step=failed]').waitFor({timeout:30000});
            assert.equal(await page.locator('.migration-flow').getAttribute('data-step'),'review',(await page.locator('.migration-flow').innerText()).slice(0,180));
            const target=page.locator('[data-target]').first();
            const id=await target.getAttribute('data-target');
            await target.click();
            if(n===1){
                item.layout=await assertLayout(page);
                await screenshot(page,'import-'+name);
            }
            await page.locator('[data-confirm-migration]').click();
            await page.locator('.migration-flow[data-step=saved]').waitFor();
            const saved=(await slots(page))[id];
            const result=restore(c,saved.text);
            assert.equal(hash(result.state),expected);
            item.imported.push({id,digest:hash(result.state),bytes:Buffer.byteLength(saved.text)});
            await page.locator('[data-cancel-migration]').click();
        }
        const after=await slots(page);
        assert.deepEqual(after.auto,before.auto);item.rotatingUnchanged=true;
        assert.notEqual(item.imported[0].id,item.imported[1].id);
        // Terminal M6 snapshots can be imported without a playable next turn.
        if(source){
            assert.deepEqual(errors,[]);
            console.log(name,expected);
            continue;
        }
        assert.equal(readFileSync(old,'utf8'),text);
        const id=item.imported[0].id;
        await page.locator('.save-row[data-slot="'+id+'"] button[aria-label^="'+(mobile?'Load':'载入')+'"]').first().click();
        await page.waitForTimeout(250);
        const buttons=await textButtons(page);
        const confirm=page.getByRole('button',{name:/^(确认载入|Confirm load|Confirm switch|切换并载入)/});
        if(await confirm.count())await confirm.first().click();
        await page.locator('dialog.saves-dialog[open]').waitFor({state:'hidden',timeout:5000});
        await page.locator('.advance-period:enabled').first().waitFor();
        await page.waitForFunction(async(id)=>{
            const db=await new Promise(resolve=>{const r=indexedDB.open('out-of-tokens-office-2');r.onsuccess=()=>resolve(r.result);});
            const tx=db.transaction('slots','readonly'),s=tx.objectStore('slots');
            const read=k=>new Promise(resolve=>{const q=s.get(k);q.onsuccess=()=>resolve(q.result);});
            const [a,b]=await Promise.all([read('auto'),read(id)]);db.close();return a&&b&&a.text===b.text;
        },id,{timeout:6000});
        const running=restore(c,(await slots(page)).auto.text);
        item.live=hash(running.state);assert.equal(item.live,expected,buttons.slice(-5).join(','));
        await page.waitForLoadState('networkidle');
        if(name==='computer')await screenshot(page,'import-live');
        assert.deepEqual(errors,[]);
        console.log(name,item.live);
    }catch(e){
        console.log(name,errors,await textButtons(page).then(x=>x.slice(-12)));
        await screenshot(page,'import-debug');throw e;
    }finally{await v.close();store(out+'/import-ui.json',report);}
 }
});
