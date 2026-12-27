// Run the ten original preproduction cases without changing the art checkout.
// Keep the production camera import. Rebase read paths and script paths only.
import {execFileSync,spawnSync} from 'node:child_process';
import {writeFileSync,unlinkSync} from 'node:fs';
import {artSource} from './art-source.mjs';
const base='../out-of-tokens-m7-art';
const git=(...args)=>execFileSync('git',args,{encoding:'utf8'}).trim();
if(git('-C',base,'rev-parse','HEAD')!==artSource||git('-C',base,'status','--porcelain','-uno'))throw Error('Expected a clean pinned source checkout');
const entry=git('show',artSource+':apps/web/m7-art-preprod.test.ts');
const rebased=entry.replace("resolve('art',","resolve('"+base+"/art',")
    .replaceAll("'apps/web/public/art'","'"+base+"/apps/web/public/art'")
    .replaceAll("readFileSync('apps/web/","readFileSync('"+base+"/apps/web/")
    .replaceAll("'scripts/stage-m7-art.mjs'","'"+base+"/scripts/stage-m7-art.mjs'")
    .replaceAll("'scripts/m7_art/verify.py'","'"+base+"/scripts/m7_art/verify.py'");
const file='apps/web/m7-pinned-'+process.pid+'.test.ts';
writeFileSync(file,rebased+'\n',{flag:'wx'});
try{
    const r=spawnSync(process.execPath,['node_modules/vitest/vitest.mjs','run','--no-cache','--reporter=verbose',file],{
        stdio:'inherit',env:{...process.env,VITEST_MAX_WORKERS:'4'}
    });
    if(r.error)throw r.error;
    process.exitCode=r.status??1;
}finally{unlinkSync(file);}
