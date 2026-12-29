import {BrowserSaves,GameSession} from '../../packages/oot-platform/dist/index.js';
import {digestText,finishLegacy,hashBrowser,legacyRequest,restoreBrowser,verifyLegacyAsset} from '../../packages/oot-persistence/dist/browser.js';

let content,assets,auto;
export async function initialize(c,manifest){
    content=c;
    assets=manifest;
    auto=await new GameSession(c,730001,'current').exportSave();
}
export async function convert(text){
    const request=await legacyRequest(content,text,crypto.randomUUID());
    const asset=assets.find(a=>a.sourceSHA===request.source.sourceSHA);
    const url='/'+asset.path;
    await verifyLegacyAsset(request.source,asset,await (await fetch(url)).arrayBuffer());
    const db=new BrowserSaves('m7-inherit-'+request.requestId);
    const worker=new Worker(url);
    try{
        await db.write('auto',auto,0,'boundary',{lineageId:'current'});
        const before=await db.read('auto');
        const reply=await new Promise((resolve,reject)=>{
            const timer=setTimeout(()=>reject(Error('WORKER_TIMEOUT')),90000);
            worker.onmessage=e=>{clearTimeout(timer);resolve(e.data);};
            worker.onerror=e=>{clearTimeout(timer);reject(Error(e.message));};
            worker.postMessage(request);
        });
        const {converted}=await finishLegacy(content,request,reply);
        const put=()=>db.writeMigration('manual-1',converted,'imported',text,()=>true,new AbortController().signal);
        await put();
        let conflict=false;
        try{await put();}catch(e){conflict=e.message==='SAVE_CONFLICT';}
        const stored=await db.read('manual-1');
        if(!conflict||stored.text!==converted||stored.revision!==1)throw Error('MANUAL_OVERWRITE');
        const restored=await restoreBrowser(content,stored.text);
        const game=new GameSession(content,730002);
        await game.importSave(stored.text);
        const receipts=game.getExperienceView().receipts;
        if(JSON.stringify(before)!==JSON.stringify(await db.read('auto'))||await db.read('backup-1'))throw Error('AUTO_CHANGED');
        return {bytes:new TextEncoder().encode(stored.text).length,targetHash:await hashBrowser(restored.state),textHash:await digestText(stored.text),
            receiptHash:await hashBrowser(receipts),receipts:receipts.length};
    }finally{
        worker.terminate();
        await db.close();
        await new Promise((resolve,reject)=>{
            const deletion=indexedDB.deleteDatabase('m7-inherit-'+request.requestId);
            deletion.onsuccess=()=>resolve();
            deletion.onerror=()=>reject(deletion.error);
        });
    }
}
