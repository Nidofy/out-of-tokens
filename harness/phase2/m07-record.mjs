import assert from 'node:assert/strict'
import {gzipSync,gunzipSync} from 'node:zlib'
import {writeFileSync,readFileSync,appendFileSync,mkdirSync,existsSync} from 'node:fs'
import {join} from 'node:path'
import {recordSeed,identity,digest} from './m07-engine.mjs'

export const read=path=>JSON.parse(readFileSync(path,'utf8'))
export const write=(path,data)=>writeFileSync(path,JSON.stringify(data,null,2)+'\n',{flag:'wx',flush:true})
const now=()=>new Date().toISOString()
const pathFor=(root,seed)=>join(root,'records',seed+'.json.gz')
export function readRecord(root,seed,sha256) {
  const raw=readFileSync(pathFor(root,seed))
  assert.equal(digest(raw),sha256)
  const record=JSON.parse(gunzipSync(raw))
  assert.equal(record.seed,seed)
  return record
}
export function collect(root,range,training,attempt) {
  const {first,last,pairedThrough}=range
  if(training)assert.deepEqual(range,{first:1,last:100,pairedThrough:100})
  else assert.deepEqual(range,{first:7001,last:8000,pairedThrough:7200})
  const journal=join(root,'journal.jsonl')
  const log=data=>appendFileSync(journal,JSON.stringify({at:now(),attempt,...data})+'\n',{flush:true})
  const claimed=new Set()
  if(attempt===1) {
    assert(!existsSync(journal))
    mkdirSync(join(root,'records'))
    write(join(root,'run.json'),{identity,range,training})
  } else {
    assert(!training)
    assert.deepEqual(read(join(root,'run.json')),{identity,range,training})
    const bytes=readFileSync(journal,'utf8')
    assert(bytes.endsWith('\n'))
    for(const row of bytes.trimEnd().split('\n').map(line=>JSON.parse(line)))claimed.add(row.seed)
  }
  for(let seed=first;seed<=last;seed++){
    if(claimed.has(seed))continue
    assert(!existsSync(pathFor(root,seed)))
    // Flush an irrevocable claim before the first command or state is created.
    log({seed,event:'claim'})
    try {
      const row=recordSeed(seed,seed<=pairedThrough,training)
      const bytes=gzipSync(JSON.stringify(row),{level:6})
      const sha256=digest(bytes)
      writeFileSync(pathFor(root,seed),bytes,{flag:'wx',flush:true})
      readRecord(root,seed,sha256)
      log({seed,event:'complete',sha256,bytes:bytes.length})
      if(seed%25===0)console.log(now(),'recorded through',seed)
    }catch(error){
      log({seed,event:'failed',error:String(error),stack:error.stack})
      throw error
    }
  }
}
