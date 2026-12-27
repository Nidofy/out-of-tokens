import {createRequire} from 'node:module';
import {Worker} from 'node:worker_threads';
import {pathToFileURL} from 'node:url';
import {compileLegacy} from '../../tools/m6-legacy-export/build.mjs';
import {legacySources} from '../../packages/oot-persistence/dist/browser.js';

export async function withOriginal(engine,run){
    const require=createRequire(new URL('../../apps/web/package.json',import.meta.url));
    const {build}=await import(pathToFileURL(require.resolve('vite')));
    const row=legacySources.find(r=>r.sourceEngine===engine);
    const {code}=await compileLegacy(build,process.cwd(),row,true);
    const worker=new Worker("const {parentPort}=require('node:worker_threads');globalThis.self=globalThis;"+
        "self.postMessage=x=>parentPort.postMessage(x);parentPort.on('message',data=>self.onmessage({data}));\n"+code,
        {eval:true,execArgv:[]});
    const exportGame=(seed,commands)=>new Promise((resolve,reject)=>{
        const error=e=>{worker.off('message',done);reject(e);};
        const done=raw=>{worker.off('error',error);resolve(raw);};
        worker.once('message',done);worker.once('error',error);
        worker.postMessage({seed,commands});
    });
    try{return await run(exportGame,row);}finally{await worker.terminate();}
}
