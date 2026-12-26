// For diagnostics only. Use every frame as recorded, including the throttled tail.
// This report cannot turn an invalid session into an eligible comparison.
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
import {pct,inspect} from '../../../../phase2/vf5-metrics.mjs';
import assert from 'node:assert/strict';
const raw=readFileSync(join(import.meta.dirname,'../vf5-322b641cb35068ea311a/long-c68541d/1.json'));
const row=JSON.parse(raw),r=row.raw;
const inspection=inspect(row);
assert.equal(inspection.valid,false);
assert.ok(row.long&&row.version==='c68541d'&&row.scenario==='twelve');
const start=r.start;
function section(low,high){
    const frames=r.frames.filter(([t])=>t-start>=low&&t-start<high).map(x=>x[1]);
    const actions=r.inputs.filter(x=>x.start-start>=low&&x.start-start<high).map(x=>x.latency);
    return {low,high,count:frames.length,p95:frames.length?pct(frames):null,
        max:frames.length?Math.max(...frames):null,over50:frames.filter(t=>t>50).length,
        atLeast250:frames.filter(t=>t>=250).length,inputs:actions.length,
        input95:actions.length?pct(actions):null};
}
const windows=Array.from({length:60},(_,i)=>({...section(i*10000,(i+1)*10000),heap:r.heap[i]?.[1]??null}));
const first=r.frames.findIndex(x=>x[1]>=250);
console.log(JSON.stringify({
    diagnosticOnly:true,sha256:createHash('sha256').update(raw).digest('hex'),
    started:row.started,ended:row.ended,inspection,visibility:r.visibility,focus:r.focus,
    preferences:r.preferences,errors:r.errors,longTasks:r.longTasks,heap:r.heap,firstLongIndex:first,
    firstLongEnd:first<0?null:r.frames[first][0]-start,
    first10:section(0,100000),last10:section(500000,600000),full:section(0,Infinity),windows
},null,2));
