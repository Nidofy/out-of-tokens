// Read-only check for the ZIP32 profile emitted by scripts/city/zip.mjs.
// Compare each decompressed entry with both the folder and its declared digest.
import {readFileSync,readdirSync} from 'node:fs';
import {resolve,join,relative} from 'node:path';
import {inflateRawSync,crc32} from 'node:zlib';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import assert from 'node:assert/strict';
import {tools,product,browserFiles,targetFile} from './package-inputs.mjs';
import {exampleNames} from './release-examples.mjs';
import {hash} from '../../packages/oot-persistence/dist/index.js';
const sha=bytes=>createHash('sha256').update(bytes).digest('hex');

export function verifyPackage(dir){
    const root=resolve(dir);
    const note=readFileSync(join(root,'SHA256SUMS.txt'),'utf8');
    const match=/^([a-f0-9]{64})  (Out-of-Tokens-0\.21\.0-web(?:-preview)?)\.zip\r?\n$/.exec(note);
    assert(match,'Missing package checksum');
    const [,expected,name]=match;
    const zip=readFileSync(join(root,name+'.zip'));
    assert.equal(sha(zip),expected);
    const folder=join(root,name);
    const files=readdirSync(folder,{recursive:true,withFileTypes:true}).filter(item=>{
        assert(item.isFile()||item.isDirectory(),'Unexpected entry '+item.name);
        return item.isFile();
    }).map(item=>relative(folder,join(item.parentPath,item.name)).replaceAll('\\','/')).sort();
    const declared=JSON.parse(readFileSync(join(folder,'manifest.json'),'utf8'));
    assert.deepEqual([...Object.keys(declared.files),'manifest.json'].sort(),files);
    assert.equal(declared.engineVersion,'0.21.0');
    assert.equal(declared.contentVersion,'m8-living-world');
    const repo=resolve(import.meta.dirname,'../..');
    const target=JSON.parse(readFileSync(join(repo,targetFile),'utf8'));
    assert.equal(target.browserHash,sha(JSON.stringify(browserFiles.map(f=>[f,sha(readFileSync(join(repo,f)))]))));
    assert.deepEqual(declared.examples.map(e=>e.file),exampleNames.map(k=>'examples/'+k+'.json'));
    assert.deepEqual(files.filter(f=>f.startsWith('examples/')),declared.examples.map(e=>e.file).sort());
    assert.equal(hash(declared.examples.map(e=>[e,declared.files[e.file]])),target.examplesHash);
    for(const [key,value] of Object.entries(target))assert.equal(declared[key],value,key);
    const preview=name.endsWith('-preview');
    assert.equal(declared.distribution,preview?'preview':'local-web');
    if(preview){
        assert.equal(declared.packagerCommit,null,'UNEXPECTED_PREVIEW_SOURCE');
    }else{
        const git=(...args)=>execFileSync('git',args,{
            cwd:resolve(import.meta.dirname,'../..'),windowsHide:true,encoding:'utf8'
        }).trim();
        const latest=git('rev-list','-1','HEAD','--',...tools);
        assert.match(latest,/^[a-f0-9]{40}$/);
        assert.equal(declared.packagerCommit,latest,'WRONG_PACKAGER_SOURCE');
        assert.equal(latest,target.sourceCommit);
        git('diff','--quiet',latest,'--',...product);
        git('diff','--quiet','HEAD','--',targetFile,...browserFiles);
    }
    const inventory=[],sizes=new Map();
    let offline;
    const web=files.filter(f=>f.startsWith('web/'));
    assert.equal(web.length,target.webFiles);
    // Only the exact closed inventory is read from disk. No extraction.
    const u16=offset=>zip.readUInt16LE(offset),u32=offset=>zip.readUInt32LE(offset);
    const end=zip.length-22;
    assert.equal(u32(end),0x06054b50);
    assert.equal(u16(end+20),0);
    assert.equal(u32(end+4),0);
    assert.equal(u16(end+8),files.length);
    assert.equal(u16(end+10),files.length);
    const start=u32(end+16);
    assert.equal(start+u32(end+12),end);
    let next=start,local=0,expanded=0;
    for(const file of files){
        const path=name+'/'+file;
        assert.equal(u32(next),0x02014b50);
        assert.equal(u32(next+42),local);
        assert.equal(u32(local),0x04034b50);
        assert.equal(u16(local+6),0x800);
        assert(zip.subarray(local+4,local+30).equals(zip.subarray(next+6,next+32)),path);
        const size=u16(next+28);
        assert.equal(zip.toString('utf8',next+46,next+46+size),path);
        assert.equal(zip.toString('utf8',local+30,local+30+size),path);
        assert.equal(u32(next+30),0);
        assert.equal(u16(next+34),0);
        const method=u16(next+10),packed=u32(next+20),length=u32(next+24);
        const source=readFileSync(join(folder,file));
        assert.equal(source.length,length,path);
        assert([0,8].includes(method),path);
        const offset=local+30+size;
        const data=zip.subarray(offset,offset+packed);
        const raw=method===0?data:inflateRawSync(data,{maxOutputLength:Math.max(1,length)});
        assert.equal(raw.length,length,path);
        assert.equal(crc32(raw),u32(next+16),path);
        const digest=sha(raw);
        assert.equal(digest,sha(source),path);
        if(file!=='manifest.json')assert.equal(digest,declared.files[file],path);
        if(file.startsWith('web/')){
            inventory.push([file.slice(4),digest]);
            sizes.set(file.slice(4),raw.length);
            if(file==='web/offline-assets.json')offline=JSON.parse(raw.toString('utf8'));
        }
        local=offset+packed;
        next+=46+size;
        expanded+=length;
    }
    assert.equal(local,start);
    assert.equal(next,end);
    // Only arrays of paths and hexadecimal strings, in sorted ZIP entry order.
    // This calculation is independent of the builder's persistence serializer.
    const webHash=sha(JSON.stringify(inventory));
    assert.equal(webHash,target.webHash,'WEB_CONTENT_MISMATCH');
    assert.deepEqual([...offline.assets,'sw.js','offline-assets.json'].sort(),inventory.map(([path])=>path));
    assert.deepEqual([...offline.coreAssets,...offline.deferredAssets].sort(),[...offline.assets].sort());
    const bytes=paths=>paths.reduce((n,path)=>n+sizes.get(path),0);
    assert.equal(bytes(offline.assets),target.fullBytes);
    assert.equal(bytes(offline.coreAssets),target.coreBytes);
    assert.equal(bytes(offline.deferredAssets),declared.deferredBytes);
    assert.equal(offline.largestWarm,target.worstWarm);
    assert.ok(target.coreBytes<=6200000&&target.worstWarm<=4500000);
    assert.deepEqual(offline.tiers.ON_DEMAND_PACKS.filter(f=>f.startsWith('art/ui4/')).sort(),
        ['art/ui4/catalog.json','art/ui4/world-silicon-metro-map.webp']);
    const ui5=web.filter(f=>f.startsWith('web/art/ui5/'));
    assert.equal(ui5.length,653);
    assert.equal(ui5.length,declared.ui5Files);
    assert.deepEqual(offline.tiers.ON_DEMAND_PACKS.filter(f=>f.startsWith('art/ui5/')).map(f=>'web/'+f).sort(),ui5);
    assert.deepEqual([...offline.tiers.CORE,...offline.tiers.WARM_DEFERRED,...offline.tiers.ON_DEMAND_PACKS].sort(),offline.assets.toSorted());
    const art=JSON.parse(readFileSync(join(folder,'notices/m7-art.json'))).ui5;
    assert.equal(art.sourceCommit,declared.sourceCommit);
    assert.deepEqual(Object.keys(art.batches),[21,22,23,24,25].map(n=>'art/art-batch-'+n+'/manifest.json'));
    assert.deepEqual([...Object.values(art.batches).flatMap(b=>b.assets),...Object.keys(art.catalogs)].sort(),ui5);
    for(const [path,digest] of Object.entries(art.catalogs))assert.equal(digest,declared.files[path]);
    const hashes=new Map(inventory);
    const cacheKey='oot-alpha-'+sha(offline.assets.map(f=>f+hashes.get(f)).join('|')).slice(0,12);
    assert.equal(cacheKey,offline.key);
    assert.equal(cacheKey,target.cacheKey);
    assert.equal(sha(readFileSync(join(folder,'start.mjs'))),sha(readFileSync(join(import.meta.dirname,'start.mjs'))));
    const check=execFileSync(process.execPath,[join(folder,'start.mjs'),'--check'],{encoding:'utf8',windowsHide:true}).trim();
    assert.equal(check,'0.21.0 m8-living-world '+web.length+' Web files verified, '+(files.length-1)+' manifest entries verified');
    return {name,product:declared.sourceCommit,packagerCommit:declared.packagerCommit,
        cacheKey,webHash,zipSHA256:expected,zipBytes:zip.length,
        entries:files.length,expanded,webFiles:web.length,checked:files.length,differences:0,check};
}

if(process.argv[1]&&resolve(process.argv[1])===import.meta.filename){
    assert(process.argv[2],'Usage: node scripts/m7/verify-package.mjs FOLDER');
    console.log(JSON.stringify(verifyPackage(process.argv[2]),null,2));
}
