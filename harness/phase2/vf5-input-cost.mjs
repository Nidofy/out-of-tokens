// DIAGNOSTIC ONLY. Isolate audio activation (real Shift key) and gallery prefetch
// (real hover) before the first click. No 180/12 sequences and no comparator runs.
import {prepare,serve,openWindow,scenarios} from './vf5-local.mjs'
import {writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {randomUUID} from 'node:crypto'
import assert from 'node:assert/strict'
const [build,out]=process.argv.slice(2)
assert.equal(process.argv.length,4)
const {material}=prepare(build)
const server=await serve(material)
const save=(name,x)=>writeFileSync(join(out,name+'.json'),JSON.stringify(x)+'\n',{flag:'wx'})
const rows=[]
const groups=['cold','key','hover','both']
let win,cleanup
try{
  win=await openWindow(false)
  const {page}=win
  await page.addInitScript(()=>{
    const stamp=()=>performance.now(),events=window.__cost=[]
    const put=(label,extra)=>events.push({label,at:stamp(),extra})
    for(const k of ['pointerdown','keydown','click','pointerover']){
      addEventListener(k,()=>put(k+'-capture'),true)
      document.addEventListener(k,()=>put(k+'-bubble'))
    }
    window.AudioContext=new Proxy(window.AudioContext,{construct(t,args,target){
      put('audio-start',args)
      const ctx=Reflect.construct(t,args,target)
      put('audio-end',{rate:ctx.sampleRate,state:ctx.state})
      ctx.addEventListener('statechange',()=>put('audio-state',ctx.state))
      return ctx
    }})
    const play=AudioBufferSourceNode.prototype.start
    AudioBufferSourceNode.prototype.start=function(...args){put('sound');return play.apply(this,args)}
    const setup=()=>{
      new MutationObserver(list=>{
        if(list.some(r=>r.attributeName==='open'))put('modal',!!document.querySelector('dialog[open]'))
        if(list.some(r=>r.attributeName==='src'&&r.target.classList.contains('poster-art')))put('portrait')
      }).observe(document.body,{subtree:true,attributes:true,attributeFilter:['open','src']})
    }
    addEventListener('DOMContentLoaded',setup)
  })
  for(let round=0;round<3;round++)for(const scene of scenarios){
    for(const mode of round%2?[...groups].reverse():groups){
      await page.mouse.move(12,122)
      const url=server.url('current',randomUUID())+'?office-lab='+scene+'&locale=zh&theme=light'
      await page.goto(url,{waitUntil:'domcontentloaded'})
      await page.waitForFunction(()=>window.__phase2?.data.status==='ready')
      const at=async ms=>page.evaluate(ms=>new Promise(r=>setTimeout(r,Math.max(0,window.__phase2.data.start+ms-performance.now()))),ms)
      const brief=()=>page.evaluate(()=>window.__phase2.brief())
      const first=(await brief()).point
      assert(first.hit&&/伙伴/.test(first.title))
      if(mode==='key'||mode==='both')await page.keyboard.press('Shift')
      if(mode==='hover'||mode==='both')await page.mouse.move(first.x,first.y)
      await at(280)
      await page.mouse.click(first.x,first.y)
      await at(520)
      const second=(await brief()).point
      assert(second.hit&&/关闭/.test(second.title))
      await page.mouse.click(second.x,second.y)
      await at(670)
      const raw=await page.evaluate(()=>({events:window.__cost,data:window.__phase2.stop()}))
      const {events,data}=raw
      const time=name=>events.find(e=>e.label===name)?.at
      const i=data.inputs[0],audio=time('audio-end')-time('audio-start')
      const row={round,mode,scene,ms:i.latency,audio,initOffset:time('audio-start')-i.start,
        flip:time('sound')-i.start,opened:time('modal')-i.start,portraits:time('portrait')-i.start,
        close:data.inputs[1].latency,allLoaded:await page.evaluate(()=>[...document.querySelectorAll('.poster-art')].filter(x=>x.complete&&x.naturalWidth>0).length)}
      save('trace-'+rows.length,{diagnostic:true,env:win.env,url,row,raw})
      rows.push(row)
      assert(data.opening.focus&&!data.visibility.length&&!data.focus.some(e=>e[1]==='blur'))
      assert(data.inputs.every(e=>e.trusted&&e.correct)&&data.clicks.length===2&&/伙伴/.test(i.after)&&!data.inputs[1].after)
    }
  }
  const grouped={}
  for(const scene of scenarios)for(const mode of groups){
    const a=rows.filter(r=>r.scene===scene&&r.mode===mode)
    const median=k=>a.map(r=>r[k]).sort((x,y)=>x-y)[1]
    grouped[scene+'-'+mode]=Object.fromEntries(['ms','audio','initOffset','flip','opened','portraits','close','allLoaded'].map(k=>[k,median(k)]))
  }
  console.log(JSON.stringify({diagnosticOnly:true,grouped,rows},null,2))
}finally{
  try{if(win)cleanup=await win.close()}finally{await server.close();save('cleanup',{...cleanup,closedPort:server.port})}
}
