// Regeneration is explicit and separate from the read-only release check.
// Generate the route, style and rotation inputs before the trace corpus.
// Scope also records the event forks, giving 25 archives from 24 experiments.
import {spawnSync} from 'node:child_process';
import assert from 'node:assert/strict';

export const experiments=[
    'flagship-routes','wardrobe-cases','styles','endurance','rotation','m8',
    'city','city --panel','credit','credit --panel','credit --follow','origins',
    'solo','writing','evening','classics','cast','scope','rate-limit','arena',
    'witnesses','combined','combined --rotation','rotation --replication'
];
export function runExperiments(write=false){
    for(const item of experiments){
        const [task,...flags]=item.split(' ');
        console.log(write?'Generating':'Replaying',item);
        const file='scripts/m7/'+(['wardrobe-cases','flagship-routes'].includes(task)?task:'balance-'+task)+'.mjs';
        const run=spawnSync(process.execPath,[file,...flags,...(write?['--write']:[])],{stdio:'inherit'});
        if(run.error)throw run.error;
        assert.equal(run.status,0,item+' failed');
    }
}
if(import.meta.main){
    assert.deepEqual(process.argv.slice(2),['--write']);
    runExperiments(true);
}
