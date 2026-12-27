import assert from 'node:assert/strict';
import {browserLab,c,game,json,manifest,out,row,sha,slots,store,tab} from './lab.mjs';
import {hash,restore,save} from '../../packages/oot-persistence/dist/index.js';
import {createWorkerSaveEncoder,defaultSaveEncoder} from '../../packages/oot-platform/dist/index.js';

const source=json('harness/m7/0190/performance/training-initial.json');
const g=game(source.seed,source.commands.slice(0,-3));
assert.equal(g.state.absoluteSlot,21);
const worker=createWorkerSaveEncoder();
const checks=[];
await browserLab(async lab=>{
    const v=await tab(lab,{width:390,height:844,english:true,dark:true,rows:[row('auto',g.snapshot())]});
    const {page,errors,warnings}=v;
    const ready=()=>page.locator('.advance-period:enabled').first().waitFor();
    try{
        await ready();
        for(const before of source.checks){
            if(g.state.absoluteSlot<before.at){
                await page.locator('.advance-period:enabled').first().click();
                g.send({type:'advance'});
            }
            const {state,log}=g,at=state.absoluteSlot;
            assert.equal(at,before.at);
            let actual;
            for(let i=0;i<150;i++){
                actual=(await slots(page)).auto.text;
                if(JSON.parse(actual).commands.length===log.length)break;
                await page.waitForTimeout(65);
            }
            const raw=g.snapshot(),loaded=restore(c,raw).state;
            const exp=save(c,source.seed,log,loaded);
            const input={content:c,seed:source.seed,state,commands:log,throughCommand:log.length};
            const boundary=await defaultSaveEncoder.encode(input);
            const hot=await worker.encode(input);
            const idx=x=>x.campaign.relations.bluewhale.bonuses;
            for(const t of [actual,exp,boundary,hot,raw])assert.equal(sha(t),before.raw);
            assert.equal(hash(loaded),hash(state));
            await page.reload();await ready();
            await page.locator('.ui2-hud-save-pill').first().click();
            const [download]=await Promise.all([page.waitForEvent('download'),page.locator('.save-transfer button').first().click()]);
            const stream=await download.createReadStream();
            const chunks=[];
            for await(const chunk of stream)chunks.push(chunk);
            const exported=sha(Buffer.concat(chunks));
            assert.equal(exported,before.raw);
            await page.keyboard.press('Escape');
            await page.locator('.saves-dialog').waitFor({state:'hidden'});
            checks.push({at,live:idx(state),loaded:idx(loaded),stateMatch:true,raw:sha(raw),
                export:sha(exp),boundary:sha(boundary),hot:sha(hot),browser:sha(actual),exported});
        }
        assert.deepEqual(errors,[]);assert.deepEqual(warnings,[]);
        store(out+'/training-ordered.json',{key:manifest.key,browser:lab.version,seed:source.seed,commands:g.log,checks,errors,warnings});
        console.log(checks.map(r=>[r.at,r.browser.slice(0,12),r.exported.slice(0,12)]));
    }finally{await v.close();}
});
