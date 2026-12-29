// Run after pnpm check. Preview archives are clearly marked and never a release.
import {readFileSync,readdirSync,writeFileSync,mkdirSync} from 'node:fs';
import {dirname,join,relative,resolve} from 'node:path';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {createInitialState,engineVersion,dispatchCommand} from '../../packages/oot-core/dist/index.js';
import {loadCityCandidate} from '../../packages/oot-content/dist/index.js';
import {hash,hashRules,restore,save} from '../../packages/oot-persistence/dist/index.js';
import {chapterStarts} from '../../apps/sim-cli/dist/city-episode.js';
import {notices} from '../city/notices.mjs';
import {archive} from '../city/zip.mjs';

import {artSource} from './art-source.mjs';
import {tools} from './package-inputs.mjs';
import {jobExamples,compareBooks} from './package-scenarios.mjs';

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
const proof=path=>get('harness/m7/0190/'+path+'.json');
const stamp=get('harness/m7/vectors-0.19.1.json');
const sample=get('harness/m7/0191/x04.json');
const targetFile='harness/m7/0191/release-target.json';
const target=lock?null:get(targetFile);
const candidate=lock?git('rev-parse','HEAD'):target.sourceCommit;
const packagerCommit=preview||lock?null:git('log','-1','--format=%H','--',...tools);
const contentHash=hash(c),rulesHash=hashRules(c);
assert.equal(engineVersion,'0.19.1');
assert.equal(c.version,'m7-seasons');
assert.match(candidate,/^[0-9a-f]{40}$/);
const verifySource=()=>{
    const scope=['apps','packages','tools/m6-legacy-export','content','art','pnpm-lock.yaml','package.json',
        'harness/m7/vectors-0.19.1.json','harness/m7/0190','harness/m7/vectors-0.19.0.json','harness/m7/scenarios'];
    git('diff','--exit-code',candidate,'--',...scope);
    git('diff','--exit-code','0b51c731','--','content','harness/m7/0190','harness/m7/vectors-0.19.0.json',
        'packages/oot-core',':(exclude)packages/oot-core/src/version.ts');
    if(lock)assert.equal(git('status','--porcelain','--',...scope,'scripts'),'');
    if(!preview&&!lock){
        assert.match(packagerCommit,/^[0-9a-f]{40}$/);
        git('diff','--exit-code',packagerCommit,'--',...tools);
        assert.equal(git('status','--porcelain','--',...scope,'scripts','harness/m7'),'');
    }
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
if(lock){
    const required=[
        'offline-new','offline-chapter4','01-event-false','01-event-true','05-inspect-accept','05-inspect-deliver',
        '03-07-preview-0','03-07-preview-1','07-threshold','06-scope-chat','06-scope-advance','03-11-defense','04-tech',
        '02-12-tech-true','02-12-tech-false',
        ...[4,6].flatMap(cap=>['true','false','true-dark','false-dark'].map(id=>'08-09-16-crew-'+cap+'-'+id)),
        '08-presets','10-portrait','13-14-album','15-production','17-ring','18-preferences','journal',
        'metro-scout-true','metro-hearing-true','metro-scout-false','metro-hearing-false'
    ];
    for(const channel of ['chrome','msedge']){
        const result=get('harness/m7/0191/ui402-'+channel+'.json');
        assert.equal(result.key,site.key);
        assert.equal(result.channel,channel);
        assert.equal(result.engineVersion,engineVersion);
        assert.deepEqual(result.cases.map(r=>r.name).sort(),required.toSorted(),'Full UI 4.0.2 suite required');
        assert.ok(result.cases.every(r=>r.ok&&!r.errors.length&&!r.csp.length));
        const offline=result.cases.filter(r=>r.name.startsWith('offline-'));
        assert.deepEqual(offline.map(r=>[r.name,r.offlineReload]),[['offline-new',true],['offline-chapter4',true]]);
        assert.deepEqual([result.core,result.full,result.worstWarm],[site.coreBytes,site.fullBytes,site.largestWarm]);
        if(channel==='chrome'){
            assert.deepEqual(sample.first,result.first);
            assert.deepEqual(sample.offline,offline);
        }
    }
}
assert.equal(paths.length,769);
assert.equal(site.largestWarm,sample.worstWarm);
assert.equal(sample.engineVersion,engineVersion);
assert.deepEqual(sample.offline.map(r=>[r.name,r.offlineReload,r.errors,r.csp]),
    [['offline-new',true,[],[]],['offline-chapter4',true,[],[]]]);
assert.equal(coreBytes,sample.core);
assert.equal(coreBytes+deferredBytes,sample.full);
assert.ok(coreBytes<=6200000&&sample.worstWarm<=4500000);
assert.deepEqual(sample.first.failed,[]);
const measured={sourceCommit:candidate,engineVersion,contentVersion:c.version,contentHash,rulesHash,
    cacheKey:site.key,webHash,webFiles:paths.length,coreBytes,firstBytes:sample.first.bytes,
    fullBytes:sample.full,worstWarm:sample.worstWarm};
if(lock){
    writeFileSync(targetFile,JSON.stringify(measured,null,2)+'\n',{flag:'wx'});
    console.log(measured);
    process.exit(0);
}
assert.deepEqual(measured,target);
const examples=[];
function example(name,seed,commands,cup){
    let state=createInitialState(c,seed);
    for(const cmd of commands){
        const res=dispatchCommand(state,cmd,c);
        assert.equal(res.error,null,JSON.stringify([name,cmd,res.error]));
        state=res.state;
    }
    if(['chapter-2','chapter-4','graduation'].includes(name)&&state.campaign.scene!=='workshop'){
        const visit={type:'campaign',action:'visit',id:'workshop'};
        const res=dispatchCommand(state,visit,c);
        assert.equal(res.error,null,name);
        assert.deepEqual(res.state,{...state,campaign:{...state.campaign,scene:'workshop'}});
        state=res.state;
        commands=[...commands,visit];
    }
    const active=state.campaign.arena?.active;
    assert.equal(active?.match.board.cup,cup);
    const text=save(c,seed,commands,state);
    const stateHash=hash(state);
    assert.equal(hash(restore(c,text).state),stateHash);
    const file='examples/'+name+'.json';
    examples.push({file,seed,slot:state.absoluteSlot,chapter:state.campaign.chapter,commands:commands.length,stateHash,cup});
    add(file,text);
    return state;
}
const first=proof('origins/commands'),{seed}=first;
const {starts}=chapterStarts(c,createInitialState(c,seed),4);
for(const chapter of [2,4]){
    const cut=example('chapter-'+chapter,seed,starts.get(chapter).prefix);
    assert.equal(cut.campaign.chapter,chapter);
}
const entry=first.entry.map(i=>first.dictionary[i]);
const final=example('graduation',seed,entry);
assert.equal(final.campaign.finale.ending,'independent');
const iron=example('star-iron',seed,[...entry,{type:'career',action:'graduate',origin:'star',iron:true}]);
assert.equal(iron.cash,3600);
assert.equal(iron.campaign.studio.kits[0].actor,'gpt_sol');
const duel=proof('final-duel/cross-cups'),season=proof('seasons/season-choices');
for(const data of [duel,season]){
    assert.equal(data.rules,rulesHash);
    assert.equal(data.content,contentHash);
}
for(const key of ['sun','gale','press']){
    const r=duel.matches.find(x=>x.name===key);
    const prefix=Array(duel.prefix.repeat).fill(duel.prefix.command);
    const s=example(r.cup+'-'+key,r.seed,[...prefix,r.enter],r.cup);
    assert.deepEqual(s.campaign.arena.active.match,r.match);
}
for(const key of ['corner','swap','partners']){
    const r=season.rows.find(x=>x.key===key);
    const s=example(r.cup+'-'+key,r.seed,[...season.prefixes[r.prefix],r.command],r.cup);
    assert.deepEqual(s.campaign.arena.active.match.board,r.board);
}
const cases=jobExamples(c,seed,starts.get(2).prefix);
const [early,later]=cases.map(([label,commands])=>example(label,seed,commands));
compareBooks(early,later);
const monday=proof('final-duel/week');
const week=example('week',monday.seed,monday.prefix);
assert.equal(week.absoluteSlot,140);
assert.deepEqual(week.campaign.studio.policies,monday.reused);
add('start.mjs',readFileSync(join(here,'start.mjs')));
add('start.cmd',['@echo off','setlocal','if /i "%~1"=="--check" goto check',
    'node "%~dp0start.mjs" --open','set "EXITCODE=%errorlevel%"','if not "%EXITCODE%"=="0" pause','exit /b %EXITCODE%',
    ':check','node "%~dp0start.mjs" --check','exit /b %errorlevel%',''].join('\r\n'));
const guide=readFileSync(join(here,'README.txt'),'utf8').replaceAll('\r','').trimEnd();
add('README.txt','\uFEFF'+guide.replaceAll('\n','\r\n')+'\r\n\r\n'+
    (preview?'内部预检包 · ':'')+'源代码提交 '+candidate+'\r\n');
// Keep the original dependency texts. Bind all seven additional source manifests
// and every runtime file to the exact Git object used for this distribution.
const batches={},artPaths=new Set();
let artBytes=0;
for(const batch of ['15c','16a','16b','17','18a','18b','19']){
    const file='art/art-batch-'+batch+'/manifest.json';
    const raw=execFileSync('git',['show',artSource+':'+file],{maxBuffer:8<<20});
    const {license,runtime}=JSON.parse(raw);
    assert.ok(license&&runtime.length);
    for(const r of runtime){
        const path='art/'+r.file;
        assert(!artPaths.has(path));
        assert.equal(files[path],r.sha256,path);
        assert.equal(entries['web/'+path].length,r.bytes);
        artBytes+=r.bytes;
        artPaths.add(path);
    }
    batches[file]={sha256:sha(raw),license,assets:runtime.map(x=>'web/art/'+x.file)};
}
assert.equal(artPaths.size,395);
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
const sources=notices((file,data)=>{
    if(file==='notices/README.txt'){
        data=[
            '《Out of Tokens》0.19.1 · 本地 Web 版',
            '既有美术清单摘要见 art-provenance.json。七批扩展美术来自经用户授权的项目预产素材。',
            'm7-art.json 记录源提交、批次、原始许可说明和交付文件。每份文件的 SHA-256 见 manifest.json。',
            '算力城地图来自本次产品提交的第 20 批原创美术，来源与用途见 m7-art.json 的 metro 项。',
            '游戏名称及素材按项目既有约定仅用于本地测试。未附第三方商业授权。',
            ...data.split('\n').slice(2)
        ].join('\n');
    }
    add(file,data);
},sha);
add('notices/m7-art.json',JSON.stringify({artSource,batches,metro},null,2)+'\n');
Object.assign(sources,{artSource,batches:Object.keys(batches).length,m7Files:artPaths.size,m7Bytes:artBytes});
const metadata={schemaVersion:1,sourceCommit:candidate,packagerCommit,engineVersion,contentVersion:c.version,
    contentHash,rulesHash,webHash,cacheKey:site.key,coreBytes,deferredBytes,
    fullBytes:sample.full,firstBytes:sample.first.bytes,worstWarm:sample.worstWarm,examples,
    webFiles:paths.length,distribution:preview?'preview':'local-web',humanTesters:0,includesHost:false,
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
