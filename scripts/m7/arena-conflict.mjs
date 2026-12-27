import assert from 'node:assert/strict';
import {browserLab,tab,row,store,manifest,out,slots,screenshot} from './lab.mjs';
import {saveState,enroll,halfReady,inspect,fail} from './match-tools.mjs';
import {entry,paid} from './cross-cups.mjs';

await browserLab(async lab=>{
    const g=paid();
    const auto=row('auto',g.snapshot());
    const v=await tab(lab,{width:390,height:844,english:true,rows:[auto]});
    const {page,errors,warnings}=v;
    try{
        const cmd=entry('bridge','full');
        await enroll(page,cmd);
        const other={...auto,revision:auto.revision+1};
        await slots(page,[other]);
        await page.locator('[data-enter-arena]').click();g.send(cmd);
        await halfReady(page);
        const warning=await page.locator('.arena-warning').innerText();
        assert.match(warning,/in memory/);
        assert.doesNotMatch(await page.locator('[data-arena-save]').innerText(),/^Saved/);
        assert.deepEqual((await slots(page)).auto,other);
        const hud=await inspect(page,'autosave-conflict');
        await page.locator('.arena-warning button').click();
        await page.locator('.save-row[data-slot="manual-1"] button[aria-label^="Save"]').click();
        const backup=await saveState(page,g,'manual-1');
        assert.deepEqual((await slots(page)).auto,other);
        assert.deepEqual(errors,[]);assert.deepEqual(warnings,[]);
        store(out+'/autosave-conflict.json',{key:manifest.key,browser:lab.version,otherRevision:other.revision,autoUnchanged:true,warning,hud,backup,errors,warnings});
        console.log(warning,backup);
    }catch(e){
        await fail(v,'autosave-conflict',e);
    }finally{await v.close();}
});
