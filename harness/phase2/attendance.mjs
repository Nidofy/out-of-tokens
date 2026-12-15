// No economics changes. Compare the overtime decision visible to the player with
// actual settlement and identify shifts crossing the normal mood boundary.
import assert from 'node:assert/strict'
import {makeDriver,step,content} from '../m07/opus-lib.mjs'
import {engineVersion,dispatchCommand,activityEffects} from '../../packages/oot-core/dist/index.js'
assert.equal(process.argv.length,2)
const rows=[]
for(const overtime of ['energy60','always'])for(let seed=1;seed<=100;seed++){
  const d=makeDriver(content,seed,'value',{overtime})
  while(d.s.absoluteSlot<56&&!d.s.bankrupt){
    const s=d.s
    const action=step(d)
    if(!s.pending&&s.absoluteSlot%4===2){
      for(const a of s.actors){
        if(a.energy<(overtime==='always'?10:60))continue
        const cmd={type:'overtime',character:a.id}
        const result=dispatchCommand(s,cmd,content)
        if(result.error)continue
        const preview=activityEffects(s,content,cmd)
        const actor=result.state.actors.find(t=>t.id===a.id)
        assert.equal(preview.actors.find(t=>t.actorId===a.id).mood,actor.mood-a.mood)
        const shift={seed,overtime,actor:a.id,slot:s.absoluteSlot,initial:a.mood,afterScheduling:actor.mood,
          activityPreview:preview.actors.find(t=>t.actorId===a.id).mood,
          pending:d.s.pending?.card??null,afterSettlement:d.s.pending?null:d.s.actors.find(t=>t.id===a.id).mood,
          units:d.s.resources.find(r=>r.slot===s.absoluteSlot&&r.character===a.id)?.units??0}
        rows.push(shift)
      }
    }
    if(action==='end')break
  }
}
const stats={}
for(const mode of ['energy60','always']) {
  const g=rows.filter(r=>r.overtime===mode)
  const crossed=g.filter(r=>r.initial>=40&&r.afterSettlement!==null&&r.afterSettlement<40)
  stats[mode]={orders:g.length,noEvent:g.filter(r=>!r.pending).length,unshownCost:g.filter(r=>r.initial>0&&r.activityPreview===0).length,
    crossed:crossed.length,crossedProductive:crossed.filter(r=>r.units>0).length,
    crossedUnreflected:crossed.filter(r=>r.afterScheduling>=40).length,first:crossed.find(r=>r.units>0)}
}
console.log(JSON.stringify({engineVersion,stats,rows}))
