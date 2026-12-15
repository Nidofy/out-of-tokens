// Disposable Chrome origin against the real production dist. Does not access a user profile.
import {readFileSync,writeFileSync} from 'node:fs'
import {join,resolve} from 'node:path'
import assert from 'node:assert/strict'
import {serve,openWindow,json,sha} from './vf5-local.mjs'
const [manifest,out]=process.argv.slice(2)
assert.equal(process.argv.length,4)
const {offline}=json(manifest),dir=resolve('apps/web/dist')
const files={...offline.items,...offline.extra}
for(const [f,v] of Object.entries(files))assert.equal(sha(readFileSync(join(dir,f))),v.sha256)
const server=await serve({prod:{dir,files}})
const url=server.url('prod','disposable')
const save=(name,x)=>writeFileSync(join(out,name+'.json'),JSON.stringify(x,null,2)+'\n',{flag:'wx'})
let win,cleanup
const problems=[]
try{
  win=await openWindow(true)
  const {ctx,page}=win
  page.on('pageerror',e=>problems.push(String(e)))
  const open=async()=>{
    const res=await page.goto(url,{waitUntil:'domcontentloaded'})
    await page.locator('.studio-dock button').first().waitFor({state:'visible',timeout:9000})
    await page.waitForSelector('canvas',{timeout:9000})
    return {status:res.status(),sw:res.fromServiceWorker(),label:await page.locator('.studio-dock button').first().innerText()}
  }
  const first=await open()
  await page.evaluate(async key=>{
    const until=performance.now()+45000
    while(performance.now()<until){
      if(navigator.serviceWorker.controller&&(await caches.keys()).includes(key))return
      await new Promise(r=>setTimeout(r,25))
    }
    throw Error('No service worker controller')
  },offline.key)
  // clients.claim() can make the client visible before deferred cache puts finish.
  const coverage=await page.evaluate(async key=>(await (await caches.open(key)).keys()).length,offline.key)
  save('controller',{coverage,core:offline.core.count,total:offline.total.count})
  const observations=await page.evaluate(async ({key,n})=>{
    const c=await caches.open(key),until=performance.now()+30000,log=[]
    do{
      const count=(await c.keys()).length
      log.push([performance.now(),count,(await navigator.serviceWorker.getRegistration())?.active?.state])
      if(count>=n&&log.at(-1)[2]==='activated')break
      await new Promise(r=>setTimeout(r,100))
    }while(performance.now()<until)
    return log
  },{key:offline.key,n:offline.total.count})
  save('cache-progress',observations)
  const hashes=await page.evaluate(async key=>{
    const cache=await caches.open(key), data=[]
    const root=(await navigator.serviceWorker.ready).scope
    for(const request of await cache.keys()){
      const res=await cache.match(request)
      const bytes=await res.arrayBuffer()
      const digest=await crypto.subtle.digest('SHA-256',bytes)
      data.push([decodeURIComponent(request.url.slice(root.length)),res.status,bytes.byteLength,
        Array.from(new Uint8Array(digest),v=>v.toString(16).padStart(2,'0')).join('')])
    }
    return data
  },offline.key)
  save('installed',{url,first,env:win.env,key:offline.key,hashes})
  assert.equal(hashes.length,offline.total.count)
  for(const [file,status,size,hash] of hashes) {
    assert.equal(status,200)
    assert.equal(offline.items[file].bytes,size,file)
    assert.equal(offline.items[file].sha256,hash,file)
  }
  const chunk=Object.keys(offline.items).find(p=>p.startsWith('assets/secondary-panels-')&&p.endsWith('.js'))
  assert(chunk)
  await ctx.setOffline(true)
  const requestCount=server.requests.length
  const second=await open()
  assert(second.sw)
  const removed=await page.evaluate(async ({key,file})=>{
    const c=await caches.open(key),p=new URL(file,location.href).href
    return await c.delete(p)&&!(await c.match(p))
  },{key:offline.key,file:chunk})
  assert(removed)
  const unavailable=await page.evaluate(async p=>{try{return (await fetch(p)).status}catch{return 'offline'}},chunk)
  assert.equal(unavailable,'offline')
  assert.equal(requestCount,server.requests.length)
  await ctx.setOffline(false)
  const fetchHash=()=>page.evaluate(async p=>{
    const res=await fetch(p)
    const hash=await crypto.subtle.digest('SHA-256',await res.arrayBuffer())
    return {status:res.status,hash:Array.from(new Uint8Array(hash),v=>v.toString(16).padStart(2,'0')).join('')}
  },chunk)
  const online=await fetchHash()
  assert.equal(online.hash,offline.items[chunk].sha256)
  await ctx.setOffline(true)
  const cached=await fetchHash()
  assert.deepEqual(online,cached)
  await page.locator('.studio-dock button').first().click({timeout:4000})
  await page.waitForSelector('dialog.stage-hub[open][data-hub="actors"]')
  await page.locator('.stage-hub-close').click({timeout:4000})
  await page.locator('.studio-dock button').nth(1).click({timeout:4000})
  await page.waitForSelector('dialog.stage-hub[open][data-hub="jobs"]',{timeout:4500})
  await page.waitForSelector('dialog[open] .commission-log .commission-tabs',{timeout:4500})
  const jobs=await page.locator('dialog.stage-hub[open]').innerText()
  assert(jobs.includes('待接委托 5')&&!jobs.includes('加载失败')&&!jobs.includes('重试加载'))
  assert.deepEqual(problems,[])
  save('verdict',{scope:'production Web cache and isolated asset retry, not an M6 migration',passed:true,first,second,
    cached:hashes.length,core:offline.core,deferred:offline.deferred,chunk,unavailable,online,refetchedOffline:cached,
    partner:true,jobPanel:jobs.slice(0,150),problems})
  console.log('PASS',offline.key,hashes.length,chunk)
}catch(error){
  if(win)save('failure',{failure:String(error),problems,
    body:await win.page.locator('body').innerText({timeout:500}).then(x=>x.slice(0,320)).catch(()=>null),
    current:await win.page.evaluate(()=>[...document.querySelectorAll('dialog[open] [class]')].slice(0,38).map(e=>e.getAttribute('class'))).catch(()=>null)})
  throw error
}finally{
  try{if(win){await win.ctx.setOffline(false);cleanup=await win.close()}}finally{await server.close();save('cleanup',{...cleanup,closedPort:server.port,requests:server.requests})}
}
