// Full accounting of fixed-camera diagnostics, including self-comparison failure.
import {readFileSync} from 'node:fs'
import {join} from 'node:path'
import assert from 'node:assert/strict'
const root=process.argv[2]
const read=p=>JSON.parse(readFileSync(join(root,p+'.json')))
const cases=[],base=read('w3-frame-cost-2/summary'),after=read('w3-frame-cost-5/summary')
for(const name of ['standard','twelve'])for(const stage of ['start','zoom','pan','portrait']){
  const key=name+'-'+stage
  const get=(test,n)=>read('w3-canvas-'+test+'/web'+n+'-'+key)
  const refs=[get(3,0),get(3,1),get(4,0)],candidate=get(4,1)
  const {sha:hash,draws,clip,...geometry}=candidate.row
  assert.deepEqual(candidate.source.sources,after.sources)
  const controls=refs.map(x=>{
    assert.deepEqual(x.source.sources,base.sources)
    const {sha,draws:original,clip,...reference}=x.row
    assert.deepEqual(reference,geometry)
    assert(draws<original)
    return sha
  })
  cases.push({key,controls,hash,drawsBefore:refs[2].row.draws,draws,directMatch:controls[2]===hash,
    matchesOldBuffer:controls.includes(hash)})
}
console.log(JSON.stringify({diagnosticOnly:true,base:base.source,cases,
  direct:cases.filter(x=>x.directMatch).length,oldSet:cases.filter(x=>x.matchesOldBuffer).length,
  mixedDeltas:read('w3-canvas-3/parity').deltas,finalDeltas:read('w3-canvas-4/parity').deltas},null,2))
assert(cases.every(x=>x.matchesOldBuffer))
