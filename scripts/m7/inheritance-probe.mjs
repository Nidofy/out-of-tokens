import {BrowserSaves,GameSession} from '../../packages/oot-platform/dist/index.js';
import {digestText,hashBrowser,restoreBrowser} from '../../packages/oot-persistence/dist/browser.js';

import {continueImport} from './continue-import.mjs';

let content,previewLegacy,auto;
export async function initialize(c,url){
    content=c;
    ({previewLegacy}=await import(/* @vite-ignore */ url));
    auto=await new GameSession(c,730001,'current').exportSave();
}
export async function convert(text){
    const name='m7-inherit-'+crypto.randomUUID();
    const db=new BrowserSaves(name);
    let preview;
    try{
        await db.write('auto',auto,0,'boundary',{lineageId:'current'});
        const before=await db.read('auto');
        const start=performance.now();
        preview=await previewLegacy(content,text,{saves:db,current:()=>true,signal:new AbortController().signal});
        const ready=performance.now();
        const {converted,timeoutMs}=preview;
        await preview.confirm('manual-1');
        const confirmed=performance.now();
        const put=()=>db.writeMigration('manual-1',converted,'imported',text,()=>true,new AbortController().signal);
        let conflict=false;
        try{await put();}catch(e){conflict=e.message==='SAVE_CONFLICT';}
        const stored=await db.read('manual-1');
        if(!conflict||stored.text!==converted||stored.revision!==1)throw Error('MANUAL_OVERWRITE');
        const restored=await restoreBrowser(content,stored.text);
        const game=new GameSession(content,730002);
        await game.importSave(stored.text);
        const receipts=game.getExperienceView().receipts;
        const continued=await continueImport(content,game);
        const manual=await db.read('manual-1');
        if(stored.text!==manual.text||stored.revision!==manual.revision)throw Error('MANUAL_CHANGED');
        if(JSON.stringify(before)!==JSON.stringify(await db.read('auto'))||await db.read('backup-1'))throw Error('AUTO_CHANGED');
        return {continued,timing:{timeoutMs,prepareMs:Math.round(ready-start),confirmMs:Math.round(confirmed-ready)},proof:{bytes:new TextEncoder().encode(stored.text).length,targetHash:await hashBrowser(restored.state),textHash:await digestText(stored.text),
            receiptHash:await hashBrowser(receipts),receipts:receipts.length}};
    }finally{
        preview?.dispose();
        await db.close();
        await new Promise((resolve,reject)=>{
            const deletion=indexedDB.deleteDatabase(name);
            deletion.onsuccess=()=>resolve();
            deletion.onerror=()=>reject(deletion.error);
        });
    }
}
