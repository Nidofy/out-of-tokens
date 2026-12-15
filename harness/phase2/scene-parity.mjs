// Non-timed A/B comparison only. Read full RGBA before the next presentation.
// Never cache a screenshot or compare the volatile DOM clock with game geometry.
import {readFileSync,readdirSync,writeFileSync} from 'node:fs'
import {randomUUID,createHash} from 'node:crypto'
import {gunzipSync} from 'node:zlib'
import {join,resolve,relative} from 'node:path'
import assert from 'node:assert/strict'
import {openWindow,serve,scenarios} from './vf5-local.mjs'
const [out,...runs]=process.argv.slice(2)
assert(runs.length>=2)
const read=p=>JSON.parse(readFileSync(p))
const write=(p,o)=>writeFileSync(join(out,p+'.json'),JSON.stringify(o)+'\n',{flag:'wx'})
const source={},material={}
for(const [i,r] of runs.entries()){
  const {dir}=read(join(r,'cleanup.json'))
  assert.equal(resolve(dir,'..'),resolve('../artifacts'))
  assert.match(relative(resolve('../artifacts'),dir),/^phase2-frame-[0-9a-f-]+$/)
  const {sources,experiment}=read(join(r,'summary.json'))
  const files=Object.fromEntries(readdirSync(dir,{recursive:true,withFileTypes:true}).filter(f=>f.isFile()).map(f=>{
    const p=join(f.parentPath,f.name),b=readFileSync(p)
    return [relative(dir,p).replaceAll('\\','/'),[b.length,createHash('sha256').update(b).digest('hex')]]
  }))
  const key='web'+i
  source[key]={sources,experiment,r,files:createHash('sha256').update(JSON.stringify(files)).digest('hex')}
  material[key]={dir,files}
}
const server=await serve(material)
let win,cleanup
try{
  win=await openWindow(false)
  const {page}=win,errors=[]
  page.on('pageerror',e=>errors.push(String(e)))
  await page.addInitScript(()=>{
    const noop=()=>{}
    window.__frame={mark:noop,begin:noop,split:noop,end:noop,draw:noop}
    window.__draws=0
    for(const c of [WebGLRenderingContext,WebGL2RenderingContext]){
      for(const key of ['drawElements','drawArrays']){
        const method=c.prototype[key]
        c.prototype[key]=function(...args){window.__draws++;return method.apply(this,args)}
      }
    }
  })
  const compare={},reference=new Map(),deltas=[]
  for(const scene of scenarios)for(const key in material){
    await page.setViewportSize({width:1280,height:720})
    const url=server.url(key,randomUUID())+'?office-lab='+scene+'&locale=zh&theme=light&animation-time=1.75'
    await page.goto(url,{waitUntil:'domcontentloaded'})
    await page.waitForFunction(()=>window.__frame.state?.().ready)
    await page.evaluate(()=>document.fonts.ready)
    const sample=async stage=>{
      await page.waitForTimeout(400)
      const row=await page.evaluate(async()=>{
        const raf=()=>new Promise(requestAnimationFrame)
        await raf()
        const before=window.__draws
        await raf()
        const draws=window.__draws-before
        const canvas=document.querySelector('.workshop canvas')
        const gl=canvas.getContext('webgl2')||canvas.getContext('webgl')
        const {width,height}=canvas,data=new Uint8Array(width*height*4)
        gl.readPixels(0,0,width,height,gl.RGBA,gl.UNSIGNED_BYTE,data)
        window.__rgba=data
        const state=window.__frame.state()
        const nonempty=data.reduce((n,v,i)=>n+Number(i%4===3&&v>0),0)
        const sha=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',data))).map(v=>v.toString(16).padStart(2,'0')).join('')
        const bubble=document.querySelector('.ui2-stage-chatter')
        return {draws,width,height,sha,nonempty,labels:state.labels,camera:state.camera,clip:state.clip,
          bg:[canvas.parentElement.style.backgroundSize,canvas.parentElement.style.backgroundPosition,state.background],
          still:state.still,ready:state.ready,bubble:bubble?[bubble.style.left,bubble.style.top,bubble.innerText]:null,
          visible:document.visibilityState==='visible'&&document.hasFocus()}
      })
      write(key+'-'+scene+'-'+stage,{url,source:source[key],env:win.env,row,errors})
      assert.deepEqual(errors,[])
      assert(row.visible&&row.still&&row.ready&&row.nonempty>5000&&row.draws>0)
      const {draws,clip,...content}=row
      const k=scene+'-'+stage
      compare[k]??={reference:content,draws:[]}
      compare[k].draws.push(draws)
      const {sha,nonempty,...geometry}=content
      const {sha:expected,nonempty:count,...prior}=compare[k].reference
      assert.deepEqual(geometry,prior,k+' '+key)
      if(!reference.has(k)||sha!==expected){
        const compressed=await page.evaluate(async()=>{
          const stream=new Blob([window.__rgba]).stream().pipeThrough(new CompressionStream('gzip'))
          const data=new Uint8Array(await new Response(stream).arrayBuffer())
          let s=''
          for(let j=0;j<data.length;j+=8192)s+=String.fromCharCode(...data.subarray(j,j+8192))
          return btoa(s)
        })
        const rgba=gunzipSync(Buffer.from(compressed,'base64'))
        assert.equal(createHash('sha256').update(rgba).digest('hex'),sha)
        if(!reference.has(k))reference.set(k,rgba)
        else{
          const base=reference.get(k)
          let channels=0,max=0,minX=Infinity,minY=Infinity,maxX=0,maxY=0
          for(let i=0;i<base.length;i++)if(rgba[i]!==base[i]){
            const x=(i>>2)%row.width,y=Math.floor((i>>2)/row.width)
            channels++;max=Math.max(max,Math.abs(base[i]-rgba[i]))
            minX=Math.min(minX,x);maxX=Math.max(maxX,x);minY=Math.min(minY,y);maxY=Math.max(maxY,y)
          }
          deltas.push({key,k,channels,max,minX,minY,maxX,maxY,count,nonempty})
        }
      }
      return row
    }
    const initial=await sample('start')
    const aim=await page.evaluate(()=>{
      for(let y=300;y<=500;y+=50)for(let x=490;x<=800;x+=50)
        if(document.elementFromPoint(x,y)?.matches('.workshop canvas'))return {x,y}
    })
    assert(aim)
    await page.mouse.move(aim.x,aim.y)
    await page.mouse.wheel(0,-120)
    const zoomed=await sample('zoom')
    assert(zoomed.camera[2]>initial.camera[2])
    await page.mouse.down()
    await page.mouse.move(aim.x-80,aim.y-40,{steps:6})
    await page.mouse.up()
    const moved=await sample('pan')
    assert.notDeepEqual(moved.camera,zoomed.camera)
    await page.setViewportSize({width:790,height:980})
    const portrait=await sample('portrait')
    assert(portrait.width<portrait.height)
  }
  console.log(JSON.stringify({diagnosticOnly:true,source,deltas,scenes:Object.fromEntries(Object.entries(compare).map(([k,{reference:r,draws}])=>[k,{sha:r.sha,nonempty:r.nonempty,draws,bubble:r.bubble}]))},null,2))
  assert.equal(deltas.length,0,'non-identical buffers above')
}finally{
  try{if(win)cleanup=await win.close()}finally{await server.close();write('cleanup',{...cleanup,port:server.port})}
}
