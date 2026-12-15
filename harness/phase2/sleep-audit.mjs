// Training only. Identify when extra sleep recovery can affect the 14-day accounting window.
import assert from 'node:assert/strict'
import {makeDriver,step,metrics,content} from '../m07/opus-lib.mjs'
import {engineVersion,dispatchCommand,createInitialState} from '../../packages/oot-core/dist/index.js'
assert.equal(process.argv.length,2)
const rows=[]
for(const overtime of ['none','energy60','always'])for(let seed=1;seed<=100;seed++){
  const d=makeDriver(content,seed,'value',{overtime})
  const nights=[]
  while(d.s.absoluteSlot<56&&!d.s.bankrupt){
    const prev=d.s, r=step(d)
    if(prev.absoluteSlot!==d.s.absoluteSlot&&prev.absoluteSlot%4===3){
      for(const [i,a] of prev.actors.entries()){
        const ot=a.lastOvertimeSlot===prev.absoluteSlot-1
        const change=d.s.actors[i].mood-a.mood
        if(change>3||a.mood<40)nights.push({slot:prev.absoluteSlot,actor:a.id,ot,mood:a.mood,change,energy:a.energy})
      }
    }
    if(r==='end')break
  }
  const m=metrics(d,14)
  rows.push({seed,overtime,nights,ot:m.ot,income:m.income14,cash:m.chapterCash,liquid:m.chapterLiquid,
    byWeek:[0,28].map(begin=>d.s.ledger.filter(l=>l.slot>=begin&&l.slot<begin+28&&/^(advance|delivery|breach):/.test(l.reason)).reduce((n,l)=>n+l.amount,0))})
}
const groups={}
for(const mode of ['none','energy60','always']){
  const group=rows.filter(r=>r.overtime===mode)
  const nights=group.flatMap(r=>r.nights).filter(a=>a.change>3)
  const mean=f=>group.reduce((n,r)=>n+f(r),0)/group.length
  groups[mode]={income:mean(r=>r.income),week1:mean(r=>r.byWeek[0]),week2:mean(r=>r.byWeek[1]),
    extraByShift:[false,true].map(ot=>({ot,actors:nights.filter(a=>a.ot===ot).length,
      bonus:nights.filter(a=>a.ot===ot).reduce((n,a)=>n+a.change-3,0),
      earliest:nights.find(a=>a.ot===ot)??null,
      seeds:group.filter(r=>r.nights.some(a=>a.ot===ot&&a.change>3)).length})),
    earliestSlot:nights.length?Math.min(...nights.map(a=>a.slot)):null}
}
let idle=createInitialState(content,1)
idle.actors.forEach(a=>{a.mood=0})
const days=[]
while(idle.actors[0].mood<40&&days.length<16){
  for(let n=0;n<4;n++){
    const r=dispatchCommand(idle,{type:'advance'},content)
    assert.equal(r.error,null)
    idle=r.state
  }
  days.push(idle.actors[0].mood)
}
console.log(JSON.stringify({engineVersion,days,groups,rows}))
