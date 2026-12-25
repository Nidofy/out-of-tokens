import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import {createHash} from 'node:crypto';

const before=JSON.parse(readFileSync('harness/m6/R14/eb1a0a4/cli-01/manifest.json')).offline;
const root=resolve('apps/web'),old=process.cwd();
const {build,loadConfigFromFile}=await import(pathToFileURL(createRequire(root+'/package.json').resolve('vite')));
const sha=x=>createHash('sha256').update(x).digest('hex');
const manifest=JSON.parse(readFileSync(root+'/dist/offline-assets.json'));
const graphs=[],sizes={};
function probe(){
 return {name:'audit-generated-graphs',enforce:'post',generateBundle(_,bundle){
  for(const c of Object.values(bundle)){
   if(c.type!=='chunk')continue;
   const files=Object.keys(c.modules).map(id=>id.replaceAll('\\','/'));
   assert.ok(!files.some(id=>id.includes('/.pinned/')||id.includes('/tools/m6-legacy-export/')||id.includes('/assets/legacy/')));
   const entry=c.facadeModuleId?.split(/[\\/]/).at(-1);
   const name=c.fileName,bytes=Buffer.byteLength(c.code);
   graphs.push({entry,name,bytes,files,imports:c.imports,digest:sha(c.code)});
   for(const [id,m] of Object.entries(c.modules))if(m.renderedLength){
    const key=id.replaceAll('\\','/').replace(old.replaceAll('\\','/')+'/','');
    (sizes[key]??=[]).push([name,m.renderedLength]);
   }
  }
 }};
}
process.chdir(root);
try{
 const {config}=await loadConfigFromFile({command:'build',mode:'production'},root+'/vite.config.ts');
 const result=await build({...config,root,configFile:false,logLevel:'error',plugins:[...config.plugins.filter(p=>p.name!=='offline-build'),probe()],
  worker:{plugins:()=>[probe()]},build:{...config.build,write:false}});
 for(const chunk of (Array.isArray(result)?result[0]:result).output)if(chunk.type==='chunk')graphs.find(g=>g.name===chunk.fileName).digest=sha(chunk.code);
}finally{process.chdir(old)}
const sum=paths=>paths.reduce((n,p)=>n+readFileSync(root+'/dist/'+p).length,0);
for(const g of graphs){
 const name=g.name.includes('/')?g.name:'assets/'+g.name;
 const exact=manifest.coreAssets.find(p=>p===name||g.entry?.endsWith('-worker.ts')&&p.startsWith('assets/'+g.entry.slice(0,-3)+'-'));
 assert.ok(exact,name);
 const file=readFileSync(root+'/dist/'+exact);
 assert.equal(sha(file),g.digest,exact);
 if(g.entry?.endsWith('-worker.ts')||g.entry==='index.html'||g.entry==='secondary-panels.ts')
  console.log('entry',g.entry,exact,file.length,'modules',g.files.length,'imports',g.imports.join(' '));
}
for(const name of ['experience','save-encoder','flavor'])assert.ok(graphs.some(g=>g.entry===name+'-worker.ts'),name);
for(const [i,row] of manifest.legacy.entries()){
 assert.ok(!manifest.coreAssets.includes(row.path)&&manifest.deferredAssets.includes(row.path));
 assert.equal(sha(readFileSync(root+'/dist/'+row.path)),row.hash);
 const modules=manifest.legacyGraphs[i].modules;
 console.log('isolated',JSON.stringify(row),Object.keys(modules).length,sha(JSON.stringify(modules)));
}
const duplicate=Object.entries(sizes).filter(([,a])=>a.length>1);
const overlap=a=>a.reduce((n,[,chunks])=>n+chunks.map(([,n])=>n).sort((a,b)=>b-a).slice(1).reduce((s,n)=>s+n,0),0);
console.log('module overlap renderedLength (pre-final, not additive to raw bundle)',duplicate.length,overlap(duplicate),'city data',overlap(duplicate.filter(([s])=>/content\/campaign\/.*city/.test(s))));
const paths=manifest.coreAssets;
console.log('core',sum(paths),'deferred',sum(manifest.deferredAssets),'core difference',sum(paths)-before.core.bytes);
for(const [label,re] of Object.entries({index:/\/index-.*\.js$/,shared:/\/living-adapter-/,secondary:/\/secondary-panels-/,migrationHost:/\/legacy-export-host-/,experience:/\/experience-worker-/,encoder:/\/save-encoder-worker-/,flavor:/\/flavor-worker-/,style:/\.css$/,allJS:/\.js$/})){
 const prior=Object.entries(before.items).filter(([p,v])=>v.group==='core'&&re.test(p)).reduce((n,[,v])=>n+v.bytes,0);
 const bytes=sum(paths.filter(p=>re.test(p)));
 console.log(label,prior,bytes,bytes-prior);
}
