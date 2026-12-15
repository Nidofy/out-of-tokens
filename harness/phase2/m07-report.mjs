// Reads the journal and compressed observations. This file never starts a bot.
import {readFileSync,readdirSync} from 'node:fs'
import {join} from 'node:path'
import {gunzipSync} from 'node:zlib'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {summarize,gates} from '../../apps/sim-cli/src/report.ts'
import {strategies} from '../../apps/sim-cli/src/bot.ts'
import {hash} from '../../packages/oot-persistence/dist/index.js'

const read=p=>JSON.parse(readFileSync(p,'utf8'))
const [root]=process.argv.slice(2)
assert.equal(process.argv.length,3)
const {identity,training,range}=read(join(root,'run.json'))
const {engineVersion,contentVersion,contentHash,rulesHash}=identity
assert.deepEqual(identity.strategies,strategies)
const {first,last,pairedThrough}=range
assert.deepEqual(range,training?{first:1,last:100,pairedThrough:100}:{first:7001,last:8000,pairedThrough:7200})
const journal=readFileSync(join(root,'journal.jsonl'),'utf8')
assert(journal.endsWith('\n'))
const claimed=new Set(), done=new Map()
for(const row of journal.trimEnd().split('\n').map(line=>JSON.parse(line))){
  assert(Number.isInteger(row.seed)&&row.seed>=first&&row.seed<=last)
  if(row.event==='claim'){
    assert(!claimed.has(row.seed),'duplicate claim')
    claimed.add(row.seed)
  }else{
    assert.equal(row.event,'complete')
    assert(claimed.has(row.seed)&&!done.has(row.seed))
    done.set(row.seed,row)
  }
}
assert.equal(done.size,last-first+1,'partial or consumed without result')
assert.equal(readdirSync(join(root,'records')).length,done.size)
const rows=Object.fromEntries(strategies.map(name=>[name,[]]))
const groupsByMode={none:[],random:[],...Object.fromEntries(Object.keys(identity.pairedModes).map(name=>[name,[]]))}
const forks=[],prefixes=[],firstCrises=Object.fromEntries(strategies.map(name=>[name,[]]))
let traces=0,commands=0,pairedCommands=0,solo=0,paidSolo=0,allTips=0,calibration=0
const failures={solvency:[],sustained:[],randomBankruptcy:[],tip:[]}
for(let seed=first;seed<=last;seed++){
  const bytes=readFileSync(join(root,'records',seed+'.json.gz'))
  assert.equal(bytes.length,done.get(seed).bytes)
  assert.equal(createHash('sha256').update(bytes).digest('hex'),done.get(seed).sha256)
  const r=JSON.parse(gunzipSync(bytes))
  assert.equal(r.seed,seed)
  assert.equal(r.paired,seed<=pairedThrough)
  assert.deepEqual(r.calibrated,training?strategies:[])
  calibration+=r.calibrated.length
  const names=[...strategies,...(r.paired?Object.keys(identity.pairedModes):[])]
  assert.deepEqual(Object.keys(r.runs),names)
  for(const name of names){
    const rec=r.runs[name],f=rec.facts,m=rec.metrics
    traces++
    commands+=rec.commands.length
    assert.equal(hash(rec.commands),f.commandsHash)
    assert.equal(rec.stateHash,f.stateHash)
    const end=f.chapter
    assert(end.slot===56||end.bankrupt)
    assert.equal(f.chapterSolvent,end.slot===56&&!end.bankrupt&&end.liquid>=0)
    assert.equal(end.liquid,Math.round(100*(end.cash-end.loan-end.advances))/100)
    assert.equal(f.sustainedSolvent,Array.from({length:8},(_,k)=>k*4+56).every(slot=>f.snaps.some(d=>d.slot===slot&&!d.bankrupt&&d.liquid>=0)))
    if(strategies.includes(name)) {
      assert.equal(m.seed,seed)
      assert.equal(m.strategy,name)
      assert.equal(m.days,60)
      for(const key of ['bankrupt','slots','chapterCash','chapterLiquid','chapterBankrupt','chapterSolvent','sustainedSolvent','outOfTokens'])
        assert.equal(f[key],m[key])
      rows[name].push(m)
      if(f.firstCrisis)firstCrises[name].push({seed,...f.firstCrisis})
    }
    if(name==='value'){
      solo+=f.solos.length
      paidSolo+=f.paidSolos.length
      if(!f.chapterSolvent)failures.solvency.push([seed,end.prefix])
      if(!f.sustainedSolvent)failures.sustained.push(seed)
    }
    if(name==='random'&&f.bankrupt)failures.randomBankruptcy.push(seed)
    if(!r.paired)continue
    const mode=name==='value'?'none':name
    if(mode in groupsByMode)groupsByMode[mode].push({seed,...f})
    if(name==='always') {
      allTips+=rec.tips.length
      for(const t of rec.tips){
        assert.equal(Math.min(...t.moods.map(x=>x[1])),t.mood)
        assert.deepEqual(rec.commands[t.prefix],{type:'choose',index:0})
        if(t.mood>=50){assert(!t.accept&&!t.decline);continue}
        const {slot,job,mood,prefix}=t
        for(const [i,b] of [t.accept,t.decline].entries()){
          assert.deepEqual(b.commands[0],{type:'choose',index:i})
          assert(b.bankrupt?b.slot<=slot+29:b.slot===slot+29)
          assert.equal(b.score,Math.round(100*(b.cash-b.loan-b.advances))/100-(b.bankrupt?20000:0))
          pairedCommands+=b.commands.length
        }
        const accept=t.accept.score,decline=t.decline.score
        forks.push({seed,slot,job,mood,accept,decline})
        prefixes.push([seed,prefix,t.stateHash])
        if(decline<=accept)failures.tip.push([seed,prefix,slot,job,mood,decline-accept])
      }
    }
  }
}
const main=strategies.flatMap(s=>rows[s]), summary=summarize(main), mainGates=gates(summary)
const count=(name,key)=>rows[name].filter(r=>r[key]).length
const n=last-first+1,cs=name=>count(name,'chapterSolvent')
const value=summary[0],no=summary.find(s=>s.strategy==='no-clarify')
const total=Object.values(value.participation).reduce((a,b)=>a+b,0)
const integerCheck={chapterSurvival:cs('value')*4>=3*n&&['greedy','random'].every(x=>(cs('value')-cs(x))*10>=3*n),
  randomRisk:count('random','bankrupt')*10>=4*n&&count('random','bankrupt')*10<=7*n,
  characterCoverage:Object.keys(value.participation).length===4&&Object.values(value.participation).every(v=>100*v>=3*total),
  clarification:no.noviceClosed>=30&&value.noviceClosed>=30&&no.noviceBreached*value.noviceClosed>2*value.noviceBreached*no.noviceClosed}
assert.deepEqual(mainGates,integerCheck)
const stats=(a,key)=>a.reduce((v,r)=>v+Number(r[key]),0)/a.length
const groups={},diagnostics={}
for(const [mode,a] of Object.entries(groupsByMode)){
  assert.equal(a.length,pairedThrough-first+1)
  const result={income14:stats(a,'income14'),chapterCash:stats(a,'chapterCash'),bankruptcy60:stats(a,'bankrupt')}
  if(['none','energy60','always','night'].includes(mode))groups[mode]=result
  const attendance=a.flatMap(r=>r.attendance)
  diagnostics[mode]={...result,n:a.length,chapterLiquid:stats(a,'chapterLiquid'),sustained:stats(a,'sustainedSolvent'),
    firstCrisis:a.filter(r=>r.firstCrisis).length,loanRuns:a.filter(r=>r.loans.length).length,
    orders14:attendance.length,lowMoodBeforeShift:attendance.filter(x=>x[3]<40).length,
    lowMoodAfterShift:attendance.filter(x=>x[4]<40).length,energyBelow60:attendance.filter(x=>x[2]<60).length}
}
const loan=groupsByMode['random-loan'],random=groupsByMode.random
const rescued=loan.filter((r,i)=>!r.bankrupt&&random[i].bankrupt).map(r=>r.seed)
const harmed=loan.filter((r,i)=>r.bankrupt&&!random[i].bankrupt).map(r=>r.seed)
const loanRate=stats(loan,'bankrupt')
const p2={loanRate,rescued,harmed,loan:loanRate>=.30&&loanRate<=.70&&rescued.length>0,
  solo,paidSolo,target:n/10,niche:solo>=n/10,paidNiche:paidSolo>=n/10}
function counts(a,tol=0){
  const decline=a.filter(r=>r.decline-r.accept>tol).length,accept=a.filter(r=>r.accept-r.decline>tol).length
  return {n:a.length,decline,accept,tie:a.length-decline-accept,share:a.length?decline/a.length:null}
}
const strict=counts(forks), byMood=[counts(forks.filter(f=>f.mood===0)),counts(forks.filter(f=>f.mood>0&&f.mood<25)),counts(forks.filter(f=>f.mood>=25))]
const {none,energy60,always,night}=groups
const gain=k=>none[k]?energy60[k]/none[k]-1:null
const checks={income:none.income14>0&&gain('income14')<=.10,overwork:always.income14<energy60.income14,
  night:night.bankruptcy60>none.bankruptcy60,tip:strict.n>=30&&strict.decline*4>=strict.n}
const base={engineVersion,contentVersion,contentHash,rulesHash,mainRuns:main.length,mainGates,summary,groups,
  incomeGain:gain('income14'),legacyCashGain:gain('chapterCash'),strict,historicM5Tolerance1:counts(forks,1),byMood,checks,forks}
if(training){
  const entry='harness/m07/phase2-a0a123a-24ab4751444a4b988342392a61fe6bfe/e5/'
  const {scope,...expected}=read(entry+'training.json')
  assert.match(scope,/training only/)
  assert.deepEqual(main,read(entry+'main/batch.json'))
  assert.deepEqual(base,expected)
}
const passed=Object.values({...mainGates,...checks}).every(Boolean)
console.log(JSON.stringify({training,range,passed,identity,claimed:claimed.size,completed:done.size,
  journalSha256:createHash('sha256').update(journal).digest('hex'),
  traces,calibration,commands,pairedCommands,allTips,integerCheck,...base,p2,diagnostics,
  prefixes,failures,firstCrises},null,2))
if(!passed)process.exitCode=1
