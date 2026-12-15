// Read explicit seed fields in reachable local test evidence, not prose or game saves.
// This is a local non-use check, not proof about other machines.
import {execFileSync} from 'node:child_process'
import {readFileSync,existsSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {gunzipSync} from 'node:zlib'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const git=(args,input)=>execFileSync('git',args,{input,maxBuffer:256*1024*1024})
const sha=b=>createHash('sha256').update(b).digest('hex')
const lines=(args,input)=>git(args,input).toString().trimEnd().split('\n').filter(Boolean)
const relevant=p=>p.startsWith('harness/')&&/\.(jsonl?|csv|ndjson|log|txt|gz)$/i.test(p)&&!/(^|\/)(node_modules|saves|\.git)\//.test(p)
export const root='harness/m07/phase2-7001-8000'
export function explicitSeeds(path,raw) {
  if(path.endsWith('.gz'))raw=gunzipSync(raw)
  const data=raw.toString('utf8').replaceAll('\0','')
  const found=[]
  for(const m of data.matchAll(/\b(?:seed|seedStart|seedEnd|firstSeed|lastSeed|seed_start|seed_end)\b(?:\\?["'])?\s*[:=]\s*(?:\\?["'])?(\d+)\b/gi))found.push(Number(m[1]))
  for(const m of data.matchAll(/\bseeds\b["']?\s*:\s*\[([\d,\s]+)\]/gi))
    for(const x of m[1].match(/\d+/g)??[])found.push(Number(x))
  if(path.endsWith('.csv')){
    const rows=data.trim().split(/\r?\n/),i=rows[0].split(',').findIndex(s=>s.replaceAll('"','').toLowerCase()==='seed')
    if(i>=0)for(const row of rows.slice(1)){
      const v=row.split(',')[i]?.replaceAll('"','')
      assert.match(v,/^\d+$/,path)
      found.push(Number(v))
    }
  }
  return found
}
export function inventory(){
  const history=lines(['rev-list','--objects','--all','--reflog','--','harness'])
  const objects=new Map()
  for(const line of history){
    const [id,...rest]=line.split(' '),p=rest.join(' ')
    if(relevant(p))objects.set(id,p)
  }
  const records=[],seen=new Set(),hits=[],byKind={}
  function inspect(kind,p,buf,id=null){
    if(!buf.length)return
    const nums=explicitSeeds(p,buf)
    const inRange=nums.filter(n=>n>=7001&&n<=8000)
    if(inRange.length)hits.push({kind,p,id,number:inRange.length,first:inRange[0]})
    for(const n of nums)seen.add(n)
    const bucket=byKind[kind]??={files:0,compressed:0,seedFields:0,withSeeds:0,bytes:0}
    bucket.files++
    bucket.bytes+=buf.length
    if(p.endsWith('.gz'))bucket.compressed++
    if(nums.length)bucket.withSeeds++
    bucket.seedFields+=nums.length
    records.push([kind,p,id,sha(buf),nums.length])
  }
  const sizes=lines(['cat-file','--batch-check'],[...objects.keys()].join('\n')+'\n')
  let chunk=[],bytes=0
  const flush=()=>{
    if(!chunk.length)return
    const b=git(['cat-file','--batch'],chunk.join('\n')+'\n')
    let at=0
    for(const id of chunk){
      const end=b.indexOf(10,at)
      const [o,type,n]=b.toString('utf8',at,end).split(' ')
      assert.equal(o,id)
      assert.equal(type,'blob')
      inspect('history',objects.get(id),b.subarray(end+1,end+1+Number(n)),id)
      at=end+2+Number(n)
    }
    assert.equal(at,b.length)
    chunk=[]
    bytes=0
  }
  for(const s of sizes){
    const [id,type,n]=s.split(' ')
    if(type==='tree')continue
    assert.equal(type,'blob')
    if(bytes+Number(n)>16*1024*1024)flush()
    chunk.push(id)
    bytes+=Number(n)
  }
  flush()
  const scanLocal=(kind,args)=>{
    const files=git(['ls-files','-z',...args,'--','harness']).toString().split('\0').filter(relevant)
    for(const p of files)if(existsSync(p))inspect(kind,p,readFileSync(p))
  }
  scanLocal('worktree',['--cached','--others','--exclude-standard'])
  scanLocal('ignored',['--others','--ignored','--exclude-standard'])
  const validations=[]
  for(const [name,start] of [['validation-v3',1001],['validation-v4',3001]]){
    const path='harness/'+name+'/batch.json',runs=JSON.parse(readFileSync(path))
    const expected=Array.from({length:1000},(_,i)=>start+i)
    const groups=Object.groupBy(runs,r=>r.strategy)
    assert.equal(Object.keys(groups).length,5)
    for(const rows of Object.values(groups))assert.deepEqual(rows.map(r=>r.seed).sort((a,b)=>a-b),expected)
    validations.push({path,commit:lines(['log','-1','--format=%H','--',path])[0],rows:runs.length,range:[start,start+999]})
  }
  const intervals=[]
  for(const n of [...seen].sort((a,b)=>a-b)){
    if(intervals.length&&intervals.at(-1)[1]+1===n)intervals.at(-1)[1]=n
    else intervals.push([n,n])
  }
  const prior=lines(['log','--all','--reflog','--format=%H','--',root])
  const occupied=existsSync(root)
  return {checked:new Date().toISOString(),head:lines(['rev-parse','HEAD'])[0],
    scope:'explicit seed fields in harness json/jsonl/ndjson/csv/log/txt/gz, reachable refs and reflogs plus working and ignored local evidence',
    byKind,intervals,validations,historicalReviewRanges:[[4001,4020],[5001,5200],[8101,8120],[8201,8400]],
    sources:['docs/M0.6_VALIDATION_PROTOCOL.md','docs/M0.7_PROTOCOL.md','harness/reviews/m0.6-41dd3c4-gemini-report.md','harness/reviews/m0.6-41dd3c4-opus-report.md'],
    inventorySha256:sha(JSON.stringify(records)),prior,occupied,hits,free:!occupied&&!hits.length&&!prior.length}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const audit=inventory()
  console.log(JSON.stringify(audit,null,2))
  if(!audit.free)process.exitCode=1
}
