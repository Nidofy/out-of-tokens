// Compare the original stable sort and current placement on deterministic
// mixed-density boards. Only geometry, no game seeds or generated saves.
import {resolve,join} from 'node:path'
import {pathToFileURL} from 'node:url'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
const [snapshot]=process.argv.slice(2)
assert.match(snapshot,/^p2-ba23fc9-[a-z0-9-]+$/)
const root=resolve('../artifacts',snapshot)
const meta=JSON.parse(readFileSync(join(root,'snapshot.json')))
assert.equal(meta.sha??meta.commit,'ba23fc9baa82a284e3eefaff51f3eda7c1072a2a')
const file='apps/web/src/office-scene-spec.ts'
const paths=[resolve(root,'tree',file),resolve(file)]
const sources=paths.map(f=>createHash('sha256').update(readFileSync(f)).digest('hex'))
const [a,b]=await Promise.all(paths.map(f=>import(pathToFileURL(f).href)))
const digest=createHash('sha256')
let total=0
for(let n=0;n<2048;n++){
  const width=[360,560,790,844,1280,1440][n%6],height=[380,720,840,1080,Infinity][n%5]
  const count=[1,4,8,12,16][n%5]
  const base=Array.from({length:count},(_,i)=>({
    id:'row-'+i,x:width/2+Math.sin(n*29+i*11)*(n%3===0?24:width/2),
    y:240+Math.cos(n*33+i*53)*(n%4===0?160:45),width:41+(n*11+i*5)%110,height:12+(n*13+i*7)%35
  }))
  const faces=base.slice(n%7).map((p,j)=>({x:p.x-p.width/5,y:p.y-(j+1),width:33+j,height:19+j}))
  const before=JSON.stringify([base,faces])
  const old=a.separateOfficeLabels(base,width,height,faces)
  const current=b.separateOfficeLabels(base,width,height,faces)
  assert.deepEqual(current,old,'board '+n)
  assert.equal(JSON.stringify([base,faces]),before)
  digest.update(JSON.stringify(old)+'\n')
  total+=count
}
console.log(JSON.stringify({diagnosticOnly:true,sources,cases:2048,labels:total,identical:true,sha256:digest.digest('hex')}))
