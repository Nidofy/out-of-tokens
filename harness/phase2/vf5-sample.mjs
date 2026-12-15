import {randomUUID} from 'node:crypto'
import assert from 'node:assert/strict'

const brief=page=>page.evaluate(()=>window.__phase2.brief())
async function until(page,ms) {
  await page.evaluate(async goal=>{
    const now=()=>performance.now()-window.__phase2.data.start
    if(goal>now())await new Promise(r=>setTimeout(r,Math.max(0,goal-now())))
  },ms)
}
async function click(page,index,due) {
  await until(page,due)
  const b=await brief(page), p=b.point
  assert.equal(b.count,index)
  assert(p.hit&&!p.disabled,'covered or disabled '+JSON.stringify(p))
  if(index%2===0){
    assert.equal(p.dialog,null)
    assert.match(p.title,/伙伴/)
  } else {
    assert.match(p.dialog,/伙伴/)
    assert.match(p.title,/关闭/)
  }
  await page.mouse.click(p.x,p.y)
  await page.waitForFunction(i=>{
    const m=window.__phase2.data.inputs[i]
    return m?.end&&!!document.querySelector('dialog[open],section.studio-drawer')===(i%2===0)
  },index,{timeout:4500,polling:25})
  const after=await brief(page)
  assert(after.last.trusted&&after.last.correct)
  assert(!!after.last.after===(index%2===0),'unexpected transition '+JSON.stringify(after.last))
}
export async function sample({page,env},server,version,scenario,{long=false,progress=()=>{}}={}){
  const id=randomUUID(),url=server.url(version,id)+'?office-lab='+scenario+'&locale=zh&theme=light'
  const row={id,url,env,version,scenario,long,started:new Date().toISOString(),errors:[],non200:[],external:[],failed:[]}
  const from=server.requests.length
  const events={
    pageerror:e=>row.errors.push(String(e)),response:r=>{if(r.status()!==200)row.non200.push([r.url(),r.status()])},
    requestfailed:r=>row.failed.push([r.url(),r.failure()?.errorText]),
    request:r=>{if(!r.url().startsWith(new URL(url).origin+'/')&&!/^(?:blob|data):/.test(r.url()))row.external.push(r.url())}
  }
  for(const [k,v] of Object.entries(events))page.on(k,v)
  try{
    await page.goto(url,{waitUntil:'domcontentloaded',timeout:15000})
    await page.waitForFunction(()=>window.__phase2?.data.status!=='waiting'&&!!window.__phase2,{polling:25,timeout:12000})
    const b=await brief(page)
    assert.equal(b.status,'ready')
    if(long){
      for(let i=0;i<60;i++){
        await click(page,2*i,10000*i+2500)
        await click(page,2*i+1,10000*i+3500)
        if(i%6===5)progress(await brief(page))
      }
      await until(page,605000)
    }else{
      for(let i=0;i<12;i++)await click(page,i,100+230*i)
      await page.waitForFunction(()=>window.__phase2.data.frames.length>=180,undefined,{polling:40,timeout:10000})
    }
    row.raw=await page.evaluate(()=>window.__phase2.stop())
  }catch(error){
    row.failure=String(error)
    row.stack=error.stack
    row.raw=await page.evaluate(()=>window.__phase2?.stop()).catch(()=>null)
    row.context=await page.evaluate(()=>({lang:document.documentElement.lang,vis:document.visibilityState,focus:document.hasFocus(),
      text:document.body?.innerText?.slice(0,420),dock:document.querySelector('.studio-dock')?.outerHTML.slice(0,320)})).catch(()=>null)
  }finally{
    for(const [k,v] of Object.entries(events))page.off(k,v)
    row.requests=server.requests.slice(from)
    row.ended=new Date().toISOString()
  }
  return row
}
