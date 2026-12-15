// A02/A03. No real saves, no product fixtures injected into either natural campaign.
// Optional argument is a previous JSON report for strict, per-command projection comparison.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {loadFullContent} from '../../packages/oot-content/dist/index.js'
import {engineVersion,createInitialState,dispatchCommand,liquidCash,chapterGoal,getViewModel} from '../../packages/oot-core/dist/index.js'
import {save,restore,hash,hashRules,extractMigrationSnapshot,applyMigrationSnapshot} from '../../packages/oot-persistence/dist/index.js'
const c=loadFullContent()
const prior=process.argv[2]?JSON.parse(readFileSync(process.argv[2],'utf8')):null
const versioned=s=>{const {engineVersion,contentVersion,...other}=s;return hash(other)}
function send(s,cmd) {
  const r=dispatchCommand(s,cmd,c)
  assert.equal(r.error,null,JSON.stringify({slot:s.absoluteSlot,cmd,error:r.error}))
  return r
}
const streams=s=>({...s.rng,clarify:s.campaign.clarifyRng})
function frame(s,events) {
  assert(!Object.hasOwn(s.campaign,'city'))
  return {slot:s.absoluteSlot,chapter:s.campaign.chapter,state:hash(s),projection:versioned(s),events:hash(events),
    rng:streams(s),ledger:hash(s.ledger),resources:hash(s.resources)}
}
function bundled(seed,commands,s) {
  const text=save(c,seed,commands,s)
  assert.deepEqual(hash(restore(c,text).state),hash(s))
  const v=JSON.parse(text)
  const wrong={...v,engineVersion:engineVersion==='0.16.0'?'0.15.0':'0.16.0'}
  assert.throws(()=>restore(c,JSON.stringify(wrong)),/INCOMPATIBLE_SAVE/)
  return hash(v)
}
const traces={}, final={}, differences=[]
function run(id,seed,commands,fixture) {
  let s=createInitialState(c,seed)
  const steps=[frame(s,[])], hits={}, receipts=[], previous=prior?.traces[id]
  if(previous)assert.equal(hash(commands),previous.commandsHash)
  for(const [i,cmd] of commands.entries()){
    const before=s, r=send(s,cmd)
    s=r.state
    steps.push(frame(s,r.events))
    for(const key of [cmd.type,...r.events.map(e=>e.type)])hits[key]=(hits[key]??0)+1
    if(s.absoluteSlot===56&&before.absoluteSlot===55){
      assert(s.debtPaid)
      assert.equal(s.ledger.filter(l=>l.reason==='inherited-debt').length,1)
      assert.equal(s.ledger.filter(l=>l.reason==='weekly').length,2)
    }
    if(s.absoluteSlot!==before.absoluteSlot&&s.absoluteSlot%4===0&&cmd.type!=='restart'){
      assert.equal(s.jobs.filter(j=>j.posted===s.absoluteSlot&&j.id.startsWith(s.absoluteSlot+'-')&&j.status==='posted').length,5)
      assert.notEqual(before.rng.board,s.rng.board)
    }
    if(cmd.type==='choose'||cmd.type==='rework'||cmd.type==='restart'||cmd.action==='chapter'||
      (before.absoluteSlot!==s.absoluteSlot&&s.absoluteSlot%28===0)){
      receipts.push({through:i+1,slot:s.absoluteSlot,kind:cmd.action??cmd.type,card:before.pending?.card,
        chapter:s.campaign.chapter,liquid:liquidCash(s),debtPaid:s.debtPaid,bankrupt:s.bankrupt,
        ledger:s.ledger.slice(before.ledger.length),events:r.events.map(e=>e.type)})
    }
  }
  if(fixture){
    assert.equal(s.campaign.chapter,2)
    assert(s.campaign.projects.incubator.completed)
    assert.deepEqual(s.campaign.completed,[0,1])
    for(const key of ['clarify','choose','rework','WeekEnd','DayEnd','deliver'])assert(hits[key]>0,key)
    // The historic fixture is immutable. Check its original complete hash even after a version bump.
    assert.equal(hash({...s,engineVersion:'0.16.0',contentVersion:'office-2'}),fixture.stateHash)
  } else {
    assert.equal(hits.restart,1)
    assert.equal(s.runs,2)
    assert.equal(s.absoluteSlot,1)
  }
  let changedStates=0
  if(previous) {
    assert.equal(previous.steps.length,steps.length)
    for(const [i,actual] of steps.entries()){
      const {state,...a}=actual, {state:oldState,...b}=previous.steps[i]
      if(state!==oldState)changedStates++
      if(hash(a)!==hash(b))differences.push({id,through:i,command:commands[i-1],actual:a,expected:b})
    }
  }
  traces[id]={seed,commandsHash:hash(commands),commands,steps,hits,receipts,saveHash:bundled(seed,commands,s),
    final:hash(s),liquid:liquidCash(s),originalHash:fixture?.stateHash,changedStates}
  final[id]=s
}
for(const id of ['build-2','guide-1']) {
  const f=JSON.parse(readFileSync('apps/sim-cli/fixtures/commission-natural-'+id+'.json','utf8'))
  assert.equal(f.commands.length,id==='build-2'?529:419)
  run(id,f.seed,f.commands,f)
}
const advance={type:'advance'}
run('restart',3,[...Array(80).fill(advance),{type:'restart'},advance])
const base=final['build-2']
const bid=id=>({type:'campaign',action:'bid',id,target:'budget'})
const outcomes={}
for(const [id,won] of [['124-2',true],['124-1',false]]) {
  const state=send(base,bid(id)).state
  const record=state.campaign.finale.bids.at(-1)
  assert.equal(record.won,won)
  assert.equal(state.cash,Math.round((base.cash-60)*100)/100)
  const dup=dispatchCommand(state,bid(id),c)
  assert.equal(dup.error,'BID_LOCKED')
  assert.equal(dup.state,state)
  assert.deepEqual(dup.events,[])
  const accepted=dispatchCommand(state,{type:'accept',job:id},c)
  assert.equal(accepted.error,won?null:'NOT_POSTED')
  const funding=accepted.state.jobs.find(j=>j.id===id).advance
  if(won)assert(funding>0)
  assert.equal(liquidCash(accepted.state),liquidCash(state))
  const commands=[...traces['build-2'].commands,bid(id),...(won?[{type:'accept',job:id}]:[])]
  const full=accepted.state, snap=extractMigrationSnapshot(full), legacy=applyMigrationSnapshot(c,snap)
  assert(!Object.hasOwn(snap.campaign,'bids')&&!Object.hasOwn(snap.campaign,'finale'))
  assert.equal(legacy.campaign.finale.bids.length,0)
  assert.equal(legacy.campaign.projects.incubator,undefined)
  assert.deepEqual(legacy.campaign.completed,[0,1])
  assert.equal(legacy.absoluteSlot,0)
  // Artificial boundary fixture, separate from natural chapter progress. Hold other conditions constant.
  const boundary=structuredClone(state)
  Object.assign(boundary.campaign,{chapter:3,completed:[0,1,2],chapterStarted:boundary.absoluteSlot})
  boundary.reputation=20
  boundary.campaign.hardware.network=2
  const decision=s=>{
    const ready=chapterGoal(s,c).ready
    assert.equal(getViewModel(s,c).chapterGoal.ready,ready)
    const r=dispatchCommand(s,{type:'campaign',action:'chapter',id:'next'},c)
    assert.equal(r.error,ready?null:'CHAPTER_LOCKED')
    return {ready,error:r.error,chapter:r.state.campaign.chapter}
  }
  const original=decision(boundary)
  assert.equal(original.ready,won)
  const withoutBids=decision(applyMigrationSnapshot(c,extractMigrationSnapshot(boundary)))
  assert.equal(withoutBids.ready,false)
  outcomes[won?'win':'loss']={base:'build-2',suffix:commands.slice(traces['build-2'].commands.length),record,
    saveHash:bundled(base.seed,commands,full),advance:funding,strict:hash(full),snapshotHash:hash(snap),
    cash:full.cash,liquid:liquidCash(full),inheritedLiquid:liquidCash(legacy),completed:legacy.campaign.completed,
    bidsAfterProjection:legacy.campaign.finale.bids,originalProject:full.campaign.projects.incubator,
    projectedProjects:legacy.campaign.projects,officeRevision:[full.campaign.office.revision,legacy.campaign.office.revision],
    controlledChapter3:{original,withoutBids}}
}
const debtCommands=[...Array(55).fill(advance),{type:'loan',amount:1000}]
let debt=createInitialState(c,3)
for(const cmd of debtCommands)debt=send(debt,cmd).state
const after=send(debt,advance).state, migrated=applyMigrationSnapshot(c,extractMigrationSnapshot(debt))
const charges=after.ledger.slice(debt.ledger.length)
assert.deepEqual(charges.map(l=>[l.reason,l.amount]),[['weekly',-2300],['loan-interest',-50],['inherited-debt',-8000]])
assert.equal(migrated.loan,0)
assert.equal(migrated.absoluteSlot,0)
const debtCase={seed:3,commands:debtCommands,saveHash:bundled(3,debtCommands,debt),charges,
  states:[debt,after,migrated].map(s=>({hash:hash(s),slot:s.absoluteSlot,loan:s.loan,cash:s.cash,liquid:liquidCash(s),paid:s.debtPaid}))}
console.log(JSON.stringify({engineVersion,version:c.version,contentHash:hash(c),rulesHash:hashRules(c),traces,
  A03:{outcomes,debtCase},projectionComparedWith:prior?.engineVersion??null,differences}))
assert.equal(differences.length,0,'Unexpected trajectory changes. Inspect differences in stdout.')
