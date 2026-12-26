// Input failures must leave the original slot and all backups untouched.
// Simulate a stale browser handle on the first read only. Real validation,
// recovery, user controls and persistence still run against the production app.
import {waitForReading} from './await-reading.mjs';
import {assert,json,originals,page,click,show,hide,storage,entry,fresh,run,saved,sha}
    from '../R15/4d521b0/web-01/surface.mjs';
const fixture=id=>json('harness/m6/scenarios/metro/'+id+'.json');
const payload=x=>({name:'save.json',buffer:Buffer.from(JSON.stringify(x)),mimeType:'application/json'});
const failOnce=async method=>page.evaluate(method=>{
    const delegate=File.prototype[method];
    File.prototype[method]=function(...args){
        delete File.prototype[method];
        return this.name==='save.json'?
            Promise.reject(new DOMException('synthetic path detail','NotFoundError')):delegate.apply(this,args);
    };
},method);
await run(async()=>{
    for(const english of [false,true]){
        const before=fixture('start'),after=fixture('success');
        await fresh('file'+Number(english),[entry('auto',before),entry('manual-1',before),entry('backup-1',before)],{english});
        const slots=await storage();
        assert.equal(JSON.parse(slots.auto.text).stateHash,before.stateHash);
        await click('.ui2-hud-save-pill');await show('.save-transfer');
        const inputs=page.locator('.save-transfer input[type=file]');
        const retry=english?'Save a local copy':'保存到本机';
        const notice=page.locator('.saves-dialog .feedback-notice [role=alert]');
        const verifyFailure=async(el,text)=>{
            await el.filter({hasText:text}).waitFor();
            assert.doesNotMatch(await el.innerText(),/synthetic path detail|NotFoundError|Action:|操作提示/);
            assert.deepEqual(await storage(),slots);
            console.log(english?'en':'zh',text,sha(JSON.stringify(slots)));
        };
        await inputs.first().setInputFiles({name:'empty.json',mimeType:'application/json',buffer:Buffer.alloc(0)});
        await verifyFailure(notice,'8 MB');
        await failOnce('text');
        await inputs.first().setInputFiles(payload(after));
        await verifyFailure(notice,retry);
        assert.equal(await inputs.first().inputValue(),'');
        await failOnce('arrayBuffer');
        await inputs.last().setInputFiles(payload(originals['0.16.4'].loss));
        await verifyFailure(page.locator('.migration-flow[data-step=failed] [role=alert]'),retry);
        await click('.migration-flow button.primary');await show('[data-step=review]');
        await click('[data-cancel-migration]');await hide('.legacy-dialog');
        assert.deepEqual(await storage(),slots);
        await inputs.first().setInputFiles(payload(after));
        await waitForReading(async()=>JSON.parse((await storage()).auto.text).stateHash===after.stateHash,
            'autosave after valid import');
        const doc=await saved();
        assert.equal(doc.stateHash,after.stateHash);
        assert.deepEqual(doc.commands,after.commands);
        assert.deepEqual((await storage())['manual-1'],slots['manual-1']);
        console.log('preview cancelled, readable file imported',doc.stateHash);
    }
});
