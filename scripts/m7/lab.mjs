// Local Chromium only, a disposable browser profile, an ephemeral HTTP port,
// a closed static inventory and the same CSP used by the local Web release.
import {createServer} from 'node:http';
import {once} from 'node:events';
import {createRequire} from 'node:module';
import {readFileSync,mkdirSync,writeFileSync} from 'node:fs';
import {extname,join,resolve,dirname} from 'node:path';
import {homedir} from 'node:os';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {loadCityCandidate} from '../../packages/oot-content/dist/index.js';
import {createInitialState,dispatchCommand} from '../../packages/oot-core/dist/index.js';
import {hash,restore,save} from '../../packages/oot-persistence/dist/index.js';
import {episode,cash,chapterStarts} from '../../apps/sim-cli/dist/city-episode.js';

const require=createRequire(import.meta.url);
const {chromium}=require(process.env.M7_PLAYWRIGHT??join(homedir(),'.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright'));
export const sha=b=>createHash('sha256').update(b).digest('hex');
export const json=f=>JSON.parse(readFileSync(f,'utf8'));
export const store=(f,data)=>{mkdirSync(dirname(f),{recursive:true});writeFileSync(f,JSON.stringify(data,null,2)+'\n');};
export const c=loadCityCandidate();
export const manifest=json('apps/web/dist/offline-assets.json');
export const out=process.env.M7_OUT??'../m7-test-browser';
const types={'.js':'text/javascript','.css':'text/css','.html':'text/html; charset=utf-8','.json':'application/json',
    '.webmanifest':'application/manifest+json','.svg':'image/svg+xml','.webp':'image/webp','.png':'image/png',
    '.opus':'audio/ogg; codecs=opus','.ogg':'audio/ogg','.woff2':'font/woff2','.jpg':'image/jpeg','.txt':'text/plain','.woff':'font/woff'};
const csp=readFileSync('scripts/m7/start.mjs','utf8').match(/const csp="([^"]+)"/)[1];
export function game(seed,commands=[]){
    let state=createInitialState(c,seed);
    const log=[];
    function send(cmd){
        const result=dispatchCommand(state,cmd,c);
        assert.equal(result.error,null,JSON.stringify([cmd,state.absoluteSlot,result.error]));
        state=result.state;log.push(cmd);return state;
    }
    function snapshot(){
        const text=save(c,seed,log,state);
        assert.equal(hash(restore(c,text).state),hash(state));
        return text;
    }
    commands.forEach(send);
    return {get state(){return state;},log,send,snapshot};
}
export function chapter(seed,number){
    const s=createInitialState(c,seed);
    if(!number)return game(seed);
    const {starts,run}=chapterStarts(c,s,number);
    assert(starts.has(number),JSON.stringify([number,run.reason,run.state.absoluteSlot,run.error]));
    return game(seed,starts.get(number).prefix);
}
export function opening(seed,n){
    const run=episode(c,{state:createInitialState(c,seed),prefix:[],inSlot:0},n,cash);
    assert.equal(run.error,null);return game(seed,run.commands);
}
function source(dir){
    const meta=json(join(dir,'offline-assets.json'));
    const files=new Set([...meta.assets,'sw.js','offline-assets.json']);
    return {dir,files,meta};
}
const current=source(resolve('apps/web/dist'));
export async function serve(){
    let src=current,online=true;
    let workerGate;
    const requests=[];
    const server=createServer(async(req,res)=>{
        const url=new URL(req.url,'http://127.0.0.1/');
        const file=url.pathname.slice(1)||'index.html';
        if(file==='sw.js'&&workerGate)await workerGate;
        if(!online){req.socket.destroy();return;}
        if(file==='probe.html'){
            res.writeHead(200,{'Content-Type':types['.html'],'Cache-Control':'no-store'});
            return res.end('<!doctype html><title>Local blank probe</title><link rel="icon" href="data:,">');
        }
        if(req.method!=='GET'||!src.files.has(file)){
            requests.push({file,status:404,bytes:0});res.writeHead(404);return res.end();
        }
        const data=readFileSync(join(src.dir,file));
        requests.push({file,status:200,bytes:data.length});
        res.writeHead(200,{'Content-Type':types[extname(file)],'Content-Length':data.length,
            'Content-Security-Policy':csp,'X-Content-Type-Options':'nosniff','Cache-Control':'no-cache'});
        res.end(data);
    });
    server.listen(0,'127.0.0.1');await once(server,'listening');
    const url='http://127.0.0.1:'+server.address().port+'/';
    return {url,requests,setOnline(v){online=v;},use(dir){src=dir?source(resolve(dir)):current;return src.meta;},
        delayWorker(){let release;workerGate=new Promise(resolve=>{release=resolve;});return release;},
        async close(){const finish=once(server,'close');server.close();server.closeAllConnections();await finish;}};
}
export async function browserLab(test){
    const host=await serve();
    let browser;
    try{
        const log=resolve('harness/m7/0210/.scratch','lab-'+process.pid+'.log');
        mkdirSync(dirname(log),{recursive:true});
        browser=await chromium.launch({channel:process.env.M7_CHANNEL??'chrome',headless:true,
            env:{...process.env,CHROME_LOG_FILE:log},args:['--enable-unsafe-swiftshader','--log-file='+log]});
        await test({browser,host,version:browser.version()});
    }finally{await browser?.close();await host.close();}
}
export const row=(id,text)=>({id,revision:1,text,meta:{lineageId:'m7-lab-'+id},savedAt:1780000000000});
export const slots=(page,rows=[])=>page.evaluate(rows=>new Promise((resolve,reject)=>{
    const req=indexedDB.open('out-of-tokens-office-2',1);
    req.onupgradeneeded=()=>req.result.createObjectStore('slots',{keyPath:'id'});
    req.onerror=()=>reject(req.error);
    req.onsuccess=()=>{
        const db=req.result,tx=db.transaction('slots',rows.length?'readwrite':'readonly'),s=tx.objectStore('slots');
        for(const r of rows)s.put(r);
        const read=s.getAll();
        tx.oncomplete=()=>{db.close();resolve(Object.fromEntries(read.result.map(r=>[r.id,r])))};
        tx.onabort=()=>reject(tx.error);
    };
}),rows);
// The result strip can render while the previous save is still on disk.
// Observe the IndexedDB commit and independently restore the expected state.
export async function waitForAutosave(page,expected){
    for(let n=0;n<150;n++){
        const raw=(await slots(page)).auto?.text;
        if(raw&&JSON.parse(raw).stateHash===expected){
            const saved=restore(c,raw);
            assert.equal(hash(saved.state),expected);
            return saved;
        }
        await page.waitForTimeout(80);
    }
    throw Error('Autosave did not persist '+expected+' '+(await page.locator('body').innerText()).slice(-420));
}
export async function tab(lab,{width=1280,height=720,english=false,dark=false,still=true,sw=true,rows=[],go=true,touch=width<500}={}){
    const {browser,host}=lab;
    const ctx=await browser.newContext({viewport:{width,height},deviceScaleFactor:1,isMobile:width<500,hasTouch:touch,
        locale:english?'en-US':'zh-CN',serviceWorkers:sw?'allow':'block'});
    const page=await ctx.newPage(),errors=[],warnings=[];
    page.setDefaultTimeout(10000);
    page.on('pageerror',e=>errors.push(e.message.slice(0,500)));
    page.on('console',m=>{
        if(m.type()==='error'||/Content Security Policy|Content-Security-Policy/.test(m.text()))errors.push(m.text().slice(0,500)+' '+(m.location()?.url??''));
        else if(m.type()==='warning')warnings.push(m.text().slice(0,150));
    });
    await page.goto(host.url+'probe.html');
    if(rows.length)await slots(page,rows);
    await page.evaluate(({english,dark,still})=>{
        for(const [k,v] of Object.entries({locale:english,theme:dark,motion:still}))localStorage.setItem('oot-display-'+k,v?'1':'0');
    },{english,dark,still});
    async function ready(){await page.locator('.studio-app').waitFor();await page.locator('.workshop canvas').first().waitFor();}
    async function start(){await page.goto(host.url);await ready();}
    if(go)await start();
    return {ctx,page,errors,warnings,ready,start,async close(){await ctx.close();}};
}
export const textButtons=page=>page.locator('button:visible').evaluateAll(list=>list.map(b=>[b.className,b.innerText.slice(0,32),b.ariaLabel].filter(Boolean).join(' ')));
export const screenshot=async(page,name,opt={})=>{
    if(process.env.M7_CAPTURE&&!new RegExp(process.env.M7_CAPTURE).test(name))return;
    mkdirSync(out,{recursive:true});
    return page.screenshot({path:join(out,name+'.jpg'),type:'jpeg',quality:87,...opt});
};
export async function assertLayout(page){
    await page.evaluate(()=>document.fonts.ready);
    const stats=await page.evaluate(()=>({
        width:innerWidth,overflow:Math.max(0,document.documentElement.scrollWidth-innerWidth),
        broken:[...document.images].filter(img=>img.getClientRects().length&&img.currentSrc&&img.complete&&img.naturalWidth===0).map(i=>i.src),
        dialogs:[...document.querySelectorAll('dialog[open]')].map(d=>Math.max(0,d.scrollWidth-d.clientWidth))
    }));
    assert.equal(stats.overflow,0);
    assert.deepEqual(stats.broken,[]);
    assert(stats.dialogs.every(n=>n<=2),JSON.stringify(stats));
    return stats;
}
