// Installed by vf5-build.mjs only in private visual-review bundles.
;(()=>{
  const now=()=>performance.now(), raf=()=>new Promise(requestAnimationFrame)
  const search=new URLSearchParams(location.search)
  const scenario=search.get('office-lab'), expected=scenario==='standard'?4:12
  const media=matchMedia('(prefers-reduced-motion: reduce)')
  const heap=()=>performance.memory?.usedJSHeapSize??null
  const environment=()=>({time:now(),width:innerWidth,height:innerHeight,dpr:devicePixelRatio,
    lang:document.documentElement.lang,theme:document.documentElement.dataset.theme,
    motion:document.documentElement.dataset.motion,systemReduce:media.matches,
    effectiveStill:window.__phase2still,visibility:document.visibilityState,focus:document.hasFocus(),
    isolation:document.querySelector('.office-lab-badge')?.textContent,heap:heap()})
  const data={scenario,installed:now(),origin:performance.timeOrigin,visibility:[],focus:[],errors:[],
    frames:[],heap:[],inputs:[],clicks:[],longTasks:[],preferences:[],status:'waiting',polls:0}
  const modal=()=>document.querySelector('dialog[open],section.studio-drawer')
  const dialog=()=>modal()?.getAttribute('aria-label')??null
  const button=()=>modal()?modal().querySelector('button[aria-label^="关闭面板"]'):document.querySelector('.studio-dock button')
  const title=b=>b?.getAttribute('aria-label')||b?.textContent?.trim()
  const point=()=>{
    const b=button(),r=b?.getBoundingClientRect()
    if(!r)return {title:null,dialog:dialog()}
    const x=r.left+r.width/2,y=r.top+r.height/2
    return {x,y,title:title(b),dialog:dialog(),hit:b.contains(document.elementFromPoint(x,y)),disabled:b.disabled}
  }
  const error=x=>data.errors.push([now(),String(x)])
  addEventListener('error',e=>error(e.message||e.target?.src||'load error'),true)
  addEventListener('unhandledrejection',e=>error(e.reason))
  document.addEventListener('visibilitychange',()=>data.visibility.push([now(),document.visibilityState]))
  for(const k of ['focus','blur'])addEventListener(k,()=>data.focus.push([now(),k]))
  media.addEventListener('change',()=>data.preferences.push(environment()))
  if(PerformanceObserver.supportedEntryTypes.includes('longtask'))
    new PerformanceObserver(list=>{for(const e of list.getEntries())data.longTasks.push([e.startTime,e.duration])}).observe({type:'longtask',buffered:true})
  addEventListener('pointerdown',e=>{
    const start=now(),b=e.target.closest('button')
    const row={start,trusted:e.isTrusted,type:e.pointerType,x:e.clientX,y:e.clientY,button:title(b),before:dialog(),correct:b===button()}
    data.inputs.push(row)
    requestAnimationFrame(()=>requestAnimationFrame(()=>{
      row.end=now()
      row.latency=row.end-start
      row.after=dialog()
    }))
  },true)
  addEventListener('click',e=>data.clicks.push({time:now(),button:title(e.target.closest('button')),trusted:e.isTrusted}),true)
  let running=false
  function tick(timestamp){
    const t=now()
    if(!running)return
    const prev=data.frames.at(-1)?.[0]??data.start
    data.frames.push([t,t-prev,timestamp])
    if(t-data.start>=data.heap.length*10000)data.heap.push([t,heap()])
    requestAnimationFrame(tick)
  }
  const grab=()=>({
    ...data,final:environment(),point:point(),scene:window.__phase2scene?.(true),
    resources:performance.getEntriesByType('resource').map(e=>[new URL(e.name).pathname,e.startTime,e.responseEnd,e.transferSize,e.decodedBodySize]),
    nav:performance.getEntriesByType('navigation')[0]?.toJSON(),
    dialogs:[...document.querySelectorAll('dialog[open]')].map(e=>e.getAttribute('aria-label')),
    canvas:document.querySelectorAll('canvas').length
  })
  const brief=()=>({status:data.status,ready:data.assetsReady,at:now(),elapsed:now()-data.start,
    frames:data.frames.length,count:data.inputs.length,last:data.inputs.at(-1),point:point(),env:environment()})
  window.__phase2={data,brief,stop(){running=false;return grab()},grab}
  performance.setResourceTimingBufferSize(2000)
  let done=false
  const poll=setInterval(async()=>{
    if(done)return
    data.polls++
    const s=window.__phase2scene?.(false)
    if(!s)return
    data.sceneAt??=now()
    if(!s.ready||s.count!==expected||window.__phase2still===undefined)return
    done=true
    clearInterval(poll)
    try{
      data.loadedAt=now()
      const image=new Image()
      image.src=s.background.replace(/^url\(["']?/,'').replace(/["']?\)$/,'')
      await Promise.all([image.decode(),document.fonts.ready])
      data.decodedAt=now()
      window.__phase2render()
      data.renderAt=now()
      await raf()
      await raf()
      data.assetsReady=now()
      data.sceneAtReady=window.__phase2scene(true)
      data.opening=environment()
      running=true
      data.status='ready'
      data.start=now()
      data.heap.push([data.start,heap()])
      requestAnimationFrame(tick)
    }catch(e){data.status='error';error(e)}
  },5)
})()
