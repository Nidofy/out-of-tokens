// Pure guards, synthetic journals and the 1–100 calibration, no formal runner.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gzipSync} from 'node:zlib'
import {prefix,trained,sha} from './m07-guard.mjs'
import {explicitSeeds} from './m07-inventory.mjs'
const run='harness/m07/phase2-a0a123a-24ab4751444a4b988342392a61fe6bfe/'
const web='harness/m07/vf5-ed296d3d8df470052d52/'
const read=p=>JSON.parse(readFileSync(p,'utf8'))
const cal=read(run+'w3-check/summary.json'),training=read(run+'w3-integrated/training.json')
const vf=['first','long-current','long-c68541d'].map(x=>read(web+x+'/verdict.json'))
const log=readFileSync(run+'calibrate-1/driver/journal.jsonl','utf8')
const range={first:1,last:100}
const decoded=prefix(log,range)
assert.equal(sha(log),cal.journalSha256)
assert.equal(decoded.claimed,100)
assert.equal(decoded.done.length,100)
assert.equal(decoded.next,null)
trained(cal,training,vf)
let negative=0
const refuses=fn=>{assert.throws(fn);negative++}
for(const edit of [
 (c)=>{c.calibration--},(c)=>{c.training=false},(c)=>{c.identity.strategy++},(c)=>{c.range.last=99},
 (c,t)=>{c.checks.tip=t.checks.tip=false},(c,t)=>{delete c.checks.tip;delete t.checks.tip},
 (c,t)=>{c.mainGates.randomRisk=t.mainGates.randomRisk=false},(c,t)=>{t.summary.pop()},
 (c,t,v)=>{v[0].samples.pop()},(c,t,v)=>{v[1].pass=false},(c,t,v)=>{v[2].windows.pop()},
 (c,t,v)=>{v[1].inspection.duration=599999}
]){
  const data=structuredClone([cal,training,vf])
  edit(...data)
  refuses(()=>trained(...data))
}
const [a,b,c,d]=log.split('\n')
const block=(...s)=>s.join('\n')+'\n'
const interrupted=prefix(block(a,b,c),range)
assert.equal(interrupted.next,3)
assert.deepEqual(interrupted.lost,[2])
const failed=prefix(block(a,b,c,JSON.stringify({...JSON.parse(c),event:'failed'})),range)
assert.deepEqual(failed.lost,[2])
assert.equal(failed.next,3)
for(const bytes of [block(a,b,a,b),block(a,a),block(b),block(a,b,b),block(c,d),block(a,d),
  block(a,b,c,d).trimEnd(),block(a,b,c,d.slice(0,12)),block(a.replace('"attempt":1','"attempt":2'))])
  refuses(()=>prefix(bytes,range))
assert.deepEqual(explicitSeeds('a.csv',Buffer.from('name,seed\nx,17\ny,23\n')),[17,23])
assert.deepEqual(explicitSeeds('b.json.gz',gzipSync('{"seedStart":20,"seedEnd":23,"seeds":[20,21,22,23]}')),[20,23,20,21,22,23])
assert.deepEqual(explicitSeeds('c.jsonl',Buffer.from('{"seed":3}\n{"seed":5}\n')),[3,5])
assert.deepEqual(explicitSeeds('d.log',Buffer.from('seed=91, {"cash":9999}')),[91])
assert.deepEqual(explicitSeeds('e.txt',Buffer.from('{"seed":63}','utf16le')),[63])
console.log(JSON.stringify({training:true,negative,complete:decoded.done.length,interrupted,failed,formatChecks:5},null,2))
