import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {readFileSync,readdirSync,statSync,writeFileSync} from 'node:fs';
import {gzipSync,gunzipSync} from 'node:zlib';
import assert from 'node:assert/strict';

const versions=['0.17.0','0.17.1','0.19.0','0.19.1','0.20.0','0.20.1'];
const originals=execFileSync('git',['ls-files','--others','--exclude-standard','-z'],{encoding:'utf8'}).split('\0')
    .filter(p=>p.startsWith('docs/')||p.startsWith('harness/reviews/'));
assert.equal(originals.length,3);
const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
const measure=(root,files)=>files.sort().map(path=>{
    const file=root+path,stat=statSync(file,{bigint:true});
    assert.ok(stat.isFile());
    return [path,Number(stat.size),stat.mtimeNs.toString(),sha(readFileSync(file))];
});
function tree(root){
    const paths=readdirSync(root,{recursive:true,withFileTypes:true}).filter(x=>x.isFile())
        .map(x=>(x.parentPath+'/'+x.name).replaceAll('\\','/'));
    return measure('',paths);
}
const result=Object.fromEntries(versions.map(v=>[v,tree('../artifacts/'+v)]));
result.originals=measure('',originals);
result.evidence=tree('harness/m7/0201');
const path='harness/m7/0210/delivery/protected.json.gz';
if(process.argv.includes('--baseline'))writeFileSync(path,gzipSync(JSON.stringify(result)),{flag:'wx'});
else assert.deepEqual(result,JSON.parse(gunzipSync(readFileSync(path))));
const summary=Object.fromEntries(Object.entries(result).map(([k,v])=>[k,{files:v.length,pathSizeMtimeNsSha256:sha(JSON.stringify(v))}]));
console.log(JSON.stringify(summary,null,2));
