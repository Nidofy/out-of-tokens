import {legacyRequest,verifyLegacyAsset,finishLegacy,hashBrowser,hashRulesBrowser} from 'oot-persistence/browser';
import type {LegacyAsset} from 'oot-persistence/browser';
import type {BrowserSaves,StoredSave,manualSlots} from 'oot-platform';
import type {Content} from 'oot-core';
import {runIsolated} from './legacy-export-worker.js';

declare const __OOT_LEGACY__:LegacyAsset[];
interface Context {
    saves:BrowserSaves;
    current:()=>boolean;
    signal:AbortSignal;
    timeoutMs?:number;
    resourceError?:'VERIFIER_UNAVAILABLE';
    repair?:boolean;
}

// The longest native routes replay thousands of commands and can
// exceed the normal deadline even though the JSON is compact. Keep the
// explicit test/host limit and all identity checks for both classes.
export const migrationDeadline=(commands:number)=>commands>=10000?60000:15000;

// The build embeds the trusted rows. No asset URL or digest comes from the save.
export async function previewLegacy(c:Content,input:StoredSave|string,context:Context){
    const controller=navigator.serviceWorker?.controller;
    const buildKey=()=>JSON.stringify([import.meta.url,c.version,__OOT_LEGACY__]);
    const key=buildKey();
    const original=structuredClone(input),text=typeof original==='string'?original:original.text;
    const task=new AbortController(),{signal}=task;
    const cancel=()=>task.abort(Error('MIGRATION_STALE'));
    const timeout=()=>task.abort(Error('MIGRATION_TIMEOUT'));
    const started=performance.now();
    let timeoutMs=context.timeoutMs??migrationDeadline(0);
    let timer=setTimeout(timeout,timeoutMs);
    const current=()=>!signal.aborted&&!context.signal.aborted&&context.current()&&controller===navigator.serviceWorker?.controller&&key===buildKey();
    const dispose=()=>{
        clearTimeout(timer);
        context.signal.removeEventListener('abort',cancel);
        navigator.serviceWorker?.removeEventListener('controllerchange',cancel);
        cancel();
    };
    const check=()=>{signal.throwIfAborted();if(!current())throw Error('MIGRATION_STALE')};
    const unchanged=async ()=>{
        if(typeof original!=='string'){
            const live=await context.saves.read(original.id);
            if(!live||live.revision!==original.revision||live.text!==original.text||
                live.meta?.lineageId!==original.meta?.lineageId||
                Object.hasOwn(live.meta??{},'lineageId')!==Object.hasOwn(original.meta??{},'lineageId'))throw Error('SAVE_CONFLICT');
        }
        check();
    };
    context.signal.addEventListener('abort',cancel,{once:true});
    navigator.serviceWorker?.addEventListener('controllerchange',cancel,{once:true});
    try{
        await unchanged();
        const [request,contentHash,rulesHash]=await Promise.all([
            legacyRequest(c,text,crypto.randomUUID()),hashBrowser(c),hashRulesBrowser(c)
        ]);
        // legacyRequest has already validated the file and command array.
        const commandCount=(JSON.parse(request.text) as {commands:unknown[]}).commands.length;
        if(context.timeoutMs===undefined&&migrationDeadline(commandCount)>migrationDeadline(0)){
            clearTimeout(timer);
            timeoutMs=migrationDeadline(commandCount);
            timer=setTimeout(timeout,Math.max(0,timeoutMs-(performance.now()-started)));
        }
        const asset=__OOT_LEGACY__.find(x=>x.sourceSHA===request.source.sourceSHA);
        if(!asset)throw Error('VERIFIER_UNAVAILABLE');
        async function checkBuild(){
            if(contentHash!==await hashBrowser(c)||rulesHash!==await hashRulesBrowser(c))throw Error('MIGRATION_STALE');
            await unchanged();
        }
        check();
        const url=new URL(asset.path,document.baseURI);
        // Only an explicit retry after a bad digest bypasses the cached verifier.
        // SRI also protects the SW's network refill. The host still checks the complete identity below.
        const repair=context.repair?{cache:'reload' as const,
            integrity:'sha256-'+btoa(String.fromCharCode(...asset.hash.match(/../g)!.map(h=>parseInt(h,16))))}:{};
        const response=await fetch(url,{signal,mode:'same-origin',redirect:'error',...repair}).catch(()=>{throw Error(context.resourceError??'MIGRATION_UNAVAILABLE')});
        if(!response.ok)throw Error(context.resourceError??'MIGRATION_UNAVAILABLE');
        const bytes=await response.arrayBuffer();
        await verifyLegacyAsset(request.source,asset,bytes);
        check();
        const reply=await runIsolated(bytes,request,signal);
        await checkBuild();
        const {baseSnapshot,converted,snapshotHash}=await finishLegacy(c,request,reply);
        await checkBuild();
        clearTimeout(timer);
        let claimed=false;
        return {baseSnapshot,snapshotHash,converted,dispose,timeoutMs,requestId:request.requestId,
            async confirm(target:typeof manualSlots[number]){
                if(claimed)throw Error('MIGRATION_STALE');
                claimed=true;
                try{
                    await checkBuild();
                    return await context.saves.writeMigration(target,converted,crypto.randomUUID(),original,current,signal);
                }finally{dispose()}
            }};
    }catch(error){
        const reason=signal.aborted?signal.reason:error;
        dispose();throw reason;
    }
}
