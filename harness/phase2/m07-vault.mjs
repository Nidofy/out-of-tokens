// T0 only. No seed overrides. "probe" verifies inputs without creating any run.
// The only entry point to the formal collector is below the committed open check.
import {execFileSync} from 'node:child_process'
import {readFileSync,writeFileSync,readdirSync,mkdirSync,existsSync} from 'node:fs'
import {join,resolve,relative} from 'node:path'
import assert from 'node:assert/strict'
import {sha,limits,range,prefix,trained,authority} from './m07-guard.mjs'
import {inventory,root} from './m07-inventory.mjs'
const product='3f9dd438aef11a2e8460ff457692a301e8172c32',run='harness/m07/phase2-a0a123a-24ab4751444a4b988342392a61fe6bfe',web='harness/m07/vf5-ed296d3d8df470052d52'
const registration='dbac0ece9321ed4b7220c572a651f7e3a7de4e10',archive=run+'/p2-3f9dd43-24ab'
const freeze=run+'/m07-freeze',sealPath=freeze+'/seal.json',openPath=freeze+'/open.json'
const snapshot=archive+'/snapshot.json',manifest=run+'/w3-check/manifest.json'
const calibration=run+'/w3-check/summary.json',training=run+'/w3-integrated/training.json'
const protocol=web+'/protocol.json',vf=['first','long-current','long-c68541d'].map(n=>web+'/'+n+'/verdict.json')
const command=process.argv[2]
assert.equal(process.argv.length,3)
assert(['probe','freeze','open','launch','resume'].includes(command))
assert.equal(process.version,'v24.16.0')
assert.match(process.env.npm_config_user_agent??'',/^pnpm\/11\.25\.0 /)
const read=p=>JSON.parse(readFileSync(p,'utf8'))
const write=(p,v)=>writeFileSync(p,JSON.stringify(v,null,2)+'\n',{flag:'wx',flush:true})
const git=(...args)=>execFileSync('git',args,{encoding:'utf8',maxBuffer:32*1024*1024}).trimEnd()
const head=git('rev-parse','HEAD')
const now=()=>new Date().toISOString()
const fileHash=p=>sha(readFileSync(p))
const files=dir=>readdirSync(dir,{recursive:true,withFileTypes:true}).filter(f=>f.isFile())
  .map(f=>relative('.',join(f.parentPath,f.name)).replaceAll('\\','/')).sort()
const hashes=list=>Object.fromEntries(list.map(p=>[p,fileHash(p)]))
function committed(path,ref='HEAD'){
  const hash=git('rev-parse',ref+':'+path)
  assert.equal(git('hash-object','--path='+path,path),hash,path)
}
function clean(p){
  assert.equal(git('status','--porcelain','-uno','--',p),'',p)
}
function child(...argv){
  return execFileSync(process.execPath,argv,{maxBuffer:32*1024*1024,encoding:'utf8'})
}
async function binding(){
  const snap=read(snapshot),build=read(manifest),cal=read(calibration)
  assert.equal(snap.sha,product)
  assert.equal(snap.productSha256,'de7f5019f0d7716e7d2819c84b8a017e0ca2151e5063770503f4429caf9a7aec')
  const live=JSON.parse(child('harness/phase2/equivalence.mjs',snapshot,manifest,
    archive+'-local-store/manifest.json',run+'/w3-check/traces.json',archive+'-local-store/traces.json'))
  assert(live.commandsChecked&&live.product===product&&live.productSha256===snap.productSha256)
  const productRoots=['apps','packages','content','art','scripts']
  assert.equal(git('ls-files','--others','--exclude-standard','--',...productRoots),'')
  git('merge-base','--is-ancestor',registration,head)
  assert.deepEqual(JSON.parse(child('--import','tsx','harness/phase2/manifest.mjs')),build)
  assert.equal(fileHash(protocol),'3a5c9073dfef0e01b19f0a71e707f1d1df688055a61d1a88bf2c8891c3eadbf5')
  const built=read(run+'/vf5-build-w3/current.json')
  assert.equal(built.meta.sha,product)
  assert.equal(built.productionKey,build.offline.key)
  assert(web.endsWith(built.productionHash.slice(0,20)))
  assert(!existsSync(web+'/confirm'))
  const recompute=child('harness/phase2/vf5-read.mjs',web)
  assert.equal(recompute.replaceAll('\r',''),readFileSync(run+'/vf5-3f9dd43-proof/proof.log','utf8').replaceAll('\r',''))
  trained(cal,read(training),vf.map(read))
  assert.deepEqual(JSON.parse(child('--import','tsx','harness/phase2/m07-report.mjs',run+'/calibrate-1/driver')),cal)
  const audit=JSON.parse(child('harness/phase2/m07-audit.mjs',run+'/calibrate-1/driver',calibration))
  assert(audit.training&&audit.passed&&audit.reportSha256===fileHash(calibration))
  const {identity}=await import('./m07-engine.mjs')
  assert.deepEqual(JSON.parse(JSON.stringify(identity)),cal.identity)
  assert.equal(identity.contentHash,build.economic.content)
  assert.equal(identity.rulesHash,build.economic.rules)
  const dist=['oot-core','oot-content','oot-persistence'].flatMap(m=>files('packages/'+m+'/dist').filter(f=>f.endsWith('.js')))
  const builtFiles=hashes(dist)
  for(const p of dist)assert.equal(builtFiles[p],fileHash(resolve(snap.path,p)),p)
  const pinned=[...new Set([...Object.keys(build.sources),authority,'scripts/business-m07.mjs',
    'harness/phase2/equivalence.mjs','harness/phase2/manifest.mjs','harness/phase2/vf5-read.mjs','harness/phase2/vf5-metrics.mjs',
    ...['guard','inventory','vault','engine','record','report','calibrate','selftest','audit'].map(n=>'harness/phase2/m07-'+n+'.mjs')])]
  const evidence=[snapshot,manifest,training,calibration,run+'/calibrate-1/driver/journal.jsonl',protocol,
    ...vf,run+'/vf5-build-w3/current.json',run+'/vf5-3f9dd43-proof/proof.log',run+'/w3-check/traces.json',
    run+'/w3-offline/verdict.json',run+'/w3-audio/run.log',run+'/w3-check/planning.log']
  if(command!=='probe'){
    clean('.')
    for(const p of [...pinned,...evidence])committed(p)
  }
  return {product,registration,productSha256:snap.productSha256,identity,full:build.full,offline:build.offline.manifestHash,
    toolchain:{node:process.version,pnpm:process.env.npm_config_user_agent},
    source:hashes(pinned),builtFiles,evidence:hashes(evidence),webEvidence:sha(JSON.stringify(hashes(files(web)))),
    output:root,limits}
}
function unused(){
  const a=inventory()
  if(!a.free)console.error(JSON.stringify(a))
  assert(a.free,'prior consumption or occupied destination')
  return a
}
async function main(){
  if(command==='launch'||command==='resume')assert(existsSync(openPath),'sealed')
  if(command==='freeze'||command==='open'){
    assert(!existsSync(root)&&!existsSync(openPath))
    assert.equal(git('log','--all','--reflog','--format=%H','--',openPath),'')
  }
  if(command==='launch')assert(!existsSync(root),'already started')
  const current=await binding()
  if(command==='probe'){
    console.log(JSON.stringify({probe:true,binding:current,notOpened:!existsSync(openPath),destinationFree:!existsSync(root)},null,2))
    return
  }
  if(command==='freeze'){
    assert.equal(git('log','--all','--reflog','--format=%H','--',sealPath),'')
    const audit=unused()
    mkdirSync(freeze)
    write(sealPath,{at:now(),driverCommit:head,binding:current,audit})
    console.log('frozen',sealPath,fileHash(sealPath))
    return
  }
  committed(sealPath)
  const seal=read(sealPath)
  assert.deepEqual(current,seal.binding)
  git('merge-base','--is-ancestor',seal.driverCommit,head)
  const sealHash=fileHash(sealPath)
  if(command==='open'){
    const audit=unused()
    write(openPath,{at:now(),authorization:authority,owner:'T0',freezeCommit:head,sealHash,product,root,
      range,attempt:1,consumedAtOpen:0,audit})
    console.log('opened without sampling',openPath,fileHash(openPath))
    return
  }
  committed(openPath)
  const opening=read(openPath)
  assert.equal(opening.sealHash,sealHash)
  assert.equal(opening.authorization,authority)
  assert.equal(opening.product,product)
  assert.equal(opening.root,root)
  assert.deepEqual(opening.range,range)
  assert(opening.audit.free&&opening.consumedAtOpen===0)
  git('merge-base','--is-ancestor',opening.freezeCommit,head)
  committed(sealPath,opening.freezeCommit)
  const openHash=fileHash(openPath),journal=root+'/journal.jsonl'
  const attempt=command==='launch'?1:2
  let audit
  if(attempt===1){
    audit=unused()
    mkdirSync(root)
  }else{
    const path=freeze+'/recovery.json'
    committed(path)
    committed(journal)
    const recovery=read(path)
    const initial=read(root+'/attempt-1.json')
    assert.equal(initial.openHash,openHash)
    assert.equal(initial.sealHash,sealHash)
    assert.equal(recovery.journalSha256,fileHash(journal))
    assert(recovery.preserveEveryClaim===true&&recovery.reason?.trim().length>0)
    const p=prefix(readFileSync(journal,'utf8'),range)
    assert(p.next!==null)
    for(const r of p.done)assert.equal(fileHash(root+'/records/'+r.seed+'.json.gz'),r.sha256)
    for(const f of files(root+'/records'))assert(Number.parseInt(f.split('/').at(-1),10)<p.next)
    audit={recovery,path,claimed:p.claimed,next:p.next,lost:p.lost}
  }
  write(root+'/attempt-'+attempt+'.json',{at:now(),head,product,sealHash,openHash,attempt,audit})
  console.log(now(),'attempt',attempt,'opened at',opening.at)
  const {collect}=await import('./m07-record.mjs')
  collect(root,range,false,attempt)
  console.log(now(),'collector ended. Run the read-only report. Journal SHA-256',fileHash(journal))
}
await main()
