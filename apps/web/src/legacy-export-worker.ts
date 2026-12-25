import type {LegacyRequest,LegacyResponse} from 'oot-persistence/browser';

export function runIsolated(bytes:ArrayBuffer,request:LegacyRequest,signal:AbortSignal){
    return new Promise<LegacyResponse>((resolve,reject)=>{
        signal.throwIfAborted();
        const url=URL.createObjectURL(new Blob([bytes],{type:'text/javascript'}));
        let worker:Worker|undefined;
        const close=()=>{
            worker?.terminate();
            URL.revokeObjectURL(url);
            signal.removeEventListener('abort',cancel);
        };
        const cancel=()=>{close();reject(signal.reason)};
        const fail=()=>{close();reject(Error('MIGRATION_UNAVAILABLE'))};
        try{
            worker=new Worker(url);
            signal.addEventListener('abort',cancel,{once:true});
            worker.onmessage=e=>{close();resolve(e.data)};
            worker.onerror=worker.onmessageerror=fail;
            worker.postMessage(request);
        }catch{fail()}
    });
}
