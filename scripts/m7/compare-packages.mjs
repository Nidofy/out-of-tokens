// Compare independent release outputs, including the expanded files and the
// literal checksum text. Each root must also pass the standalone ZIP verifier.
import assert from 'node:assert/strict';
import {readdirSync,readFileSync,realpathSync} from 'node:fs';
import {basename,join,relative} from 'node:path';
import {verifyPackage} from './verify-package.mjs';

const roots=process.argv.slice(2).map(dir=>realpathSync(dir));
assert.ok(roots.length>=2,'Usage: node scripts/m7/compare-packages.mjs FIRST SECOND [DELIVERY]');
assert.equal(new Set(roots).size,roots.length,'Use different output directories');
const first=verifyPackage(roots[0]);
assert.equal(first.name,'Out-of-Tokens-0.20.1-web');
function inventory(root){
    assert.deepEqual(readdirSync(root).sort(),[first.name,first.name+'.zip','SHA256SUMS.txt'].sort());
    return readdirSync(root,{recursive:true,withFileTypes:true}).filter(item=>{
        assert.ok(item.isFile()||item.isDirectory(),'Unexpected entry '+item.name);
        return item.isFile();
    }).map(item=>relative(root,join(item.parentPath,item.name)).replaceAll('\\','/')).sort();
}
const paths=inventory(roots[0]);
assert.equal(paths.length,first.entries+2);
for(const root of roots.slice(1)){
    assert.deepEqual(verifyPackage(root),first);
    assert.deepEqual(inventory(root),paths);
}
let bytes=0;
for(const file of paths){
    const expected=readFileSync(join(roots[0],file));
    for(const root of roots.slice(1))
        assert.ok(expected.equals(readFileSync(join(root,file))),basename(root)+' differs at '+file);
    bytes+=expected.length;
}
console.log(JSON.stringify({folders:roots.map(root=>basename(root)),product:first.product,
    cacheKey:first.cacheKey,zipSHA256:first.zipSHA256,zipBytes:first.zipBytes,
    expandedFiles:first.entries,expandedBytes:first.expanded,checksumBytes:bytes-first.expanded-first.zipBytes,
    comparedFilesPerFolder:paths.length,comparedBytesPerFolder:bytes,differences:0},null,2));
