// Browser integration evidence, temporary page profile only. No playback volume changes.
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {join,resolve} from 'node:path'
import {serve,openWindow,sha,json} from './vf5-local.mjs'
const [manifest,out]=process.argv.slice(2)
assert.equal(process.argv.length,4)
const {offline}=json(manifest),dir=resolve('apps/web/dist')
const files={...offline.items,...offline.extra}
for(const [f,v] of Object.entries(files))assert.equal(sha(readFileSync(join(dir,f))),v.sha256)
const save=(name,x)=>writeFileSync(join(out,name+'.json'),JSON.stringify(x,null,2)+'\n',{flag:'wx'})
const server=await serve({test:{dir,files}})
let win,cleanup
try{
  win=await openWindow(true)
  const {page}=win
  const errors=[]
  page.on('pageerror',e=>errors.push(String(e)))
  await page.addInitScript(()=>{
    const trace=window.__trace=[]
    const event=(key,detail)=>trace.push([key,performance.now(),detail??null])
    const mode=location.pathname.split('/')[2]
    localStorage.setItem('oot-display-motion',mode==='still'?'1':'0')
    localStorage.setItem('oot-audio-sfx',mode==='muted'?'off':'on')
    const ctor=window.AudioContext
    window.AudioContext=new Proxy(ctor,{construct(t,args,target){
      event('audio-start')
      const ctx=Reflect.construct(t,args,target)
      event('created',ctx.state)
      ctx.addEventListener('statechange',()=>event('state',ctx.state))
      return ctx
    }})
    const play=AudioBufferSourceNode.prototype.start
    AudioBufferSourceNode.prototype.start=function(...args){event('sample',this.context.state);return play.apply(this,args)}
    const tone=OscillatorNode.prototype.start
    OscillatorNode.prototype.start=function(...args){event('tone',this.context.state);return tone.apply(this,args)}
    window.addEventListener('pointerdown',e=>event('pointer',e.isTrusted),true)
    window.addEventListener('keydown',e=>event('key',e.isTrusted),true)
  })
  for(const mode of ['default','muted','still','keyboard']){
    await page.goto(server.url('test',mode)+'?desktop=1')
    const button=page.locator('.studio-dock button').first()
    await button.waitFor({state:'visible'})
    await page.waitForSelector('canvas')
    await page.waitForTimeout(320)
    const before=await page.evaluate(()=>window.__trace.slice())
    if(mode==='keyboard') {await button.focus();await page.keyboard.press('Enter')}
    else await button.click({timeout:3000})
    await page.waitForSelector('.stage-hub[open][data-hub="actors"]',{timeout:3000})
    await page.waitForTimeout(360)
    await page.locator('.stage-hub-close').click({timeout:3000})
    const all=await page.evaluate(()=>window.__trace.slice())
    save(mode,{mode,before,all,errors,key:offline.key})
    assert(!before.some(([e])=>['tone','sample'].includes(e)))
    const n=e=>all.filter(([k])=>k===e).length
    const silent=mode==='muted'||mode==='still'
    assert.equal(before.filter(([k])=>k==='created').length,silent?0:1)
    assert(n('created')<=1)
    assert.equal(n('sample'),silent?0:1,mode)
    assert(all.filter(([e])=>['key','pointer'].includes(e)).every(([,t,ok])=>t>0&&ok))
    assert.deepEqual(errors,[])
    console.log(mode,n('created'),n('sample'))
  }
}finally{
  try{if(win)cleanup=await win.close()}finally{await server.close();save('cleanup',{...cleanup,closedPort:server.port})}
}
