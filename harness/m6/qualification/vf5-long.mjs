// Isolate post-processing from the foreground measurement. The unchanged
// Phase 2 verifier passes every interval to Math.max. On a 240 Hz display
// that exceeds the default Node main thread's argument stack in 605 s.
import {Worker,workerData,parentPort} from 'node:worker_threads';
import {summarizeLong} from '../../phase2/vf5-metrics.mjs';

if(parentPort&&workerData?.vf5Residency)parentPort.postMessage(summarizeLong(workerData.vf5Residency));

export function residencyVerdict(row){
    return new Promise((resolve,reject)=>{
        const worker=new Worker(new URL(import.meta.url),{
            execArgv:[],workerData:{vf5Residency:row},resourceLimits:{stackSizeMb:16}
        });
        let verdict;
        worker.once('message',result=>{verdict=result});
        worker.once('error',reject);
        worker.once('exit',code=>{
            if(code!==0||!verdict)reject(Error('INCOMPLETE_VF5_RECALC '+code));
            else resolve(verdict);
        });
    });
}
