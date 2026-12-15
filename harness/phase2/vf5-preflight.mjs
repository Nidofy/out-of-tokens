// Foreground qualification only, never starts a sample batch.
import assert from 'node:assert/strict'
import {prepare,serve,openWindow,versions,scenarios} from './vf5-local.mjs'
import {sample} from './vf5-sample.mjs'
import {inspect} from './vf5-metrics.mjs'
import {join} from 'node:path'
import {writeFileSync} from 'node:fs'
const [build,out]=process.argv.slice(2)
assert.equal(process.argv.length,4)
const {material}=prepare(build)
const save=(name,data)=>writeFileSync(join(out,name+'.json'),JSON.stringify(data)+'\n',{flag:'wx',flush:true})
const server=await serve(material)
let win,cleanup={}
try{
  win=await openWindow(false)
  console.log(JSON.stringify(win.env))
  for(const scenario of scenarios)for(const v of versions){
    const row=await sample(win,server,v,scenario)
    save(v+'-'+scenario,row)
    const result=inspect(row)
    console.log(JSON.stringify(result))
    if(!result.valid)throw Error('NO_QUALIFICATION '+v+' '+scenario)
  }
}finally{
  try{if(win)cleanup=await win.close()}finally{await server.close();save('cleanup',{...cleanup,closedPort:server.port,headless:false})}
}
