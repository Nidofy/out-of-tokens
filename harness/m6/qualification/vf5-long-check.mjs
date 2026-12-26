// No browser runs. The old raw files are read-only arithmetic controls.
// Synthetic frames below are fixtures, never measurement evidence.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import {residencyVerdict} from './vf5-long.mjs';

const read=(version,file)=>JSON.parse(readFileSync('harness/m07/vf5-ed296d3d8df470052d52/long-'+version+'/'+file+'.json'));
test('both archived residency verdicts remain identical including each ten-second window',async()=>{
    for(const version of ['current','c68541d'])
        assert.deepEqual(await residencyVerdict(read(version,'1')),read(version,'verdict'));
});
test('a 240 Hz synthetic trace retains the final interval and rejects one 250 ms frame',async()=>{
    const x=read('current','1');
    const count=605*240;
    x.raw.frames=Array.from({length:count},(_,i)=>[x.raw.start+(i+1)*1000/240,1000/240]);
    const result=await residencyVerdict(x);
    assert.equal(result.inspection.frames,count);
    assert.equal(result.inspection.max,1000/240);
    assert.equal(result.windows.length,60);
    assert.equal(result.pass,true);
    x.raw.frames.at(-1)[1]=250;
    const failed=await residencyVerdict(x);
    assert.equal(failed.inspection.max,250);
    assert.ok(failed.inspection.faults.includes('frames'));
    assert.equal(failed.pass,false);
});
