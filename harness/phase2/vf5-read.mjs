// Read-only arithmetic and file-consistency check; no browser or server.
import {readFileSync,existsSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {join} from 'node:path'
import assert from 'node:assert/strict'
import {compare,inspect,sequence,summarizeLong,order,labs,pct} from './vf5-metrics.mjs'
const root=process.argv[2]
assert.equal(process.argv.length,3)
const read=f=>JSON.parse(readFileSync(join(root,f+'.json'),'utf8'))
const has=f=>existsSync(join(root,f))
const sha=f=>createHash('sha256').update(readFileSync(f)).digest('hex')
const {frozen}=read('protocol')
assert.deepEqual(frozen.sequence,sequence)
for(const f of frozen.checks) {
  assert.equal(sha(f.source),f.hash)
  const raw=JSON.parse(readFileSync(f.source,'utf8'))
  assert(inspect(raw).valid)
  assert.equal(raw.raw.inputs.length,12)
  // In-memory negative tests. These edits are never written or counted as samples.
  for(const edit of [
    x=>{x.env.headless=true},x=>{x.raw.frames.length=179},x=>{x.raw.inputs.pop()},
    x=>{x.raw.frames[179][1]=250},x=>{x.raw.assetsReady=1500},x=>{x.raw.visibility.push([10,'hidden'])},
    x=>{x.raw.inputs[1].trusted=false},x=>{x.raw.sceneAtReady.actors.pop();x.raw.sceneAtReady.count--}
  ]){
    const z=structuredClone(raw)
    edit(z)
    assert(!inspect(z).valid)
  }
}
assert.equal(pct(Array.from({length:72},(_,i)=>i+1)),69)
assert.equal(pct(Array.from({length:1080},(_,i)=>i+1)),1026)
console.log('preflight and boundary checks passed',frozen.checks.length,'scenes, 8 negatives per scene')
const protocol=sha(join(root,'protocol.json'))
const ids=new Set()
let previous
for(const stage of ['first','confirm','long-current','long-c68541d']){
  if(!has(stage+'/start.json'))continue
  const start=read(stage+'/start')
  assert.equal(start.protocol,protocol)
  assert(inspect(read(start.preflight)).valid)
  const cleanup=read(start.id+'-cleanup')
  assert(cleanup.pageClosed&&cleanup.browserClosed&&cleanup.closedPort===start.port)
  if(stage.startsWith('long-')){
    assert(previous?.pass)
    const x=read(stage+'/1')
    assert.equal(x.version,stage.slice(5))
    assert(x.long&&x.scenario==='twelve')
    const result=summarizeLong(x)
    assert.deepEqual(result,read(stage+'/verdict'))
    console.log(stage,JSON.stringify({...result,windows:undefined}))
    continue
  }
  if(stage==='confirm')assert(previous?.complete&&previous.exceeded.length)
  const rows=sequence.map((_,i)=>read(stage+'/'+(i+1)))
  for(const r of rows){
    assert(!ids.has(r.id))
    ids.add(r.id)
    assert(r.requests.every(([p,status])=>p.startsWith('/'+r.version+'/'+r.id+'/')&&status===200))
    assert(r.raw.inputs.every(i=>Math.abs(i.end-i.start-i.latency)<.00001))
  }
  previous=compare(rows)
  assert.deepEqual(previous,read(stage+'/verdict'))
  if(previous.complete)for(const scenario of labs)for(const version of order){
    const raw=rows.filter(r=>r.scenario===scenario&&r.version===version).map(r=>r.raw)
    const sorted=a=>a.sort((x,y)=>x-y)
    const ready=sorted(raw.map(r=>r.assetsReady))
    const interval=sorted(raw.flatMap(r=>r.frames.slice(0,180).map(([t],i)=>t-(i?r.frames[i-1][0]:r.start))))
    const latency=sorted(raw.flatMap(r=>r.inputs.map(p=>p.end-p.start)))
    assert.deepEqual(previous.groups[scenario][version],{ready:(ready[2]+ready[3])/2,frame95:interval[1025],input95:latency[68]})
  }
  console.log(stage,JSON.stringify({...previous,samples:undefined}))
}
