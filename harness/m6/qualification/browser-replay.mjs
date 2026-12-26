// node browser-replay.mjs <Node reference directory> <new evidence directory> <chrome|webkit> [pages]
import {mkdirSync,readFileSync,writeFileSync,appendFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {resolve,join} from 'node:path';
import {createRequire} from 'node:module';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
import {browserWindow} from '../scenarios/runtime.mjs';
import {serve} from '../../phase2/vf5-local.mjs';
import {fingerprint} from '../../../apps/sim-cli/dist/city-worker.js';

const src=resolve(process.argv[2]),out=resolve(process.argv[3]),engine=process.argv[4],n=Number(process.argv[5]??1);
assert.ok(Number.isInteger(n)&&n>=1&&n<=12);
const source=file=>readFileSync(join(src,file),'utf8');
const info=JSON.parse(source('manifest.json')),done=JSON.parse(source('completion.json'));
const probe=readFileSync(new URL('./trace.mjs',import.meta.url),'utf8');
assert.equal(fingerprint(probe),info.observer);
const queue=source('journal.jsonl').trim().split(/\r?\n/).map(x=>JSON.parse(x)).sort((a,b)=>a.seed-b.seed);
assert.equal(queue.length,info.request.last-info.request.first+1);
assert.equal(queue.length,done.n);
queue.forEach((r,i)=>assert.equal(r.seed,info.request.first+i));

const {build}=await import(pathToFileURL(createRequire(resolve('apps/web/package.json')).resolve('vite')));
const web=resolve('apps/web');
const built=await build({root:web,configFile:false,publicDir:false,logLevel:'error',
    build:{write:false,target:'es2022',lib:{entry:'x01-browser',formats:['iife'],name:'x01'}},
    plugins:[{name:'x01',enforce:'pre',
        resolveId(id){if(id.endsWith('x01-browser'))return web+'/x01-browser.ts'},
        load(id){if(id.endsWith('x01-browser.ts'))return `
            import {loadCityCandidate} from './src/content';
            import {createInitialState,dispatchCommand,engineVersion} from 'oot-core';
            import {hashBrowser,hashRulesBrowser} from 'oot-persistence/browser';
            ${probe.replace('export async function trace','async function trace')}
            globalThis.setup=async()=>{
                const c=await loadCityCandidate();
                const api={c,createInitialState,dispatchCommand,hash:hashBrowser};
                globalThis.execute=async(seed,text)=>JSON.stringify(await trace(api,seed,JSON.parse(text)));
                return {content:c.version,engineVersion,contentHash:await hashBrowser(c),rulesHash:await hashRulesBrowser(c)};
            };
        `}
    }]});
const code=(Array.isArray(built)?built[0]:built).output[0].code;
const host=await serve({probe:{dir:web,files:{}}});
const put=(name,value)=>writeFileSync(join(out,name+'.json'),JSON.stringify(value,null,2)+'\n',{flag:'wx'});
function compare(expected,actual){
    for(const [i,step] of expected.steps.entries())if(actual.steps[i]!==step)
        return {prefix:i+1,kind:'step',expected:step,actual:actual.steps[i]};
    for(const [i,b] of expected.windows.entries())if(JSON.stringify(actual.windows[i])!==JSON.stringify(b))
        return {prefix:b[0],kind:'window',expected:b,actual:actual.windows[i]};
    return {prefix:expected.steps.length,kind:'length or encoding'};
}
let win,completed=0,steps=0,windows=0;
const errors=[];
try{
    mkdirSync(out);
    win=await browserWindow(engine);
    put('manifest',{...info,browser:win.engine,version:win.version,pages:Math.min(n,queue.length),
        compiled:fingerprint(code),source:fingerprint(source('journal.jsonl'))});
    const before=performance.now();
    async function check(index){
        const page=index?await win.browser.newPage():win.page;
        page.on('pageerror',e=>errors.push(e.message));
        await page.route('**/probe.html',route=>route.fulfill({contentType:'text/html',body:'<title>X01 local</title>'}));
        await page.goto(host.url('probe','slot'+index)+'probe.html');
        await page.addScriptTag({content:code});
        const {content,engineVersion,contentHash,rulesHash}=info;
        assert.deepEqual(await page.evaluate(()=>globalThis.setup()),{content,engineVersion,contentHash,rulesHash});
        while(queue.length){
            const record=queue.shift(),{seed}=record;
            const zip=readFileSync(join(src,'seeds',seed+'.json.gz'));
            assert.equal(fingerprint(zip),record.file);
            const {text,expected,seed:origin}=JSON.parse(gunzipSync(zip));
            assert.equal(origin,seed);assert.equal(fingerprint(text),record.commandText);
            assert.equal(fingerprint(JSON.stringify(expected)),record.trace);
            const started=performance.now();
            const raw=await page.evaluate(({seed,text})=>globalThis.execute(seed,text),{seed,text});
            const digest=fingerprint(raw),elapsed=Math.round(performance.now()-started);
            if(digest!==record.trace){
                const issue=compare(expected,JSON.parse(raw));
                put('mismatch-'+seed,{seed,issue,commands:JSON.parse(text).slice(0,issue.prefix)});
                throw Error('DIVERGENCE '+seed+' '+issue.kind+' '+issue.prefix);
            }
            appendFileSync(join(out,'journal.jsonl'),JSON.stringify({...record,match:true,digest,elapsed})+'\n',{flush:true});
            steps+=record.commands;windows+=record.windows;
            if(++completed%25===0)console.log(win.engine,completed,steps,windows);
        }
    }
    await Promise.all(Array.from({length:Math.min(n,queue.length)},(_,i)=>check(i)));
    assert.deepEqual(errors,[]);
    assert.deepEqual([completed,steps,windows],[done.n,done.commands,done.windows]);
    const summary={engine:win.engine,version:win.version,completed,steps,windows,
        elapsed:Math.round(performance.now()-before),mismatches:0,errors};
    put('completion',summary);console.log(summary);
}finally{await win?.close();await host.close()}
