// After pnpm check, run with pnpm exec tsx. Emits byte-level evidence for the actual build.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync,readdirSync} from 'node:fs'
import {join,relative} from 'node:path'
import {content as web} from '../../apps/web/src/content.ts'
import {loadContent,loadFullContent} from '../../packages/oot-content/dist/index.js'
import {hash,hashRules} from '../../packages/oot-persistence/dist/index.js'
import {engineVersion} from '../../packages/oot-core/dist/index.js'
const json=p=>JSON.parse(readFileSync(p,'utf8'))
const sha=b=>createHash('sha256').update(b).digest('hex')
const file=p=>{
  const raw=readFileSync(p)
  return {bytes:raw.length,sha256:sha(raw)}
}
const full=loadFullContent(), economic=loadContent()
const dist='apps/web/dist/', dsh='apps/dsh/dist/'
const off=json(dist+'offline-assets.json')
const fingerprint=c=>({version:c.version,content:hash(c),rules:hashRules(c)})
assert.deepEqual(fingerprint(web),fingerprint(full))
assert.deepEqual(fingerprint(json(dsh+'content.json')),fingerprint(full))
const {assets,coreAssets,deferredAssets}=off
assert.equal(new Set(assets).size,assets.length)
assert.equal(new Set([...coreAssets,...deferredAssets]).size,coreAssets.length+deferredAssets.length)
assert.deepEqual(new Set([...coreAssets,...deferredAssets]),new Set(assets))
const items=Object.fromEntries(assets.map(p=>{
  assert(!p.includes('..')&&!p.includes('\\')&&!p.startsWith('/'))
  const f=file(dist+p)
  assert.deepEqual(file(dsh+'web/'+p),f)
  return [p,{...f,group:coreAssets.includes(p)?'core':'deferred'}]
}))
const sw=readFileSync(dist+'sw.js','utf8')
assert.equal('oot-alpha-'+sha(assets.map(f=>f+items[f].sha256).join('|')).slice(0,12),off.key)
assert(sw.startsWith('const CACHE='+JSON.stringify(off.key)+',CORE='+JSON.stringify(coreAssets)+',DEFERRED='+JSON.stringify(deferredAssets)+';'))
const files=path=>readdirSync(path,{recursive:true,withFileTypes:true}).filter(f=>f.isFile()).map(f=>relative(path,join(f.parentPath,f.name)).replaceAll('\\','/')).sort()
const unlisted=files(dist).filter(p=>!items[p])
assert.deepEqual(unlisted,['offline-assets.json','sw.js'])
const graph=json(dist+'assets/experience-module-graph.json')
assert.equal(graph.fixtureReachable,false)
assert(graph.platformModules.length>0)
const sum=group=>group.reduce((n,f)=>n+items[f].bytes,0)
const core=sum(coreAssets), deferred=sum(deferredAssets)
assert(core<=8*1024**2)
const extra=Object.fromEntries(unlisted.map(p=>{
  assert.deepEqual(file(dist+p),file(dsh+'web/'+p))
  return [p,file(dist+p)]
}))
const inputs=['pnpm-lock.yaml','pnpm-workspace.yaml','package.json','apps/web/vite.config.ts','apps/dsh/build.mjs',
  'apps/sim-cli/src/policy.ts','apps/sim-cli/src/bot.ts','apps/sim-cli/src/report.ts','apps/sim-cli/src/batch.ts',
  'harness/m07/opus-lib.mjs','harness/phase2/training.mjs','docs/M0.7_PROTOCOL.md','docs/M0.6_VALIDATION_PROTOCOL.md']
const sources=Object.fromEntries(inputs.map(p=>[p,file(p)]))
const sourceGroups=Object.fromEntries(['packages/oot-core/src/','packages/oot-content/src/','packages/oot-persistence/src/',
  'packages/oot-platform/src/','apps/web/src/','apps/web/public/','content/'].map(path=>[path,hash(files(path).map(p=>[p,file(path+p)]))]))
console.log(JSON.stringify({engineVersion,full:fingerprint(full),economic:fingerprint(economic),
  verifiedAgainst:['Node','Web content module','DSH content.json','DSH web copy'],sources,sourceGroups,
  dsh:Object.fromEntries(['content.json','index.js','client.js'].map(p=>[p,file(dsh+p)])),
  offline:{key:off.key,core:{count:coreAssets.length,bytes:core},deferred:{count:deferredAssets.length,bytes:deferred},
    total:{count:assets.length,bytes:core+deferred},remaining8MiB:8*1024**2-core,remaining6MB:6e6-core,graph,
    manifestHash:hash(items),extra,items}},null,2))
