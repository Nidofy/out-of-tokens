// Run after pnpm check. Preview archives are clearly marked and never a release.
import {readFileSync,readdirSync,writeFileSync,mkdirSync} from 'node:fs';
import {dirname,join,relative,resolve} from 'node:path';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {engineVersion} from '../../packages/oot-core/dist/index.js';
import {loadCityCandidate} from '../../packages/oot-content/dist/index.js';
import {hash,hashRules} from '../../packages/oot-persistence/dist/index.js';
import {notices} from '../city/notices.mjs';
import {archive} from '../city/zip.mjs';

import {artSource} from './art-source.mjs';
import {tools,product,evidence,targetFile,browserFiles,channels} from './package-inputs.mjs';
import {releaseExamples} from './release-examples.mjs';
import {migrationTarget} from '../../tools/m6-legacy-export/target.mjs';

const [destination,mode]=process.argv.slice(2);
const lock=destination==='--lock'&&!mode;
assert.ok(lock||(destination&&['preview','release'].includes(mode)),'Usage: node scripts/m7/package.mjs --lock | NEW_FOLDER preview|release');
const here=import.meta.dirname,root=resolve(here,'../..');
assert.equal(resolve('.'),root);
const sha=data=>createHash('sha256').update(data).digest('hex');
const get=f=>JSON.parse(readFileSync(f,'utf8'));
const git=(...args)=>execFileSync('git',args,{encoding:'utf8'}).trim();
const c=loadCityCandidate(),preview=mode==='preview';
// Reuse immutable command inputs only. UI and traffic measurements must be new.
const stamp=get(evidence+'vectors-0.21.0.json');
const sample=get(evidence+'x04.json');
const target=lock?null:get(targetFile);
const candidate=lock?git('rev-parse','HEAD'):target.sourceCommit;
const packagerCommit=preview||lock?null:git('log','-1','--format=%H','--',...tools);
const contentHash=hash(c),rulesHash=hashRules(c);
assert.equal(engineVersion,'0.21.0');
assert.equal(c.version,'m8-living-world');
assert.match(candidate,/^[0-9a-f]{40}$/);
const verifySource=()=>{
    for(const revision of ['d4ef5b4bb975f0aa5fa7fb25a077290f423175c9','6416ed35','5e7031d6','14dd8f61','962da165','00865f8f','f39355dc',
        'ad6f9bd205687e13a9b75a0186a57e55c4f92259','6a161c13069b323242b5723342f10fc0c5a10019',
        'e0204cd19dbaf1a89f57944a2535b367fa152ec2','073c68a6cae5dd135cd1cd46ebe1c46d72e4a698'])
        git('merge-base','--is-ancestor',revision,candidate);
    git('diff','--exit-code',candidate,'--',...product);
    git('diff','--exit-code','d4ef5b4bb975f0aa5fa7fb25a077290f423175c9','--','content',
        ...['m7-handover','m7-activation','projects-b1','commissions-m5','m8-sisters-soul'].map(f=>':!content/campaign/'+f+'.json'),
        'harness/m7/0201','harness/m7/vectors-0.20.1.json','harness/m7/0190','harness/m7/0191',
        'harness/m7/0200','harness/m7/vectors-0.20.0.json',':!harness/m7/0190/extra-sha.json');
    // Batch 31 also refreshes the active M7 asset index. Permit exactly the
    // fifteen mapped substitutions, with neither reordering nor other edits.
    const index='harness/m7/0190/extra-sha.json';
    git('diff','--exit-code','e0204cd19dbaf1a89f57944a2535b367fa152ec2',candidate,'--',index);
    const oldIndex=JSON.parse(git('show','d4ef5b4b:'+index));
    const changes=new Map(get('art/art-batch-31/neon-remaster-map.json').assets.map(r=>[r.file,r]));
    assert.equal(changes.size,15);
    assert.deepEqual(get(index),oldIndex.map(r=>{
        const n=changes.get(r.file);
        if(!n)return r;
        assert.deepEqual([r.sha256,r.bytes],[n.oldSha256,n.oldBytes]);
        changes.delete(r.file);
        return {...r,sha256:n.newSha256,bytes:n.newBytes};
    }));
    assert.equal(changes.size,0);
    git('diff','--exit-code',candidate,'--','apps/web/public/art/ui5','art/art-batch-2[1-9]','art/art-batch-3[01]');
    git('diff','--exit-code','00865f8f',candidate,'--','art/art-batch-21','art/art-batch-24','art/art-batch-25');
    assert.equal(git('status','--porcelain','--',...product,'scripts'),'');
    git('diff','--exit-code','HEAD','--','harness/m7');
    const newProofs=git('ls-files','--others','--exclude-standard','--','harness/m7');
    // Only the new release evidence may still await the second commit.
    // All actual product inputs, including the pinned command corpus, are tracked.
    for(const f of newProofs.split(/\r?\n/).filter(Boolean))
        assert.ok(f.startsWith(evidence)&&!product.includes(f),'Untracked release input '+f);
    for(const f of product.filter(f=>f.startsWith(evidence)))git('ls-files','--error-unmatch',f);
    if(!preview&&!lock)assert.equal(packagerCommit,candidate,'Use the pinned shipping tools');
    assert.equal(stamp.engineVersion,engineVersion);
    assert.equal(stamp.contentVersion,c.version);
    assert.equal(stamp.contentHash,contentHash);
    assert.equal(stamp.rulesHash,rulesHash);
};
verifySource();
const entries=Object.create(null);
const add=(path,data)=>{
    assert.ok(!Object.hasOwn(entries,path),path);
    entries[path]=Buffer.isBuffer(data)?data:Buffer.from(data,'utf8');
};
const dist='apps/web/dist';
const paths=readdirSync(dist,{recursive:true,withFileTypes:true}).filter(e=>e.isFile())
    .map(e=>relative(dist,join(e.parentPath,e.name)).replaceAll('\\','/')).sort();
const site=get(join(dist,'offline-assets.json'));
assert.deepEqual(migrationTarget(c,site.legacy),get(evidence+'inheritance.json').target);
assert.deepEqual(paths,[...site.assets,'offline-assets.json','sw.js'].sort());
assert.deepEqual([...site.coreAssets,...site.deferredAssets].sort(),[...site.assets].sort());
assert.equal(new Set(paths).size,paths.length);
const sums=paths.map(path=>{
    const bytes=readFileSync(join(dist,path));
    add('web/'+path,bytes);
    return [path,sha(bytes)];
});
const webHash=hash(sums);
const files=Object.fromEntries(sums);
assert.equal(site.key,'oot-alpha-'+sha(site.assets.map(f=>f+files[f]).join('|')).slice(0,12));
const bytes=assets=>assets.reduce((n,key)=>n+entries['web/'+key].length,0);
const coreBytes=bytes(site.coreAssets),deferredBytes=bytes(site.deferredAssets);
assert.equal(site.key,sample.key);
{
    const required=[
        'offline-new','offline-chapter4','01-event-false','01-event-true','05-inspect-accept','05-inspect-deliver',
        '03-07-preview-0','03-07-preview-1','07-threshold','06-scope-chat','06-scope-advance','03-11-defense','04-tech',
        '02-12-tech-true','02-12-tech-false',
        ...[4,6].flatMap(cap=>['true','false','true-dark','false-dark'].map(id=>'08-09-16-crew-'+cap+'-'+id)),
        '08-presets','10-portrait','13-14-album','15-production','17-ring','18-preferences','journal',
        'metro-scout-true','metro-hearing-true','metro-scout-false','metro-hearing-false'
    ];
    const hashes=new Map();
    const same=(scenario,digest)=>{
        assert.match(digest,/^[a-f0-9]{64}$/);
        if(hashes.has(scenario))assert.equal(digest,hashes.get(scenario),scenario);
        hashes.set(scenario,digest);
    };
    for(const channel of channels){
        const result=get(evidence+'ui402-'+channel+'.json');
        assert.equal(result.key,site.key);
        assert.equal(result.channel,channel);
        assert.equal(result.engineVersion,engineVersion);
        assert.deepEqual(result.cases.map(r=>r.name).sort(),required.toSorted(),'Full UI 4.0.2 suite required');
        assert.ok(result.cases.every(r=>r.ok&&!r.errors.length&&!r.csp.length));
        const offline=result.cases.filter(r=>r.name.startsWith('offline-'));
        assert.deepEqual(offline.map(r=>[r.name,r.offlineReload]),[['offline-new',true],['offline-chapter4',true]]);
        assert.deepEqual([result.core,result.full,result.worstWarm],[site.coreBytes,site.fullBytes,site.largestWarm]);
        const viewports=[[320,568],[360,640],[390,844],[560,800],[568,320],[667,375],[768,1024],[844,390],[1280,720]];
        const suites=['01-nine-viewports-hud-dock-ring','02-partner-profile-subtabs-latch-touch-wardrobe',
            '03-event-theater-contrast-tooltip-tone','04-defense-short-landscapes-and-reasons',
            '05-scope-esc-focus-and-drawer-inspect','06-office-constellation-metro-seal',
            '07-ui5-drag-jukebox-poster-english-lexical','08-title-screen-zero-neighbor-leak',
            '09-arena-live-dango-clash-and-poster','10-arena-still-instant-strip-and-threshold-seal',
            '11-m8-wardrobe-fitting-standee-qol'];
        for(const matrix of [false,true]){
            const ui=get(evidence+'ui5-'+channel+(matrix?'-matrix':'')+'.json');
            assert.deepEqual([ui.channel,ui.engineVersion,ui.key,ui.browser,ui.coreBytes,ui.largestWarmBytes,ui.matrix],
                [channel,engineVersion,site.key,result.browser,coreBytes,site.largestWarm,matrix]);
            assert.deepEqual(ui.viewportsCovered,viewports);
            assert.deepEqual(ui.cases.map(r=>[r.name,r.viewport]),
                suites.flatMap(name=>(matrix?viewports:[null]).map(size=>[name,size])));
            assert.ok(ui.cases.every(r=>r.ok&&r.requests>0&&!r.httpFailures.length&&!r.errors.length&&!r.csp.length));
            for(const r of ui.cases){
                if(r.name===suites[1]){
                    same('wardrobe',r.wardrobeHash);
                    assert.deepEqual([r.checks.holdMs,r.checks.holdFee,r.checks.repeatUnlocks],[560,0,1]);
                    assert.ok(!r.checks.ritualHeading.includes('bluewhale.r1'));
                    same('switch',r.checks.switchHash);
                    if(!matrix){
                        assert.equal(r.collection.panels,3);
                        assert.equal(new Set(r.collection.outfits.map(x=>x.outfit)).size,10);
                        assert.equal(new Set(r.collection.accessories.map(x=>x.accessory)).size,16);
                        for(const x of r.collection.outfits)same('look-'+x.outfit,x.stateHash);
                        for(const x of r.collection.accessories)same('wear-'+x.accessory,x.stateHash);
                    }
                }
                if(r.name===suites[5])assert.match(r.studio,/ui5-studio:basic-back/);
                if(r.name===suites[7])assert.ok(r.checks.minContrast>=7);
                if(r.name===suites[8])assert.deepEqual([r.checks.skipButtons,r.checks.staticDuringLive,r.checks.panels],[1,0,3]);
                if(r.name===suites[10]){
                    assert.match(r.checks.stageImgSrc,/ui5\/outfits\/career_pro\/bluewhale-portrait\.webp$/);
                    assert.deepEqual([r.checks.emptyRockers,r.checks.dutyPresets],[0,3]);
                    assert.ok(r.checks.filledAfterAutoPick>=1);
                }
                if(r.name===suites[5])same('theme',r.themeHash);
                if(r.name===suites[6]){
                    assert.match(r.agi,/ui5-agi:/);
                    if(!matrix){
                        assert.ok(r.spatial.unchanged&&r.spatial.plaque.length>0);
                        assert.deepEqual(r.spatial.expected.effects.map(e=>e.kind),['pair','whitenoise','thermal']);
                    }
                    same('hover',r.hoverHash);
                    assert.ok(Array.isArray(r.dropCommands)&&r.dropCommands.length<=1);
                    same('vinyl after '+JSON.stringify(r.dropCommands),r.vinylHash);
                }
            }
        }
        const traffic=get(evidence+'x04-'+channel+'.json');
        assert.deepEqual(traffic,{engineVersion,browser:result.browser,key:site.key,core:coreBytes,full:site.fullBytes,
            worstWarm:site.largestWarm,first:result.first,offline});
        assert.deepEqual(traffic.first.failed,[]);
        if(channel==='chrome')assert.deepEqual(sample,traffic);
        const m8=get(evidence+'m8-'+channel+'.json');
        assert.deepEqual([m8.engineVersion,m8.key,m8.channel,m8.browser,m8.chapter,m8.zipSHA256],
            [engineVersion,site.key,channel,result.browser,4,null]);
        assert.ok(m8.requests>0&&!m8.failure&&m8.coldOfflineUnchanged&&m8.warmOffline&&m8.offlineReload);
        assert.equal(m8.catalogBeforeWorker,true);
        assert.deepEqual(m8.offlineInventory,{catalog:true,portrait:true,rig:true});
        assert.deepEqual([...m8.errors,...m8.warnings,...m8.csp,...m8.httpFailures],[]);
        assert.equal(m8.offlineAudio.state,'running');
        assert.equal(m8.offlineAudio.seconds,m8.audio.at(-1).loop.seconds);
        assert.deepEqual(m8.mesh.map(x=>x.key),['bluewhale','gpt_astra_star','gemini_neon','claude_opus']);
        for(const x of m8.mesh){
            assert.deepEqual([x.driver,x.width,x.height,x.files],['spine-webgl',768,1024,9]);
            assert.match(x.context,/^WebGL/);
            assert.ok(x.samples.length===2&&x.samples.every(s=>s.visible>1000)&&x.samples[0].signature!==x.samples[1].signature);
        }
        assert.deepEqual(m8.audio.map(x=>x.track),['jade_canal','midnight_rhodes','agi_pulse','daylight_lofi']);
        for(const x of m8.audio){
            assert.deepEqual([x.file,x.status,x.mime,x.loop.state],['art/ui5/audio/'+x.track+'.opus',200,'audio/ogg; codecs=opus','running']);
            assert.ok(x.loop.seconds>1);
            same('track-'+x.track,x.stateHash);
        }
        assert.deepEqual(m8.furniture,['whiteboard','gpu-rack','sofa','coffee'].map(kind=>'ui5-agi:'+kind+'-back'));
        assert.deepEqual(m8.academy.map(x=>x.character),['bluewhale','claude','gemini','glm','grok','kimi','minimax','qwen','seedance']);
        for(const x of m8.academy){
            same('quick-'+x.character,x.quickHash);
            same('drawer-'+x.character,x.drawerHash);
            for(const path of [x.avatar,x.portrait,x.rig+'rig.json'])assert.ok(files[path.replace(/^\.\//,'')]);
        }
        same('offline-academy',m8.endHash);
    }
}
const ui5Paths=paths.filter(f=>f.startsWith('art/ui5/'));
assert.equal(ui5Paths.length,1063);
assert.deepEqual(site.tiers.ON_DEMAND_PACKS.filter(f=>f.startsWith('art/ui5/')).sort(),ui5Paths);
assert.deepEqual([...site.tiers.CORE,...site.tiers.WARM_DEFERRED,...site.tiers.ON_DEMAND_PACKS].sort(),site.assets.toSorted());
assert.deepEqual(site.legacy.map(x=>x.sourceEngine),['0.16.0','0.16.4','0.17.1','0.17.5','0.18.0','0.18.5','0.19.0','0.19.1','0.20.0','0.20.1']);
assert.equal(site.legacy.at(-2).sourceSHA,'714076bb594403ab9cc59423026a47bd8dc91d52');
assert.equal(site.legacy.at(-1).sourceSHA,'39dbef58c7330eb5a5500a9c9efddaab6d845d51');
assert.equal(site.legacy.at(-1).mapping,4);
assert.ok(site.legacy.every(asset=>asset.targetEngine===engineVersion&&asset.targetContent===c.version&&files[asset.path]===asset.hash));
assert.equal(site.largestWarm,sample.worstWarm);
assert.equal(sample.engineVersion,engineVersion);
assert.deepEqual(sample.offline.map(r=>[r.name,r.offlineReload,r.errors,r.csp]),
    [['offline-new',true,[],[]],['offline-chapter4',true,[],[]]]);
assert.equal(coreBytes,sample.core);
assert.equal(coreBytes+deferredBytes,sample.full);
assert.ok(coreBytes<=6200000&&sample.worstWarm<=4500000);
assert.deepEqual(sample.first.failed,[]);
const examples=await releaseExamples(c,add);
const browserHash=hash(browserFiles.map(f=>[f,sha(readFileSync(f))]));
const examplesHash=hash(examples.map(e=>[e,sha(entries[e.file])]));
const measured={sourceCommit:candidate,browserHash,examplesHash,ui5Files:ui5Paths.length,engineVersion,contentVersion:c.version,contentHash,rulesHash,
    cacheKey:site.key,webHash,webFiles:paths.length,coreBytes,firstBytes:sample.first.bytes,
    fullBytes:sample.full,worstWarm:sample.worstWarm};
if(lock){
    writeFileSync(targetFile,JSON.stringify(measured,null,2)+'\n',{flag:'wx'});
    console.log(measured);
    process.exit(0);
}
assert.deepEqual(measured,target);
add('start.mjs',readFileSync(join(here,'start.mjs')));
add('start.cmd',['@echo off','setlocal','if /i "%~1"=="--check" goto check','if /i "%~1"=="--no-open" goto serve',
    'node "%~dp0start.mjs" --open','set "EXITCODE=%errorlevel%"','if not "%EXITCODE%"=="0" pause','exit /b %EXITCODE%',
    ':serve','node "%~dp0start.mjs" --no-open','exit /b %errorlevel%',
    ':check','node "%~dp0start.mjs" --check','exit /b %errorlevel%',''].join('\r\n'));
const guide=readFileSync(join(here,'README.txt'),'utf8').replaceAll('\r','').trimEnd();
add('README.txt','\uFEFF'+guide.replaceAll('\n','\r\n')+'\r\n\r\n'+
    (preview?'内部预检包 · ':'')+'源代码提交 '+candidate+'\r\n');
// Keep the original dependency texts. Bind all seven additional source manifests
// and every runtime file to the exact Git object used for this distribution.
const batches={},artPaths=new Set();
const readPinned=path=>execFileSync('git',['show',candidate+':'+path],{maxBuffer:8<<20});
const mapFile='art/art-batch-31/neon-remaster-map.json',manifest31='art/art-batch-31/manifest.json';
const mapBytes=readPinned(mapFile),recordBytes=readPinned(manifest31);
const neon=JSON.parse(mapBytes),record31=JSON.parse(recordBytes);
assert.deepEqual([neon.characterId,neon.assets.length,record31.batch,record31.characterId,record31.assets.length],
    ['gemini_neon',15,31,'gemini_neon',65]);
assert.ok(record31.license&&record31.sourceCommit===neon.sourceCommit);
git('merge-base','--is-ancestor',neon.sourceCommit,candidate);
assert.deepEqual(record31.remasterMap,{file:mapFile,bytes:mapBytes.length,sha256:sha(mapBytes)});
assert.equal(neon.catalog.file,'m7-expansion/catalogs/17/0.18.5/catalog.json');
assert.ok(neon.assets.every(r=>r.file.includes('gemini_neon')&&r.file.endsWith('.webp')));
// The batch 17 index itself names the remastered images and also changed.
const remaps=new Map([...neon.assets,neon.catalog].map(r=>[r.file,r]));
assert.equal(remaps.size,16);
const remaster={sourceCommit:candidate,originalSource:artSource,manifest:manifest31,sha256:sha(recordBytes),
    license:record31.license,remasterMap:record31.remasterMap,base:neon.sourceCommit,characterId:neon.characterId,
    warm:neon.warm,catalog:neon.catalog,assets:neon.assets,images:[]};
let artBytes=0;
for(const batch of ['15c','16a','16b','17','18a','18b','19']){
    const file='art/art-batch-'+batch+'/manifest.json';
    const raw=execFileSync('git',['show',artSource+':'+file],{maxBuffer:8<<20});
    const {license,runtime}=JSON.parse(raw);
    assert.ok(license&&runtime.length);
    for(const r of runtime){
        const path='art/'+r.file;
        assert(!artPaths.has(path));
        const remap=batch==='17'&&remaps.get(r.file);
        if(remap){
            assert.equal(r.sha256,remap.oldSha256,path);
            assert.equal(r.bytes,remap.oldBytes,path);
            assert.equal(files[path],remap.newSha256,path);
            assert.equal(entries['web/'+path].length,remap.newBytes,path);
            remaps.delete(r.file);
        }else{
            assert.equal(files[path],r.sha256,path);
            assert.equal(entries['web/'+path].length,r.bytes,path);
        }
        artBytes+=entries['web/'+path].length;
        artPaths.add(path);
    }
    batches[file]={sha256:sha(raw),license,assets:runtime.map(x=>'web/art/'+x.file)};
}
assert.equal(artPaths.size,395);
assert.equal(remaps.size,0);
for(const {runtime:r} of record31.assets){
    const path='art/'+r.file;
    assert.ok(r.file.includes('gemini_neon')&&r.file.endsWith('.webp'));
    assert.equal(r.visiblePureBlackPixels,0,path);
    assert.equal(files[path],r.sha256,path);
    assert.equal(entries['web/'+path].length,r.bytes,path);
    remaster.images.push('web/'+path);
}
assert.equal(new Set(remaster.images).size,65);
assert.deepEqual(remaster.images.filter(f=>!f.startsWith('web/art/ui5/')).sort(),
    neon.assets.map(r=>'web/art/'+r.file).sort());
const metroFile='art/art-batch-20/manifest.json';
const metroBytes=execFileSync('git',['show',candidate+':'+metroFile]);
const {usage,assets:[{runtime}],catalog}=JSON.parse(metroBytes);
const metro={sourceCommit:candidate,manifest:metroFile,sha256:sha(metroBytes),usage,assets:[]};
for(const asset of [runtime,catalog]){
    const path=asset.file.replace(/^apps\/web\/public\//,'');
    assert.equal(files[path],asset.sha256,path);
    assert.ok(site.tiers.ON_DEMAND_PACKS.includes(path));
    metro.assets.push('web/'+path);
}
const ui5={sourceCommit:candidate,batches:{},catalogs:{}};
const registered=new Set();
for(const n of [21,22,23,24,25,26,27,28,29,30]){
    const file='art/art-batch-'+n+'/manifest.json';
    const raw=execFileSync('git',['show',candidate+':'+file],{maxBuffer:8<<20});
    const {license,assets,batch}=JSON.parse(raw);
    assert.equal(batch,n);
    assert.ok(license&&assets.length);
    const paths=assets.map(({runtime:r})=>{
        const path='art/'+r.file;
        assert.ok(path.startsWith('art/ui5/')&&!registered.has(path));
        if(path.endsWith('.webp'))assert.equal(r.visiblePureBlackPixels,0,path);
        else assert.match(path,/(?:\/(?:mesh-)?rig\.json|\.opus)$/);
        assert.equal(files[path],r.sha256,path);
        assert.equal(entries['web/'+path].length,r.bytes);
        registered.add(path);
        return 'web/'+path;
    });
    ui5.batches[file]={sha256:sha(raw),license,assets:paths};
}
for(const path of ['art/ui5/catalog.json','art/ui5/face-patches/catalog.json']){
    const raw=execFileSync('git',['show',candidate+':apps/web/public/'+path]);
    assert.equal(sha(raw),files[path]);
    ui5.catalogs['web/'+path]=files[path];
    registered.add(path);
}
assert.deepEqual([...registered].sort(),ui5Paths);
const sources=notices((file,data)=>{
    if(file==='notices/README.txt'){
        data=[
            '《Out of Tokens》0.21.0 · 本地 Web 版',
            '既有美术清单摘要见 art-provenance.json。七批扩展美术来自经用户授权的项目预产素材。',
            'm7-art.json 记录源提交、批次、原始许可说明和交付文件。每份文件的 SHA-256 见 manifest.json。',
            '算力城地图来自本次产品提交的第 20 批原创美术，来源与用途见 m7-art.json 的 metro 项。',
            '第 21 至 30 批 UI 5 美术、骨骼、音频和两份目录共 1,063 个文件，来源和许可见 m7-art.json 的 ui5 项。',
            '第 31 批 Neon 换色覆盖 65 张图。remaster 项列出第 17 批的 15 张原图及目录的新旧摘要，另 50 张已列入 ui5。',
            '游戏名称及素材按项目既有约定仅用于本地测试。未附第三方商业授权。',
            ...data.split('\n').slice(2)
        ].join('\n');
    }
    add(file,data);
},sha);
add('notices/m7-art.json',JSON.stringify({artSource,batches,metro,ui5,remaster},null,2)+'\n');
Object.assign(sources,{artSource,batches:Object.keys(batches).length,m7Files:artPaths.size,m7Bytes:artBytes});
const metadata={schemaVersion:1,...measured,packagerCommit,deferredBytes,examples,
    distribution:preview?'preview':'local-web',humanTesters:0,includesHost:false,
    ...sources,files:Object.fromEntries(Object.keys(entries).sort().map(f=>[f,sha(entries[f])]))};
add('manifest.json',JSON.stringify(metadata,null,2)+'\n');
const name='Out-of-Tokens-'+engineVersion+'-web'+(preview?'-preview':'');
const zip=archive(Object.fromEntries(Object.keys(entries).map(f=>[name+'/'+f,entries[f]])));
verifySource();
const output=resolve(destination);
mkdirSync(dirname(output),{recursive:true});
mkdirSync(output);
for(const [path,data] of Object.entries(entries)){
    const file=join(output,name,path);
    mkdirSync(dirname(file),{recursive:true});
    writeFileSync(file,data,{flag:'wx'});
}
writeFileSync(join(output,name+'.zip'),zip,{flag:'wx',flush:true});
writeFileSync(join(output,'SHA256SUMS.txt'),sha(zip)+'  '+name+'.zip\n',{flag:'wx'});
console.log(JSON.stringify({name,candidate,packagerCommit,cacheKey:site.key,coreBytes,deferredBytes,webHash,
    ...sources,webFiles:paths.length,fullBytes:sample.full,firstBytes:sample.first.bytes,count:Object.keys(entries).length,bytes:zip.length,sha256:sha(zip)},null,2));
