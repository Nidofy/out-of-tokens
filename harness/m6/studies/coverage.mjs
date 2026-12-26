import assert from 'node:assert/strict';
export const references=pack=>Object.fromEntries(pack.trials.filter(x=>x.scenario==='chapter2')
    .map(x=>[x.policy,x.score?.delta??null]));
const has=(pack,chapter)=>!!pack.trials.find(x=>x.scenario===chapter&&x.policy==='cash')?.origin;
const why=(reached,requested,sample)=>!requested?'outside-roster-sample':
    !reached?'unreached':sample?'recorded':'no-eligible-notice';
export function coverage(pack,forks,swaps,full){
    const b2=has(pack,'chapter2'),b4=has(pack,'chapter4');
    return {wide:why(b2,true,forks.wide),narrow:why(b2,true,forks.narrow),
        primary:why(b4,true,swaps.primary),local:why(b4,full,swaps.local),
        flexible:why(b4,full,swaps.flexible)};
}
function keys(data,names){
    assert.deepEqual(Object.keys(data).sort(),names.split(' ').sort(),'STUDY_FIELDS');
}
export function verifyShape(pack,data,full){
    assert.equal(pack.seed,data.seed);
    assert.equal(data.full,full);
    assert.deepEqual(data.refs,references(pack),'MATRIX_REFERENCES');
    if(has(pack,'chapter2')){
        keys(data.controls,'noIntel noTrust noReuse staticRivals');
        const reference=pack.trials.find(t=>t.scenario==='chapter2'&&t.policy==='blind');
        for(const arm of Object.values(data.controls)){
            assert.ok(arm&&arm.commands.length>0&&Number.isSafeInteger(arm.delta),'CONTROL_MISSING');
            assert.match(arm.hash,/^[a-f0-9]{64}$/);
        }
        for(const cmd of data.controls.noReuse.commands)
            assert.ok(!Object.hasOwn(cmd,'assetId')&&cmd.optionId!=='reuse-scope','REUSE_IN_DISABLED_ARM');
        for(const name of ['noIntel','noTrust']){
            const arm=data.controls[name];
            assert.equal(arm.delta,data.refs.blind,'BLIND_DELTA');
            assert.equal(arm.hash,reference.endHash,'BLIND_RESULT');
            assert.deepEqual(arm.commands,reference.commands,'BLIND_COMMANDS');
        }
    }else assert.equal(data.controls,null);
    keys(data.forks,'wide narrow');
    keys(data.swaps,'primary local flexible');
    for(const x of Object.values(data.forks)){
        if(x===null)continue;
        assert.ok(has(pack,'chapter2'));
        assert.deepEqual(x.arms.map(a=>a.name),['immediate','informed','delay']);
        for(const a of x.arms)assert.equal(a.boundaries.length,3);
    }
    for(const [key,x] of Object.entries(data.swaps)){
        if(x===null)continue;
        assert.ok(has(pack,'chapter4')&&(key==='primary'||full));
        keys(x.trials,'reference style price answer team');
        assert.equal(x.roster.length,full?x.eligible.length:0);
    }
    assert.deepEqual(data.coverage,coverage(pack,data.forks,data.swaps,full),'STUDY_COVERAGE');
}
