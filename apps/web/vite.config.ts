import {readdirSync,writeFileSync,readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import { build, defineConfig } from 'vite';
import { resolve } from 'node:path';
import {legacySources} from 'oot-persistence/browser';
import {compileLegacy,emitLegacy} from '../../tools/m6-legacy-export/build.mjs';

export default defineConfig(async ({command})=>{
 const workers=[];
 for(const row of legacySources)workers.push(await compileLegacy(build,resolve('../..'),row));
 const legacy=workers.map(w=>w.asset);
 return {
    define:{__OOT_LEGACY__:JSON.stringify(legacy)},
    base: './',
    plugins: [{name:'local-verifier-assets',apply:'serve',configureServer(server){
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
 if(command!=='build'||workers.length!==2)return;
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
 self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(CORE.map(f=>new URL(f,self.registration.scope).href)))));
 self.addEventListener('message',e=>{if(e.data?.type==='ACTIVATE')self.skipWaiting();});
 self.addEventListener('activate',e=>e.waitUntil((async()=>{if(typeof caches.keys==='function'){const keys=await caches.keys();await Promise.all(keys.filter(k=>k.startsWith('oot-alpha-')&&k!==CACHE).map(k=>caches.delete(k)));}await self.clients.claim();if(typeof fetch==='function'){const c=await caches.open(CACHE);if(typeof c.put==='function'){for(const f of DEFERRED){const u=new URL(f,self.registration.scope).href;try{if(!(await c.match(u,{ignoreVary:true}))){const r=await fetch(u);if(r&&r.ok)await c.put(u,r);}}catch{}}}}})()));
 self.addEventListener('fetch',e=>{const u=new URL(e.request.url),base=new URL(self.registration.scope);if(e.request.method!=='GET'||u.origin!==base.origin||!u.pathname.startsWith(base.pathname)||u.pathname.includes('/api/'))return;e.respondWith(caches.open(CACHE).then(async c=>{const repair=e.request.cache==='reload'&&e.request.integrity&&u.pathname.startsWith(base.pathname+'assets/legacy/');if(!repair){const hit=await c.match(e.request,{ignoreVary:true});if(hit)return hit;const legacy=await caches.match(e.request,{ignoreVary:true});if(legacy)return legacy;}try{const res=await fetch(e.request);if(res&&res.ok&&res.status===200&&typeof c.put==='function'){try{await c.put(e.request,res.clone());}catch{}}return res;}catch(error){if(e.request.mode==='navigate')return (await c.match(new URL('index.html',self.registration.scope).href,{ignoreVary:true}));throw error;}}));});`;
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
