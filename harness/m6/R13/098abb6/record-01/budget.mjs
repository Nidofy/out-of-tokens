// X04 paired in-memory builds. No writes to dist, no activation of the shipped entry point.
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {createRequire} from 'node:module';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
const {build}=await import(pathToFileURL(createRequire(resolve('apps/web/package.json')).resolve('vite')));
process.chdir('apps/web');
const {coreAssets,deferredAssets,legacy}=JSON.parse(readFileSync('dist/offline-assets.json'));
const bytes=items=>items.reduce((sum,path)=>sum+readFileSync('dist/'+path).length,0);
const dynamic=coreAssets.filter(f=>f==='index.html'||f.startsWith('assets/')&&!f.endsWith('experience-module-graph.json'));
const staticBytes=bytes(coreAssets)-bytes(dynamic);
async function measure(candidate){
    let modules=[];
    const {output}=await build({configFile:false,publicDir:false,base:'./',logLevel:'error',
        esbuild:{jsx:'automatic',jsxImportSource:'preact'},
        define:{__OOT_LEGACY__:JSON.stringify(legacy)},build:{write:false,target:'es2022',chunkSizeWarningLimit:800},
        plugins:[{name:'size-probe',enforce:'pre',
            transform(src,id){
                if(candidate&&id.endsWith('/apps/web/src/content.ts')){
                    const base=src.split('export async function loadCityCandidate')[0].replace('export const content=','const initial=');
                    return base+`
                    import rules from '../../../content/campaign/city-v1.json';
                    import templates from '../../../content/campaign/commissions-city-v1.json';
                    import texts from '../../../content/campaign/city-i18n-v1.json';
                    export const content=withCity(initial,validateCitySlice({rules,templates,texts},initial));
                    `;
                }
            },
            generateBundle(){modules=[...this.getModuleIds()].map(id=>id.replaceAll('\\\\','/'))}
        }]});
    assert(!modules.some(m=>m.includes('/.pinned/')||m.includes('/oot-platform/dist/fixtures.js')));
    const emitted=output.flatMap(item=>item.type==='chunk'?Object.entries(item.modules)
        .filter(([,m])=>m.renderedLength>0).map(([id])=>id.replaceAll('\\','/')):[]);
    const inputs=emitted.filter(m=>/\/(city|city-i18n|commissions-city)-v1\.json$/.test(m));
    const runtime=output.reduce((sum,item)=>sum+Buffer.byteLength(item.type==='asset'?item.source:item.code),0);
    assert(!output.some(item=>item.fileName.startsWith('assets/legacy/')));
    console.log(candidate?'candidate':'control',{runtime,core:runtime+staticBytes,inputs:inputs.map(p=>p.split('/').at(-1))});
    assert.equal(inputs.length,candidate?3:0);
    return runtime+staticBytes;
}
const control=await measure(false),candidate=await measure(true);
const current=bytes(coreAssets),delta=candidate-control;
assert.equal(current,control);
assert(candidate<=8388608);
assert(legacy.every(x=>!coreAssets.includes(x.path)&&deferredAssets.includes(x.path)));
console.log({current,candidate,delta,over6MB:candidate-6000000,remaining8MiB:8388608-candidate,legacyCore:0});
