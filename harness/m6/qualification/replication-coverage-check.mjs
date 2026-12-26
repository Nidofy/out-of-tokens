import {test} from 'node:test';
import assert from 'node:assert/strict';
import {assess,replicationText} from './replication-coverage.mjs';

const ids=['blind','cash','intel','lean','open','risk','tech','trust','warm'];
const scenes=['natural','chapter2','chapter3','chapter4','stress'];
function fixture(){
    const rows=[],pairs=[];
    for(const scene of scenes){
        for(let seed=1;seed<=4;seed++){
            const missing=scene!=='natural'&&seed===4;
            for(const policy of ids){
                const row={seed:String(seed),scenario:scene,policy,error:'',prefix:'1',initial:'a'.repeat(64),
                    begin:'100',from:'1',finish:'120',delta:'20',final:'b'.repeat(64),rest:'4',bankrupt:'false',reason:'limit'};
                if(missing){
                    for(const k of ['prefix','initial','begin','from','finish','delta','final','rest','bankrupt'])row[k]='';
                    row.reason='unreached-bankrupt';
                }else if(policy==='blind'){
                    row.delta='50';row.finish='150';row.rest='3';
                }
                rows.push(row);
            }
        }
        if(scene.startsWith('chapter'))for(const [i,a] of ids.entries())for(const b of ids.slice(i+1))
            pairs.push({scenario:scene,a,b,n:'3',missing:'1',mean:a==='blind'?'30':'0',reject:String(a==='blind')});
    }
    return {rows,pairs};
}
test('replication counts all valid rows, keeps losses, and tests the intersection against a fixed minimum',()=>{
    const {rows,pairs}=fixture();
    const r=assess(rows,pairs,1,4,3);
    assert.deepEqual([r.common,r.missingRows,r.pairMinimum,r.sizes.natural,r.sizes.stress,r.coverage],[3,36,3,4,3,true]);
    assert.equal(r.matched.values['natural/cash'].n,4);
    assert.equal(r.balanced.values['natural/cash'].n,3);
    assert.deepEqual(r.alerts,[]);
    const higher=assess(rows,pairs,1,4,4);
    assert.equal(higher.coverage,false);
    assert.match(replicationText(higher)[0],/证据不足/);
    assert.match(replicationText(r)[0],/达到预登记数量/);
});
test('a single missing origin, duplicated cell, different stress start or inflated comparison cannot qualify',()=>{
    for(const drift of [
        ({rows})=>{rows[0].initial='';},
        ({rows})=>{rows[1]=rows[0];},
        ({rows})=>{for(const x of rows)if(x.scenario==='stress'&&x.initial)x.from='2';},
        ({pairs})=>{pairs[0].n='4';},
        ({pairs})=>{pairs[1]=pairs[0];}
    ]){
        const data=fixture();drift(data);
        assert.throws(()=>assess(data.rows,data.pairs,1,4,3));
    }
});
test('observed all-route warning cannot be hidden by a common missing seed or lack of significance',()=>{
    const {rows,pairs}=fixture();
    for(const r of rows)if(r.initial)r.rest='4';
    const compared=assess(rows,pairs,1,4,3);
    assert.deepEqual(compared.matched.alerts,['blind']);
    assert.deepEqual(compared.balanced.alerts,['blind']);
    for(const p of pairs)p.reject='false';
    const descriptive=assess(rows,pairs,1,4,3);
    assert.deepEqual(descriptive.matched.alerts,[]);
    assert.deepEqual(descriptive.alerts,['blind']);
});
