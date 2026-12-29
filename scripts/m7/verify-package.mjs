// Read-only check for the ZIP32 profile emitted by scripts/city/zip.mjs.
// Compare each decompressed entry with both the folder and its declared digest.
import {readFileSync,readdirSync} from 'node:fs';
import {resolve,join,relative} from 'node:path';
import {inflateRawSync,crc32} from 'node:zlib';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import assert from 'node:assert/strict';
import {tools} from './package-inputs.mjs';
const sha=bytes=>createHash('sha256').update(bytes).digest('hex');

export function verifyPackage(dir){
    const root=resolve(dir);
    const note=readFileSync(join(root,'SHA256SUMS.txt'),'utf8');
    const match=/^([a-f0-9]{64})  (Out-of-Tokens-0\.19\.1-web(?:-preview)?)\.zip\r?\n$/.exec(note);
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
    assert.equal(declared.engineVersion,'0.19.1');
    assert.equal(declared.contentVersion,'m7-seasons');
    const target=JSON.parse(readFileSync(new URL('../../harness/m7/0191/release-target.json',import.meta.url),'utf8'));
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
        git('merge-base','--is-ancestor',target.sourceCommit,latest);
        git('diff','--quiet',latest,'--',...tools);
    }
    const inventory=[],sizes=new Map();
    let offline;
    const web=files.filter(f=>f.startsWith('web/'));
    assert.equal(web.length,769);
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
    const hashes=new Map(inventory);
    const cacheKey='oot-alpha-'+sha(offline.assets.map(f=>f+hashes.get(f)).join('|')).slice(0,12);
    assert.equal(cacheKey,offline.key);
    assert.equal(cacheKey,target.cacheKey);
    assert.equal(sha(readFileSync(join(folder,'start.mjs'))),sha(readFileSync(join(import.meta.dirname,'start.mjs'))));
    const check=execFileSync(process.execPath,[join(folder,'start.mjs'),'--check'],{encoding:'utf8',windowsHide:true}).trim();
    assert.match(check,/0\.19\.1 m7-seasons 769 Web files verified/);
    return {name,product:declared.sourceCommit,packagerCommit:declared.packagerCommit,
        cacheKey,webHash,zipSHA256:expected,zipBytes:zip.length,
        entries:files.length,expanded,webFiles:web.length,checked:files.length,differences:0,check};
}

if(process.argv[1]&&resolve(process.argv[1])===import.meta.filename){
    assert(process.argv[2],'Usage: node scripts/m7/verify-package.mjs FOLDER');
    console.log(JSON.stringify(verifyPackage(process.argv[2]),null,2));
}
