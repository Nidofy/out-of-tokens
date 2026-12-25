import {expect,test} from 'vitest';
import type {GameView,NextPeriodPreview,ActivityPreview} from 'oot-platform';
import {describeActivityPreview,formatAdvanceDisplay,workLabel} from './src/experience-adapter.js';
import {resolveReasonCopy} from './src/experience-ui-copy.js';
import {activityFor,furnitureJobId} from './src/scene-layout.js';

const identity={contract:1,contentVersion:'test',revision:0,lineageId:'test'} as const;
const fact={actorId:'qwen',jobId:'demo:city:1:0',certainty:'certain',title:'断网书目台',titleEn:'Offline catalog'} as const;
test('bilingual work labels and shortage details do not expose raw owners',()=>{
 const preview:NextPeriodPreview={...identity,slot:1,nextSlot:2,working:[{...fact,reason:'demo-work'}],
  stops:[{...fact,amount:1.25,until:9,unit:'capacity',reason:'local-capacity'}],
  resting:[],waiting:[],recoverySkipped:[],deadlines:[],bills:[],blocked:null};
 for(const english of [false,true]){
  const rows=formatAdvanceDisplay(preview,false,false,english,[]);
  for(const row of [rows.working[0]!,rows.stops[0]!]){
   expect(row.text).toContain(english?'Offline catalog':'断网书目台');
   expect(row.text).not.toMatch(/demo:|demo-work/);
  }
  expect(rows.stops[0]!.text).toMatch(/1\.25.*9/);
  expect(workLabel([],fact.jobId,english,fact)).toBe(english?'Demo · Offline catalog':'样机 · 断网书目台');
  expect(workLabel([],fact.jobId,english)).not.toContain('demo:');
  for(const id of ['UNSUPPORTED_DEPLOYMENT','LOAN_LIMIT','MAX_LEVEL','NOT_WORK_SLOT','NO_ACTIVE_ACTOR','ALREADY_OVERTIME','CITY_LOCKED','INTEL_TOO_LATE'])
   expect(resolveReasonCopy(id,english)).not.toContain(id);
 }
});
test('tea effects show the recipient count and distinguish capped amounts',()=>{
 const preview:ActivityPreview={...identity,legal:true,actors:[],cash:80,research:0,losses:[],
  gains:Array.from({length:12},(_,i)=>({reason:'activity-mood',actorId:String(i),unit:'mood',amount:i===11?3:8,certainty:'certain'}))};
 const {compactText}=describeActivityPreview(preview,false);
 expect(compactText.match(/心情 \+8/g)).toHaveLength(1);
 expect(compactText).toContain('11 人');
 expect(compactText).toContain('心情 +3');
 expect(describeActivityPreview(preview,true).compactText).toContain('11');
});
test('only real jobs open a commission, daytime working demo owners use a work pose',()=>{
 const view={absoluteSlot:0,actors:[{id:'qwen',busyUntil:0,energy:60}],overtime:[],possibleStops:[],jobs:[{id:'0-0',status:'posted'}],
  office:{reservations:{qwen:{job:fact.jobId,item:'f1'}}}} as unknown as GameView;
 expect(activityFor(view,'qwen')).toBe('work');
 view.possibleStops.push('qwen');
 expect(activityFor(view,'qwen')).not.toBe('work');
 view.absoluteSlot=3;
 expect(activityFor(view,'qwen')).toBe('rest');
 for(const id of [fact.jobId,'defense:t','clarify:0-0','missing','0-0']){
  view.office!.reservations.qwen!.job=id;
  expect(furnitureJobId(view,'f1')).toBe(id==='0-0'?id:null);
 }
});
