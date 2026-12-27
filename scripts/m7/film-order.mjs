import {browserLab,tab,row,manifest,store,out,screenshot} from './lab.mjs';
import {enterFor,create,find} from './seasons.mjs';
import {decide,last} from './cross-cups.mjs';
import {halfReady,saveState} from './match-tools.mjs';
import assert from 'node:assert/strict';

await browserLab(async lab=>{
    const fixture=find('machine'),g=create(fixture),entry=enterFor(fixture);
    g.send(entry);
    const v=await tab(lab,{width:390,height:844,still:false,rows:[row('auto',g.snapshot())]});
    const {page,errors,warnings}=v;
    try{
        await halfReady(page);
        // Queue reads inside a bounded, disposable IDB transaction. This delays
        // the real autosave without replacing the coordinator or its worker.
        await page.evaluate(()=>new Promise((resolve,reject)=>{
            const req=indexedDB.open('out-of-tokens-office-2',1);
            req.onerror=()=>reject(req.error);
            req.onsuccess=()=>{
                const db=req.result,tx=db.transaction('slots','readwrite'),store=tx.objectStore('slots');
                const start=performance.now(),seen=[];
                tx.oncomplete=()=>{db.close();window.unlockAt=Math.round(performance.now()-start);};
                const reader=()=>{
                    if(performance.now()-start<1400)store.get('never-written').onsuccess=reader;
                };
                reader();
                const observer=new MutationObserver(()=>{
                    const tag=document.querySelector('.arena-hall, .arena-film, [data-keepsake], [data-guest]');
                    if(tag&&seen.at(-1)?.screen!==tag.className)
                        seen.push({screen:tag.className,at:Math.round(performance.now()-start),stage:tag.dataset.stage});
                });
                observer.observe(document.querySelector('.arena-room'),{subtree:true,childList:true});
                window.readBeforeFilm=()=>{observer.disconnect();return {seen,unlockAt:window.unlockAt};};
                resolve();
            };
        }));
        await page.locator('[data-move=greed]').click();g.send(decide(g,'greed'));
        await page.waitForTimeout(350);
        await screenshot(page,'while-saving');
        await page.locator('.arena-film').waitFor();
        const saved=await saveState(page,g);
        const {seen,unlockAt}=await page.evaluate(()=>window.readBeforeFilm());
        const receipt=last(g);
        await page.locator('[data-skip-arena]').click();
        await page.locator('[data-guest="'+receipt.end.guest+'"]').waitFor();
        store(out+'/film-order.json',{key:manifest.key,browser:lab.version,entry,seen,unlockAt,saved,errors,warnings});
        console.log({seen,unlockAt});
        assert.deepEqual(errors,[]);assert.deepEqual(warnings,[]);
        assert.equal(seen[0].screen,'arena-film');
        assert.equal(seen[0].stage,'0');
        assert(seen[0].at<unlockAt);
        assert(!seen.some(s=>s.screen.includes('arena-hall')));
    }finally{await v.close();}
});
