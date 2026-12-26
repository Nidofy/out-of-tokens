// M6 evidence paths and runner identity only. Sampling, checks and thresholds use Phase 2 unchanged.
import {readFileSync,writeFileSync,existsSync,mkdirSync} from 'node:fs'
import {join,relative} from 'node:path'
import {randomUUID} from 'node:crypto'
import {execFileSync} from 'node:child_process'
import assert from 'node:assert/strict'
import {host,prepare,serve,openWindow,sha,json} from '../../phase2/vf5-local.mjs'
import {sample} from '../../phase2/vf5-sample.mjs'
import {sequence,order,labs,inspect,compare} from '../../phase2/vf5-metrics.mjs';
import {residencyVerdict} from './vf5-long.mjs';

const [action,build,pre]=process.argv.slice(2)
const actions=['first','confirm','long-current','long-c68541d']
assert(['register',...actions].includes(action))
assert.equal(process.argv.length,5)
for(const dir of [build,pre])assert.match(relative('harness/m6/R51',dir).replaceAll('\\','/'),/^[a-f0-9]{7,40}\/vf5-[a-z0-9-]+$/)
const {all,material}=prepare(build)
const root='harness/m6/R51/'+all.current.meta.sha.slice(0,7)+'/vf5-'+all.current.productionHash.slice(0,20)
assert.equal(relative('harness/m6/R51',build).split(/[\\/]/)[0],all.current.meta.sha.slice(0,7))
assert.equal(relative('harness/m6/R51',pre).split(/[\\/]/)[0],all.current.meta.sha.slice(0,7))
const save=(file,x)=>writeFileSync(join(root,file+'.json'),JSON.stringify(x)+'\n',{flag:'wx',flush:true})
const load=file=>json(join(root,file+'.json'))
const present=file=>existsSync(join(root,file+'.json'))
const checks=[]
for(const s of labs)for(const v of order){
  const path=join(pre,v+'-'+s+'.json')
  const row=json(path), result=inspect(row)
  assert(result.valid)
  assert.equal(row.version,v)
  assert.equal(row.scenario,s)
  checks.push({source:path,hash:sha(readFileSync(path)),...result})
}
const frozen={
  root,build,pre,sequence,checks,runner:sha(readFileSync(new URL(import.meta.url))),
  inputs:Object.fromEntries(order.map(v=>[v,{...all[v].meta,key:all[v].productionKey,productionHash:all[v].productionHash,
    instrumentedHash:all[v].instrumentedHash,inventory:sha(readFileSync(join(build,v+'.json')))}])),
  tools:Object.fromEntries(['batch.mjs','metrics.mjs','local.mjs','probe.js','sample.mjs','build.mjs','preflight.mjs'].map(file=>{
    const path='harness/phase2/vf5-'+file
    return [path,sha(readFileSync(path,'utf8').replaceAll('\r\n','\n'))]
  })),
  postProcessor:sha(readFileSync(new URL('./vf5-long.mjs',import.meta.url))),
  environment:json(join(pre,'current-standard.json')).env,
  limits:{first:1,confirm:1,confirmOnly:'complete first exceeds a relative metric',longPerProduct:1,
    qualification:'visible and focused, 1280x720, DPR 1, zh light, unmodified preferences, 180 frames + 12 trusted toggles',
    scenarios:'memory-only office-lab standard / twelve; production visual-review, unique prefix, no-store, polling 5ms',
    ready:'from navigation to mounts, active background decode, fonts, render, two rAF. Each <1500ms',
    frames:'first 180 after ready, performance.now at each rAF. Keep tail until 12 inputs finish; reject any >=250 ms including tail',
    input:'pointerdown capture to 2nd rAF, 12 actual trusted open/close clicks after 100ms then every 230ms',
    relative:'median of 6 (mean of 3rd and 4th); nearest-rank p95 on pooled 1080 and 72; <=+10% vs each',
    long:'only after short pass; twelve 605s each, 60 x 10s windows, trusted pair every 10s, compare first/last 10, heap & anomalies',
    branch:'same system preference and in-game full in every sample, record actual runtime branch per version. No override.'}}
const git=(...args)=>execFileSync('git',args,{encoding:'utf8'}).trim()
git('diff','--exit-code',all.current.meta.sha,'--','apps','packages','content','art','scripts','package.json','pnpm-lock.yaml','pnpm-workspace.yaml')
if(action==='register'){
  const sameBundle=':(glob)harness/m6/R51/*/vf5-'+all.current.productionHash.slice(0,20)+'/protocol.json'
  assert.equal(git('log','--all','-1','--format=%H','--',sameBundle),'','Existing VF5 bundle registration')
  mkdirSync(root)
  save('protocol',{registered:host(),head:git('rev-parse','HEAD'),frozen})
  console.log(root,sha(readFileSync(join(root,'protocol.json'))))
}else{
  assert.deepEqual(load('protocol').frozen,frozen)
  git('ls-files','--error-unmatch',join(root,'protocol.json'))
  git('diff','--exit-code','HEAD','--',join(root,'protocol.json'),...Object.keys(frozen.tools))
  const long=action.startsWith('long-')
  const part=action.replace('long-','')
  const batch=(stage)=>compare(sequence.map((_,i)=>load(stage+'/'+(i+1))))
  if(action==='confirm'){
    const r=batch('first')
    assert(r.complete&&!r.pass&&r.exceeded.length)
    assert.deepEqual(load('first/verdict'),r)
  }
  if(long){
    const latest=present('confirm/start')?'confirm':'first'
    const r=batch(latest)
    assert(r.pass)
    assert.deepEqual(load(latest+'/verdict'),r)
    if(part==='c68541d')assert(present('long-current/verdict'))
  }
  assert(!existsSync(join(root,action)))
  assert.equal(git('log','--all','-1','--format=%H','--',root+'/'+action),'')
  const server=await serve(material)
  const key=action+'-'+randomUUID().slice(0,8)
  let win,cleanup={}
  try{
    win=await openWindow(false)
    const {env}=win,base=frozen.environment
    for(const k of ['node','windows','cpu','threads','ram','playwright','browser','headless'])assert.equal(env[k],base[k])
    assert.equal(env.original.reduce,base.original.reduce)
    const preflight=await sample(win,server,'current','standard')
    save(key+'-preflight',preflight)
    const gate=inspect(preflight)
    console.log('preflight',JSON.stringify(gate))
    assert(gate.valid,'Qualification failed before sample consumption')
    mkdirSync(join(root,action))
    save(action+'/start',{when:host(),id:key,head:git('rev-parse','HEAD'),protocol:sha(readFileSync(join(root,'protocol.json'))),
      port:server.port,preflight:key+'-preflight',env})
    if(long){
      const progress=p=>console.log(new Date().toISOString(),p.elapsed,p.frames,p.count,p.env.visibility,p.env.focus)
      const row=await sample(win,server,part,'twelve',{long:true,progress})
      save(action+'/1',row)
      const verdict=await residencyVerdict(row)
      save(action+'/verdict',verdict)
      console.log(JSON.stringify({...verdict,windows:undefined}))
      if(!verdict.pass)process.exitCode=1
    }else{
      const rows=[]
      for(const [i,v] of sequence.entries()){
        const row=await sample(win,server,v.version,v.scenario)
        save(action+'/'+(i+1),row)
        rows.push(row)
        const result=inspect(row)
        console.log(i+1,JSON.stringify(result))
        if(!result.valid){
          save(action+'/interruption-'+(i+1),{i:i+1,result,when:host()})
          if(result.faults.some(f=>f!=='assetsReady'))throw Error('Invalid or throttled sample. Preserve all raw data and stop.')
        }
      }
      const verdict=compare(rows)
      save(action+'/verdict',verdict)
      console.log(JSON.stringify({...verdict,samples:undefined}))
      if(!verdict.pass)process.exitCode=1
    }
  }finally{
    try{if(win)cleanup=await win.close()}finally{await server.close();save(key+'-cleanup',{...cleanup,closedPort:server.port,host:host()})}
  }
}
