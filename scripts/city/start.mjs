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
    '.woff':'font/woff','.woff2':'font/woff2','.jpg':'image/jpeg'};
const csp="default-src 'self'; script-src 'self' blob:; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; connect-src 'self' data: blob:; worker-src 'self' blob:; frame-ancestors 'none'; object-src 'none'; base-uri 'self'";
const web=new Map();
if(!site.startsWith(rootPrefix))throw Error('INVALID_WEB_ROOT');
for(const [name,expected] of Object.entries(manifest.files)){
    if(!name.startsWith('web/'))continue;
    const path=realpathSync(resolve(root,name));
    if(!path.startsWith(sitePrefix))throw Error('INVALID_WEBSITE_FILE');
    const data=readFileSync(path);
    if(createHash('sha256').update(data).digest('hex')!==expected)
        throw Error('游戏文件校验失败，请重新解压。 '+name);
    web.set('/'+name.slice(4),data);
}
if(!web.has('/index.html')||!web.has('/sw.js'))throw Error('INCOMPLETE_GAME');
function parsePort(argv){
    const eq=argv.find(a=>a.startsWith('--port='));
    const idx=argv.indexOf('--port');
    const raw=eq?eq.slice('--port='.length):idx>=0?argv[idx+1]:undefined;
    if(raw===undefined)return 4179;
    if(!/^\d+$/.test(raw))throw Error('INVALID_PORT');
    const port=Number(raw);
    if(!Number.isSafeInteger(port)||port<1024||port>65535)throw Error('INVALID_PORT');
    return port;
}
if(process.argv.includes('--check')){
    console.log(manifest.engineVersion,manifest.contentVersion,web.size,'files verified');
}else{
    const port=parsePort(process.argv.slice(2)),host='127.0.0.1',url='http://'+host+':'+port+'/';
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
        console.log('Out of Tokens · 算力城 '+manifest.engineVersion+'\n'+url);
        console.log('请保持此窗口开启。按 Ctrl+C 停止本地服务。');
        if(process.argv.includes('--open')&&process.platform==='win32'){
            const child=spawn('explorer.exe',[url],{windowsHide:true,stdio:'ignore'});
            child.on('error',()=>console.log('请在浏览器中打开上面的网址。'));child.unref();
        }
    });
    for(const signal of ['SIGINT','SIGTERM'])process.once(signal,()=>{
        server.close();server.closeAllConnections();
    });
}
