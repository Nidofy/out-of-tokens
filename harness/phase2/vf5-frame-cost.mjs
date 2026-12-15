// Standalone diagnostic, never a VF5 run. Build only the referenced Web tree,
// measure CPU phases and redundant geometry with four real toggles per scene.
import {readFileSync,readdirSync,mkdirSync,writeFileSync} from 'node:fs'
import {join,resolve,relative} from 'node:path'
import {createHash,randomUUID} from 'node:crypto'
import {createRequire} from 'node:module'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import {openWindow,serve,scenarios} from './vf5-local.mjs'
const [source,output,experiment]=process.argv.slice(2)
assert.equal(process.argv.length,experiment==='canvas'?5:4)
if(experiment)assert.equal(experiment,'canvas')
assert.match(source,/^(p2-[a-f0-9]{7}-[a-z0-9-]+|working)$/)
const evidence=resolve(output)
const cwd=process.cwd()
const web=resolve(source==='working'?cwd:resolve('../artifacts',source,'tree'),'apps/web')
const dir=resolve('../artifacts','phase2-frame-'+randomUUID())
mkdirSync(dir)
const require=createRequire(join(web,'package.json'))
const {build}=await import(pathToFileURL(require.resolve('vite')))
const hash=b=>createHash('sha256').update(b).digest('hex')
const sources={}
const save=(name,x)=>writeFileSync(join(evidence,name+'.json'),JSON.stringify(x)+'\n',{flag:'wx'})
const plugin={name:'p2-frame-cost',enforce:'pre',transform(code,id){
  const name=id.replaceAll('\\','/').split('/').pop()
  if(!['office-scene.ts','alpha-app.tsx','furniture-rig.ts'].includes(name))return
  sources[name]=hash(code)
  function inject(at,before,after=''){
    assert.equal(code.split(at).length,2,at)
    code=code.replace(at,()=>before+at+after)
  }
  if(name==='alpha-app.tsx')inject('export function AlphaApp(){','','window.__frame.mark("app");')
  if(name==='office-scene.ts'){
    if(experiment==='canvas'){
      const original='app.stage.addChild(world,labels,mask);world.mask=mask;labels.mask=mask;'
      assert(code.includes(original))
      code=code.replace(original,'app.stage.addChild(world,labels);')
    }
    inject('function sync(){','','window.__frame.mark("sync");')
    inject('function tick(ms:number){if(!latest)return;','','const measure=window.__frame;measure.begin(ms);')
    inject('const chapterNow=latest.campaign','measure.split("camera");')
    inject('const furnTint=furnitureTintFor','measure.split("actors");')
    inject('const faces=[...walkers.values()]','measure.split("objects");')
    inject('const presence=outside.join','measure.split("labels");')
    inject('onAnchors(anchors);','measure.mark("anchors");')
    code=code.replace(/}\s*const localPt=/,'measure.split("anchor");measure.end();}\n const localPt=')
    assert(code.includes('measure.end();'))
    inject('app.ticker.add(t=>{',[
      'const r=app.renderer.render.bind(app.renderer);',
      'app.renderer.render=(...args)=>{const t=performance.now();try{return r(...args)}finally{window.__frame.draw(t,paused)}};',
      'const clear=Graphics.prototype.clear;',
      'Graphics.prototype.clear=function(...args){window.__frame.mark(typeof mask!=="undefined"&&this===mask?"mask":"graphics");return clear.apply(this,args)};',
      'window.__frame.state=()=>({n:walkers.size,labels:[...walkers.values()].map(w=>[w.id,w.badge.visible,w.badge.x,w.badge.y,w.badge.width,w.badge.height]),',
      'motion:document.documentElement.dataset.motion,still:isSceneStill(),paused,active:!!app.canvas.isConnected,background:host.style.backgroundImage,',
      'camera:[world.x,world.y,world.scale.x],clip:typeof mask==="undefined"?null:mask.getLocalBounds().rectangle,',
      'ready:!!walkers.size&&[...walkers.values()].every(w=>w.rig?.root?.parent===w.root)&&requested.size>0&&[...requested].every(k=>textures.has(k))});'
    ].join(''))
  }
  return {code,map:null}
}}
try{
  process.chdir(web)
  await build({logLevel:'error',mode:'visual-review',plugins:[plugin],build:{minify:true,outDir:dir,emptyOutDir:false}})
}finally{process.chdir(cwd)}
assert.equal(Object.keys(sources).length,3)
const files=Object.fromEntries(readdirSync(dir,{recursive:true,withFileTypes:true}).filter(f=>f.isFile()).map(f=>{
  const p=join(f.parentPath,f.name),b=readFileSync(p)
  return [relative(dir,p).replaceAll('\\','/'),[b.length,hash(b)]]
}))
const server=await serve({current:{dir,files}})
let win,cleanup
try{
  win=await openWindow(false)
  const {page}=win,errors=[]
  page.on('pageerror',e=>errors.push(String(e)))
  await page.addInitScript(()=>{
    const now=()=>performance.now(),events=[],ticks=[],draws=[]
    let row,t
    const mark=key=>events.push([key,now()])
    window.addEventListener('blur',()=>mark('blur'))
    for(const type of ['pointerdown','click'])window.addEventListener(type,e=>{
      events.push([type,now(),e.isTrusted,e.target?.closest?.('button')?.getAttribute('aria-label')])
      if(type==='pointerdown')requestAnimationFrame(()=>{mark('raf1');requestAnimationFrame(()=>mark('raf2'))})
    },true)
    document.addEventListener('visibilitychange',()=>mark('visibility'))
    new MutationObserver(list=>{
      if(list.some(m=>m.attributeName==='open'))mark(document.querySelector('dialog[open]')?'open':'close')
    }).observe(document,{subtree:true,attributes:true,attributeFilter:['open']})
    window.__frame={events,ticks,draws,mark,begin(ms){t=now();row={start:t,ms}},
      split(key){const n=now();row[key]=n-t;t=n},end(){row.total=t-row.start;ticks.push(row)},
      draw(start,paused){draws.push({start,paused,total:now()-start})}}
  })
  const summary={}
  for(const scene of scenarios){
    const url=server.url('current',randomUUID())+'?office-lab='+scene+'&locale=zh&theme=light'
    await page.goto(url,{waitUntil:'domcontentloaded'})
    await page.waitForFunction(()=>window.__frame.state?.().ready,null,{timeout:10000})
    const state=await page.evaluate(()=>{window.__frame.mark('start');return window.__frame.state()})
    assert.equal(state.n,scene==='twelve'?12:4)
    assert(!state.still&&state.active&&state.motion==='full')
    await page.waitForTimeout(640)
    for(let k=0;k<4;k++){
      const b=page.locator(k%2?'dialog[open] button[aria-label^="关闭面板"]':'.studio-dock button').first()
      const bb=await b.boundingBox({timeout:2500})
      assert(bb)
      await page.mouse.click(bb.x+bb.width/2,bb.y+bb.height/2)
      await page.waitForTimeout(k%2?510:245)
    }
    const data=await page.evaluate(()=>{const {ticks,draws,events,state}=window.__frame
      return {focus:document.hasFocus(),ticks,draws,events,end:state()}})
    save(scene,{diagnosticOnly:true,source,sources,experiment,env:win.env,url,state,data,errors})
    assert.deepEqual(errors,[])
    const start=data.events.find(e=>e[0]==='start')[1]
    const events=k=>data.events.filter(e=>e[0]===k&&e[1]>=start)
    assert(data.focus&&!events('blur').length&&!events('visibility').length)
    assert.equal(events('pointerdown').length,4)
    assert(events('pointerdown').every(e=>e[2]))
    const ticks=data.ticks.filter(e=>e.start>=start)
    const distribution=a=>{
      const b=a.sort((x,y)=>x-y),r=n=>+n.toFixed(3)
      return {n:b.length,mean:r(b.reduce((s,x)=>s+x,0)/b.length),p95:r(b[Math.ceil(b.length*.95)-1]),max:r(b.at(-1))}
    }
    summary[scene]={calls:Object.fromEntries(['mask','graphics','sync','anchors','app'].map(k=>[k,events(k).length])),
      cost:Object.fromEntries(['total','camera','actors','objects','labels','anchor'].map(k=>[k,distribution(ticks.map(e=>e[k]))])),
      render:[false,true].map(paused=>distribution(data.draws.filter(e=>e.start>=start&&e.paused===paused).map(e=>e.total))),
      input:events('pointerdown').map((e,i)=>{
        const t=e[1],end=events('raf2')[i][1],inFrame=a=>a.filter(x=>x.start>=t&&x.start<end).reduce((s,x)=>s+x.total,0)
        return {toggle:i,dom:events(i%2?'close':'open')[i>>1]?.[1]-t,tick:inFrame(ticks),render:inFrame(data.draws),twoRAF:end-t}
      })}
  }
  console.log(JSON.stringify({diagnosticOnly:true,source,sources,experiment,summary},null,2))
}finally{
  try{if(win)cleanup=await win.close()}finally{await server.close();save('cleanup',{...cleanup,port:server.port,dir})}
}
