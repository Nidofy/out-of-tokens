// Run at the repository root after pnpm check. No browser profiles or user
// data are read. A second pass checks the archived reports against the ZIP.
import {existsSync,readFileSync} from 'node:fs';
import {dirname,join,resolve} from 'node:path';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {verifyPackage} from '../../../../scripts/m7/verify-package.mjs';
import {inheritanceCases} from '../../../../scripts/m7/inheritance-cases.mjs';
import {integrate} from './integration.mjs';
import {metrics} from './metrics.mjs';

const input=process.argv[2]??'../artifacts/0.21.0';
const report=verifyPackage(input);
const root=resolve(input,report.name),here=import.meta.dirname;
const read=p=>JSON.parse(readFileSync(p,'utf8'));
const receipt=id=>read(join(here,id+'.json'));
const proof=id=>read(join(here,'..',id+'.json'));
const sha=data=>createHash('sha256').update(data).digest('hex');
const git=(...args)=>execFileSync('git',args,{encoding:'utf8',windowsHide:true}).trim();
const target=proof('release-target'),plan=read(join(root,'manifest.json')),web=read(join(root,'web/offline-assets.json'));
const core=proof('closure'),examples=receipt('release-examples'),dotnet=receipt('zip-dotnet');
const actual=report.zipSHA256;
assert.deepEqual(integrate(),receipt('integration'));
assert.equal(readFileSync(join(here,'balance-metrics.md'),'utf8').replaceAll('\r\n','\n'),metrics());
assert.equal(plan.distribution,'local-web');
const checks=readFileSync(join(here,'pnpm-check.txt'),'utf8');
assert.match(checks,/Test Files\s+129 passed \(129\)/);
assert.match(checks,/Tests\s+1195 passed \(1195\)/);
const artRun=readFileSync(join(here,'art-verify.txt'),'utf8');
assert.match(artRun,/Tests\s+10 passed \(10\)/);
assert.match(artRun,/Loader \{ urls: 1061, deadLinks: 0, academy: 9 \}/);
assert.match(artRun,/65 identical alpha planes \/ visiblePureBlackPixels = 0/);
assert.match(artRun,/'exposedPixels': 0, 'foldedTriangles': 0, 'restMissingPixels': 0/);
assert.equal(artRun.match(/visiblePureBlackPixels: 0/g)?.length,2);
const replay=readFileSync(join(here,'balance-replay.txt'),'utf8').trim().split(/\r?\n/);
const {experiments}=await import('../../../../scripts/m7/balance-plan.mjs');
assert.deepEqual(replay.filter(s=>s.startsWith('Replaying ')),experiments.map(s=>'Replaying '+s));
const balance=JSON.parse(replay.at(-1));
assert.deepEqual([balance.engineVersion,balance.replayed,balance.archives],[plan.engineVersion,24,28]);
const readOnly=execFileSync(process.execPath,['scripts/m7/verify-balance.mjs','--archived'],{encoding:'utf8'});
assert.deepEqual(JSON.parse(readOnly.trim().split(/\r?\n/).at(-1)),{...balance,replayed:0});
assert.equal(core.engineVersion,plan.engineVersion);
assert.equal(core.content,plan.contentHash);
assert.equal(core.rules,plan.rulesHash);
assert.equal(core.candidate,git('rev-parse',report.product+':packages'));
assert.deepEqual([core.engineVersion,core.contentVersion],['0.21.0','m8-living-world']);
assert.deepEqual([core.launcher.cacheKey,core.launcher.webHash],[report.cacheKey,report.webHash]);
assert.deepEqual([core.careers.cases,core.boundaries.cases,core.resumes.cases,core.resumes.saves],[8,24,32,[40,48]]);
assert.equal(core.reversals,36);
assert.equal(core.cast,26);
const timing=proof('performance'),measured=core.throughput;
assert.deepEqual(timing.measurementsMs,measured.times);
assert.equal(timing.maxWallMs,measured.max);
assert.equal(timing.endHashDigest,measured.digest);
assert.deepEqual(timing.scheduling,{processorMask:15363,priority:'AboveNormal'});
assert.equal(measured.times.length,3);
for(const [i,ms] of measured.times.entries()){
    const x=proof('throughput-pinned-'+(i+1)),processMs=timing.processTimes.pinned[i];
    assert.deepEqual([x.threads,x.n,x.wallMs,x.commands,x.slots,x.endHashDigest],[1,1000,ms,measured.commands,measured.slots,measured.digest]);
    assert.ok(ms>0&&ms<=processMs&&processMs<=30000);
}
assert.equal(timing.workload,proof('workload-parity').rowsHash);
assert.equal(timing.parity,18);
const protection=receipt('protected');
assert.deepEqual(protection,receipt('protected-after'));
assert.deepEqual(Object.values(protection).map(g=>g.files),[1066,534,947,949,1603,1604,3,18693]);
const anchor=['--no-optional-locks','-C','../out-of-tokens-m7-art'];
assert.equal(git(...anchor,'rev-parse','HEAD'),'ac9dac1646cb95b0019ab513b2d325993111ca58');
assert.equal(git(...anchor,'status','--porcelain'),'');
const neg=readFileSync(join(here,'preview-negatives.txt'),'utf8').trim().split(/\r?\n/).map(line=>line.split(' ')[0]);
assert.deepEqual(neg,['modified-web','incomplete-inventory','wrong-example','invalid-checksum','changed-website','unexpected-tool']);
assert.equal(report.product,target.sourceCommit);
assert.equal(report.packagerCommit,report.product);
assert.equal(target.cacheKey,report.cacheKey);
for(const ref of ['d4ef5b4b','ad6f9bd2','6a161c13','e0204cd1','073c68a6','6416ed35','3f9b6af9','5e7031d6','14dd8f61','962da165','00865f8f','f39355dc'])
    git('merge-base','--is-ancestor',ref,report.product);
const merges=git('rev-list','--first-parent','--reverse','--merges','d4ef5b4b..'+report.product).split(/\r?\n/);
assert.equal(merges.length,4);
for(const [i,ref] of ['ad6f9bd2','6a161c13','e0204cd1','073c68a6'].entries()){
    assert.equal(git('rev-parse',merges[i]+'^2'),git('rev-parse',ref));
    assert.equal(git('rev-parse',merges[i]+'^1'),i?merges[i-1]:git('rev-parse','d4ef5b4b'));
}
for(const id of ['first-verify','second-verify','release-verify'])assert.deepEqual(receipt(id),report);
for(const [file,n] of [['byte-compare',2],['byte-compare-final',3]]){
    const b=receipt(file);
    assert.deepEqual([b.folders.length,b.product,b.zipSHA256,b.comparedFilesPerFolder,b.differences],
        [n,report.product,actual,report.entries+2,0]);
    assert.equal(b.comparedBytesPerFolder,report.expanded+report.zipBytes+readFileSync(join(input,'SHA256SUMS.txt')).length);
}
assert.deepEqual([dotnet.zipSHA256,dotnet.entries,dotnet.expandedBytes,dotnet.missing,dotnet.differences],
    [actual,report.entries,report.expanded,0,0]);
for(const name of ['mjs','cmd'])assert.equal(readFileSync(join(here,'check-'+name+'.txt'),'utf8').trim(),report.check);
const launches=receipt('live-default');
assert.deepEqual(launches.map(x=>x.name),['start.mjs','start.cmd']);
for(const live of launches){
    assert.equal(live.url,'http://127.0.0.1:4200/');
    assert.equal(live.checks.length,8);
    assert.equal(live.checks.filter(f=>f.file.endsWith('.opus')&&f.mime==='audio/ogg; codecs=opus').length,4);
    for(const f of live.checks)assert.deepEqual([f.status,f.sha256],[200,plan.files['web/'+f.file]]);
}
const forks=examples.results.flatMap(r=>r.branches??[]);
assert.equal(forks.length,8);
for(const arm of forks)assert.equal(arm.quote,arm.actual);
const expectedSteps=plan.examples.reduce((n,e)=>n+e.commands+Number(!!e.cup),0)+forks.reduce((n,x)=>n+x.commands,0);
assert.equal(expectedSteps,core.examples.steps);
assert.deepEqual([examples.zipSHA256,examples.examples,examples.steps,examples.stateHashDiff,examples.eventDiff],[actual,15,expectedSteps,0,0]);
const samples=new Map(examples.results.map(r=>[r.file.slice(9,-5),r]));
assert.equal(samples.size,15);
const week=receipt('week-bid');
assert.deepEqual([week.slot,week.closeSlot,week.before,week.status,week.reload],
    [140,145,samples.get('week').stateHash,'submitted',true]);
for(const s of plan.examples)assert.equal(s.stateHash,samples.get(s.file.slice(9,-5)).stateHash);
const old=proof('inheritance'),byName=new Map(old.results.map(r=>[r.name,r]));
const builtImports=proof('built-imports');
assert.deepEqual([builtImports.webHash,builtImports.key,builtImports.digest],[report.webHash,report.cacheKey,old.digest]);
assert.deepEqual([old.digest,proof('continuations').digest],[core.inheritance.digest,core.inheritance.continued]);
assert.equal(core.inheritance.count,81);
assert.deepEqual(old.target,{engineVersion:core.engineVersion,contentVersion:core.contentVersion,contentHash:core.content,rulesHash:core.rules});
assert.equal(Object.keys(core.inheritance.counts).length,10);
for(const b of Object.values(old.browsers))
    assert.deepEqual([b.digest,b.matched,b.autoUnchanged,b.occupiedRejected],[old.digest,81,81,81]);
for(const impl of ['candidate','reference','public']){
    const trace=proof('trace-tuned-'+impl);
    assert.deepEqual([trace.implementation,trace.content,trace.rejections.length],[impl,core.content,4]);
    for(const env of ['node','chromium','webkit']){
        assert.equal(trace[env].stateHashDiff,0);
        assert.equal(trace[env].digest,core.trace.digest);
        assert.equal(trace[env].commands,core.trace.commands);
        assert.equal(trace[env].trajectories,1114);
    }
}
const {ui5:art,remaster}=read(join(root,'notices/m7-art.json'));
assert.equal(remaster.images.length,65);
assert.equal(remaster.remasterMap.sha256,sha(readFileSync(remaster.remasterMap.file)));
assert.equal(Object.keys(art.batches).length,10);
let black=0;
const assets=new Set(Object.keys(art.catalogs));
for(const [f,batch] of Object.entries(art.batches)){
    assert.equal(batch.sha256,sha(readFileSync(f)));
    for(const {runtime:r} of read(f).assets){
        const name='web/art/'+r.file;
        assert.equal(plan.files[name],r.sha256,name);
        if(r.file.endsWith('.webp')){
            assert.equal(r.visiblePureBlackPixels,0);
            black+=r.visiblePureBlackPixels;
        }
        assert.equal(readFileSync(join(root,name)).length,r.bytes);
        assets.add(name);
    }
}
assert.deepEqual([assets.size,black],[1063,0]);
assert.deepEqual(['.webp','.json','.opus'].map(ext=>[...assets].filter(f=>f.endsWith(ext)).length),[1000,59,4]);
let added=0;
for(const name of assets){
    const rel=name.slice(4),data=readFileSync(join(root,name));
    assert.ok(web.tiers.ON_DEMAND_PACKS.includes(rel));
    assert.ok(!web.tiers.WARM_DEFERRED.includes(rel)&&!web.tiers.CORE.includes(rel));
    for(const dir of ['apps/web/public','apps/web/dist','apps/dsh/dist/web'])
        assert.ok(data.equals(readFileSync(join(dir,rel))),name);
    added+=data.length;
}
const budget={core:web.coreBytes,largestWarm:web.largestWarm,eligibleWarm:web.warmAssets.reduce((n,f)=>n+readFileSync(join(root,'web',f)).length,0),
    full:web.fullBytes,cached:web.assets.length,ui5Files:assets.size,ui5Bytes:added,visiblePureBlackPixels:black};
assert.deepEqual([budget.core,budget.largestWarm,budget.full],[target.coreBytes,target.worstWarm,target.fullBytes]);
assert.ok(budget.core<=6200000&&budget.largestWarm<=4500000);
const channels={};
const previous=JSON.parse(git('show','d4ef5b4b:harness/m7/0201/release-target.json'));
const legacyCatalog=sha(execFileSync('git',['show','d4ef5b4b:apps/web/public/art/ui5/catalog.json'],{maxBuffer:8<<20}));
const refreshed=[{name:'art/ui5/catalog.json',before:legacyCatalog,after:plan.files['web/art/ui5/catalog.json']},
    ...read(remaster.remasterMap.file).assets.map(r=>({name:'art/'+r.file,before:r.oldSha256,after:r.newSha256}))];
const manual=sha(new Map(inheritanceCases()).get('0.20.1/wardrobe'));
const hashes={vinylByDrop:{}};
const dragResults={},posters={};
for(const ch of ['chrome','msedge']){
    const ui=proof('ui5-'+ch),grid=proof('ui5-'+ch+'-matrix'),prior=proof('ui402-'+ch);
    const smoke=receipt('package-smoke-'+ch),imports=receipt('import-ui-'+ch),im=receipt('import-summary-'+ch);
    for(const suite of [ui,grid,prior]){
        assert.deepEqual([suite.channel,suite.browser,suite.key],[ch,smoke.browser,report.cacheKey]);
        for(const r of suite.cases)assert.ok(r.ok&&!r.errors.length&&!r.csp.length&&!r.httpFailures?.length);
    }
    assert.deepEqual([ui.cases.length,grid.cases.length,prior.cases.length],[11,99,34]);
    const all5=[...ui.cases,...grid.cases],cases=id=>all5.filter(r=>r.name.startsWith(id+'-'));
    for(let id=1;id<=11;id++)assert.equal(cases(String(id).padStart(2,'0')).length,10);
    for(const {checks:k} of cases('11')){
        assert.match(k.stageImgSrc,/ui5\/outfits\/career_pro\/bluewhale-portrait\.webp$/);
        assert.deepEqual([k.emptyRockers,k.filledAfterAutoPick,k.dutyPresets],[0,1,3]);
    }
    const cold=receipt('x04-cold-'+ch),traffic=proof('x04-'+ch);
    const drag=receipt('drag-320-'+ch);
    assert.deepEqual([drag.key,drag.channel,drag.cases.length,drag.cases[0].picked,drag.cases[0].ok],
        [report.cacheKey,ch,1,'bluewhale',true]);
    for(const round of [cold,receipt('x04-cold-'+ch+'-2'),receipt('x04-cold-'+ch+'-3')]){
        assert.deepEqual([round.browser,round.key,round.core,round.worstWarm,round.full],
            [smoke.browser,report.cacheKey,budget.core,budget.largestWarm,budget.full]);
        assert.deepEqual(round.reconnect.network,[false,true]);
        assert.deepEqual(round.reconnect.missing,[]);
        assert.equal(round.reconnect.expected,36);
        assert.deepEqual([...round.reconnect.requests.failed,...round.install.failed,...round.first.failed,...round.fill.failed],[]);
        assert.deepEqual([round.saveSwitch.warm.ok,round.saveSwitch.warm.fetched,round.saveSwitch.warm.bytes],[true,36,1787409]);
        for(const k of ['beforeWarmOffline','reconnected','firstPlay','allPacks','cold'])assert.deepEqual(round[k].errors,[]);
    }
    for(const r of [cold,traffic]){
        assert.deepEqual([r.browser,r.key,r.core,r.worstWarm,r.full],[smoke.browser,report.cacheKey,budget.core,budget.largestWarm,budget.full]);
        assert.deepEqual(r.first.failed,[]);
    }
    assert.deepEqual(traffic.first,prior.first);
    assert.ok(cold.saveSwitch.warm.ok&&cold.saveSwitch.warm.bytes<=budget.largestWarm);
    const m8=receipt('m8-'+ch),build=proof('m8-'+ch);
    for(const [id,digest] of [['upgrade-dist-',null],['upgrade-',actual]]){
        const test=receipt(id+ch);
        assert.deepEqual([test.channel,test.key,test.browser,test.zipSHA256],[ch,report.cacheKey,smoke.browser,digest]);
        assert.deepEqual([test.cleared,test.entries,test.offlineMatched,test.unchangedManualSHA256,test.previous],
            [true,[651,1061],16,manual,previous.cacheKey]);
        assert.ok(test.onlineRequests>0);
        assert.deepEqual([...test.errors,...test.warnings,...test.csp,...test.failed],[]);
        assert.deepEqual(test.files,refreshed);
    }
    assert.equal(build.catalogBeforeWorker,true);
    assert.equal(build.zipSHA256,null);
    assert.equal(m8.zipSHA256,actual);
    for(const x of [build,m8]){
        assert.deepEqual([x.channel,x.key,x.browser,x.engineVersion,x.chapter],[ch,report.cacheKey,smoke.browser,core.engineVersion,4]);
        assert.deepEqual([...x.csp,...x.httpFailures,...x.errors,...x.warnings],[]);
        assert.ok(x.coldOfflineUnchanged&&x.warmOffline&&x.offlineReload&&x.requests>0);
        assert.deepEqual(x.mesh.map(r=>r.key),['bluewhale','gpt_astra_star','gemini_neon','claude_opus']);
        for(const r of x.mesh){
            assert.deepEqual([r.driver,r.width,r.height,r.files,r.samples.length],['spine-webgl',768,1024,9,2]);
            assert.ok(r.display.every(v=>v>0)&&r.samples.every(s=>s.visible>1000));
            assert.notEqual(r.samples[0].signature,r.samples[1].signature);
        }
        assert.equal(x.audio.length,4);
        for(const r of x.audio)assert.deepEqual([r.status,r.mime,r.loop.state,r.loop.channels,r.loop.rate],[200,'audio/ogg; codecs=opus','running',2,48000]);
        assert.deepEqual(x.offlineAudio,x.audio.at(-1).loop);
        for(const r of x.academy)assert.equal(r.quickHash,r.drawerHash);
        assert.equal(x.offlineAudio.state,'running');
        assert.equal(x.offlineAudio.seconds,x.audio.at(-1).loop.seconds);
        assert.equal(x.academy.length,9);
        assert.deepEqual(x.furniture,['whiteboard','gpu-rack','sofa','coffee'].map(id=>'ui5-agi:'+id+'-back'));
    }
    assert.deepEqual(m8.academy,build.academy);
    assert.deepEqual(m8.audio,build.audio);
    assert.equal(m8.endHash,build.endHash);
    for(const {checks:k} of cases('02')){
        assert.deepEqual([k.holdMs,k.holdFee,k.repeatUnlocks],[560,0,1]);
        assert.match(k.ritualHeading,/DeepSeek R1/);
        assert.doesNotMatch(k.ritualHeading,/bluewhale\.r1/i);
        assert.match(k.switchHash,/^[a-f0-9]{64}$/);
        assert.equal(k.switchHash,ui.cases[1].checks.switchHash);
    }
    for(const row of cases('06'))assert.match(row.studio,/ui5-studio:basic-front/);
    for(const row of cases('07'))assert.match(row.agi,/ui5-agi:basic-front/);
    for(const row of cases('08'))assert.ok(row.checks.minContrast>=7);
    for(const {checks:k} of cases('09')){
        assert.deepEqual([k.liveClashVerified,k.skipButtons,k.staticDuringLive,k.panels],[true,1,0,3]);
    }
    assert.equal(ui.cases[8].checks.naturalFinish,true);
    for(const w of [360,390]){
        const buttons=ui.cases[0].checks.dock.find(r=>r.vp[0]===w).dockRows;
        assert.equal(buttons.length,4);
        assert.ok(buttons.every(b=>b.lines===1&&b.top===buttons[0].top&&b.height===buttons[0].height));
    }
    const grouped=Object.groupBy(grid.cases,r=>r.viewport.join('x'));
    assert.equal(Object.keys(grouped).length,9);
    for(const rows of Object.values(grouped))
        assert.deepEqual(rows.map(r=>r.name).sort(),ui.cases.map(r=>r.name).sort());
    assert.equal(new Set(ui.cases.map(r=>r.name)).size,11);
    assert.equal(prior.cases.filter(r=>r.offlineReload).length,2);
    for(const name of ['wardrobeHash','themeHash','hoverHash']){
        const values=[...grid.cases,...ui.cases].flatMap(r=>r[name]?[r[name]]:[]);
        assert.equal(values.length,10);
        hashes[name]??=values[0];
        assert.ok(values.every(x=>x===hashes[name]));
    }
    const drops=[...grid.cases,...ui.cases].filter(r=>r.vinylHash);
    assert.equal(drops.length,10);
    dragResults[ch]=drops.map(r=>[r.viewport,r.hoverHash,r.dropCommands,r.vinylHash]);
    for(const r of drops){
        assert.equal(r.picked,'bluewhale');
        assert.ok(r.dropCommands.length<=1);
        const dest=r.dropCommands[0]?.target??'no pin';
        if(r.dropCommands.length)assert.deepEqual(r.dropCommands[0],{type:'campaign',action:'pin',id:'bluewhale',target:dest});
        hashes.vinylByDrop[dest]??=r.vinylHash;
        assert.equal(r.vinylHash,hashes.vinylByDrop[dest]);
    }
    assert.deepEqual([im.channel,im.browser,im.key,im.zipSHA256,im.digest,im.sources,im.imports,im.live],
        [ch,smoke.browser,report.cacheKey,actual,old.digest,81,162,16]);
    assert.deepEqual(imports.map(r=>r.original).sort(),[...byName.keys()].sort());
    const outcome=({original,source,expected,imported,live,steps,album,visit})=>({original,source,expected,imported,live,steps,album,visit});
    assert.deepEqual(imports.map(outcome),builtImports.channels[ch].rows.map(outcome));
    assert.equal(imports.filter(r=>r.live).length,16);
    const continued=imports.filter(r=>r.steps);
    assert.equal(im.continued,12);
    assert.equal(continued.length,12);
    assert.equal(new Set(continued.map(r=>r.source)).size,10);
    for(const r of continued){
        assert.ok(r.autoEqualsManual&&r.steps.length===2);
        assert.equal(r.steps[0].slot+1,r.steps[1].slot);
        assert.equal(r.steps[0].commands+1,r.steps[1].commands);
    }
    const long=continued.filter(r=>r.album);
    assert.equal(long.length,4);
    assert.deepEqual(long.map(x=>x.source).sort(),['0.19.0','0.19.1','0.20.0','0.20.1']);
    // Re-run the long saves using the alternate entry on the same package.
    const extra=receipt('routes-'+ch);
    assert.equal(extra.length,16);
    assert.equal(extra.filter(r=>r.steps?.length===2).length,12);
    const albums=extra.filter(r=>r.album);
    assert.deepEqual(albums.map(x=>x.source).sort(),long.map(x=>x.source).sort());
    assert.deepEqual([...new Set([...long,...albums].map(r=>r.mapEntry))].sort(),['hud','terminal']);
    const honors=receipt('honors-'+ch);
    assert.deepEqual([honors.channel,honors.browser,honors.key,honors.zipSHA256,honors.pairs.length],
        [ch,smoke.browser,report.cacheKey,actual,8]);
    assert.ok(honors.requests>0);
    assert.deepEqual([...honors.failed,...honors.csp,...honors.responses],[]);
    for(const r of long){
        const pair=honors.pairs.filter(x=>x.source===r.source);
        assert.deepEqual(pair.map(x=>[x.entry,x.width,x.height]),[['hud',1280,720],['terminal',390,844]]);
        for(const x of pair){
            assert.deepEqual([x.converted,x.steps,x.visit],[r.imported[0].textHash,r.steps.map(s=>s.stateHash),r.visit]);
            assert.deepEqual([...x.errors,...x.warnings,...x.layout.broken],[]);
            assert.equal(x.layout.overflow,0);
            assert.deepEqual(x.trophies,['bridge','tron','soccer','tactics','wulin'].map(id=>'trophy-'+id+'.webp'));
            assert.equal(x.history.length,12);
            assert.match(x.auto,/^[a-f0-9]{64}$/);
        }
        assert.deepEqual(pair[0].history,pair[1].history);
        assert.equal(pair[0].auto,pair[1].auto);
    }
    for(const r of extra){
        const original=imports.find(item=>item.original===r.original);
        assert.ok(r.autoEqualsManual&&r.rotatingUnchanged&&!r.errors.length&&!r.warnings.length);
        assert.deepEqual([r.source,r.expected,r.live,r.steps,r.visit,r.album],
            [original.source,original.expected,original.live,original.steps,original.visit,original.album]);
        assert.deepEqual(r.imported,original.imported);
        if(!r.album)continue;
        assert.equal(r.mapEntry,r.mobile?'terminal':'hud');
        for(const cup of ['wulin','soccer','bridge','tron','tactics'])assert.ok(r.mounted.includes('trophy-'+cup+'.webp'));
    }
    for(const r of long){
        assert.equal(r.mapEntry,r.mobile?'terminal':'hud');
        assert.match(r.visit,/^[a-f0-9]{64}$/);
        const wardrobe=['0.20.0','0.20.1'].includes(r.source);
        if(wardrobe){
            assert.equal(r.album.wardrobe.accessories.gpt,'acc_champion_crown');
            assert.equal(r.album.wardrobe.vinylTrack,'jade_canal');
        }
        assert.equal(r.sourceCommands,wardrobe?12219:12216);
        assert.ok(r.imported[0].bytes>6300000);
        assert.deepEqual([r.album.actors,r.album.cups.length,r.album.receipts,r.album.academy.length],[26,5,1664,5]);
        for(const cup of ['wulin','soccer','bridge','tron','tactics'])assert.ok(r.mounted.includes('trophy-'+cup+'.webp'));
    }
    for(const r of imports){
        const origin=byName.get(r.original);
        assert.deepEqual([r.expected,r.source],[origin.targetHash,origin.source]);
        assert.ok(!r.errors.length&&!r.warnings.length&&r.rotatingUnchanged);
        assert.equal(r.imported.length,2);
        assert.equal(new Set(r.imported.map(s=>s.id)).size,2);
        for(const s of r.imported){
            assert.match(s.id,/^manual-[123]$/);
            assert.deepEqual([s.bytes,s.digest,s.textHash],[origin.bytes,origin.targetHash,origin.textHash]);
        }
        if(r.live)assert.ok(r.live===r.expected&&r.autoEqualsManual);
    }
    assert.deepEqual(smoke.check,report);
    assert.equal(smoke.channel,ch);
    assert.deepEqual(smoke.endpoints,[['manifest.json',404],['start.mjs',404],['examples/graduation.json',404],['sw.js',200]]);
    const rows=smoke.rows,jobs=rows.filter(r=>r.job),matches=rows.filter(r=>r.settled);
    const commands=jobs.reduce((n,r)=>n+r.job.commands.length,0);
    assert.deepEqual([rows.length,new Set(rows.map(r=>r.key)).size,jobs.length,matches.length,commands],[19,15,8,6,76]);
    assert.equal(rows.filter(r=>r.offlineReload&&r.offlineFiles===budget.cached).length,1);
    for(const r of rows){
        assert.equal(r.imported,samples.get(r.key).stateHash);
        assert.ok(r.reloaded&&!r.errors.length&&!r.warnings.length&&!r.failed.length);
        if(r.job)assert.equal(r.job.states.length,r.job.commands.length);
        if(r.settled)assert.equal(r.settled,samples.get(r.key).settled);
    }
    const panels=[];
    for(const [tag,count] of [['panels-',24],['panels-matrix-',156]]){
        const p=receipt(tag+ch);
        assert.deepEqual([p.channel,p.browser,p.key,p.zipSHA256,p.total,p.failed,p.rows.length],
            [ch,smoke.browser,report.cacheKey,actual,count,0,count]);
        const seen=new Set();
        for(const r of p.rows){
            assert.equal(r.stateHash,samples.get(r.sample).settled);
            assert.ok(r.check);
            seen.add([r.sample,r.width,r.height,r.english].join('/'));
        }
        assert.equal(seen.size,count);
        const frames=p.rows.flatMap(r=>r.frames),labels=frames.flatMap(r=>r.labels),ribbon=frames.flatMap(r=>r.text);
        assert.deepEqual([labels.length,ribbon.length],[count*4,count*2]);
        const canvasMin=Math.min(...labels.flatMap(r=>[r.margin,r.glyphBox]));
        const ribbonMin=Math.min(...ribbon.map(r=>r.margin));
        assert.ok(canvasMin>=0&&ribbonMin>=0);
        panels.push({rows:count,widths:[...new Set(p.rows.map(r=>r.width))].sort((a,b)=>a-b),
            labels:labels.length,ribbon:ribbon.length,canvasMin,ribbonMin});
    }
    const actions=receipt('actions-'+ch);
    assert.deepEqual([actions.channel,actions.browser,actions.key,actions.zipSHA256,actions.rows.length],
        [ch,smoke.browser,report.cacheKey,actual,6]);
    assert.equal(new Set(actions.rows.map(r=>[r.width,r.height,r.english].join('/'))).size,6);
    for(const r of actions.rows){
        assert.deepEqual([r.honors,r.size,r.unchanged,r.stateHash,r.buttons.length],
            [5,[1200,675],true,samples.get('boss-partners').settled,2]);
        assert.ok(r.buttons.every(b=>b.centerHit&&b.margin>=0));
        assert.ok(r.pngBytes>0);
        assert.match(r.pngHash,/^[0-9a-f]{64}$/);
        const lang=r.english?'en':'zh';
        posters[lang]??=r.pngHash;
        assert.equal(posters[lang],r.pngHash);
    }
    const profiles=grid.cases.filter(r=>r.checks.fitting);
    assert.equal(profiles.length,5);
    assert.ok(profiles.every(r=>r.checks.fitting.height>=120&&r.checks.fitting.hits===180));
    const profile=ui.cases[1],arcs=ui.cases[6].spatial;
    assert.ok(arcs.unchanged&&arcs.arcs.length===3);
    assert.ok(arcs.expected.legal&&arcs.expected.active&&arcs.plaque.length>20);
    assert.deepEqual(arcs.expected.effects.map(e=>e.kind),['pair','whitenoise','thermal']);
    assert.equal(arcs.arcs.filter(a=>a.gold&&!a.ice).length,1);
    assert.equal(arcs.arcs.filter(a=>a.ice&&!a.gold).length,2);
    assert.deepEqual(arcs.pills.map(p=>p.label.match(/[+-]\d+%/)?.[0]),
        arcs.expected.effects.map(e=>{const n=Math.round((e.multiplier-1)*100);return (n>0?'+':'')+n+'%';}));
    assert.equal(new Set(profile.collection.outfits.map(x=>x.outfit)).size,10);
    assert.equal(new Set(profile.collection.accessories.map(x=>x.accessory)).size,16);
    assert.deepEqual([...new Set(profile.collection.outfits.map(x=>x.id))].sort(),['gpt','qwen']);
    assert.equal(profile.collection.comic,'dragon_sisters');
    assert.deepEqual([profile.collection.outfits.length,profile.collection.accessories.length],[10,16]);
    const captures=['workshop','vinyl','academy','academy-portrait','honors-1280','honors-390',...m8.mesh.map(r=>'mesh-'+r.key)].map(id=>{
        const file='screens/'+ch+'/m8-'+id+'.jpg',data=readFileSync(join(here,file));
        assert.ok(data.length>10000&&data.readUInt16BE()===0xffd8&&data.readUInt16BE(data.length-2)===0xffd9,file);
        return {file,bytes:data.length,sha256:sha(data)};
    });
    assert.equal(new Set(captures.map(r=>r.sha256)).size,10);
    channels[ch]={continued:continued.length,long:long.length,captures,
        screens:{rigs:m8.mesh.map(x=>x.key),tracks:m8.audio.map(x=>x.track),agi:m8.furniture,academy:m8.academy.map(x=>x.character),
            installedLate:build.catalogBeforeWorker,coldOfflineUnchanged:m8.coldOfflineUnchanged,cachedOffline:m8.warmOffline,
            offlineReload:m8.offlineReload,offlineAudio:m8.offlineAudio.state,endHash:m8.endHash},
        x04Cold:{rounds:3,install:cold.install,first:cold.first,fill:cold.fill,switchBytes:cold.saveSwitch.warm.bytes},
        championsRoutes:[...long,...albums].map(r=>[r.source,r.mapEntry]),
        honors:honors.pairs.map(x=>({source:x.source,entry:x.entry,trophies:x.trophies.length,history:x.history.length,auto:x.auto})),
        minPortrait:Math.min(...profiles.map(r=>r.checks.fitting.height)),
        minContrast:Math.min(...[...grid.cases,...ui.cases].filter(r=>r.checks.minContrast).map(r=>r.checks.minContrast)),
        browser:smoke.browser,ui5:ui.cases.length,matrix:grid.cases.length,ui402:prior.cases.length,
        ui5Requests:ui.cases.reduce((n,r)=>n+r.requests,0),matrixRequests:grid.cases.reduce((n,r)=>n+r.requests,0),
        ui402Requests:prior.requests,firstBytes:prior.first.bytes,samples:15,reloads:rows.length,commands,settled:matches.length,
        packageRequests:smoke.requests,importRequests:im.requests,sources:im.sources,imports:im.imports,live:im.live,
        cacheFixture:{previous:previous.cacheKey,onlineAndOffline:refreshed.length,manual},
        failedRequests:0,consoleErrors:0,cspViolations:0,touchExports:actions.rows.length,panels};
}
assert.deepEqual(dragResults.chrome,dragResults.msedge);
assert.deepEqual(channels.chrome.honors,channels.msedge.honors);
assert.deepEqual(Object.keys(hashes.vinylByDrop).sort(),['no pin','work-3','work-7']);
const continued=ch=>receipt('import-ui-'+ch).filter(r=>r.steps).map(r=>[r.original,r.steps,r.visit]);
assert.deepEqual(continued('chrome'),continued('msedge'));
const results=ch=>receipt('package-smoke-'+ch).rows.map(r=>[r.key,r.imported,r.job?.route,r.job?.commands,r.job?.states,r.job?.net,r.score,r.settled]);
assert.deepEqual(results('chrome'),results('msedge'));
assert.deepEqual(receipt('package-smoke-chrome').comparisons,receipt('package-smoke-msedge').comparisons);
const inspected=execFileSync(process.execPath,['scripts/m7/protect-release.mjs'],{encoding:'utf8'});
assert.deepEqual(JSON.parse(inspected),protection);
const summary={product:report.product,engine:target.engineVersion,content:target.contentVersion,key:report.cacheKey,
    zipSHA256:actual,zipBytes:report.zipBytes,webHash:report.webHash,webFiles:report.webFiles,
    entries:report.entries,expandedBytes:report.expanded,budget,trace:core.trace,balance,throughputMs:measured.times,
    processMs:timing.processTimes,defaultScheduleMs:timing.defaultSchedulingMs,diagnosticsMs:timing.diagnosticMs,
    contentHash:core.content,rulesHash:core.rules,merges,legacy:core.inheritance.counts,week:core.legacyWeek,
    examples:core.examples,remasterMap:remaster.remasterMap,protected:protection,hashes,dragResults,posters,channels};
if(process.argv.includes('--print'))console.log(JSON.stringify(summary,null,2));
else{
    assert.deepEqual(summary,receipt('summary'));
    for(const file of ['docs/M7_0210_RELEASE.md','docs/STATUS.md','harness/reviews/m8-0210-release-packet.md',
        join(here,'balance-metrics.md'),join(here,'screens/README.md')]){
        let doc=readFileSync(file,'utf8');
        if(file==='docs/STATUS.md')doc=doc.split('## M7 0.20.1 封版记录')[0];
        assert.doesNotMatch(doc,/«[A-Z0-9_]+»|^<<<<<<<|^>>>>>>>/m,file);
        if(!file.startsWith(here)){
            for(const value of [report.product,actual,report.cacheKey])assert.ok(doc.includes(value),file+' '+value);
        }
        for(const match of doc.matchAll(/\]\(([^()\n]+)\)/g)){
            const target=match[1].split('#')[0];
            if(!target||target.startsWith('http://127.0.0.1:'))continue;
            assert.ok(existsSync(resolve(dirname(file),target)),file+' -> '+target);
        }
    }
    console.log('Release verified',summary.product,summary.zipSHA256);
}
