// Local, read-only Web distribution. No dependency installation or project directory served.
import {createServer} from 'node:http';
import {readFileSync,realpathSync} from 'node:fs';
import {extname,join,resolve,sep} from 'node:path';
import {createHash} from 'node:crypto';
import {spawn} from 'node:child_process';

const nodeMajor=Number(process.versions.node.split('.')[0]);
if(!Number.isFinite(nodeMajor)||nodeMajor<24){
    console.error('需要 Node.js 24 或更高版本，当前版本为 '+process.versions.node+'。');
    process.exit(1);
}

const root=realpathSync(import.meta.dirname);
const rootPrefix=root.endsWith(sep)?root:root+sep;
const manifest=JSON.parse(readFileSync(join(root,'manifest.json'),'utf8'));
const site=realpathSync(join(root,'web'));
const sitePrefix=site.endsWith(sep)?site:site+sep;
const mime={'.webp':'image/webp','.png':'image/png','.html':'text/html; charset=utf-8',
    '.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.svg':'image/svg+xml',
    '.json':'application/json','.webmanifest':'application/manifest+json','.txt':'text/plain; charset=utf-8',
    '.opus':'audio/ogg; codecs=opus','.ogg':'audio/ogg',
    '.woff':'font/woff','.woff2':'font/woff2','.jpg':'image/jpeg'};
const csp="default-src 'self'; script-src 'self' blob:; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; connect-src 'self' data: blob:; worker-src 'self' blob:; frame-ancestors 'none'; object-src 'none'; base-uri 'self'";
const web=new Map();
const check=process.argv.includes('--check');
if(manifest.engineVersion!=='0.21.0'||manifest.contentVersion!=='m8-living-world')throw Error('INCOMPATIBLE_WEB_PACKAGE');
if(!site.startsWith(rootPrefix))throw Error('INVALID_WEB_ROOT');
for(const [name,expected] of Object.entries(manifest.files)){
    const served=name.startsWith('web/');
    if(!served&&!check)continue;
    if(name.includes('\\')||name.includes(':')||name.split('/').some(part=>!part||part==='.'||part==='..'))throw Error('INVALID_PACKAGE_PATH');
    const path=realpathSync(resolve(root,name));
    if(!path.startsWith(served?sitePrefix:rootPrefix))throw Error('INVALID_WEBSITE_FILE');
    const data=readFileSync(path);
    if(createHash('sha256').update(data).digest('hex')!==expected)
        throw Error('游戏文件校验失败，请重新解压。 '+name);
    if(served)web.set('/'+name.slice(4),data);
}
if(!web.has('/index.html')||!web.has('/sw.js')||!web.has('/offline-assets.json')||!web.has('/manifest.webmanifest'))throw Error('INCOMPLETE_GAME');
const plan=JSON.parse(web.get('/offline-assets.json'));
// UI bundles and deferred legacy graphs change the file count. Bind the
// complete sorted inventory and the ordered service-worker key to real bytes.
const sha=value=>createHash('sha256').update(value).digest('hex');
const digest=f=>manifest.files['web/'+f];
if(plan.key!==manifest.cacheKey||web.size!==manifest.webFiles||web.size!==plan.assets.length+2||
    new Set(plan.assets).size!==plan.assets.length||
    plan.assets.some(f=>f==='sw.js'||f==='offline-assets.json'||!web.has('/'+f)))throw Error('INCOMPLETE_OFFLINE_PACK');
const inventory=Array.from(web.keys(),key=>key.slice(1)).sort().map(f=>[f,digest(f)]);
if(sha(JSON.stringify(inventory))!==manifest.webHash||
    plan.key!=='oot-alpha-'+sha(plan.assets.map(f=>f+digest(f)).join('|')).slice(0,12))throw Error('WEB_CONTENT_MISMATCH');
const sources=['0.16.0','0.16.4','0.17.1','0.17.5','0.18.0','0.18.5','0.19.0','0.19.1','0.20.0','0.20.1'];
if(!Array.isArray(plan.legacy)||plan.legacy.length!==sources.length||
    plan.legacy.some((a,i)=>a.sourceEngine!==sources[i]||a.targetEngine!==manifest.engineVersion||a.targetContent!==manifest.contentVersion||
        a.mapping!==(i<2?2:i<6?3:4)||!web.has('/'+a.path)||digest(a.path)!==a.hash))
    throw Error('INCOMPLETE_LEGACY_PACK');
const latest=plan.legacy.at(-1);
if(latest.sourceSHA!=='39dbef58c7330eb5a5500a9c9efddaab6d845d51'||latest.sourceContent!=='m7-seasons'||
    latest.sourceContentHash!=='1ae8d9348115d68469ad3879d52a59af3f5b72bcb2213196424a7dcba77fb830'||
    latest.sourceRulesHash!=='3bb3f3d5cf1962d4201478b662cbe6e721cb540688aca3e497a217e76e9332c9')
    throw Error('MISMATCHED_LEGACY_SOURCE');
if(check){
    for(const example of manifest.examples){
        if(!Object.hasOwn(manifest.files,example.file))throw Error('INCOMPLETE_EXAMPLES');
        const data=JSON.parse(readFileSync(resolve(root,example.file),'utf8'));
        if(data.engineVersion!==manifest.engineVersion||data.contentHash!==manifest.contentHash||
           data.rulesHash!==manifest.rulesHash||data.stateHash!==example.stateHash||
           data.seed!==example.seed||data.commands.length!==example.commands)throw Error('INCOMPATIBLE_EXAMPLE');
    }
}
function parsePort(argv){
    const eq=argv.find(a=>a.startsWith('--port='));
    const idx=argv.indexOf('--port');
    const raw=eq?eq.slice('--port='.length):idx>=0?argv[idx+1]:undefined;
    if(!eq&&idx<0)return 4200;
    if(raw==='0')return 0;
    if(!/^\d+$/.test(raw))throw Error('INVALID_PORT');
    const port=Number(raw);
    if(!Number.isSafeInteger(port)||port<1024||port>65535)throw Error('INVALID_PORT');
    return port;
}
if(check){
    console.log(manifest.engineVersion,manifest.contentVersion,web.size,'Web files verified,',Object.keys(manifest.files).length,'manifest entries verified');
}else{
    const host='127.0.0.1';
    let port=parsePort(process.argv.slice(2)),url;
    const server=createServer((req,res)=>{
        const fail=code=>{res.writeHead(code);res.end()};
        if(req.headers.host!==host+':'+port)return fail(403);
        if(req.method!=='GET'&&req.method!=='HEAD')return fail(405);
        let path;
        try{path=decodeURIComponent(new URL(req.url,url).pathname)}catch{return fail(400)}
        if(path==='/')path='/index.html';
        const bytes=web.get(path);
        if(!bytes)return fail(404);
        res.writeHead(200,{'Content-Type':mime[extname(path)]??'application/octet-stream',
            'X-Content-Type-Options':'nosniff','X-Frame-Options':'DENY','Content-Security-Policy':csp,
            'Cache-Control':'no-cache','Content-Length':bytes.length});
        res.end(req.method==='HEAD'?undefined:bytes);
    });
    server.on('error',e=>{
        console.error(e.code==='EADDRINUSE'?'端口 '+port+' 已占用。请检查是否已经启动本游戏，或使用 --port 指定其他端口。':e.message);
        process.exitCode=1;
    });
    server.listen(port,host,()=>{
        port=server.address().port;
        url='http://'+host+':'+port+'/';
        console.log('Out of Tokens · 喵喵算法擂台 '+manifest.engineVersion+'\n'+url);
        console.log('请保持此窗口开启。按 Ctrl+C 停止本地服务。');
        if(process.argv.includes('--open')&&process.platform==='win32'){
            const child=spawn('explorer.exe',[url],{windowsHide:true,stdio:'ignore'});
            child.on('error',()=>console.log('请在浏览器中打开上面的网址。'));child.unref();
        }
    });
    const stop=()=>{server.close();server.closeAllConnections();};
    for(const signal of ['SIGINT','SIGTERM'])process.once(signal,stop);
    // An isolated launcher test owns this pipe. No process-tree termination
    // or shared user browser is needed when invoking the Windows wrapper.
    if(process.argv.includes('--no-open')&&!process.stdin.isTTY){
        process.stdin.once('end',stop);
        process.stdin.resume();
    }
}
