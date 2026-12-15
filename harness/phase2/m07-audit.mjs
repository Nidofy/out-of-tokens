// Independent read-only arithmetic. No game, rule, bot, runner or report import.
// Only the already recorded observations are processed. Money here is in cents.
import assert from 'node:assert/strict'
import {readFileSync,readdirSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {createHash} from 'node:crypto'
import {join} from 'node:path'
const [root,report]=process.argv.slice(2)
assert.equal(process.argv.length,4)
const read=p=>JSON.parse(readFileSync(p,'utf8'))
const sum=buf=>createHash('sha256').update(buf).digest('hex')
const cents=x=>{const n=Math.round(100*x);assert(Math.abs(x-n/100)<1e-6);return n}
const result=read(report),meta=read(join(root,'run.json'))
assert.deepEqual(result.identity,meta.identity)
assert.equal(result.training,meta.training)
const n=meta.training?100:1000,first=meta.training?1:7001,pairs=meta.training?100:200
const main=['value','greedy','random','no-clarify','clear-only']
const extra=['energy60','always','night','ahead','energy-ahead','random-loan','skilled']
assert.deepEqual(meta.range,{first,last:first+n-1,pairedThrough:first+pairs-1})
assert.deepEqual(result.range,meta.range)
const journal=readFileSync(join(root,'journal.jsonl'))
assert.equal(sum(journal),result.journalSha256)
const events=journal.toString().trimEnd().split('\n').map(s=>JSON.parse(s))
assert.equal(events.length,2*n)
assert.equal(readdirSync(join(root,'records')).length,n)
const rows=Object.fromEntries(main.map(k=>[k,{solvent:0,continuous:0,bankrupt:0,closed:0,breached:0}]))
const service={},income={value:0,energy60:0,always:0,night:0},cash={...income},risk={...income}
const tips={events:0,eligible:0,decline:0,accept:0,tie:0}
const loan={bankrupt:0,rescued:[],harmed:[]}
let commands=0,branches=0,solo=0,paidSolo=0
function liquid(end){
  const amount=cents(end.cash)-cents(end.loan)-cents(end.advances)
  assert.equal(amount,cents(end.liquid))
  return amount
}
for(let i=0;i<n;i++){
  const seed=first+i,a=events[2*i],b=events[2*i+1]
  assert.deepEqual([a.seed,a.event,b.seed,b.event],[seed,'claim',seed,'complete'])
  const buf=readFileSync(join(root,'records',seed+'.json.gz'))
  assert.equal(buf.length,b.bytes)
  assert.equal(sum(buf),b.sha256)
  const row=JSON.parse(gunzipSync(buf)),runs=row.runs
  assert.equal(row.seed,seed)
  assert.equal(row.paired,i<pairs)
  assert.deepEqual(Object.keys(runs),i<pairs?[...main,...extra]:main)
  for(const [mode,trace] of Object.entries(runs)){
    commands+=trace.commands.length
    const {metrics:m,facts:f}=trace
    const end=f.chapter
    assert.deepEqual(trace.stateHash,f.stateHash)
    assert(end.prefix<=trace.commands.length&&(end.slot===56||end.bankrupt))
    const net=liquid(end)
    assert.equal(f.chapterSolvent,net>=0&&!end.bankrupt&&end.slot===56)
    liquid(f.final)
    if(!main.includes(mode))continue
    assert.equal(m.strategy,mode)
    assert.equal(m.seed,seed)
    assert.equal(m.days,60)
    const agg=rows[mode]
    agg.solvent+=Number(net>=0&&!end.bankrupt&&end.slot===56)
    agg.continuous+=Number([56,60,64,68,72,76,80,84].every(slot=>f.snaps.some(d=>d.slot===slot&&!d.bankrupt&&liquid(d)>=0)))
    agg.bankrupt+=Number(f.final.bankrupt)
    agg.closed+=m.noviceClosed
    agg.breached+=m.noviceBreached
    if(mode==='value')for(const [id,k] of Object.entries(m.participation))service[id]=(service[id]??0)+k
  }
  solo+=runs.value.facts.solos.length;paidSolo+=runs.value.facts.paidSolos.length
  if(i>=pairs)continue
  for(const mode in income){
    const f=runs[mode].facts
    income[mode]+=cents(f.income14)
    cash[mode]+=cents(f.chapterCash)
    risk[mode]+=Number(f.final.bankrupt)
  }
  const withLoan=runs['random-loan'].facts.final.bankrupt,base=runs.random.facts.final.bankrupt
  loan.bankrupt+=Number(withLoan)
  if(base&&!withLoan)loan.rescued.push(seed)
  if(!base&&withLoan)loan.harmed.push(seed)
  for(const e of runs.always.tips){
    tips.events++
    assert.equal(e.mood,Math.min(...e.moods.map(m=>m[1])))
    if(e.mood>=50){assert(!e.accept&&!e.decline);continue}
    const p=result.prefixes[tips.eligible++]
    assert.deepEqual(p,[seed,e.prefix,e.stateHash])
    const score=(obs,index)=>{
      assert.deepEqual(obs.commands[0],{type:'choose',index})
      assert(obs.bankrupt?obs.slot<=e.slot+29:obs.slot===e.slot+29)
      branches+=obs.commands.length
      const value=liquid(obs)-(obs.bankrupt?2000000:0)
      assert.equal(value,cents(obs.score))
      return value
    }
    const diff=score(e.decline,1)-score(e.accept,0)
    tips[diff>0?'decline':diff<0?'accept':'tie']++
  }
}
assert.equal(result.claimed,n)
assert.equal(result.completed,n)
assert.equal(result.traces,n*5+pairs*7)
assert.equal(result.commands,commands)
assert.equal(result.pairedCommands,branches)
for(const k of main){
  const x=result.summary.find(y=>y.strategy===k),a=rows[k]
  assert.deepEqual([x.runs,x.chapterSolvent,x.sustainedSolvent,x.bankruptcy,x.noviceClosed,x.noviceBreached],
    [n,a.solvent/n,a.continuous/n,a.bankrupt/n,a.closed,a.breached])
}
assert.deepEqual(service,result.summary[0].participation)
assert.deepEqual([tips.events,tips.eligible,tips.decline,tips.accept,tips.tie],
  [result.allTips,result.strict.n,result.strict.decline,result.strict.accept,result.strict.tie])
assert.deepEqual([loan.rescued,loan.harmed,loan.bankrupt/pairs,solo,paidSolo],
  [result.p2.rescued,result.p2.harmed,result.p2.loanRate,result.p2.solo,result.p2.paidSolo])
for(const name in income){
  const r=result.groups[name==='value'?'none':name]
  assert.equal(income[name],cents(r.income14*pairs))
  assert.equal(cash[name],cents(r.chapterCash*pairs))
  assert.equal(r.bankruptcy60,risk[name]/pairs)
}
const v=rows.value,nc=rows['no-clarify'],total=Object.values(service).reduce((x,y)=>x+y,0)
const mainGates={chapterSurvival:v.solvent*100>=75*n&&10*(v.solvent-Math.max(rows.random.solvent,rows.greedy.solvent))>=3*n,
  randomRisk:rows.random.bankrupt*10>=4*n&&rows.random.bankrupt*10<=7*n,
  characterCoverage:total>0&&Object.keys(service).length===4&&Math.min(...Object.values(service))*100>=3*total,
  clarification:Math.min(v.closed,nc.closed)>=30&&v.closed*nc.breached>2*v.breached*nc.closed}
const checks={income:income.value>0&&income.energy60*10<=income.value*11,
  overwork:income.always<income.energy60,night:risk.night>risk.value,tip:tips.eligible>=30&&tips.decline*4>=tips.eligible}
assert.deepEqual({mainGates,checks},{mainGates:result.mainGates,checks:result.checks})
const passed=Object.values({...mainGates,...checks}).every(Boolean)
assert.equal(result.passed,passed)
console.log(JSON.stringify({scope:'read-only integer recount; exit 0 means consistent, not necessarily passed',
  training:meta.training,range:meta.range,reportSha256:sum(readFileSync(report)),journalSha256:sum(journal),
  passed,mainGates,checks,n,pairs,commands,branches,rows,service,total,incomeCents:income,chapterCashCents:cash,risk,
  tips,loan,solo,paidSolo},null,2))
