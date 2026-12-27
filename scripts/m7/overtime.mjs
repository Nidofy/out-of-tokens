import assert from 'node:assert/strict';
import {browserLab,tab,row,c,chapter,json,slots,screenshot,store,out,assertLayout} from './lab.mjs';
import {getViewModel} from '../../packages/oot-core/dist/index.js';
import {hash,restore} from '../../packages/oot-persistence/dist/index.js';

const job='handover:0',character='qwen',seed=710011;
const rows=[];
await browserLab(async lab=>{
    for(const width of [390,1280]){
        const g=chapter(seed,2);
        for(const cmd of json('harness/m7/0185/old12/pair.json').rows[0].commands.slice(0,6))g.send(cmd);
        g.send({type:'advance'});
        assert.equal(g.state.absoluteSlot,78);
        const pick=()=>getViewModel(g.state,c).jobs.find(j=>j.id===job).handover;
        const choice=pick().choices.find(m=>m.character===character&&m.mode==='local');
        const v=await tab(lab,{rows:[row('auto',g.snapshot())],width,height:width===390?844:720,english:width===1280,dark:width===1280});
        const {page}=v;
        const checks=[];
        async function check(){
            for(let trial=0;trial<60;trial++){
                const text=(await slots(page)).auto.text;
                if(JSON.parse(text).stateHash===hash(g.state)){
                    const saved=restore(c,text);
                    assert.equal(hash(saved.state),hash(g.state));
                    checks.push({slot:g.state.absoluteSlot,commands:g.log.length,status:g.state.jobs.find(j=>j.id===job).status,hash:hash(g.state)});
                    return;
                }
                await page.waitForTimeout(75);
            }
            throw Error('UI diverged at '+JSON.stringify(g.log.at(-1)));
        }
        try{
            await page.locator('.advance-period:enabled').waitFor();
            await page.keyboard.press('2');
            await page.locator('.commission-tabs button').first().click();
            await page.locator('[data-job="'+job+'"]').click();
            await page.locator('.audit-select select').selectOption('qwen-local');
            const button=page.locator('[data-audit-overtime]');
            await button.evaluate(el=>el.scrollIntoView({block:'center'}));
            const layout=await assertLayout(page);
            await screenshot(page,width+'-overtime');
            const cursor=g.state.rng.quality;
            g.send({type:'overtime',character});await button.click();await check();
            g.send({type:'deep-scan',job,character,mode:'local'});
            await page.locator('.audit-grid .primary').click();await check();
            assert.equal(g.state.rng.quality,cursor);
            assert.equal(pick().pending.slot,78);
            await page.reload();await v.ready();
            await page.locator('.advance-period:enabled').waitFor();await check();
            g.send({type:'advance'});await page.locator('.advance-period:enabled').click();await check();
            const bill=g.state.resources.findLast(r=>r.scan&&r.job===job);
            assert.equal(bill.units,choice.overtime.units);
            assert.equal(g.state.absoluteSlot,choice.overtime.bill.finish);
            assert.equal(g.state.jobs.find(j=>j.id===job).status,'review');
            assert.deepEqual(v.errors,[]);assert.deepEqual(v.warnings,[]);
            rows.push({width,seed,job,without:choice.bill.finish,with:choice.overtime.bill.finish,
                mood:choice.overtime.mood,energy:choice.overtime.energy,bill,layout,checks,errors:v.errors,warnings:v.warnings});
        }catch(error){await screenshot(page,'overtime-failure');throw error;}
        finally{await v.close();}
    }
});
store(out+'/overtime.json',rows);
console.log('Overtime verified',rows.map(x=>[x.width,x.without,x.with,x.bill.units]));
