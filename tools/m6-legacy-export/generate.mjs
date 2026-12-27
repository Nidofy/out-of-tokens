import {createRequire} from 'node:module';
import {Worker} from 'node:worker_threads';
import {pathToFileURL} from 'node:url';
import {readFileSync,writeFileSync} from 'node:fs';
import {compileLegacy} from './build.mjs';
import {legacySources} from '../../packages/oot-persistence/dist/browser.js';
import {convertLegacyNode,hash} from '../../packages/oot-persistence/dist/index.js';
import {loadCityCandidate} from '../../packages/oot-content/dist/index.js';
const {build}=await import(pathToFileURL(createRequire(new URL('../../apps/web/package.json',import.meta.url)).resolve('vite')));
const {seed,commands}=JSON.parse(readFileSync('apps/sim-cli/fixtures/commission-natural-build-2.json','utf8'));
const loan=amount=>({type:'loan',amount});
const idle=n=>[3,[...Array.from({length:n},()=>({type:'advance'})),loan(1000)]];
const branch=(id,win)=>[seed,[...commands,{type:'campaign',action:'bid',id,target:'budget'},...(win?[{type:'accept',job:id}]:[])]];
const examples={win:branch('124-2',true),loss:branch('124-1',false),week:idle(27),debt:idle(55),advance:[1,[loan(5000),{type:'accept',job:'0-0'}]]};
const fixture={},c=loadCityCandidate();
for(const row of legacySources.filter(row=>row.mapping===2)){
    const {code}=await compileLegacy(build,process.cwd(),row,true);
    const worker=new Worker("const {parentPort}=require('node:worker_threads');globalThis.self=globalThis;"+
        "self.postMessage=x=>parentPort.postMessage(x);parentPort.on('message',data=>self.onmessage({data}));\n"+code,{eval:true,execArgv:[]});
    const out=fixture[row.sourceEngine]={};
    try{
        for(const [name,[seed,commands]] of Object.entries(examples)){
            const source=await new Promise((resolve,reject)=>{
                worker.once('message',resolve);worker.once('error',reject);worker.postMessage({seed,commands});
            });
            const text=JSON.stringify(JSON.parse(source));
            const {state,baseSnapshot}=await convertLegacyNode(c,text);
            const v=baseSnapshot.v2;
            console.log(row.sourceEngine,name,v.sourceAbsoluteSlot,v.cashCents,v.advanceCents,v.netCents,v.legacyWin,hash(state));
            out[name]=JSON.parse(text);
        }
    }finally{await worker.terminate()}
}
const data=JSON.stringify(fixture)+'\n',target=new URL('./fixtures.json',import.meta.url);
if(process.argv.includes('--write'))writeFileSync(target,data);
else if(readFileSync(target,'utf8').replaceAll('\r','')!==data)throw Error('LEGACY_FIXTURE_DRIFT');
