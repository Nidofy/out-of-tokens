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
 const starters='bluewhale|qwen|llama|mistral';
 const firstTeam=new RegExp('^art/(chibi/characters/('+starters+')/|portraits/avatars/('+starters+')\\.webp$)');
 const isCoreAsset=(f:string)=>!f.startsWith('assets/legacy/')&&(
   !f.startsWith('art/')||f==='art/ai-village/LICENSE.txt'||
   /^art\/(garage|canteen|library)(-night)?\.webp$/.test(f)||firstTeam.test(f)||
   /^art\/furniture\/(basic|standard|whiteboard|coffee|sofa|server|dining|reading)-(front|back|preview)\.webp$/.test(f)||
   /^art\/(chibi\/fx|office|upgrades)\//.test(f)||/^art\/story\/(mascot-|client-)/.test(f)||
   /^art\/living\/(emote-|client-)/.test(f)||/^art\/(furniture|portraits|living|story)\/catalog\.json$/.test(f));
 const coreAssets=assets.filter(isCoreAsset);
 const deferredAssets=assets.filter(f=>!isCoreAsset(f));
 const sizes=Object.fromEntries(assets.map(f=>[f,readFileSync('dist/'+f).length]));
 const bytes=(list:string[])=>list.reduce((sum,f)=>sum+sizes[f]!,0);
 const coreBytes=bytes(coreAssets),fullBytes=bytes(assets);
 if(coreBytes>6_200_000||coreBytes>=8*1024*1024)throw Error('CORE_BUDGET '+coreBytes);
 // Only verified static paths can be warmed. A room can have two generations
 // in public/ during the changeover. Never download both generations.
 const rooms=['garage','incubator','office','campus','lab'].map(id=>{
   const root=assets.includes('art/scenes/'+id+'.webp')?'art/scenes/':'art/';
   return ['', '-night'].map(s=>root+id+s+'.webp').filter(f=>deferredAssets.includes(f));
 });
 const looks:Record<string,string[]>={};
 const sockets:Record<string,{topper:string|null}>=JSON.parse(readFileSync('public/art/arena/appearance-toppers.json','utf8')).byAppearanceId;
 for(const f of deferredAssets){
   const id=f.match(/^art\/(?:chibi\/characters\/([a-z0-9_]+)\/[^/]+\.(?:json|webp)|portraits\/avatars\/([a-z0-9_]+)\.webp)$/);
   if(id)(looks[id[1]??id[2]!]??=[]).push(f);
 }
 const owner:Record<string,string>={};
 const byActor=new Map<string,{regular:number;compact:number}>();
 const isLarge=(f:string)=>/^art\/portraits\/(?:(?:base|flagship)\/[^/]+|academy\/[^/]+-base)\.webp$/.test(f);
 const addLook=(key:string,id:string,files:string[])=>{
    looks[key]=[...new Set(files.filter(f=>deferredAssets.includes(f)))];
    if(id==='gpt_astra_star')id='gpt';
    owner[key]=id;
    const prev=byActor.get(id);
    byActor.set(id,{regular:Math.max(prev?.regular??0,bytes(looks[key]!)),
        compact:Math.max(prev?.compact??0,bytes(looks[key]!.filter(f=>!isLarge(f))))});
 };
 for(const f of deferredAssets){
   const match=f.match(/^art\/portraits\/base\/([a-z0-9_]+)\.webp$/);
   if(!match)continue;
   const id=match[1]!,shared=[...(looks[id]??[])];
   const socket=sockets[id==='gpt'?'gpt_astra_dragon':id==='gpt_astra_star'?id:id+'_base'];
   if(socket?.topper)shared.push('art/'+socket.topper);
   addLook(id,id,[...shared,f]);
   const extra=f.replace('/base/','/flagship/');
   if(deferredAssets.includes(extra))addLook(id+'_flagship',id,[...shared,extra]);
   const alternate=sockets[id+'_academy'];
   if(alternate){
       const files=shared.filter(f=>f.startsWith('art/chibi/'));
       files.push('art/portraits/academy/'+id+'-avatar.webp','art/portraits/academy/'+id+'-base.webp');
       if(alternate.topper)files.push('art/'+alternate.topper);
       if(files.some(f=>!assets.includes(f)))throw Error('UNKNOWN_APPEARANCE '+id);
       addLook(id+'_academy',id,files);
   }
 }
 for(const [id,paths] of Object.entries(looks))if(!owner[id])addLook(id,id,paths);
 const warmAssets=[...new Set([...rooms.flat(),...Object.values(looks).flat()])].sort();
 const eligible=new Set(warmAssets);
 const onDemandAssets=deferredAssets.filter(f=>!eligible.has(f));
 // Max over all distinct owners and forms. Reserve all five poses, rig,
 // avatar and topper for every actor before allocating any large portraits.
 function worst(limit:number){
    let states=new Map([[0,0]]);
    for(const {regular,compact} of byActor.values()){
        const next=new Map(states);
        for(const [index,cost] of states){
            if(Math.floor(index/13)>=12)continue;
            next.set(index+13,Math.max(next.get(index+13)??0,cost+compact));
            if(index%13<limit)next.set(index+14,Math.max(next.get(index+14)??0,cost+regular));
        }
        states=next;
    }
    return Math.max(...rooms.map(bytes))+Math.max(...states.values());
 }
 const unlimitedWarm=worst(12);
 let largeLimit=12;
 while(largeLimit>0&&worst(largeLimit)>4_500_000)largeLimit--;
 const large=warmAssets.filter(isLarge);
 const largestWarm=worst(largeLimit);
 if(largestWarm>4_500_000)throw Error('WARM_BUDGET '+largestWarm);
 const warm={rooms,looks,owner,large,largeLimit,maxBytes:4_500_000,largestWarm,sizes:Object.fromEntries(warmAssets.map(f=>[f,sizes[f]]))};
 const key='oot-alpha-'+createHash('sha256').update(assets.map(f=>f+createHash('sha256').update(readFileSync('dist/'+f)).digest('hex')).join('|')).digest('hex').slice(0,12);
 const script=`const CACHE=${JSON.stringify(key)},CORE=${JSON.stringify(coreAssets)},DEFERRED=${JSON.stringify(deferredAssets)},WARM_DEFERRED=${JSON.stringify(warm)},OFFLINE_BYTES=${fullBytes};
`+readFileSync('build/offline-worker.js','utf8').replaceAll('\r\n','\n');
 writeFileSync('dist/sw.js',script);writeFileSync('dist/offline-assets.json',JSON.stringify({key,assets,coreAssets,deferredAssets,warmAssets,onDemandAssets,coreBytes,fullBytes,largestWarm,largeLimit,unlimitedWarm,tiers:{CORE:coreAssets,WARM_DEFERRED:warmAssets,ON_DEMAND_PACKS:onDemandAssets},legacy,legacyGraphs:workers.map(w=>w.graph)},null,2));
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
