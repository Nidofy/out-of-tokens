import {browserLab,tab,screenshot,c,slots,assertLayout,out,store,json,textButtons} from './lab.mjs';
import {restore,hash,convertLegacyNode} from '../../packages/oot-persistence/dist/index.js';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {inheritanceCases} from './inheritance-cases.mjs';
import {verifyPackage} from './verify-package.mjs';
const matrix='harness/m7/0185/migration/';
const report=[];
const cases=inheritanceCases();
const all=process.argv.includes('--all');
const folder=process.argv.slice(2).find(x=>!x.startsWith('--'))??(all?'../artifacts/0.20.0':null);
const verified=folder?verifyPackage(folder):null;
const baseline=json('harness/m7/0200/inheritance.json');
const extra=all?cases.filter(([key])=>!key.startsWith('0185/migration/')):[];
if(all)assert.equal(extra.length,61);
await browserLab(async lab=>{
 if(verified)assert.equal(lab.host.use(join(folder,verified.name,'web')).key,verified.cacheKey);
 for(const [name,mobile,source,key] of [['computer',false],['training',true],['review',false],['two-upgrades',true],
    ...extra.map(([key,text],i)=>[key.replaceAll('/','-'),i%2===1,text,key])]){
    const old=matrix+name+'-source.json',text=source??readFileSync(old,'utf8');
    const target=await convertLegacyNode(c,text);
    const expected=hash(target.state);
    const original=key??'0185/migration/'+name+'-source.json';
    const prior=baseline.results.find(x=>x.name===original);
    assert.equal(prior.sourceHash,JSON.parse(text).stateHash);
    assert.equal(prior.targetHash,expected);
    assert.equal(target.state.engineVersion,baseline.engineVersion);
    const v=await tab(lab,{go:false,...(mobile?{width:390,height:844,english:true,dark:true}:{})});
    const {page,errors}=v,item={name,original,source:prior.source,mobile,expected,errors,imported:[]};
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
            const emptySlot=page.locator('[data-target]').first();
            const id=await emptySlot.getAttribute('data-target');
            assert.ok(id&&!before[id]);
            await emptySlot.click();
            if(n===1){
                item.layout=await assertLayout(page);
                await screenshot(page,'import-'+name);
            }
            await page.locator('[data-confirm-migration]').click();
            await page.locator('.migration-flow[data-step=saved]').waitFor();
            const saved=(await slots(page))[id];
            const result=restore(c,saved.text);
            assert.equal(hash(result.state),expected);
            assert.equal(saved.text,target.converted,original+' converted bytes');
            item.imported.push({id,digest:hash(result.state),bytes:Buffer.byteLength(saved.text),textHash:prior.textHash});
            await page.locator('[data-cancel-migration]').click();
        }
        const after=await slots(page);
        assert.deepEqual(after.auto,before.auto);item.rotatingUnchanged=true;
        assert.notEqual(item.imported[0].id,item.imported[1].id);
        for(const {id} of item.imported)assert.equal(after[id].text,target.converted,original+' persisted '+id);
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
 if(all){
    assert.deepEqual(report.map(r=>r.original).sort(),baseline.results.map(r=>r.name).sort());
    assert.equal(report.flatMap(r=>r.imported).length,130);
    assert.equal(report.filter(r=>r.live).length,4);
    assert.deepEqual(lab.host.requests.filter(r=>r.status!==200),[]);
    const summary={channel:process.env.M7_CHANNEL??'chrome',browser:lab.version,zipSHA256:verified.zipSHA256,
        key:verified.cacheKey,digest:baseline.digest,sources:report.length,imports:report.length*2,
        live:report.filter(r=>r.live).length,requests:lab.host.requests.length};
    store(out+'/import-summary.json',summary);
    console.log(summary);
 }
});
