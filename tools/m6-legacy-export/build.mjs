import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {readFileSync,mkdirSync,writeFileSync,realpathSync} from 'node:fs';
import {createRequire} from 'node:module';
import {posix,resolve,dirname} from 'node:path';

const hash=b=>createHash('sha256').update(b).digest('hex');
const clean=p=>p.replaceAll('\\','/');
function sources(root,sha){
    const git=(...args)=>execFileSync('git',args,{cwd:root,maxBuffer:32<<20});
    const lock=git('show',sha+':pnpm-lock.yaml');
    const paths=git('ls-tree','-r','--name-only',sha,'--','packages/oot-core/src','packages/oot-content/src',
        'packages/oot-persistence/src','apps/web/src/content.ts','apps/web/src/city-content.ts','content/campaign','content/balance')
        .toString().trim().split(/\r?\n/).filter(p=>/\.(ts|json)$/.test(p));
    const bytes=execFileSync('git',['cat-file','--batch'],{cwd:root,input:paths.map(p=>sha+':'+p+'\n').join(''),maxBuffer:32<<20});
    const files=new Map();
    let offset=0;
    for(const p of paths){
        const start=bytes.indexOf(10,offset)+1;
        const len=Number(bytes.toString('ascii',offset,start-1).match(/ blob (\d+)$/)?.[1]);
        if(!Number.isSafeInteger(len))throw Error('MISSING_PINNED_BLOB '+p);
        files.set(p,bytes.toString('utf8',start,start+len));offset=start+len+1;
    }
    return {files,lock};
}

// No checkout and no worktree module resolution for the old game. Give each graph an
// independent namespace. Its only external library is the exact locked Zod release.
export async function compileLegacy(build,root,row,vectors=false){
    const {files,lock}=sources(root,row.sourceSHA);
    const req=createRequire(resolve(root,'packages/oot-content/package.json'));
    const zod=clean(dirname(realpathSync(req.resolve('zod/package.json'))));
    const version=req('zod/package.json').version;
    if(!lock.toString().includes('  zod@'+version+':')||version!=='4.6.7')throw Error('LEGACY_LOCK_MISMATCH');
    const prefix=clean(resolve(root,'.pinned',row.sourceSHA))+'/';
    const entry=vectors?'vectors.mjs':'entry.mjs';
    const aliases=new Map([['oot-core','packages/oot-core/src/index.ts'],['oot-content/browser','packages/oot-content/src/browser.ts'],
        ['oot-persistence/browser','packages/oot-persistence/src/browser.ts'],['office-content','apps/web/src/content.ts'],
        ['adapter','adapter.ts'],['pinned-identity','identity.js']]);
    if(row.mapping>=3)files.set('apps/web/src/pinned-city.ts',"import {campaignContent} from './content.js';export const content=campaignContent();");
    if(row.mapping>=3)aliases.set('office-content','apps/web/src/pinned-city.ts');
    // This observer inspects only the pinned engine's public state and model.
    // It cannot dispatch any of the target engine's rules.
    aliases.set('source-history','history.js');
    if(row.mapping===4)files.set('milestones.mjs',['0.20.0','0.20.1'].includes(row.sourceEngine)?
        'export const milestones=()=>({});':readFileSync(resolve(root,'tools/m6-legacy-export/milestones.mjs'),'utf8'));
    files.set('history.js',row.mapping===4?`
        export {milestones} from './milestones.mjs';
        import {restoreSessionBrowser} from 'oot-persistence/browser';
        import {ExperienceProjection} from './receipt-memory.js';
        export const verifySource=restoreSessionBrowser;
        export function historyOf(c,{baseSnapshot,journal}){
            const projection=new ExperienceProjection(baseSnapshot?.v2?.memory);
            for(const step of journal)projection.record(step);
            return projection.capture();
        }`:row.mapping===2?`
        export {restoreBrowser as verifySource} from 'oot-persistence/browser';
        export const milestones=()=>undefined;
        export const historyOf=()=>undefined;`:`
        export {restoreBrowser as verifySource} from 'oot-persistence/browser';
        import {applyMigrationSnapshot} from 'oot-persistence/browser';
        export const milestones=()=>undefined;
        import {rebuildExperience} from './receipt-memory.js';
        export function historyOf(c,{state,baseSnapshot,commands}){
            const initial=baseSnapshot?applyMigrationSnapshot(c,baseSnapshot):undefined;
            return rebuildExperience(c,state.seed,commands,initial,baseSnapshot?.v2?.memory).capture();
        }`);
    // Use the last original observer compatible with every mapping-3 source.
    // Newer sessions collect receipt deltas inside the 0.19.0 replay itself.
    const observer=row.mapping===4?row.sourceSHA:'e69cae1fcfa65eda5582765b081f955d65323aba';
    if(row.mapping>=3)files.set('receipt-memory.ts',execFileSync('git',[
        'show',observer+':packages/oot-platform/src/receipt-memory.ts'
    ],{cwd:root,encoding:'utf8'}));
    files.set('identity.js','export default '+JSON.stringify(row));
    files.set('csp.ts',readFileSync(resolve(root,'packages/oot-content/src/csp.ts'),'utf8'));
    files.set('adapter.ts',readFileSync(resolve(root,'packages/oot-persistence/src/legacy-export.ts'),'utf8'));
    files.set(entry,readFileSync(resolve(root,'tools/m6-legacy-export',entry),'utf8'));
    const graph=new Map();
    const result=await build({configFile:false,root,publicDir:false,logLevel:'error',mode:'production',
        build:{target:'es2022',write:false,minify:true,lib:{entry:'legacy-entry',formats:['iife'],name:'LegacyExport'}},
        plugins:[{name:'pinned-engine',enforce:'pre',
            resolveId(id,importer){
                if(id==='legacy-entry'||clean(id).endsWith('/legacy-entry'))return prefix+entry;
                if(!importer)return null;
                const from=clean(importer);
                if(from.startsWith(zod+'/')){
                    if(!id.startsWith('.'))throw Error('UNLISTED_LIBRARY '+id);
                    const child=posix.join(posix.dirname(from),id);
                    if(!child.startsWith(zod+'/'))throw Error('UNLISTED_LIBRARY '+id);
                    return child;
                }
                if(!from.startsWith(prefix))throw Error('UNPINNED_IMPORT '+from);
                if(id==='zod')return zod+'/index.js';
                const rel=aliases.get(id)??(id.startsWith('.')?posix.join(posix.dirname(from.slice(prefix.length)),id).replace(/\.js$/,'.ts'):null);
                if(!files.has(rel))throw Error('UNPINNED_IMPORT '+id+' in '+from);
                return prefix+rel;
            },
            load(id){
                id=clean(id);
                if(id.startsWith(prefix)){
                    const rel=id.slice(prefix.length),src=files.get(rel);
                    graph.set(rel,hash(src));return src;
                }
                if(id.startsWith(zod+'/')){
                    const src=readFileSync(id);
                    graph.set('zod@'+version+id.slice(zod.length),hash(src));return src.toString();
                }
                throw Error('UNPINNED_MODULE '+id);
            }
        }]});
    const out=(Array.isArray(result)?result[0]:result).output;
    if(out.length!==1||out[0].type!=='chunk'||out[0].imports.length||out[0].dynamicImports.length)throw Error('LEGACY_OPEN_GRAPH');
    const code=out[0].code,digest=hash(code);
    const asset={...row,path:'assets/legacy/'+row.sourceSHA.slice(0,12)+'/'+digest+'.js',hash:digest,bytes:Buffer.byteLength(code)};
    return {code,asset,graph:{lock:hash(lock),modules:Object.fromEntries([...graph].sort())}};
}

export function emitLegacy(dist,workers){
    for(const {asset,code} of workers){
        const path=resolve(dist,asset.path);
        mkdirSync(dirname(path),{recursive:true});writeFileSync(path,code);
    }
}
