// Compare existing v1 entry points across two unmodified Phase 2 archives.
// Only fixtures from traces.mjs. Never import a customer save or start a game UI.
// The harness builds virtual test entries in memory, NOT a migration Worker.
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {resolve,join} from 'node:path'
import {pathToFileURL} from 'node:url'
import {createRequire} from 'node:module'
import {json,openWindow,serve,sha} from './vf5-local.mjs'
const [run,old,final,out]=process.argv.slice(2)
assert.equal(process.argv.length,6)
const save=(k,v)=>writeFileSync(join(out,k+'.json'),JSON.stringify(v,null,2)+'\n',{flag:'wx'})
const versions=[]
for(const [arg,ref,expected] of [[old,'build-entry-2','0.16.0'],[final,'w3-check/manifest','0.16.4']]){
  const archive=json(arg), manifest=json(join(run,ref+'.json')), {offline}=manifest
  const web=resolve(archive.path,'apps/web'), dir=join(web,'dist')
  const files={...offline.items,...offline.extra}
  for(const [file,value] of Object.entries(files)){
    assert.equal(sha(readFileSync(join(dir,file))),value.sha256,file)
  }
  assert.equal(manifest.engineVersion,expected)
  const require=createRequire(join(web,'package.json'))
  const vite=await import(pathToFileURL(require.resolve('vite')).href)
  const input=join(web,'src','_phase2_v1_diagnostic.js').replaceAll('\\','/')
  const code=[
    "import {content} from './content.ts'",
    "import {BrowserSaves} from 'oot-platform'",
    "import {engineVersion,liquidCash,dispatchCommand} from 'oot-core'",
    "import {hashBrowser,replay,restoreBrowser,saveBrowser,migrateSaveBrowser} from 'oot-persistence/browser'",
    "globalThis.probe={content,BrowserSaves,engineVersion,liquidCash,dispatchCommand,hashBrowser,replay,restoreBrowser,saveBrowser,migrateSaveBrowser}"
  ].join('\n')
  const built=await vite.build({root:web,configFile:false,logLevel:'error',publicDir:false,
    plugins:[{name:'v1-only',resolveId(id){if(id===input)return input},load(id){if(id===input)return code}}],
    build:{write:false,copyPublicDir:false,target:'es2022',rollupOptions:{input,output:{format:'iife'}}}})
  const chunks=built.output.filter(item=>item.type==='chunk')
  assert.equal(chunks.length,1)
  const modules=Object.keys(chunks[0].modules).map(f=>f.replaceAll('\\','/'))
  const prefix=resolve(archive.path).replaceAll('\\','/')+'/'
  const local=modules.filter(f=>f.includes('/packages/oot-')||f.includes('/content/')||f.includes('/apps/web/src/'))
  assert(local.length>15&&local.every(f=>f.startsWith(prefix)))
  versions.push({web,dir,files,source:chunks[0].code,identity:{sha:archive.sha,product:archive.productSha256,
    engine:expected,key:offline.key,script:files['sw.js'].sha256,testEntry:sha(chunks[0].code),
    modules:local.map(f=>f.slice(prefix.length)).sort(),hashes:manifest.full}})
}
const [a,b]=versions
assert.deepEqual(a.identity.hashes,b.identity.hashes)
assert.notEqual(a.identity.key,b.identity.key)
save('bindings',versions.map(x=>x.identity))
const [previous,now]=['traces-entry','w3-check/traces'].map(f=>json(join(run,f+'.json')))
const {seed,commands}=now.traces['build-2']
const pos=commands.findIndex(c=>c.type==='choose')
assert.equal(pos,7)
const {debtCase,outcomes}=now.A03
const inputs=[
  {id:'win',seed,commands:[...commands,...outcomes.win.suffix]},
  {id:'loss',seed,commands:[...commands,...outcomes.loss.suffix]},
  {id:'pending',seed,commands:commands.slice(0,pos),next:commands[pos]},
  {id:'loan55',seed:debtCase.seed,commands:debtCase.commands,next:{type:'advance'}}
]
const receive=async (page,data)=>page.evaluate(async samples=>{
  const {engineVersion,content:c,replay,saveBrowser,hashBrowser,restoreBrowser,liquidCash,dispatchCommand,migrateSaveBrowser}=globalThis.probe
  const results={}
  for(const {id,seed,commands,next} of samples) {
    const s=replay(c,seed,commands)
    const text=await saveBrowser(c,seed,commands,s)
    const raw=JSON.parse(text), restored=(await restoreBrowser(c,text)).state
    const brief=async state=>({hash:await hashBrowser(state),slot:state.absoluteSlot,
      liquid:liquidCash(state),loan:state.loan,paid:state.debtPaid,
      pending:state.pending?.card??null,chapter:state.campaign.chapter,office:state.campaign.office.revision,
      completed:state.campaign.completed,bids:state.campaign.finale.bids,projects:state.campaign.projects})
    const step=next?dispatchCommand(restored,next,c):null
    const {state:projection,baseSnapshot}=await migrateSaveBrowser(c,text)
    const based=await saveBrowser(c,seed,[],projection,baseSnapshot)
    const again=(await restoreBrowser(c,based)).state
    results[id]={engineVersion,commands:commands.length,text,stateHash:raw.stateHash,hash:await hashBrowser(raw),
      content:raw.contentHash,rules:raw.rulesHash,reload:await brief(restored),
      next:step?{error:step.error,end:await brief(step.state),ledger:step.state.ledger.slice(restored.ledger.length)}:null,
      snapshot:await brief(projection),base:await brief(again)}
  }
  return results
},data)
const compare=async(page,build,report)=>{
  await page.addScriptTag({content:build.source})
  const results=await receive(page,inputs)
  const texts={}
  for(const [name,x] of Object.entries(results)){
    texts[name]=x.text
    delete x.text
    assert.equal(x.engineVersion,build.identity.engine)
    assert.equal(x.content,report.contentHash)
    assert.equal(x.rules,report.rulesHash)
    assert.equal(x.reload.hash,x.stateHash)
    assert.deepEqual(x.snapshot,x.base)
    assert.equal(x.snapshot.slot,0)
    assert.deepEqual(x.snapshot.bids,[])
    assert.deepEqual(x.snapshot.projects,{})
    if(name==='pending'){
      assert(x.reload.pending)
      assert.equal(x.reload.hash,report.traces['build-2'].steps[pos].state)
      assert.equal(x.next.error,null)
      assert.equal(x.next.end.hash,report.traces['build-2'].steps[pos+1].state)
    }else if(name==='loan55'){
      assert.equal(x.hash,report.A03.debtCase.saveHash)
      assert.equal(x.next.end.hash,report.A03.debtCase.states[1].hash)
      assert.deepEqual(x.next.ledger,report.A03.debtCase.charges)
      assert.equal(x.snapshot.loan,0)
    }else{
      assert.equal(x.hash,report.A03.outcomes[name].saveHash)
      assert.equal(x.reload.hash,report.A03.outcomes[name].strict)
      assert.equal(x.reload.bids[0].won,name==='win')
      assert(x.reload.projects.incubator.completed)
    }
  }
  save(build.identity.engine,results)
  return texts
}
const cross=(page,texts)=>page.evaluate(async data=>{
  const {restoreBrowser,content}=globalThis.probe
  const result={}
  for(const [id,text] of Object.entries(data)){
    try{await restoreBrowser(content,text);result[id]='unexpected success'}catch(e){result[id]=e.message}
  }
  return result
},texts)
const route={dir:a.dir,files:a.files},server=await serve({v1:route})
const url=server.url('v1','qa')
const info={scope:'existing Phase 2 APIs only, no city or new migration code',url}
const missing='art/cards/rival-budget.webp'
const loadDB=async page=>page.evaluate(async()=>{
  const db=await new Promise((ok,no)=>{
    const q=indexedDB.open('phase2-v1-qa',1)
    q.onsuccess=()=>ok(q.result)
    q.onerror=()=>no(q.error)
  })
  try{
    const all=await new Promise((ok,no)=>{
      const q=db.transaction('slots','readonly').objectStore('slots').getAll()
      q.onsuccess=()=>ok(q.result)
      q.onerror=()=>no(q.error)
    })
    return Promise.all(all.map(async r=>[r.id,r.revision,await probe.hashBrowser(r)]))
  }finally{db.close()}
})
const installed=(page,key,count)=>page.evaluate(async ({key,count})=>{
  const until=performance.now()+40000,observations=[]
  do{
    const reg=await navigator.serviceWorker.getRegistration()
    const keys=await caches.keys()
    const n=keys.includes(key)?(await (await caches.open(key)).keys()).length:0
    observations.push([reg?.active?.state,n])
    if(n===count&&navigator.serviceWorker.controller&&reg?.active?.state==='activated')return {keys,count:n,observations}
    await new Promise(r=>setTimeout(r,100))
  }while(performance.now()<until)
  throw Error('Unverified cache '+key+' '+JSON.stringify(observations.at(-1)))
},{key,count})
let win,cleanup
try{
  win=await openWindow(true)
  const {ctx,page}=win
  info.environment=win.env
  const other=await ctx.newPage()
  for(const tab of [page,other]){
    await tab.goto(url+'offline-assets.json')
    await tab.evaluate(()=>{
      globalThis.controllerChanges=0
      navigator.serviceWorker.addEventListener('controllerchange',()=>globalThis.controllerChanges++)
    })
  }
  const x=await compare(page,a,previous),y=await compare(other,b,now)
  info.strict={oldReadsNew:await cross(page,y),newReadsOld:await cross(other,x)}
  for(const result of Object.values(info.strict))assert.deepEqual(Object.values(result),inputs.map(()=>'INCOMPATIBLE_SAVE'))
  await page.evaluate(async texts=>{
    const db=new probe.BrowserSaves('phase2-v1-qa')
    try{
      await db.write('manual-1',texts.win,0)
      await db.write('auto',texts.loss,0)
      await db.write('auto',texts.pending,1)
      await db.write('auto',texts.loan55,2,'checkpoint')
    }finally{await db.close()}
    await navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'})
  },x)
  info.before=await loadDB(page)
  assert.deepEqual(info.before.map(r=>r[0]),['auto','backup-1','boundary-head','manual-1'])
  info.old=await installed(page,a.identity.key,357)
  assert.equal(info.old.count,357)
  // Simulate a single unavailable optional image while the real new SW activates.
  route.dir=b.dir
  route.files={...b.files}
  delete route.files[missing]
  await other.evaluate(async()=>{const reg=await navigator.serviceWorker.getRegistration();await reg.update()})
  await page.evaluate(async()=>{
    const until=performance.now()+30000
    while(performance.now()<until){
      if((await navigator.serviceWorker.getRegistration())?.waiting?.state==='installed')return
      await new Promise(r=>setTimeout(r,100))
    }
    throw Error('No waiting SW')
  })
  info.waiting=await page.evaluate(async()=>({keys:await caches.keys(),state:(await navigator.serviceWorker.getRegistration()).waiting.state}))
  assert(info.waiting.keys.includes(a.identity.key)&&info.waiting.keys.includes(b.identity.key))
  await other.evaluate(async()=>(await navigator.serviceWorker.getRegistration()).waiting.postMessage({type:'ACTIVATE'}))
  info.new=await installed(page,b.identity.key,356)
  assert(!info.new.keys.includes(a.identity.key))
  assert.equal(info.new.count,356)
  info.controllerChanges=await Promise.all([page,other].map(t=>t.evaluate(()=>globalThis.controllerChanges)))
  assert(info.controllerChanges.every(n=>n>=2))
  info.afterUpgrade=await loadDB(other)
  assert.deepEqual(info.before,info.afterUpgrade)
  route.files=b.files
  const get=()=>page.evaluate(async p=>{
    try{
      const r=await fetch(p),bytes=await r.arrayBuffer()
      return {status:r.status,hash:Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),x=>x.toString(16).padStart(2,'0')).join('')}
    }catch{return 'offline'}
  },missing)
  await ctx.setOffline(true)
  info.miss=await get()
  assert.equal(info.miss,'offline')
  await ctx.setOffline(false)
  info.retry=await get()
  assert.equal(info.retry.hash,b.files[missing].sha256)
  await ctx.setOffline(true)
  info.recovered=await get()
  assert.deepEqual(info.retry,info.recovered)
  info.cas=await other.evaluate(async replacement=>{
    const db=new probe.BrowserSaves('phase2-v1-qa')
    try{
      const row=await db.read('manual-1')
      let read,stale
      try{await probe.restoreBrowser(probe.content,row.text)}catch(e){read=e.message}
      try{await db.write('manual-1',replacement,0)}catch(e){stale=e.message}
      return {read,stale}
    }finally{await db.close()}
  },y.win)
  assert.deepEqual(info.cas,{read:'INCOMPATIBLE_SAVE',stale:'SAVE_CONFLICT'})
  info.afterFailure=await loadDB(other)
  assert.deepEqual(info.before,info.afterFailure)
  info.sourceRestore=await page.evaluate(async()=>{
    const db=new probe.BrowserSaves('phase2-v1-qa')
    try{return await probe.hashBrowser((await probe.restoreBrowser(probe.content,(await db.read('manual-1')).text)).state)}
    finally{await db.close()}
  })
  assert.equal(info.sourceRestore,previous.A03.outcomes.win.strict)
  await other.close()
  save('verdict',{passed:true,...info})
  console.log('PASS',info.old,info.new,info.strict,info.cas)
}catch(error){
  save('failure',{failure:String(error),...info})
  throw error
}finally{
  try{if(win){await win.ctx.setOffline(false);cleanup=await win.close()}}
  finally{await server.close();save('cleanup',{...cleanup,closedPort:server.port,requests:server.requests})}
}
