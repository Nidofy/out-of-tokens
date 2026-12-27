import {createRequire} from 'node:module';
import {Worker} from 'node:worker_threads';
import {pathToFileURL} from 'node:url';
import {existsSync,readFileSync,writeFileSync} from 'node:fs';
import {compileLegacy} from '../../tools/m6-legacy-export/build.mjs';
import {legacySources} from '../../packages/oot-persistence/dist/browser.js';
import {convertLegacyNode,hash,restore} from '../../packages/oot-persistence/dist/index.js';
import {episode,cash} from '../../apps/sim-cli/dist/city-episode.js';
import {createInitialState} from '../../packages/oot-core/dist/index.js';
import {loadCityCandidate,loadLivingCityContent} from '../../packages/oot-content/dist/index.js';
import assert from 'node:assert/strict';
const {build}=await import(pathToFileURL(createRequire(new URL('../../apps/web/package.json',import.meta.url)).resolve('vite')));
const c=loadCityCandidate();
const commands=[
    {type:'accept',job:'0-0'},
    {type:'assign',job:'0-0',team:[{character:'qwen',role:'worker',mode:'local'}]},
    {type:'advance'}
];
for(const row of legacySources.filter(row=>row.mapping===3)){
    const {code}=await compileLegacy(build,process.cwd(),row,true);
    const worker=new Worker("const {parentPort}=require('node:worker_threads');globalThis.self=globalThis;"+
        "self.postMessage=x=>parentPort.postMessage(x);parentPort.on('message',data=>self.onmessage({data}));\n"+code,{eval:true,execArgv:[]});
    try{
        const source=await new Promise((resolve,reject)=>{
            worker.once('message',resolve);worker.once('error',reject);worker.postMessage({seed:730003,commands});
        });
        const text=JSON.stringify(JSON.parse(source));
        const {state,baseSnapshot,converted}=await convertLegacyNode(c,text);
        const original=baseSnapshot.v2.fullState;
        assert.equal(hash(original),JSON.parse(text).stateHash);
        const expected=structuredClone(original.jobs);
        if(c.campaign.studio&&!original.campaign.studio){
            const order=original.ledger.findIndex(r=>r.reason==='advance:0-0');
            assert(order>=0);
            Object.assign(expected[0],{credits:['qwen'],acceptedOrder:order});
        }
        assert.deepEqual(state.jobs,expected);
        assert.deepEqual(state.campaign.office.reservations,original.campaign.office.reservations);
        assert.deepEqual(restore(c,converted).state,state);
        const file='harness/m7/source-'+row.sourceEngine+'.json';
        if(process.argv.includes('--write'))writeFileSync(file,text+'\n');
        else assert.equal(text,readFileSync(file,'utf8').trim());
        if(row.sourceEngine==='0.17.5'){
            const step={type:'advance'},job='4-4',target='harness/m7/0180/source-retainer.json';
            const team=['qwen','bluewhale','llama'].map((character,i)=>({character,role:i<2?'worker':'reviewer',mode:'cloud'}));
            const log=[step,step,step,step,{type:'clarify',job,character:'mistral'},step,{type:'accept',job},
                {type:'assign',job,team},step,{type:'choose',index:0},step,step,step,step,{type:'deliver',job}];
            const saved=await new Promise((resolve,reject)=>{
                worker.once('message',resolve);worker.once('error',reject);worker.postMessage({seed:730050,commands:log});
            });
            const {state}=await convertLegacyNode(c,saved);
            const renewal=state.jobs.find(j=>j.id===job);
            assert.equal(renewal.status,'waiting');
            assert.deepEqual(renewal.previousCrew,team.map(m=>m.character));
            if(!existsSync(target)&&process.argv.includes('--write'))writeFileSync(target,saved.trim()+'\n');
            assert.equal(readFileSync(target,'utf8').trim(),saved.trim());
            console.log('Renewal',renewal.template,renewal.phase,renewal.resumeAt,renewal.previousCrew);
        }
        if(row.sourceEngine==='0.17.1'){
            const target='harness/m7/0175/source-review.json',seed=730007,old=loadLivingCityContent();
            const log=existsSync(target)?JSON.parse(readFileSync(target)).commands:
                episode(old,{state:createInitialState(old,seed),prefix:[],inSlot:0},30,cash).commands.slice(0,17);
            const saved=await new Promise((resolve,reject)=>{
                worker.once('message',resolve);worker.once('error',reject);worker.postMessage({seed,commands:log});
            });
            const {baseSnapshot}=await convertLegacyNode(c,saved);
            const {memory}=baseSnapshot.v2;
            assert.equal(memory.receipts.length,1);
            assert(memory.open.some(([key])=>key==='0-3:0'));
            if(!existsSync(target)&&process.argv.includes('--write'))writeFileSync(target,saved.trim()+'\n');
            assert.equal(readFileSync(target,'utf8').trim(),saved.trim());
            console.log('Restored original journal',memory.receipts[0].versionNames,JSON.stringify(memory.open));
        }
        console.log(row.sourceEngine,'→',state.engineVersion,original.jobs[0].status,hash(state));
    }finally{await worker.terminate()}
}
