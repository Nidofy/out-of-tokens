// Byte, normalized text and JSON are distinct claims. Node-only audit, no simulation.
import {readFileSync} from 'node:fs'
import {join} from 'node:path'
import {gunzipSync} from 'node:zlib'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
const [run]=process.argv.slice(2)
const sha=data=>createHash('sha256').update(data).digest('hex')
const read=p=>readFileSync(join(run,p))
const json=p=>JSON.parse(read(p))
const normalize=data=>data.toString().replaceAll('\r\n','\n')
const compare=(old,copy)=>{
  const a=read(old),b=read(copy)
  return {old,copy,firstSha256:sha(a),secondSha256:sha(b),byteEqual:a.equals(b),lfEqual:normalize(a)===normalize(b)}
}
const prefix='p2-572bb80-24ab-local-store/'
const archive=json('close-snapshots/p2-572bb80-24ab.json'),snapshot=json('p2-3f9dd43-24ab/snapshot.json')
assert.equal(archive.productSha256,snapshot.productSha256)
const pairs=[
  ['p2-3f9dd43-24ab-local-store/manifest.json',prefix+'manifest.json'],
  ['m07-formal-check/manifest.json',prefix+'manifest.json'],
  ['m07-formal-check/traces.json',prefix+'traces.json'],
  ['m07-formal-1/summary.json',prefix+'summary.json'],
  ['m07-formal-1/audit.json',prefix+'audit.json'],
  ['m07-formal-check/vf5-proof.log',prefix+'vf5.log']
]
const comparisons=pairs.map(p=>compare(...p))
for(const i of [0,2,3,5])assert(comparisons[i].lfEqual)
const raw=gunzipSync(read('close-raw/summary.json.gz'))
const windowsHash=sha(raw),gitHash=sha(normalize(raw))
assert.equal(sha(normalize(read('m07-formal-1/summary.json'))),gitHash)
const rawFromArchive=readFileSync(join(archive.path,run,'m07-formal-1/summary.json'))
assert.equal(sha(rawFromArchive),gitHash)
const audit=json('m07-formal-1/audit.json'),recount=json(prefix+'audit.json')
assert.equal(audit.reportSha256,windowsHash)
assert.equal(recount.reportSha256,gitHash)
assert.deepEqual({...audit,reportSha256:gitHash},recount)
const a=json('m07-formal-check/manifest.json'),b=json(prefix+'manifest.json')
const diff=k=>Object.keys(a[k]).filter(f=>JSON.stringify(a[k][f])!==JSON.stringify(b[k][f]))
assert.deepEqual({...a,sources:b.sources,sourceGroups:b.sourceGroups},b)
for(const p of diff('sources'))assert.equal(sha(normalize(readFileSync(p))),b.sources[p].sha256)
const seedFiles=['journal.jsonl','run.json','attempt-1.json',...Array.from({length:1000},(_,i)=>'records/'+(7001+i)+'.json.gz')]
for(const f of seedFiles){
  const p='harness/m07/phase2-7001-8000/'+f
  assert(readFileSync(p).equals(readFileSync(join(archive.path,p))),p)
}
console.log(JSON.stringify({archive,comparisons,windowsHash,gitHash,identicalFormalInputs:seedFiles.length,exactIntegerRecount:true,
  identicalBuild:true,sourceLineEndingDifferences:{files:diff('sources'),groups:diff('sourceGroups')}},null,2))
