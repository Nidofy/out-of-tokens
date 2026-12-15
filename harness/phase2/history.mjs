// Training-only attribution. Build historical cores in fresh scratch space. Never run the
// historical M5 writer or patch its evidence. Requires a repository containing the baselines.
import { execFileSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import assert from 'node:assert/strict'
import { hash, hashRules } from '../../packages/oot-persistence/dist/index.js'

assert.equal(process.argv.length, 2)
const git = (...args) => execFileSync('git', args, {encoding:'utf8'}).trim()
const source = '2f865162d9c7c657378afb3b7ce6739c87f127a2'
const m5 = '9e485100dfe22e31a6894022f3664e971c4818b7'
const fixed = ['content/balance/standard.json','content/commissions/initial.json',
  'content/events/initial.json','content/versions/initial.json','harness/m07/opus-lib.mjs',
  'apps/sim-cli/src/policy.ts','apps/sim-cli/src/report.ts']
const historical = JSON.parse(git('show',m5+':harness/m5/training-counterfactual-1-100.json'))
const training = JSON.parse(git('show','e1eec9e:harness/m07/phase2-2f86516-training.json'))
const fragment = p => JSON.parse(git('show',source+':'+p))
const content = {version:'m0.6-1', versions:fragment(fixed[3]), commissions:fragment(fixed[1]),
  events:fragment(fixed[2]), balance:fragment(fixed[0])}
assert.equal(hash(content), training.contentHash)
assert.equal(hashRules(content), training.rulesHash)
mkdirSync('harness/artifacts',{recursive:true})
const tmp = mkdtempSync(resolve('harness/artifacts/history-'))
const versions = []
const visible = s => ({posted:s.jobs.filter(j=>j.status==='posted').map(j=>[j.id,j.hidden,j.clarifyingUntil]),
  cash:s.cash, quota:s.quota+s.purchased, rng:s.rng, pending:s.pending, crisis:s.crisisSince})
const seen = new Map()
for(const ref of [m5,'1b68b18','e7ee742',source]) {
  const sha = git('rev-parse',ref)
  git('diff','--exit-code',source,sha,'--',...fixed)
  const dir=join(tmp,sha.slice(0,7))
  mkdirSync(dir)
  const archive=join(dir,'core.tar')
  git('archive','--format=tar','--output='+archive,sha,'package.json','tsconfig.base.json','packages/oot-core')
  execFileSync('tar',['-xf',archive,'-C',dir])
  execFileSync(process.execPath,['node_modules/typescript/bin/tsc','-b',join(dir,'packages/oot-core'),'--pretty','false'],{stdio:['ignore','stderr','stderr']})
  const core=await import(pathToFileURL(join(dir,'packages/oot-core/dist/index.js')))
  const driver=git('show',sha+':harness/m07/opus-lib.mjs')
    .replace('../../packages/oot-core/dist/index.js','./packages/oot-core/dist/index.js')
    .replace(/import \{ loadContent \}.*\r?\nexport const content = loadContent\(\);/,'')
    .replace('const send = cmd => {','const send = cmd => { d.trace?.push(cmd);')
  writeFileSync(join(dir,'driver.mjs'),driver,{flag:'wx'})
  const {step,makeDriver,cloneDriver,metrics}=await import(pathToFileURL(join(dir,'driver.mjs')))
  const rows=[], forks=[], differences=[], snapshots=[]
  const choose=(d,index)=>{
    const cmd={type:'choose',index}
    const r=core.dispatchCommand(d.s,cmd,content)
    assert.equal(r.error,null)
    d.s=r.state
    d.trace.push(cmd)
  }
  function branch(d,index) {
    const b=cloneDriver(d)
    b.trace=[]
    b.o.fork=false
    const job=d.s.pending.job
    choose(b,index)
    assert.equal(b.s.absoluteSlot,d.s.absoluteSlot+1)
    const frame=s=>({slot:s.absoluteSlot,liquid:core.liquidCash(s),cash:s.cash,
      mood:s.jobs.find(j=>j.id===job).team.map(m=>s.actors.find(a=>a.id===m.character).mood),
      work:s.jobs.find(j=>j.id===job).progress,status:s.jobs.find(j=>j.id===job).status,bankrupt:s.bankrupt})
    const atChoice=frame(b.s), end=b.s.absoluteSlot+28
    while(b.s.absoluteSlot<end&&!b.s.bankrupt) if(step(b)==='end') break
    assert(b.s.bankrupt||b.s.absoluteSlot===end)
    return {atChoice,end:frame(b.s),score:core.liquidCash(b.s)-(b.s.bankrupt?20000:0),traceHash:hash(b.trace)}
  }
  for(const strategy of ['random','value','always','energy60']) for(let seed=1;seed<=100;seed++){
    const d=makeDriver(content,seed,strategy==='random'?'random':'value',{
      overtime:['random','value'].includes(strategy)?'none':strategy,fork:strategy==='always'})
    d.trace=[]
    let crisis=null,low=0,days=0,first=null
    const key=strategy+'/'+seed
    const prev=seen.get(key)
    const frames=[]
    while(d.s.absoluteSlot<240&&!d.s.bankrupt) {
      const before=d.s.absoluteSlot
      const action=step(d)
      if(action==='fork') {
        const {card,job}=d.s.pending
        assert.equal(card,'tip')
        const team=d.s.jobs.find(j=>j.id===job).team
        const actors=team.map(m=>d.s.actors.find(a=>a.id===m.character))
        const mood=Math.min(...actors.map(a=>a.mood))
        if(mood<50) {
          const accept=branch(d,0),decline=branch(d,1)
          forks.push({seed,slot:d.s.absoluteSlot,job,mood,accept,decline,team:actors.map(a=>[a.id,a.energy,a.mood]),
            status:visible(d.s),prefixHash:hash(d.trace)})
        }
        choose(d,0)
      }
      const s=d.s
      if(!crisis&&s.crises.length)crisis={slot:s.crises[0],observed:s.absoluteSlot,cash:s.cash,liquid:core.liquidCash(s)}
      if(s.absoluteSlot!==before&&s.absoluteSlot%4===0) {
        days+=s.actors.length
        low+=s.actors.filter(a=>a.mood<5).length
      }
      const v=visible(s)
      const frame={slot:s.absoluteSlot,cmdCount:d.trace.length,...v}
      if(!first&&prev&&JSON.stringify(prev[frames.length])!==JSON.stringify(frame)) {
        first={strategy,seed,index:frames.length,m5:prev[frames.length],actual:frame,prefix:d.trace.slice()}
        differences.push(first)
      }
      frames.push(frame)
      if(action==='end')break
    }
    if(!prev)seen.set(key,frames)
    const r=metrics(d,60)
    rows.push({strategy,seed,chapter:r.chapterLiquid,solvent:r.chapterSolvent,bankrupt:r.bankrupt,crisis,liquid:r.liquid,
      income:r.income14,low,days,ot:r.ot,traceHash:hash(d.trace),clarifications:d.trace.filter(x=>x.type==='clarify').length,
      retainedAccepted:d.s.jobs.filter(j=>j.advance>0&&j.clarifyingUntil&&d.trace.some(x=>x.type==='accept'&&x.job===j.id)&&
        d.s.ledger.some(l=>l.reason==='advance:'+j.id&&l.slot-j.posted>=4)).length})
    if(first&&seed===1)snapshots.push(first)
  }
  const group=pred=>{
    const f=forks.filter(pred)
    const wins=t=>f.filter(r=>r.decline.score-r.accept.score>t).length
    const losses=t=>f.filter(r=>r.accept.score-r.decline.score>t).length
    return {strict:[wins(0),losses(0),f.length-wins(0)-losses(0)],m5:[wins(1),losses(1),f.length-wins(1)-losses(1)]}
  }
  const groups=[group(()=>true),group(f=>f.mood===0),group(f=>f.mood>0&&f.mood<25),group(f=>f.mood>=25)]
  if(sha===m5)assert.deepEqual(groups.slice(1).map(g=>g.m5),Object.values(historical.tipBuckets).map(({d,a,t})=>[d,a,t]))
  if(sha===source)assert.deepEqual(forks.map(({seed,slot,job,mood,accept,decline})=>({seed,slot,job,mood,accept:accept.score,decline:decline.score})),training.forks)
  const summary={}
  for(const strategy of new Set(rows.map(r=>r.strategy))) {
    const selected=rows.filter(r=>r.strategy===strategy)
    const sum=k=>selected.reduce((n,r)=>n+Number(r[k]),0)
    summary[strategy]={bankrupt:sum('bankrupt'),solvent:sum('solvent'),firstCrises:selected.filter(r=>r.crisis).length,
      lowMood:sum('low')/sum('days'),income14:sum('income')/100,ot:sum('ot'),clarifications:sum('clarifications'),
      retainedAccepted:sum('retainedAccepted'),changed: differences.filter(r=>r.strategy===strategy).length}
  }
  versions.push({sha,engineVersion:core.engineVersion,summary,groups,snapshots,
    earliest:differences.sort((a,b)=>a.actual.slot-b.actual.slot||a.seed-b.seed)[0]??null,rows,forks})
}
console.log(JSON.stringify({scope:'training 1-100, archived cores, visible divergence vs M5; rows are per-run diagnostics',
  fixedPaths:fixed,hash:hash(content),rules:hashRules(content),versions}))
