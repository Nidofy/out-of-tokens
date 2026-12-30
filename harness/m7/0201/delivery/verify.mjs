// Run at the repository root after pnpm check. No browser profiles or user
// data are read. A second pass checks the archived reports against the ZIP.
import {readFileSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {verifyPackage} from '../../../../scripts/m7/verify-package.mjs';

const input=process.argv[2]??'../artifacts/0.20.1';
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
assert.equal(plan.distribution,'local-web');
const checks=readFileSync(join(here,'pnpm-check.txt'),'utf8');
assert.match(checks,/Test Files\s+123 passed \(123\)/);
assert.match(checks,/Tests\s+1135 passed \(1135\)/);
assert.equal(core.engineVersion,plan.engineVersion);
assert.equal(core.content,plan.contentHash);
assert.equal(core.reference,git('rev-parse',report.product+':packages'));
assert.equal(core.reversals,36);
assert.equal(core.cast,26);
assert.ok(core.throughput.wallMs<=30000);
const direct=receipt('throughput-direct'),measured=core.throughput;
assert.deepEqual({...direct,batchesMs:measured.batchesMs,computeMs:measured.computeMs,wallMs:measured.wallMs},measured);
const isolated=receipt('throughput-isolated');
assert.deepEqual({...isolated,batchesMs:measured.batchesMs,computeMs:measured.computeMs,wallMs:measured.wallMs},measured);
assert.ok(isolated.computeMs>0&&isolated.computeMs<=isolated.wallMs&&isolated.wallMs<=30000);
assert.equal(isolated.batchesMs.length,10);
assert.ok(Math.abs(isolated.batchesMs.reduce((a,b)=>a+b,0)-isolated.computeMs)<=6);
const protection=receipt('protected');
assert.deepEqual(Object.values(protection).map(g=>g.files),[1066,534,947,949,1603,3,140]);
const inspected=execFileSync(process.execPath,['scripts/m7/protect-release.mjs'],{encoding:'utf8'});
assert.deepEqual(JSON.parse(inspected),protection);
const neg=readFileSync(join(here,'preview-negatives.txt'),'utf8').trim().split(/\r?\n/).map(line=>line.split(' ')[0]);
assert.deepEqual(neg,['modified-web','incomplete-inventory','wrong-example','invalid-checksum','changed-website','unexpected-tool']);
assert.equal(report.product,target.sourceCommit);
assert.equal(report.packagerCommit,report.product);
assert.equal(target.cacheKey,report.cacheKey);
for(const ref of ['6416ed35','3f9b6af9','5e7031d6','14dd8f61','962da165','00865f8f','f39355dc'])
    git('merge-base','--is-ancestor',ref,report.product);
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
    assert.equal(live.checks.length,4);
    for(const f of live.checks)assert.deepEqual([f.status,f.sha256],[200,plan.files['web/'+f.file]]);
}
const expectedSteps=plan.examples.reduce((n,e)=>n+e.commands+Number(!!e.cup),0);
assert.deepEqual([examples.zipSHA256,examples.examples,examples.steps,examples.stateHashDiff,examples.eventDiff],[actual,15,expectedSteps,0,0]);
const samples=new Map(examples.results.map(r=>[r.file.slice(9,-5),r]));
assert.equal(samples.size,15);
const week=receipt('week-bid');
assert.deepEqual([week.slot,week.closeSlot,week.before,week.status,week.reload],
    [140,145,samples.get('week').stateHash,'submitted',true]);
for(const s of plan.examples)assert.equal(s.stateHash,samples.get(s.file.slice(9,-5)).stateHash);
const old=proof('inheritance'),byName=new Map(old.results.map(r=>[r.name,r]));
assert.deepEqual([old.digest,proof('continuations').digest],[core.inheritance.digest,core.inheritance.continued]);
assert.equal(core.inheritance.count,69);
for(const b of Object.values(old.browsers))
    assert.deepEqual([b.digest,b.matched,b.autoUnchanged,b.occupiedRejected],[old.digest,69,69,69]);
const trace=proof('trace-tuned-candidate');
for(const env of ['node','chromium','webkit']){
    assert.equal(trace[env].stateHashDiff,0);
    assert.equal(trace[env].digest,core.trace.digest);
    assert.equal(trace[env].commands,core.trace.commands);
}
const art=read(join(root,'notices/m7-art.json')).ui5;
let black=0;
const assets=new Set(Object.keys(art.catalogs));
for(const [f,batch] of Object.entries(art.batches)){
    assert.equal(batch.sha256,sha(readFileSync(f)));
    for(const {runtime:r} of read(f).assets){
        const name='web/art/'+r.file;
        assert.equal(plan.files[name],r.sha256,name);
        black+=r.visiblePureBlackPixels;
        assets.add(name);
    }
}
assert.deepEqual([assets.size,black],[653,0]);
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
const channels={};
const hashes={vinylByDrop:{}};
const dragResults={},posters={};
for(const ch of ['chrome','msedge']){
    const ui=proof('ui5-'+ch),grid=proof('ui5-'+ch+'-matrix'),prior=proof('ui402-'+ch);
    const smoke=receipt('package-smoke-'+ch),imports=receipt('import-ui-'+ch),im=receipt('import-summary-'+ch);
    for(const suite of [ui,grid,prior]){
        assert.deepEqual([suite.channel,suite.browser,suite.key],[ch,smoke.browser,report.cacheKey]);
        for(const r of suite.cases)assert.ok(r.ok&&!r.errors.length&&!r.csp.length&&!r.httpFailures?.length);
    }
    assert.deepEqual([ui.cases.length,grid.cases.length,prior.cases.length],[10,90,34]);
    const all5=[...ui.cases,...grid.cases],cases=id=>all5.filter(r=>r.name.startsWith(id+'-'));
    for(const id of ['01','02','06','07','08','09'])assert.equal(cases(id).length,10);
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
    assert.equal(new Set(ui.cases.map(r=>r.name)).size,10);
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
        assert.ok(r.dropCommands.length<=1);
        const dest=r.dropCommands[0]?.target??'no pin';
        if(r.dropCommands.length)assert.deepEqual(r.dropCommands[0],{type:'campaign',action:'pin',id:'bluewhale',target:dest});
        hashes.vinylByDrop[dest]??=r.vinylHash;
        assert.equal(r.vinylHash,hashes.vinylByDrop[dest]);
    }
    assert.deepEqual([im.channel,im.browser,im.key,im.zipSHA256,im.digest,im.sources,im.imports,im.live],
        [ch,smoke.browser,report.cacheKey,actual,old.digest,69,138,14]);
    assert.deepEqual(imports.map(r=>r.original).sort(),[...byName.keys()].sort());
    assert.equal(imports.filter(r=>r.live).length,14);
    const continued=imports.filter(r=>r.steps);
    assert.equal(im.continued,10);
    assert.equal(continued.length,10);
    assert.equal(new Set(continued.map(r=>r.source)).size,9);
    for(const r of continued){
        assert.ok(r.autoEqualsManual&&r.steps.length===2);
        assert.equal(r.steps[0].slot+1,r.steps[1].slot);
        assert.equal(r.steps[0].commands+1,r.steps[1].commands);
    }
    const long=continued.filter(r=>r.album);
    assert.equal(long.length,3);
    assert.deepEqual(long.map(x=>x.source).sort(),['0.19.0','0.19.1','0.20.0']);
    // Alternation in --all puts the three champions saves on mobile.
    // A second --probe run on the same package exercises the desktop route too.
    const extra=receipt('routes-'+ch);
    assert.equal(extra.length,14);
    assert.equal(extra.filter(r=>r.steps?.length===2).length,10);
    const albums=extra.filter(r=>r.album);
    assert.deepEqual(albums.map(x=>x.source).sort(),long.map(x=>x.source).sort());
    assert.deepEqual([...new Set([...long,...albums].map(r=>r.mapEntry))].sort(),['hud','terminal']);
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
        if(r.source==='0.20.0'){
            assert.equal(r.album.wardrobe.accessories.gpt,'acc_champion_crown');
            assert.equal(r.album.wardrobe.vinylTrack,'jade_canal');
        }
        assert.equal(r.sourceCommands,r.source==='0.20.0'?12219:12216);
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
    channels[ch]={continued:continued.length,long:long.length,
        championsRoutes:[...long,...albums].map(r=>[r.source,r.mapEntry]),
        minPortrait:Math.min(...profiles.map(r=>r.checks.fitting.height)),
        minContrast:Math.min(...[...grid.cases,...ui.cases].filter(r=>r.checks.minContrast).map(r=>r.checks.minContrast)),
        browser:smoke.browser,ui5:ui.cases.length,matrix:grid.cases.length,ui402:prior.cases.length,
        ui5Requests:ui.cases.reduce((n,r)=>n+r.requests,0),matrixRequests:grid.cases.reduce((n,r)=>n+r.requests,0),
        ui402Requests:prior.requests,firstBytes:prior.first.bytes,samples:15,reloads:rows.length,commands,settled:matches.length,
        packageRequests:smoke.requests,importRequests:im.requests,sources:im.sources,imports:im.imports,live:im.live,
        failedRequests:0,consoleErrors:0,cspViolations:0,touchExports:actions.rows.length,panels};
}
assert.deepEqual(dragResults.chrome,dragResults.msedge);
assert.deepEqual(Object.keys(hashes.vinylByDrop).sort(),['no pin','work-3','work-7']);
const continued=ch=>receipt('import-ui-'+ch).filter(r=>r.steps).map(r=>[r.original,r.steps,r.visit]);
assert.deepEqual(continued('chrome'),continued('msedge'));
const results=ch=>receipt('package-smoke-'+ch).rows.map(r=>[r.key,r.imported,r.job?.route,r.job?.commands,r.job?.states,r.job?.net,r.score,r.settled]);
assert.deepEqual(results('chrome'),results('msedge'));
assert.deepEqual(receipt('package-smoke-chrome').comparisons,receipt('package-smoke-msedge').comparisons);
const summary={product:report.product,engine:target.engineVersion,content:target.contentVersion,key:report.cacheKey,
    zipSHA256:actual,zipBytes:report.zipBytes,webHash:report.webHash,webFiles:report.webFiles,
    entries:report.entries,expandedBytes:report.expanded,budget,trace:core.trace,throughputMs:core.throughput.wallMs,
    defaultScheduleMs:isolated.wallMs,defaultDuringBuildMs:direct.wallMs,hashes,dragResults,posters,channels};
if(process.argv.includes('--print'))console.log(JSON.stringify(summary,null,2));
else{
    assert.deepEqual(summary,receipt('summary'));
    console.log('Release verified',summary.product,summary.zipSHA256);
}
