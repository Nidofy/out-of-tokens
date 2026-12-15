// Keep the three 2f86516 probes unchanged. Check the build manifests and
// reproduce the original state by projecting only the engine identifier.
import {readFileSync,statSync} from 'node:fs'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {loadFullContent} from '../../packages/oot-content/dist/index.js'
import {engineVersion,createInitialState,dispatchCommand} from '../../packages/oot-core/dist/index.js'
import {hash,hashRules} from '../../packages/oot-persistence/dist/index.js'

export function firstProbe(expected) {
  assert.equal(engineVersion,'0.16.4')
  const root='harness/m07/phase2-a0a123a-24ab4751444a4b988342392a61fe6bfe/'
  const read=p=>JSON.parse(readFileSync(root+p+'.json','utf8'))
  const before=read('build-entry-2'), training=read('e5-recheck/manifest'), audio=read('w2-resume/manifest')
  const after=read('w3-integrated/manifest')
  assert.deepEqual(after.full,before.full)
  assert.deepEqual(after.economic,before.economic)
  assert.deepEqual(after.offline.deferred,before.offline.deferred)
  assert.equal(after.offline.core.count,before.offline.core.count)
  assert.equal(hash(before.offline.items),'aeb7c1c920a8e18169c7f29356be230faf11ea5288c2a212705dcd923855c005')
  assert.equal(hash(training.offline.items),'8992959a22112133201d586f47d3e2dde4efddb218f93990322304eddda44b91')
  assert.equal(hash(audio.offline.items),'caed684b222ab64a0c905f8e0cee8e1e25b7d297cbd8b3260d0e647cd35c76b8')
  assert.equal(hash(after.offline.items),'7beb8bc1dcb558568678a2b79f352463bd5bbe07cba813177f43dca50bae83c3')
  assert.equal(audio.offline.core.bytes-training.offline.core.bytes,652)
  assert.equal(after.offline.core.bytes-audio.offline.core.bytes,196-102)
  assert.deepEqual(audio.full,after.full)
  assert.deepEqual(audio.economic,after.economic)
  assert.deepEqual(audio.offline.deferred,after.offline.deferred)
  for(const [p,v] of Object.entries(audio.sourceGroups))if(p!=='apps/web/src/')assert.equal(after.sourceGroups[p],v,p)
  assert.deepEqual(training.full,after.full)
  assert.deepEqual(training.economic,after.economic)
  for(const [p,v] of Object.entries(training.sourceGroups))if(p!=='apps/web/src/')assert.equal(after.sourceGroups[p],v,p)
  const dir='apps/web/dist/', manifest=JSON.parse(readFileSync(dir+'offline-assets.json','utf8'))
  assert.equal(manifest.key,after.offline.key)
  assert.deepEqual(new Set(manifest.assets),new Set(Object.keys(after.offline.items)))
  for(const [p,data] of Object.entries(after.offline.items)){
    assert.equal(statSync(dir+p).size,data.bytes)
    assert.equal(createHash('sha256').update(readFileSync(dir+p)).digest('hex'),data.sha256,p)
    assert.equal(manifest.coreAssets.includes(p),data.group==='core',p)
    if(data.group==='deferred')assert.deepEqual(data,before.offline.items[p])
  }
  const c=loadFullContent()
  assert.equal(hash(c),before.full.content)
  assert.equal(hashRules(c),before.full.rules)
  const state=dispatchCommand(createInitialState(c,41),{type:'advance'},c).state
  const oldHash=hash({...state,engineVersion:before.engineVersion})
  assert.equal(oldHash,'689d0027887df54db07d537b474251236b9f9e0d601181add3f4615702095a26')
  assert.equal(hash(state),'5d9e6be131034ed1e48e171e366bc54c24bc2298917cbe51079ec83015c7196d')
  const delta=after.offline.core.bytes-before.offline.core.bytes
  assert.equal(delta,879+652+94)
  assert.equal(after.offline.total.bytes-before.offline.total.bytes,delta)
  console.log('A01 delta',JSON.stringify({delta,previous:before.engineVersion,engineVersion,oldHash,actual:hash(state)}))
  return expected.replace('coreAssets 181 5940350','coreAssets 181 '+after.offline.core.bytes)
    .replace('assets 357 16806492','assets 357 '+after.offline.total.bytes)
    .replace('0.16.0 office-2',engineVersion+' office-2').replace(oldHash,hash(state))
}
