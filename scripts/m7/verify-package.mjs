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
import {artSource} from './art-source.mjs';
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
    assert.equal(ui5.length,1063);
    assert.equal(ui5.length,declared.ui5Files);
    assert.deepEqual(offline.tiers.ON_DEMAND_PACKS.filter(f=>f.startsWith('art/ui5/')).map(f=>'web/'+f).sort(),ui5);
    assert.deepEqual([...offline.tiers.CORE,...offline.tiers.WARM_DEFERRED,...offline.tiers.ON_DEMAND_PACKS].sort(),offline.assets.toSorted());
    assert.deepEqual(offline.legacy.map(a=>a.sourceEngine),['0.16.0','0.16.4','0.17.1','0.17.5','0.18.0','0.18.5','0.19.0','0.19.1','0.20.0','0.20.1']);
    assert.ok(offline.legacy.every(a=>a.targetEngine===declared.engineVersion&&a.targetContent===declared.contentVersion));
    const notice=JSON.parse(readFileSync(join(folder,'notices/m7-art.json')));
    const {ui5:art,remaster}=notice;
    assert.equal(art.sourceCommit,declared.sourceCommit);
    assert.deepEqual(Object.keys(art.batches),[21,22,23,24,25,26,27,28,29,30].map(n=>'art/art-batch-'+n+'/manifest.json'));
    assert.deepEqual([...Object.values(art.batches).flatMap(b=>b.assets),...Object.keys(art.catalogs)].sort(),ui5);
    for(const [path,digest] of Object.entries(art.catalogs))assert.equal(digest,declared.files[path]);
    const hashes=new Map(inventory);
    // Compare the decompressed bytes directly to the pinned manifests. A notice
    // or a self-consistent replacement manifest alone cannot authorize new art.
    const source=(revision,path)=>execFileSync('git',['show',revision+':'+path],{cwd:repo,windowsHide:true,maxBuffer:8<<20});
    const checkAsset=({file,sha256,bytes,visiblePureBlackPixels})=>{
        const path='art/'+file;
        assert.equal(hashes.get(path),sha256,path);
        assert.equal(sizes.get(path),bytes,path);
        if(file.endsWith('.webp'))assert.equal(visiblePureBlackPixels,0,file);
        return 'web/'+path;
    };
    for(const [path,batch] of Object.entries(art.batches)){
        const bytes=source(target.sourceCommit,path),data=JSON.parse(bytes);
        assert.deepEqual(batch,{sha256:sha(bytes),license:data.license,assets:data.assets.map(a=>checkAsset(a.runtime))});
    }
    const catalog=JSON.parse(readFileSync(join(folder,'web/art/ui5/catalog.json')));
    assert.equal(catalog.assets.length,1061);
    assert.deepEqual(catalog.assets.map(checkAsset).sort(),ui5.filter(f=>!f.endsWith('/catalog.json')));
    assert.deepEqual(['.webp','.json','.opus'].map(ext=>ui5.filter(f=>f.endsWith(ext)).length),[1000,59,4]);
    assert.equal(notice.artSource,artSource);
    assert.equal(remaster.manifest,'art/art-batch-31/manifest.json');
    const raw=source(target.sourceCommit,remaster.manifest),record=JSON.parse(raw);
    assert.equal(record.remasterMap.file,'art/art-batch-31/neon-remaster-map.json');
    const mapBytes=source(target.sourceCommit,record.remasterMap.file),neon=JSON.parse(mapBytes);
    assert.deepEqual([sha(mapBytes),mapBytes.length],[record.remasterMap.sha256,record.remasterMap.bytes]);
    assert.deepEqual(remaster,{sourceCommit:target.sourceCommit,originalSource:artSource,manifest:remaster.manifest,
        sha256:sha(raw),license:record.license,remasterMap:record.remasterMap,base:neon.sourceCommit,
        characterId:'gemini_neon',warm:neon.warm,catalog:neon.catalog,assets:neon.assets,images:record.assets.map(a=>checkAsset(a.runtime))});
    assert.deepEqual([record.batch,record.sourceCommit,neon.characterId,neon.assets.length,remaster.images.length],
        [31,neon.sourceCommit,'gemini_neon',15,65]);
    assert.equal(new Set(remaster.images).size,65);
    assert.deepEqual(remaster.images.filter(f=>!f.startsWith('web/art/ui5/')).sort(),
        neon.assets.map(r=>'web/art/'+r.file).sort());
    assert.equal(neon.catalog.file,'m7-expansion/catalogs/17/0.18.5/catalog.json');
    const index='harness/m7/0190/extra-sha.json';
    const previous=JSON.parse(source('d4ef5b4b',index)),current=JSON.parse(source(target.sourceCommit,index));
    assert.equal(current.length,previous.length);
    const changed=current.filter((r,i)=>r.sha256!==previous[i].sha256);
    assert.deepEqual(changed.map(r=>r.file).sort(),neon.assets.map(r=>r.file).sort());
    for(const [i,r] of current.entries()){
        const old=previous[i],n=neon.assets.find(x=>x.file===r.file);
        if(!n)assert.deepEqual(r,old);
        else{
            assert.deepEqual([old.file,old.sha256,old.bytes],[n.file,n.oldSha256,n.oldBytes]);
            assert.deepEqual(r,{...old,sha256:n.newSha256,bytes:n.newBytes});
        }
    }
    const remapped=new Map([...neon.assets,neon.catalog].map(x=>[x.file,x]));
    assert.equal(remapped.size,16);
    // Verify the untouched 379 records and both sides of every substitution.
    // The batch-17 index itself is distinct from the 15 remastered bitmaps.
    const keys=['15c','16a','16b','17','18a','18b','19'].map(id=>'art/art-batch-'+id+'/manifest.json');
    assert.deepEqual(Object.keys(notice.batches),keys);
    for(const file of keys){
        const pinned=source(artSource,file),{runtime,license}=JSON.parse(pinned);
        assert.deepEqual(notice.batches[file],{sha256:sha(pinned),license,assets:runtime.map(x=>'web/art/'+x.file)});
        for(const old of runtime){
            const r=remapped.get(old.file),path='art/'+old.file;
            if(r){
                assert.equal(file,'art/art-batch-17/manifest.json');
                assert.deepEqual([r.oldSha256,r.oldBytes],[old.sha256,old.bytes],path);
                remapped.delete(old.file);
            }
            assert.deepEqual([hashes.get(path),sizes.get(path)],r?[r.newSha256,r.newBytes]:[old.sha256,old.bytes],path);
        }
    }
    assert.equal(remapped.size,0);
    const m7Assets=Object.values(notice.batches).flatMap(x=>x.assets);
    assert.deepEqual([m7Assets.length,new Set(m7Assets).size,declared.m7Files],[395,395,395]);
    assert.equal(declared.m7Bytes,bytes(m7Assets.map(f=>f.slice(4))));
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
