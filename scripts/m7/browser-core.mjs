// Isolated loopback runner. Only the probe, its pinned legacy workers and
// the deliberately supplied replay data are accessible on this ephemeral origin.
import {createRequire} from 'node:module';
import {homedir} from 'node:os';
import {readFileSync,existsSync,readdirSync,mkdirSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {createServer} from 'node:http';
import {once} from 'node:events';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';

const require=createRequire(new URL('../../apps/web/package.json',import.meta.url));
const local=resolve('harness/m7/0210/.scratch/browsers');
if(existsSync(local))process.env.PLAYWRIGHT_BROWSERS_PATH??=local;
export const playwright=require(process.env.M7_PLAYWRIGHT??join(homedir(),'.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright'));
export async function probeBundle(entry,plugins=[],name='M7Probe'){
    const {build}=await import(pathToFileURL(require.resolve('vite')));
    const result=await build({configFile:false,logLevel:'error',publicDir:false,plugins,
        build:{target:'es2022',write:false,minify:false,lib:{entry:resolve(entry),formats:['iife'],name}}});
    const files=(Array.isArray(result)?result[0]:result).output;
    assert.equal(files.length,1);
    return files[0].code;
}
// Expose only the already-built migration host and its relative static ESM
// dependencies. This exercises the production deadline and Blob worker with
// no build patches, service worker, real profile or UI navigation.
export function legacyHost(){
    const root='apps/web/dist/assets/';
    const hosts=readdirSync(root).filter(x=>/^legacy-export-host-[\w-]+\.js$/.test(x));
    assert.equal(hosts.length,1,'pnpm build must produce one legacy host');
    const assets=new Map();
    function visit(file){
        assert.match(file,/^[\w.-]+\.js$/);
        const url='/assets/'+file;
        if(assets.has(url))return url;
        const code=readFileSync(root+file,'utf8');
        assets.set(url,code);
        for(const [,dep] of code.matchAll(/\b(?:from|import)\s*["']\.\/([\w.-]+\.js)["']/g))visit(dep);
        return url;
    }
    return {url:visit(hosts[0]),assets};
}
export async function runBrowsers(entry,handler,extra=new Map(),concurrent=false){
    const manifest=JSON.parse(readFileSync('apps/web/dist/offline-assets.json'));
    const probe=await probeBundle(entry);
    const files=new Map([['/probe.js',probe],...extra]);
    for(const {path} of manifest.legacy)files.set('/'+path,readFileSync('apps/web/dist/'+path));
    const server=createServer((req,res)=>{
        const main=req.url==='/';
        if(req.method!=='GET'||!main&&!files.has(req.url)){res.writeHead(404);res.end();return;}
        res.setHeader('Content-Type',main?'text/html;charset=utf-8':'text/javascript;charset=utf-8');
        res.setHeader('Content-Security-Policy',"default-src 'self'; worker-src 'self' blob:; img-src data:");
        res.end(main?'<!doctype html><link rel="icon" href="data:,"><script src="/probe.js"></script>':files.get(req.url));
    });
    server.listen(0,'127.0.0.1');
    await once(server,'listening');
    const results={};
    try{
        async function run(name){
            const logDir=resolve('harness/m7/0210/.scratch');
            mkdirSync(logDir,{recursive:true});
            const browser=await playwright[name].launch({headless:true,
                ...(name==='chromium'?{env:{...process.env,CHROME_LOG_FILE:join(logDir,'chromium.log')},
                    args:['--log-file='+join(logDir,'chromium.log')]}:{})});
            const errors=[];
            try{
                const page=await browser.newPage();
                page.on('pageerror',err=>errors.push(err.message));
                page.on('requestfailed',r=>errors.push(r.failure()?.errorText??r.url()));
                await page.goto('http://127.0.0.1:'+server.address().port+'/');
                const report=await handler(page,name,manifest);
                assert.deepEqual(errors,[]);
                results[name]={version:browser.version(),...report};
            }finally{await browser.close();}
        }
        if(concurrent)await Promise.all(['chromium','webkit'].map(run));
        else for(const name of ['chromium','webkit'])await run(name);
    }finally{server.close();}
    return results;
}
