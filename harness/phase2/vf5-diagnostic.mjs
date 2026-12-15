// Headless instrument smoke check only. Cannot certify foreground or a performance batch.
import assert from 'node:assert/strict'
import {prepare,serve,openWindow,versions,scenarios} from './vf5-local.mjs'
import {sample} from './vf5-sample.mjs'
import {join} from 'node:path'
import {writeFileSync} from 'node:fs'
const [build,out]=process.argv.slice(2)
assert.equal(process.argv.length,4)
const {material}=prepare(build)
const save=(name,data)=>writeFileSync(join(out,name+'.json'),JSON.stringify(data)+'\n',{flag:'wx'})
const server=await serve(material)
let win,cleanup={}
try{
  win=await openWindow(true)
  console.log(win.env)
  for(const scenario of scenarios)for(const v of versions){
    const row=await sample(win,server,v,scenario)
    save(v+'-'+scenario,row)
    console.log(v,scenario,row.failure??'ready',row.raw?.assetsReady,row.raw?.scene?.count,row.raw?.point,row.raw?.frames.length,row.raw?.inputs.length)
    if(row.failure)process.exitCode=1
  }
}finally{
  try{if(win)cleanup=await win.close()}finally{await server.close();save('cleanup',{...cleanup,closedPort:server.port,headless:true})}
}
