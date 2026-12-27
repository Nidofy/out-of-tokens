// Run after pnpm check. Preview archives are clearly marked and never a release.
import {readFileSync,readdirSync,writeFileSync,mkdirSync} from 'node:fs';
import {dirname,join,relative,resolve} from 'node:path';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {observeDecisions} from '../../packages/oot-platform/dist/index.js';
import {createInitialState,engineVersion,getViewModel,dispatchCommand} from '../../packages/oot-core/dist/index.js';
import {loadCityCandidate} from '../../packages/oot-content/dist/index.js';
import {hash,hashRules,restore,save} from '../../packages/oot-persistence/dist/index.js';
import {chapterStarts,cash,episode} from '../../apps/sim-cli/dist/city-episode.js';
import {notices} from './notices.mjs';
import {archive} from './zip.mjs';

const [destination,mode]=process.argv.slice(2);
assert.ok(destination&&['preview','frozen'].includes(mode),'Usage: node scripts/city/package.mjs NEW_FOLDER preview|frozen');
const here=import.meta.dirname,root=resolve(here,'../..');
assert.equal(resolve('.'),root);
const sha=data=>createHash('sha256').update(data).digest('hex');
const get=f=>JSON.parse(readFileSync(f,'utf8'));
const git=(...args)=>execFileSync('git',args,{encoding:'utf8'}).trim();
const c=loadCityCandidate(),preview=mode==='preview';
const stamp=preview?null:get('harness/m6/frozen-candidate.json');
const subject=stamp?.subject,candidate=preview?git('rev-parse','HEAD'):subject.candidate;
assert.match(candidate,/^[0-9a-f]{40}$/);
assert.equal(engineVersion,'0.17.1');
const contentHash=hash(c),rulesHash=hashRules(c);
const verifySource=()=>{
    if(preview)return;
    const scope=['apps','packages','scripts','tools/m6-legacy-export','content','art',
        'package.json','pnpm-lock.yaml','harness/m6/scenarios'];
    git('diff','--exit-code',candidate,'--',...scope);
    assert.equal(git('status','--porcelain','--',...scope,'harness/m6/frozen-candidate.json'),'');
    assert.equal(subject.runtime.engineVersion,engineVersion);
    assert.equal(subject.contentVersion,c.version);
    assert.equal(subject.contentHash,contentHash);
    assert.equal(subject.rulesHash,rulesHash);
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
if(!preview){
    const record=stamp.artifacts.find(x=>x.base==='apps/web');
    assert.equal(paths.length,record.files);
    assert.equal(webHash,record.sum);
}
const files=Object.fromEntries(sums);
assert.equal(site.key,'oot-alpha-'+sha(site.assets.map(f=>f+files[f]).join('|')).slice(0,12));
const bytes=assets=>assets.reduce((n,key)=>n+entries['web/'+key].length,0);
const coreBytes=bytes(site.coreAssets),deferredBytes=bytes(site.deferredAssets);
assert.ok(coreBytes<=8*1024*1024);
const first=readFileSync('harness/m6/scenarios/metro/start.json','utf8');
// Both chapter saves are natural cuts of the same seed and public ordinary
// commission route. No state editing, new seed, or city actions.
const {starts}=chapterStarts(c,createInitialState(c,41),4);
const fork=starts.get(2),late=starts.get(4);
const regular=save(c,41,fork.prefix,fork.state);
assert.deepEqual(late.prefix.slice(0,fork.prefix.length),fork.prefix);
const market=episode(c,late,12,cash);
assert.equal(market.reason,'limit');
const log=[...late.prefix,...market.commands];
assert.ok(!log.some(command=>command.type==='city'));
// Finish both pending reviews using the next ordinary decisions so a
// player can immediately send a researcher or start a demo.
let ready=market.state;
for(let i=0;i<2;i++){
    const command=cash(observeDecisions(ready,c,log.length));
    assert.equal(command.type,'deliver');
    const result=dispatchCommand(ready,command,c);
    assert.equal(result.error,null);
    log.push(command);
    ready=result.state;
}
const full=save(c,41,log,ready);
for(const [label,text,chapter] of [['chapter-2',regular,2],['chapter-4',full,4],['first-tender',first,2]]){
    const state=restore(c,text).state;
    assert.equal(state.campaign.chapter,chapter);
    const {city}=state.campaign;
    assert.ok(city);
    if(chapter===4){
        const tender=city.tenders['city:1:4'];
        assert.equal(state.absoluteSlot,173);
        assert.equal(getViewModel(state,c).actors.length,12);
        assert.equal(Object.keys(city.organizations).length,6);
        assert.equal(Object.keys(city.rivals).length,4);
        assert.ok(!state.jobs.some(job=>['review','working','waiting','accepted'].includes(job.status)));
        assert.deepEqual([tender.orgId,tender.status,tender.closeSlot],['infra','open',185]);
    }
    assert.equal(hash(state),JSON.parse(text).stateHash);
    add('examples/'+label+'.json',text);
}
add('start.mjs',readFileSync(join(here,'start.mjs')));
add('start.cmd',['@echo off','setlocal','if /i "%~1"=="--check" goto check',
    'node "%~dp0start.mjs" --open','set "EXITCODE=%errorlevel%"','if not "%EXITCODE%"=="0" pause','exit /b %EXITCODE%',
    ':check','node "%~dp0start.mjs" --check','exit /b %errorlevel%',''].join('\r\n'));
const guide=readFileSync(join(here,'README.txt'),'utf8').replaceAll('\r','').trimEnd();
add('README.txt','\uFEFF'+guide.replaceAll('\n','\r\n')+'\r\n\r\n'+
    (preview?'内部预检包 · ':'')+'源代码提交 '+candidate+'\r\n');
const practice=readFileSync(join(here,'first-tender.txt'),'utf8').replaceAll('\r','').trimEnd();
add('examples/first-tender.txt','\uFEFF'+practice.replaceAll('\n','\r\n')+'\r\n');
const sources=notices(add,sha);
const metadata={schemaVersion:1,sourceCommit:candidate,engineVersion,contentVersion:c.version,
    contentHash,rulesHash,webHash,cacheKey:site.key,coreBytes,deferredBytes,
    distribution:preview?'preview':'local-web-candidate',humanTesters:0,includesHost:false,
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
console.log(JSON.stringify({name,candidate,cacheKey:site.key,coreBytes,deferredBytes,webHash,
    ...sources,count:Object.keys(entries).length,bytes:zip.length,sha256:sha(zip)},null,2));
