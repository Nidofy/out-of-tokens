// Fixed statistics shared by offline recomputation and the foreground runner.
import assert from 'node:assert/strict'
export const order=['current','1745653','c68541d']
export const labs=['standard','twelve']
export const sequence=Array.from({length:6},(_,i)=>{
  const forward=labs.flatMap(scenario=>order.map(version=>({round:i+1,version,scenario})))
  return i%2?forward.reverse():forward
}).flat()
const sort=a=>a.slice().sort((x,y)=>x-y)
export const pct=(a,p=.95)=>sort(a)[Math.ceil(a.length*p)-1]
const median=a=>{assert.equal(a.length,6);const v=sort(a);return (v[2]+v[3])/2}
const frame=x=>x.raw.frames.slice(0,180).map(r=>r[1])
const input=x=>x.raw.inputs.map(r=>r.latency)
const poses=['stand_3q','walk_3q','work_front','rest_3q','back_3q']
const sameSet=(a,b)=>a.length===b.length&&b.every(x=>a.includes(x))
export function inspect(x) {
  const {raw:r,env,version,scenario,long}=x
  const faults=[],fail=(ok,n)=>{if(!ok)faults.push(n)}
  fail(!env.headless,'headless')
  fail(!x.failure,'incomplete')
  if(!r?.opening||!r?.final||!r?.sceneAtReady)return {faults:[...faults,'missing'],valid:false}
  fail(!x.errors.length&&!r.errors.length&&!x.non200.length&&!x.failed.length&&!x.external.length,'runtime or request')
  fail(!r.visibility.length&&!r.preferences.length&&!r.focus.some(([,k])=>k==='blur'),'visibility, focus or preference changed')
  for(const e of [r.opening,r.final]){
    fail(e.visibility==='visible'&&e.focus,'not foreground')
    fail(e.systemReduce===env.original.reduce&&e.motion==='full'&&e.effectiveStill===(version!=='current'&&e.systemReduce),'motion')
    fail(e.width===1280&&e.height===720&&Math.abs(e.dpr-1)<.02,'viewport')
    fail(e.lang.startsWith('zh')&&e.theme==='light'&&e.isolation==='LAB · '+scenario+' · isolated memory saves','locale or fixture')
  }
  for(const s of [r.sceneAtReady,r.scene]){
    fail(s?.ready&&s.webgl&&!s.isFixed&&!s.english&&s.scene==='workshop'&&s.slot===0,'scene')
    fail(s?.count===(scenario==='standard'?4:12)&&s.actors.every(a=>a.visible&&a.mounted&&
      (version==='current'?a.rig==='maple-chibi'&&sameSet(a.poseKeys,poses):a.rig==='paper')),'actors')
    fail(s?.objects.length===5&&s.objects.every(o=>o[1])&&s.objects.filter(o=>o[0]==='standard').length===(scenario==='standard'?1:0)
      &&sameSet(s.requested,s.loaded),'furniture')
  }
  fail(r.status==='ready'&&r.renderAt<=r.assetsReady&&r.assetsReady>0&&r.assetsReady<1500,'assetsReady')
  const intervals=r.frames.map(row=>row[1]),actual=r.frames.at(-1)?.[0]-r.start
  fail(intervals.length>=180&&intervals.every(d=>Number.isFinite(d)&&d>0&&d<250),'frames')
  const need=long?120:12
  fail(r.inputs.length===need&&r.clicks.length===need&&!r.point.dialog&&r.inputs.every((p,i)=>
    p.trusted&&p.type==='mouse'&&p.correct&&p.latency>0&&r.clicks[i]?.trusted&&p.button===r.clicks[i].button&&
    (i%2===0?(!p.before&&/伙伴/.test(p.after)):(/伙伴/.test(p.before)&&!p.after))),'inputs')
  if(long)fail(actual>=600000,'duration')
  return {faults:[...new Set(faults)],valid:!faults.length,version,scenario,ready:r.assetsReady,systemReduce:r.opening.systemReduce,
    effectiveStill:r.opening.effectiveStill,observedFrames:intervals.length,frames:long?intervals.length:frame(x).length,
    max:Math.max(...intervals),frame95:pct(long?intervals:frame(x)),over50:intervals.filter(n=>n>50).length,
    inputs:r.inputs.length,input95:pct(input(x)),duration:actual}
}
export function compare(rows){
  assert.equal(rows.length,36)
  assert.equal(new Set(rows.map(r=>r.url)).size,36)
  rows.forEach((r,i)=>{
    assert(!r.long&&r.version===sequence[i].version&&r.scenario===sequence[i].scenario)
    assert.equal(r.env.original.reduce,rows[0].env.original.reduce)
    assert.equal(r.env.browser,rows[0].env.browser)
  })
  const samples=rows.map(inspect),complete=samples.every(s=>s.valid)
  const groups={},delta={},exceeded=[]
  if(complete)for(const scenario of labs){
    const g=groups[scenario]={},d=delta[scenario]={}
    for(const version of order) {
      const items=rows.filter(r=>r.scenario===scenario&&r.version===version)
      const frames=items.flatMap(frame),inputs=items.flatMap(input)
      assert.equal(frames.length,1080)
      assert.equal(inputs.length,72)
      g[version]={ready:median(items.map(r=>r.raw.assetsReady)),frame95:pct(frames),input95:pct(inputs)}
    }
    for(const name of order.slice(1)){
      d[name]={}
      for(const k of ['ready','frame95','input95']){
        d[name][k]=g.current[k]/g[name][k]-1
        if(g.current[k]>g[name][k]*1.10)exceeded.push([scenario,name,k,d[name][k]])
      }
    }
  }
  return {complete,pass:complete&&!exceeded.length,samples,groups,delta,exceeded}
}
export function summarizeLong(x){
  const inspection=inspect(x),r=x.raw,ms=r.start
  if(!inspection.valid)return {inspection,pass:false}
  const windows=Array.from({length:60},(_,i)=>{
    const low=ms+i*10000,high=low+10000
    const values=r.frames.filter(([t])=>t>=low&&t<high).map(row=>row[1])
    const inputs=r.inputs.filter(p=>p.start>=low&&p.start<high).map(p=>p.latency)
    return {i,frames:values.length,frame95:pct(values),max:Math.max(...values),over50:values.filter(n=>n>50).length,
      inputs:inputs.length,input95:pct(inputs),heap:r.heap[i]?.[1]}
  })
  const all=r.frames.filter(([t])=>t-ms<600000)
  const first=all.filter(([t])=>t-ms<100000).map(row=>row[1])
  const last=all.filter(([t])=>t-ms>=500000).map(row=>row[1])
  const first95=pct(first),last95=pct(last)
  const heap=r.heap.map(p=>p[1])
  const heapIncreasing=heap.every((v,i)=>i===0||heap[i-1]<=v)&&heap.at(-1)>heap[0]
  const complete=windows.every(w=>w.frames&&w.inputs===2&&w.heap>0)
  return {inspection,windows,complete,first95,last95,change:last95/first95-1,
    firstTenP95:windows.slice(0,10).map(w=>w.frame95),lastTenP95:windows.slice(-10).map(w=>w.frame95),
    heap:{start:heap[0],end:heap.at(-1),min:Math.min(...heap),max:Math.max(...heap),heapIncreasing},
    pass:complete&&!heapIncreasing&&last95<=first95*1.10}
}
