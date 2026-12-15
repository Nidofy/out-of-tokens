// Current machine only. Chromium is launched with a disposable profile.
// Static files are allowlisted by build inventory. Never expose the workspace.
import {createRequire} from 'node:module'
import {readFileSync} from 'node:fs'
import {createServer} from 'node:http'
import {createHash} from 'node:crypto'
import {join,resolve} from 'node:path'
import {homedir,cpus,freemem,totalmem,release} from 'node:os'
import {once} from 'node:events'
import assert from 'node:assert/strict'
export const sha=b=>createHash('sha256').update(b).digest('hex')
export const json=p=>JSON.parse(readFileSync(p,'utf8'))
const require=createRequire(import.meta.url)
const path=process.env.PHASE2_PLAYWRIGHT||join(homedir(),'.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright')
const {chromium}=require(path)
export const tool=json(join(path,'package.json')).version
export const versions=['current','1745653','c68541d']
export const scenarios=['standard','twelve']
export const host=()=>({time:new Date().toISOString(),node:process.version,windows:release(),cpu:cpus()[0].model,threads:cpus().length,
  ram:totalmem(),free:freemem(),playwright:tool})
export function prepare(build) {
  const all=Object.fromEntries(versions.map(v=>[v,json(join(build,v+'.json'))]))
  const first=all.current
  const probe=sha(readFileSync(new URL('./vf5-probe.js',import.meta.url),'utf8').replaceAll('\r\n','\n'))
  assert.equal(first.probe,probe)
  const material={}
  for(const [v,d] of Object.entries(all)){
    if(v!=='current')assert(d.meta.sha.startsWith(v))
    for(const k of ['version','probe','attachment','builder'])assert.equal(first[k],d[k],k)
    const dir=resolve(d.meta.path,'..',d.tag)
    assert.equal(sha(JSON.stringify(d.files)),d.instrumentedHash)
    for(const [f,[bytes,hash]] of Object.entries(d.files)){
      const data=readFileSync(join(dir,f))
      assert.equal(data.length,bytes)
      assert.equal(sha(data),hash)
    }
    material[v]={dir,files:d.files}
  }
  return {all,material}
}
const types={js:'text/javascript',css:'text/css',html:'text/html',json:'application/json',
  webmanifest:'application/manifest+json',svg:'image/svg+xml',webp:'image/webp',png:'image/png',
  woff2:'font/woff2',jpg:'image/jpeg',jpeg:'image/jpeg',txt:'text/plain',woff:'font/woff'}
export async function serve(material,cache='no-store'){
  const routes=new Map(), requests=[]
  let stopServing=false
  const server=createServer((req,res)=>{
    const pathname=decodeURIComponent(new URL(req.url,'http://127.0.0.1/').pathname)
    const [,version,nonce,...rel]=pathname.split('/')
    const p=rel.join('/')||'index.html'
    const src=routes.get(version+'/'+nonce)
    const ok=req.method==='GET'&&src&&Object.hasOwn(src.files,p)
    const status=stopServing?503:ok?200:404
    requests.push([pathname,status])
    const raw=status===200?readFileSync(join(src.dir,p)):Buffer.from('Unavailable')
    res.writeHead(status,{'Cache-Control':cache,'Content-Type':types[p.split('.').pop()]??'application/octet-stream','Content-Length':raw.length})
    res.end(raw)
  })
  server.listen(0,'127.0.0.1')
  await once(server,'listening')
  const port=server.address().port
  const url=(version,id)=>{
    const key=version+'/'+id
    assert(Object.hasOwn(material,version)&&!routes.has(key))
    routes.set(key,material[version])
    return 'http://127.0.0.1:'+port+'/'+key+'/'
  }
  return {url,port,requests,stopServing(v){stopServing=v},async close(){
    const closing=once(server,'close')
    server.close()
    server.closeAllConnections()
    await closing
    assert(!server.listening)
  }}
}
export async function openWindow(headless) {
  const browser=await chromium.launch({channel:'chrome',headless,
    args:['--window-size=1380,870'],ignoreDefaultArgs:['--disable-background-timer-throttling',
      '--disable-backgrounding-occluded-windows','--disable-renderer-backgrounding']})
  try{
    // Do not emulate a motion, colour, or contrast preference.
    const ctx=await browser.newContext({viewport:null,reducedMotion:null,colorScheme:null,forcedColors:null,contrast:null})
    const page=await ctx.newPage()
    const original=await page.evaluate(()=>({width:innerWidth,height:innerHeight,dpr:devicePixelRatio,lang:navigator.language,
      userAgent:navigator.userAgent,reduce:matchMedia('(prefers-reduced-motion: reduce)').matches,screen:[screen.width,screen.height]}))
    await page.setViewportSize({width:1280,height:720})
    const env={...host(),original,headless,browser:browser.version()}
    return {browser,page,ctx,env,async close(){
      const clean={}
      try{
        if(!page.isClosed()) {
          await page.goto('about:blank')
          await page.setViewportSize({width:original.width,height:original.height})
          clean.restored=await page.evaluate(()=>[innerWidth,innerHeight])
        }
      }finally{
        try{await ctx.close()}finally{await browser.close()}
      }
      return {...clean,pageClosed:page.isClosed(),browserClosed:!browser.isConnected()}
    }}
  }catch(e){await browser.close();throw e}
}
