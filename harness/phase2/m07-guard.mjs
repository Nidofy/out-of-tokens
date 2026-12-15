// No runner import. These checks can be exercised using only the 1–100 calibration.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
export const sha=bytes=>createHash('sha256').update(bytes).digest('hex')
export const range={first:7001,last:8000,pairedThrough:7200}
export const authority='docs/PHASE2_M6_ASTRA_PERSISTENT_PROMPT.md'
export const limits={
  scope:'M0.7 Phase 2 only, loadContent (m0.6-1). No office-2 or M6 balance claim.',
  policy:4,days:60,range,main:['value','greedy','random','no-clarify','clear-only'],
  coupled:'same seeds. Reuse main value and random. Seven fixed variants on first 200 only.',
  chapter:'after settling slot 56, before next command. cash - active advances - loan >= 0 and not bankrupt',
  mainGates:{chapterSurvival:'value >= 75%, leads greedy and random each by >= 30 pp',
    randomRisk:'60 days bankrupt 40–70% inclusive',characterCoverage:'4 value service shares each >= 3%',
    clarification:'>=30 closed novice each, no-clarify breach rate > 2 * value breach rate'},
  checks:{income:'sum advance/delivery/breach at slots <56, energy60 / none - 1 <= 10%',
    overwork:'always income < energy60',night:'night 60-day bankruptcy > none',
    tip:'actual always-policy tip with team min mood <50, choose separately then 28 slots or bankrupt. Liquid minus 20000 if bankrupt. Strict decline wins >=25% of >=30 including ties.'},
  diagnostics:'days 14–21 sustained solvency, old cash, tolerance 1, mood bins, crisis, attendance and failure prefixes',
  p2:'rescue >0 and random-loan bankruptcy 30–70%, solo niche >=100/1000. Report separately.',
  failure:'One exclusive run. Flush claim before computation. Keep failures. If interrupted, commit diagnosis and journal SHA, skip every prior claim. No replacement, gaps fail. No tuning or reusing this queue.'
}
export function trained(calibration,training,web){
  assert.equal(calibration.training,true)
  assert.deepEqual(calibration.range,{first:1,last:100,pairedThrough:100})
  assert.equal(calibration.claimed,100)
  assert.equal(calibration.completed,100)
  assert.equal(calibration.passed,true)
  assert.equal(calibration.mainRuns,500)
  assert.equal(calibration.calibration,500)
  assert.equal(calibration.traces,1200)
  assert.deepEqual(calibration.identity.strategies,limits.main)
  assert.equal(calibration.identity.strategy,limits.policy)
  assert.equal(calibration.identity.days,limits.days)
  assert.match(training.scope,/training only/)
  const {scope,...actual}=training
  for(const [k,v] of Object.entries(actual))assert.deepEqual(calibration[k],v,k)
  for(const k of ['mainGates','checks']){
    assert.deepEqual(Object.keys(training[k]).sort(),Object.keys(limits[k]).sort())
    assert(Object.values(training[k]).every(v=>v===true))
  }
  assert.equal(web.length,3)
  for(const verdict of web)assert(verdict.pass===true&&verdict.complete===true)
  assert.equal(web[0].samples.length,36)
  for(const [i,v] of web.slice(1).entries()){
    assert.equal(v.windows.length,60)
    assert.equal(v.inspection.version,i===0?'current':'c68541d')
    assert(v.inspection.duration>=600000&&v.inspection.valid)
  }
}
// Prefix validation for T0 recovery. A missing completion can never unlock a claim.
export function prefix(text,bounds){
  assert(text.endsWith('\n'))
  const claims=[],done=[],lost=[]
  let active=null
  for(const line of text.trimEnd().split('\n')){
    const r=JSON.parse(line)
    assert.equal(r.attempt,1)
    if(r.event==='claim'){
      assert.equal(active,null)
      assert.equal(r.seed,bounds.first+claims.length)
      assert(r.seed<=bounds.last)
      active=r.seed
      claims.push(active)
    }else{
      assert(active!==null&&r.seed===active)
      if(r.event==='complete'){
        assert.match(r.sha256,/^[a-f0-9]{64}$/)
        assert(Number.isSafeInteger(r.bytes)&&r.bytes>0)
        done.push(r)
      }else{
        assert.equal(r.event,'failed')
        lost.push(r.seed)
      }
      active=null
    }
  }
  if(active!==null)lost.push(active)
  const next=bounds.first+claims.length
  return {claimed:claims.length,done,lost,next:next>bounds.last?null:next}
}
