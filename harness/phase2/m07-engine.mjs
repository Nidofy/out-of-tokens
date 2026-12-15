// Only the training runner and the sealed one-shot runner call this module.
// Replay is command-only. There is never a second policy run for a diagnostic.
import assert from 'node:assert/strict'
import {registerHooks} from 'node:module'
import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
import {runBot,strategies} from '../../apps/sim-cli/src/bot.ts'
import {createInitialState,dispatchCommand,liquidCash,engineVersion} from '../../packages/oot-core/dist/index.js'
import {loadContent} from '../../packages/oot-content/dist/index.js'
import {hash,hashRules,restore,save} from '../../packages/oot-persistence/dist/index.js'

const days=60, c=loadContent()
assert(!c.campaign)
assert.equal(c.version,'m0.6-1')
assert.equal(engineVersion,'0.16.4')
const choices=c.events.find(e=>e.id==='tip').choices
assert.equal(choices.length,2)
assert.match(choices[0].label,/^接受/)
assert.match(choices[1].label,/^拒绝/)
assert(choices.every(x=>x.cost===0))
export const digest=b=>createHash('sha256').update(b).digest('hex')
const url=new URL('../m07/opus-lib.mjs?phase2trace',import.meta.url)
const original=readFileSync(url,'utf8').replaceAll('\r\n','\n')
assert.equal(digest(original),'471f2fa79f5ec2ebd05eba754e229817d6ee7cad8f3f499ef5819fb5ac8a6a34')
// Insert a single observation at dispatch. Scope this ESM hook to one local import.
const point='const send = cmd => {'
assert.equal(original.split(point).length,2)
const traced=original.replace(point,point+' d.commands.push(cmd);')
const hook=registerHooks({load(id,context,next){
  return id===url.href?{format:'module',shortCircuit:true,source:traced}:next(id,context)
}})
const policy=await import(url.href).finally(()=>hook.deregister())
assert.deepEqual(policy.content,c)
const {step,makeDriver,cloneDriver}=policy
export const modes={
  energy60:{overtime:'energy60'},always:{overtime:'always',fork:true},night:{overtime:'night'},
  ahead:{buy:'ahead'},'energy-ahead':{buy:'ahead',overtime:'energy60'},
  'random-loan':{loan:'panic'},skilled:{buy:'ahead',overtime:'energy60',local:'ds-qwen'}
}
export const identity={engineVersion,contentVersion:c.version,contentHash:hash(c),rulesHash:hashRules(c),
  strategy:4,strategies,pairedModes:modes,instrumentedSource:digest(traced),days,parameters:c.balance}
const round=x=>Math.round(100*x)/100
const active=j=>['accepted','working','review','waiting'].includes(j.status)
function funds(s) {
  const advances=s.jobs.filter(active).reduce((n,j)=>n+j.advance,0)
  const liquid=round(s.cash-s.loan-advances)
  assert.equal(liquid,liquidCash(s))
  return {slot:s.absoluteSlot,cash:s.cash,loan:s.loan,advances,liquid,bankrupt:s.bankrupt}
}
function tip(s) {
  assert.equal(s.pending?.card,'tip')
  const job=s.jobs.find(j=>j.id===s.pending.job)
  const moods=job.team.map(m=>[m.character,s.actors.find(a=>a.id===m.character).mood])
  assert(moods.length)
  return {slot:s.absoluteSlot,job:job.id,moods,mood:Math.min(...moods.map(([,v])=>v))}
}
// Use the same "send" as all other choices so a tip at a day boundary is counted.
function choose(d,index) {
  const prior=d.s.absoluteSlot, {fork,tip}=d.o, n=d.commands.length
  d.o.fork=false
  d.o.tip=index
  step(d)
  d.o.fork=fork
  d.o.tip=tip
  assert.equal(d.s.absoluteSlot,prior+1)
  assert.deepEqual(d.commands.slice(n),[{type:'choose',index}])
}
function fork(d,index) {
  const b=cloneDriver(d)
  b.commands=[]
  b.o.fork=false
  choose(b,index)
  const end=b.s.absoluteSlot+28
  while(!b.s.bankrupt && b.s.absoluteSlot<end)assert.notEqual(step(b),'fork')
  assert(b.s.bankrupt||b.s.absoluteSlot===end)
  return {commands:b.commands,hash:hash(b.s),...funds(b.s),score:liquidCash(b.s)-(b.s.bankrupt?20000:0)}
}
function variant(seed,strategy,opt) {
  const d=makeDriver(c,seed,strategy,opt)
  d.commands=[]
  const tips=[]
  while(!d.s.bankrupt && d.s.absoluteSlot<240) {
    const action=step(d)
    if(action==='end')break
    if(action!=='fork')continue
    const event={...tip(d.s),prefix:d.commands.length,stateHash:hash(d.s),policyRng:d.rng}
    if(event.mood<50){
      event.accept=fork(d,0)
      event.decline=fork(d,1)
      assert.equal(hash(d.s),event.stateHash)
    }
    tips.push(event)
    choose(d,0)
  }
  return {state:d.s,commands:d.commands,tips}
}
const send=(s,cmd)=>{
  const r=dispatchCommand(s,cmd,c)
  assert.equal(r.error??null,null,JSON.stringify(cmd))
  return r
}
function checkBranch(s,b,i){
  assert.deepEqual(b.commands[0],{type:'choose',index:i})
  const target=s.absoluteSlot+1+28
  for(const cmd of b.commands){
    assert(!s.bankrupt && s.absoluteSlot<target)
    s=send(s,cmd).state
  }
  assert(s.bankrupt||s.absoluteSlot===target)
  assert.equal(hash(s),b.hash)
  assert.deepEqual(b,{commands:b.commands,hash:hash(s),...funds(s),score:liquidCash(s)-(s.bankrupt?20000:0)})
}
// The observer uses replayed *recorded* commands, with no policy or RNG resampling.
export function replayFacts(seed,name,{commands,tips=[],stateHash}) {
  let s=createInitialState(c,seed), firstCrisis=null,chapter=null,tipIndex=0,oot=0
  const snaps=[], attendance=[],solos=[],loans=[]
  for(const [prefix,cmd] of commands.entries()){
    assert(!s.bankrupt && s.absoluteSlot<240)
    if(name==='always'&&s.pending?.card==='tip') {
      const e=tips[tipIndex++]
      assert.equal(prefix,e.prefix)
      assert.equal(hash(s),e.stateHash)
      assert.deepEqual(cmd,{type:'choose',index:0})
      const t=tip(s)
      for(const [k,v] of Object.entries(t))assert.deepEqual(e[k],v)
      if(t.mood<50) {
        checkBranch(s,e.accept,0)
        checkBranch(s,e.decline,1)
      } else assert(!e.accept&&!e.decline)
    }
    const r=send(s,cmd), next=r.state
    if(!firstCrisis && next.crises.length)firstCrisis={prefix:prefix+1,crisis:next.crises[0],...funds(next)}
    if(cmd.type==='loan'||cmd.type==='repay'){
      assert.equal(liquidCash(s),liquidCash(next))
      loans.push({prefix:prefix+1,...funds(next)})
    }
    if(cmd.type==='overtime' && s.absoluteSlot<56){
      const a=s.actors.find(a=>a.id===cmd.character)
      attendance.push([s.absoluteSlot,a.id,a.energy,a.mood,next.actors.find(x=>x.id===a.id).mood])
    }
    if(cmd.type==='assign'&&cmd.team.length===1){
      const j=next.jobs.find(j=>j.id===cmd.job)
      if(['mistral','llama'].includes(j.team[0].character)&&['translation','newsletter'].includes(j.template))
        solos.push({job:j.id,actor:j.team[0].character,template:j.template,prefix:prefix+1})
    }
    if(!chapter&&(next.absoluteSlot===56||next.bankrupt))chapter={prefix:prefix+1,...funds(next)}
    if(next.absoluteSlot!==s.absoluteSlot && (next.absoluteSlot%4===0||next.bankrupt))snaps.push(funds(next))
    oot+=r.events.filter(e=>e.type==='OutOfTokens').length
    s=next
  }
  assert.equal(tipIndex,tips.length)
  assert(s.bankrupt||s.absoluteSlot===240)
  assert.equal(hash(s),stateHash)
  assert(chapter)
  const income14=s.ledger.filter(l=>l.slot<56&&/^(advance|delivery|breach):/.test(l.reason)).reduce((n,l)=>n+l.amount,0)
  const sustainedSolvent=Array.from({length:8},(_,i)=>56+4*i).every(slot=>snaps.some(x=>x.slot===slot&&x.liquid>=0&&!x.bankrupt))
  const paidSolos=solos.filter(x=>s.resources.some(r=>r.job===x.job&&r.character===x.actor))
  const assigned=s.jobs.filter(j=>(j.advance>0||j.phase>0)&&j.team.length===1&&
    ['mistral','llama'].includes(j.team[0].character)&&['translation','newsletter'].includes(j.template))
  assert.equal(assigned.length,solos.length)
  return {stateHash,commandsHash:hash(commands),final:funds(s),slots:s.absoluteSlot,bankrupt:s.bankrupt,firstCrisis,chapter,
    chapterCash:chapter.cash,chapterLiquid:chapter.liquid,chapterBankrupt:chapter.bankrupt,
    chapterSolvent:chapter.slot===56&&chapter.liquid>=0&&!chapter.bankrupt,sustainedSolvent,solos,paidSolos,
    income14,outOfTokens:oot,attendance,loans,snaps,ledgerHash:hash(s.ledger),serviceHash:hash(s.resources)}
}
export function recordSeed(seed,paired,training) {
  const runs={}, calibrated=[]
  for(const name of [...strategies,...(paired?Object.keys(modes):[])]){
    const main=strategies.includes(name)
    const bot=main?runBot(c,seed,name,days):variant(seed,name==='random-loan'?'random':'value',modes[name])
    const {state,commands,tips,metrics}=bot
    const trace={commands,tips,stateHash:hash(state)}
    const facts=replayFacts(seed,name,trace)
    if(main){
      for(const k of ['bankrupt','slots','chapterCash','chapterLiquid','chapterBankrupt','chapterSolvent','sustainedSolvent','outOfTokens'])
        assert.equal(facts[k],metrics[k],name+' '+seed+' '+k)
      if(training){
        assert(seed>=1&&seed<=100)
        const alt=variant(seed,name,{})
        assert.deepEqual(alt.commands,commands)
        assert.equal(hash(alt.state),trace.stateHash)
        calibrated.push(name)
      }
    }
    // Full persistence round trip on training traces in addition to every command replay.
    if(training)assert.equal(hash(restore(c,save(c,seed,commands,state)).state),trace.stateHash)
    runs[name]={...trace,metrics,facts}
  }
  return {seed,paired,calibrated,runs}
}
