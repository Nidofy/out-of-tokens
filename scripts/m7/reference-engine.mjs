// Pin the rules to their immutable packages/ tree. For a separate control
// use the last scheduler and serializer before the lookup/cache optimizations
// (3e055e60). No generated source or current working-tree file is spliced in.
import {execFileSync} from 'node:child_process';
import {createRequire} from 'node:module';
import {pathToFileURL} from 'node:url';
import {posix} from 'node:path';
import assert from 'node:assert/strict';
export const preBalance=process.argv.includes('--pre-balance');
export const preCandidate='b5ef9ab0ac907f9014858e454815ea0fd1ad2a3d';
export const reference=preBalance?'2c165e689efd46ad21722af745cc1f13dc9ff8bc':'76a86f225c85d7b79701a8526abc4b2531cb6b29';
export const preOptimization='e923dbe3402b8484916f04fe5d485c1ddadec68c';
export const controlModules=Object.freeze(preBalance?{}:{
    'oot-core/src/city/scheduler.ts':preOptimization,
    'oot-persistence/src/shared.ts':preOptimization
});
export const corpusFile=preBalance?'trajectories.json.gz':'trajectories-tuned.json.gz';
const require=createRequire(new URL('../../apps/web/package.json',import.meta.url));
export async function loadReference(revision=reference,observer=false){
    const {build}=await import(pathToFileURL(require.resolve('vite')));
    const roots=revision===reference&&!preBalance?['oot-core/src','oot-persistence/src']:['packages/oot-core/src','packages/oot-persistence/src'];
    if(observer)roots.push('packages/oot-platform/src');
    const list=execFileSync('git',['ls-tree','-r','--name-only',revision,'--',...roots],{encoding:'utf8'})
        .trim().split(/\r?\n/).filter(p=>p.endsWith('.ts'));
    const overrides=revision===reference?controlModules:{};
    for(const key of Object.keys(overrides))assert.ok(list.includes(key),key);
    const bytes=execFileSync('git',['cat-file','--batch'],{input:list.map(p=>(overrides[p]??revision)+':'+p+'\n').join(''),maxBuffer:16<<20});
    const files=new Map();
    let offset=0;
    for(const path of list){
        const start=bytes.indexOf(10,offset)+1;
        const length=Number(bytes.toString('ascii',offset,start-1).match(/ blob (\d+)$/)?.[1]);
        assert.ok(Number.isSafeInteger(length),path);
        files.set(path,bytes.toString('utf8',start,start+length));offset=start+length+1;
    }
    assert.equal(offset,bytes.length);
    const entry='reference.ts',prefix='/pinned-m7/';
    files.set(entry,`export {createInitialState,dispatchCommand,arenaView,${revision===preCandidate?'runIsolated':''}} from 'oot-core';
        export {hashBrowser,applyMigrationSnapshot} from 'oot-persistence/browser';
        ${observer?"export {observeDecisions} from './packages/oot-platform/src/decision-view.js';":''}`);
    const result=await build({configFile:false,publicDir:false,logLevel:'error',
        build:{target:'es2022',minify:false,write:false,lib:{entry:'reference',name:'M7Reference',formats:['iife']}},
        plugins:[{name:'checkpoint',enforce:'pre',
            resolveId(id,importer){
                if(!importer)return prefix+entry;
                const path=id==='oot-core'?roots[0]+'/index.ts':id==='oot-persistence/browser'?roots[1]+'/browser.ts':
                    posix.join(posix.dirname(importer.slice(prefix.length)),id).replace(/\.js$/,'.ts');
                assert.ok(importer.startsWith(prefix)&&files.has(path),id+' in '+importer);
                return prefix+path;
            },
            load(id){const source=files.get(id.slice(prefix.length));assert.ok(source,id);return source;}
        }]});
    const filesOut=(Array.isArray(result)?result[0]:result).output;
    assert.equal(filesOut.length,1);
    const code=filesOut[0].code;
    const mod=await import('data:text/javascript;base64,'+Buffer.from(code+'\nexport default M7Reference;').toString('base64'));
    return {code,engine:mod.default};
}
