import {readdirSync,writeFileSync,readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import { build, defineConfig } from 'vite';
import { resolve } from 'node:path';
import {moduleWorkers} from './build/module-workers.mjs';
import {legacySources} from 'oot-persistence/browser';
import {compileLegacy,emitLegacy} from '../../tools/m6-legacy-export/build.mjs';

export default defineConfig(async ({command})=>{
 const workers=[];
 for(const row of legacySources)workers.push(await compileLegacy(build,resolve('../..'),row));
 const legacy=workers.map(w=>w.asset);
 return {
    define:{__OOT_LEGACY__:JSON.stringify(legacy)},
    base: './',
    plugins: [moduleWorkers,{name:'local-verifier-assets',apply:'serve',configureServer(server){
        server.middlewares.use((req,res,next)=>{
            const match=workers.find(w=>req.url==='/'+w.asset.path);
            if(!match||req.method!=='GET')return next();
            res.setHeader('Content-Type','text/javascript');
            res.end(match.code);
        });
    }},{name:'experience-fixture-boundary',apply:'build',
        resolveId(id) { if(id === 'oot-platform/fixtures' || id.startsWith('oot-platform/fixtures?')) throw Error('DEVELOPMENT_FIXTURE_IN_PRODUCTION'); return null; },
        generateBundle() {
            const modules=[...this.getModuleIds()].map(id=>id.replaceAll('\\','/'));
            if(modules.some(id=>/oot-platform\/(src|dist)\/fixtures\.(ts|js)(\?|$)/.test(id))) throw Error('DEVELOPMENT_FIXTURE_IN_PRODUCTION');
            this.emitFile({type:'asset',fileName:'assets/experience-module-graph.json',source:JSON.stringify({fixtureReachable:false,platformModules:modules.filter(id=>id.includes('/oot-platform/')).map(id=>id.slice(id.indexOf('/oot-platform/')+1)).sort()},null,2)});
        }
    },{name:'offline-build',closeBundle(){
 if(command!=='build')return;
 if(!workers.length||workers.length!==legacySources.length)throw Error('LEGACY_GRAPH_COUNT');
 emitLegacy('dist',workers);
 const files=(dir:string)=>readdirSync('dist/'+dir,{recursive:true,withFileTypes:true})
    .filter(e=>e.isFile()).map(e=>(e.parentPath+'/'+e.name).replaceAll('\\','/').replace(/^dist\//,'')).sort();
 const assets=[...files('art'),'index.html','icon.svg','icon-192.png','icon-512.png','icon-maskable-512.png','manifest.webmanifest','PAPER-DOLL-LICENSE.txt',...files('assets')];
 if(new Set(assets).size!==assets.length)throw Error('OFFLINE_ASSET_DUPLICATE');
 if(assets.filter(f=>f.startsWith('assets/legacy/')).length!==legacy.length||legacy.some(w=>!assets.includes(w.path)))throw Error('LEGACY_GRAPH_MISMATCH');
 const isCoreAsset=(f:string)=>!f.startsWith('assets/legacy/')&&(!f.startsWith('art/')||f==='art/ai-village/LICENSE.txt'||f.endsWith('/catalog.json')||/^art\/(garage|canteen|library)(-night)?\.webp$/.test(f)||f.startsWith('art/chibi/fx/')||/^art\/chibi\/characters\/(bluewhale|qwen|llama|mistral)\//.test(f)||f.startsWith('art/portraits/avatars/')||f.startsWith('art/furniture/')||f.startsWith('art/office/')||f.startsWith('art/upgrades/')||f.startsWith('art/living/')||/^art\/story\/(mascot-|client-)/.test(f));
 const coreAssets=assets.filter(isCoreAsset);
 const deferredAssets=assets.filter(f=>!isCoreAsset(f));
 const key='oot-alpha-'+createHash('sha256').update(assets.map(f=>f+createHash('sha256').update(readFileSync('dist/'+f)).digest('hex')).join('|')).digest('hex').slice(0,12);
 const script=`const CACHE=${JSON.stringify(key)},CORE=${JSON.stringify(coreAssets)},DEFERRED=${JSON.stringify(deferredAssets)};
`+readFileSync('build/offline-worker.js','utf8').replaceAll('\r\n','\n');
 writeFileSync('dist/sw.js',script);writeFileSync('dist/offline-assets.json',JSON.stringify({key,assets,coreAssets,deferredAssets,legacy,legacyGraphs:workers.map(w=>w.graph)},null,2));
 }},{ name: 'browser-only-boundary', enforce: 'pre', resolveId(id) {
                if (id.startsWith('node:'))
                    throw Error('NODE_IMPORT_IN_BROWSER:' + id);
                return null;
            } }],
    esbuild: { jsx: 'automatic', jsxImportSource: 'preact' },
    build: { target: 'es2022', chunkSizeWarningLimit: 800 },
    server: { port: 5173, strictPort: true }, preview: { port: 4173, strictPort: true }
};
});
