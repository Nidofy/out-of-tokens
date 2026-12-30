import {browserLab,tab,screenshot,c,slots,assertLayout,out,store,json,textButtons,manifest} from './lab.mjs';
import {dispatchCommand,wardrobeView} from '../../packages/oot-core/dist/index.js';
import {digestText} from '../../packages/oot-persistence/dist/browser.js';
import {restore,hash,convertLegacyNode} from '../../packages/oot-persistence/dist/index.js';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {inheritanceCases} from './inheritance-cases.mjs';
import {verifyPackage} from './verify-package.mjs';
const matrix='harness/m7/0185/migration/';
// Read a single save at a time. Three copies of a champions archive in
// one protocol response can exceed the DevTools message limit.
const readSlot=(page,id)=>page.evaluate(async id=>{
    const db=await new Promise((resolve,reject)=>{
        const q=indexedDB.open('out-of-tokens-office-2');
        q.onsuccess=()=>resolve(q.result);q.onerror=()=>reject(q.error);
    });
    try{
        return await new Promise((resolve,reject)=>{
            const q=db.transaction('slots','readonly').objectStore('slots').get(id);
            q.onsuccess=()=>resolve(q.result?.text);q.onerror=()=>reject(q.error);
        });
    }finally{db.close();}
},id);
async function waitForAuto(page,id,expected){
    const end=Date.now()+45000;
    do{
        const equal=await page.evaluate(async ([id,expected])=>{
            const db=await new Promise((resolve,reject)=>{
                const q=indexedDB.open('out-of-tokens-office-2');
                q.onsuccess=()=>resolve(q.result);q.onerror=()=>reject(q.error);
            });
            const tx=db.transaction('slots','readonly'),s=tx.objectStore('slots');
            const read=k=>new Promise((resolve,reject)=>{
                const q=s.get(k);q.onsuccess=()=>resolve(q.result);q.onerror=()=>reject(q.error);
            });
            const [auto,manual]=await Promise.all([read('auto'),read(id)]);db.close();
            return !!(auto?.text&&manual?.text&&(expected?JSON.parse(auto.text).stateHash===expected:auto.text===manual.text));
        },[id,expected]);
        if(equal)return readSlot(page,'auto');
        await page.waitForTimeout(120);
    }while(Date.now()<end);
    throw Error('Timed out waiting for persisted auto '+(expected??id));
}
const report=[];
const cases=inheritanceCases();
const all=process.argv.includes('--all'),probe=process.argv.includes('--probe');
assert.ok(!(all&&probe));
const playable=['0.16.0/advance','0.16.4/advance',...['0.17.1','0.17.5','0.18.0','0.18.5'].map(v=>'source-'+v+'.json'),
    '0.19.0/champions-26','0.19.1/champions-26','0.20.0/champions-26','0.20.0/wardrobe','0.20.1/champions-26','0.20.1/wardrobe'];
// Standalone engine gate before the other worktrees have a release ZIP.
// Keep the packaged --all gate separate: never fall back from a bad ZIP to dist.
const dist=process.argv.includes('--dist');
const explicit=process.argv.slice(2).find(x=>!x.startsWith('--'));
if(dist)assert.ok(all&&!explicit,'--dist requires --all and no release directory');
const folder=explicit??(all&&!dist?'../artifacts/0.21.0':null);
const verified=folder?verifyPackage(folder):null;
const baseline=probe?null:json('harness/m7/0210/inheritance.json');
const extra=probe?cases.filter(([key])=>playable.includes(key)&&
    (!process.argv.includes('--early')||playable.indexOf(key)<6)):all?cases.filter(([key])=>!key.startsWith('0185/migration/')):[];
if(all){
    assert.equal(baseline.count,81);
    assert.equal(extra.length,77);
    assert.equal(playable.length,12);
}
await browserLab(async lab=>{
 if(verified)assert.equal(lab.host.use(join(folder,verified.name,'web')).key,verified.cacheKey);
 for(const [name,mobile,source,key] of [['computer',false],['training',true],['review',false],['two-upgrades',true],
    ...extra.map(([key,text],i)=>[key.replaceAll('/','-'),i%2===1,text,key])]){
    const old=matrix+name+'-source.json',text=source??readFileSync(old,'utf8');
    const target=await convertLegacyNode(c,text);
    const expected=hash(target.state);
    const original=key??'0185/migration/'+name+'-source.json';
    const sourceCommands=JSON.parse(text).commands.length;
    const prior=probe?{source:target.baseSnapshot.v2.sourceEngine,sourceHash:target.baseSnapshot.v2.sourceStateHash,
        targetHash:expected,textHash:await digestText(target.converted)}:baseline.results.find(x=>x.name===original);
    assert.equal(prior.sourceHash,JSON.parse(text).stateHash);
    assert.equal(prior.targetHash,expected);
    assert.equal(target.state.engineVersion,'0.21.0');
    const v=await tab(lab,{go:false,...(mobile?{width:390,height:844,english:true,dark:true}:{})});
    const {page,errors,warnings}=v,item={name,original,sourceCommands,source:prior.source,mobile,expected,errors,warnings,imported:[]};
    report.push(item);
    try{
        page.setDefaultTimeout(30000);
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
            await page.locator('.migration-flow[data-step=review],.migration-flow[data-step=failed]').waitFor({timeout:75000});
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
            const saved={text:await readSlot(page,id)};
            const result=restore(c,saved.text);
            assert.equal(hash(result.state),expected);
            assert.equal(saved.text,target.converted,original+' converted bytes');
            item.imported.push({id,digest:hash(result.state),bytes:Buffer.byteLength(saved.text),textHash:prior.textHash});
            await page.locator('[data-cancel-migration]').click();
        }
        const after={auto:await readSlot(page,"auto")};
        assert.equal(after.auto,before.auto?.text);item.rotatingUnchanged=true;
        assert.notEqual(item.imported[0].id,item.imported[1].id);
        for(const {id} of item.imported)assert.equal(await readSlot(page,id),target.converted,original+' persisted '+id);
        // Terminal M6 snapshots can be imported without a playable next turn.
        if(source&&!playable.includes(original)){
            assert.deepEqual([...errors,...warnings],[]);
            console.log(name,expected);
            continue;
        }
        if(!source)assert.equal(readFileSync(old,'utf8'),text);
        const id=item.imported[0].id;
        await page.locator('.save-row[data-slot="'+id+'"] button[aria-label^="'+(mobile?'Load':'载入')+'"]').first().click();
        const buttons=await textButtons(page);
        const confirm=page.getByRole('button',{name:/^(确认载入|Confirm load|Confirm switch|切换并载入)/});
        await Promise.race([confirm.first().waitFor(),page.locator('dialog.saves-dialog[open]').waitFor({state:'hidden'})]);
        if(await confirm.first().isVisible())await confirm.first().click();
        await page.locator('dialog.saves-dialog[open]').waitFor({state:'hidden',timeout:30000});
        await page.locator('.advance-period:enabled').first().waitFor();
        const running=restore(c,await waitForAuto(page,id));
        item.live=hash(running.state);assert.equal(item.live,expected,buttons.slice(-5).join(','));
        item.autoEqualsManual=true;
        const {campaign:p}=running.state;
        if(original.includes('champions-26')){
            const v2=running.baseSnapshot.v2;
            assert.ok(prior.bytes>6300000||Buffer.byteLength(target.converted)>6300000);
            assert.equal(running.state.actors.length,26);
            const cups=['boss','bridge','soccer','tactics','tron'];
            for(const cup of cups)assert.ok(p.arena.prizes.includes(cup));
            const wardrobe=wardrobeView(running.state,c);
            assert.equal(v2.memory.receipts.length,1664);
            assert.equal(hash(v2.memory.receipts),hash(target.baseSnapshot.v2.memory.receipts));
            assert.equal(p.duty.academy.length,5);
            for(const actor of p.duty.academy)assert.equal(wardrobe.outfits[actor],'academy');
            assert.equal(wardrobe.outfits.gpt,'astra_dragon');
            item.album={actors:26,cups,receipts:1664,academy:p.duty.academy,wardrobe:p.wardrobe};
            if(['0.20.0','0.20.1'].includes(prior.source)){
                assert.equal(p.wardrobe.accessories.gpt,'acc_champion_crown');
                assert.equal(p.wardrobe.vinylTrack,'jade_canal');
            }
        }
        if(['0.20.0','0.20.1'].includes(prior.source))assert.deepEqual(p.wardrobe,running.baseSnapshot.v2.fullState.campaign.wardrobe);
        async function dismissComic(){
            const comic=page.locator('dialog.ui3-manga-overlay[open]');
            if(await comic.isVisible()){
                item.comic=await comic.getAttribute('data-manga');
                await page.keyboard.press('Escape');
                await comic.waitFor({state:'hidden'});
            }
        }
        if(playable.includes(original)){
            let current=running.state,prefix=JSON.parse(target.converted).commands;
            item.steps=[];
            for(let i=0;i<2;i++){
                const cmd={type:'advance'},next=dispatchCommand(current,cmd,c);
                assert.equal(next.error,null,original);
                await dismissComic();
                await page.locator('.advance-period:enabled').first().click();
                const wanted=hash(next.state);
                const auto=await waitForAuto(page,id,wanted),doc=JSON.parse(auto);
                assert.ok(await readSlot(page,id)===target.converted,'manual changed after continue');
                prefix=[...prefix,cmd];
                assert.deepEqual(doc.commands,prefix);
                current=restore(c,auto).state;
                assert.equal(hash(current),wanted);
                assert.equal(current.absoluteSlot,running.state.absoluteSlot+i+1);
                assert.equal(hash(doc.baseSnapshot),hash(running.baseSnapshot));
                item.steps.push({slot:current.absoluteSlot,stateHash:wanted,commands:prefix.length,prefixHash:hash(prefix)});
            }
            if(item.album){
                await dismissComic();
                if(current.campaign.scene!=='workshop'){
                    if(mobile){
                        await page.getByRole('button',{name:'Studio terminal',exact:true}).click();
                        await page.locator('.ui2-terminal').getByRole('button',{name:'Studio map',exact:true}).click();
                        item.mapEntry='terminal';
                    }else{
                        await page.locator('.hud-place').click();
                        item.mapEntry='hud';
                    }
                    await page.locator('.ui2-map-pin[data-scene="workshop"]').click();
                    const cmd={type:'campaign',action:'visit',id:'workshop'};
                    const next=dispatchCommand(current,cmd,c);
                    assert.equal(next.error,null);
                    const auto=await waitForAuto(page,id,hash(next.state));
                    assert.deepEqual(JSON.parse(auto).commands,[...prefix,cmd]);
                    item.visit=hash(next.state);
                }
                await dismissComic();
                const canvas=page.locator('.workshop canvas[data-ornaments*="trophy-wulin.webp"]');
                await canvas.waitFor();
                for(const cup of ['bridge','tron','tactics','soccer','wulin'])
                    await page.locator('.workshop canvas[data-ornaments*="trophy-'+cup+'.webp"]').waitFor();
                item.mounted=await canvas.getAttribute('data-ornaments');
                await screenshot(page,'champions-'+prior.source);
            }
        }
        await page.waitForLoadState('networkidle');
        if(name==='computer')await screenshot(page,'import-live');
        assert.deepEqual([...errors,...warnings],[]);
        console.log(name,item.live);
    }catch(e){
        console.log(name,errors,await textButtons(page).then(x=>x.slice(-12)));
        await screenshot(page,'import-debug');throw e;
    }finally{await v.close();store(out+'/import-ui.json',report);}
 }
 if(all){
    assert.deepEqual(report.map(r=>r.original).sort(),baseline.results.map(r=>r.name).sort());
    assert.equal(report.flatMap(r=>r.imported).length,162);
    assert.equal(report.filter(r=>r.live).length,16);
    assert.deepEqual(report.filter(r=>r.steps?.length===2).map(r=>r.original).sort(),[...playable].sort());
    assert.equal(new Set(report.filter(r=>r.steps).map(r=>r.source)).size,10);
    assert.deepEqual(lab.host.requests.filter(r=>r.status!==200),[]);
    const summary={channel:process.env.M7_CHANNEL??'chrome',browser:lab.version,
        ...(dist?{source:'web-dist',key:manifest.key}:{zipSHA256:verified.zipSHA256,key:verified.cacheKey}),
        digest:baseline.digest,sources:report.length,imports:report.length*2,
        live:report.filter(r=>r.live).length,continued:playable.length,requests:lab.host.requests.length};
    store(out+'/import-summary.json',summary);
    console.log(summary);
 }
});
