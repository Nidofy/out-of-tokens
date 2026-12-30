// Compare the integrated build to a virtual no-pack control. Check every
// production chunk against dist. Never rewrite the source or run closeBundle.
import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {resolve} from 'node:path';
import {createRequire} from 'node:module';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';

const root=resolve('harness/m7/0210'),web=resolve('apps/web');
const args=process.argv.slice(2),write=args.includes('--write');
assert.deepEqual(args,write?['--write']:[]);
const fileName='content/campaign/m8-sisters-soul.json',path=resolve(fileName);
const raw=readFileSync(path);
const sha=data=>createHash('sha256').update(data).digest('hex');
const read=p=>JSON.parse(readFileSync(p));
const pack=read(resolve(root,'sisters-compatibility.json')),launcher=read(resolve(root,'launcher.json'));
assert.equal(sha(raw),pack.sourceSHA256);
assert.equal(pack.external,false);
const require=createRequire(resolve(web,'package.json'));
const {build}=await import(pathToFileURL(require.resolve('vite')));
const config=(await import(pathToFileURL(resolve(web,'vite.config.ts')))).default;
process.chdir(web);
const production=await config({command:'build',mode:'production'});
const plugins=production.plugins.filter(p=>p.name!=='offline-build');
assert.equal(plugins.length,production.plugins.length-1);
const site=read('dist/offline-assets.json');
assert.equal(site.key,launcher.cacheKey);
assert.equal(site.coreBytes,launcher.coreBytes);
let redirects=0;
const redirect={name:'without-sisters-pack',enforce:'pre',transform(code,id){
    if(!id.replaceAll('\\','/').endsWith('/oot-content/dist/expansion.js'))return;
    const glob='../../../'+fileName;
    assert.ok(code.includes(glob));
    redirects++;
    return code.replace(glob,glob+'.absent');
}};
const bundled=f=>f==='index.html'||(f.startsWith('assets/')&&!f.startsWith('assets/legacy/'));
async function compile(include){
    const run=await build({...production,root:web,configFile:false,logLevel:'error',
        plugins:include?plugins:[...plugins,redirect],
        build:{...production.build,write:false,copyPublicDir:false}});
    const files=(Array.isArray(run)?run[0]:run).output;
    let matched=0;
    const parts=files.map(f=>{
        const file=f.fileName;
        assert.ok(bundled(file));
        const data=Buffer.from(f.type==='chunk'?f.code:f.source);
        if(f.type==='chunk')matched+=f.moduleIds.filter(id=>id.replaceAll('\\','/').endsWith('/'+fileName)).length;
        if(include)assert.equal(sha(data),sha(readFileSync('dist/'+file)),file);
        return {file,bytes:data.length,digest:sha(data)};
    }).sort((a,b)=>a.file<b.file?-1:a.file>b.file?1:0);
    assert.equal(matched,include?1:0);
    if(include)assert.deepEqual(parts.map(p=>p.file),site.coreAssets.filter(bundled).sort());
    return {bytes:parts.reduce((n,r)=>n+r.bytes,0),files:parts.length,digest:sha(JSON.stringify(parts))};
}
const before=await compile(false),after=await compile(true);
assert.equal(redirects,1);
const delta=after.bytes-before.bytes;
assert.ok(delta>0);
const coreBytes=site.coreBytes;
const result={key:site.key,standalone:pack.standalone,withPack:pack.node,fileHash:sha(raw),sourceBytes:raw.length,
    before,after,delta,coreBytes,headroom:6200000-coreBytes,fullBytes:site.fullBytes,largestWarm:site.largestWarm};
const output=resolve(root,'sisters-budget.json');
if(write)writeFileSync(output,JSON.stringify(result,null,2)+'\n');
else assert.deepEqual(result,read(output));
console.log(result);
assert.ok(result.headroom>=0,'Not enough CORE headroom for the real story module.');
