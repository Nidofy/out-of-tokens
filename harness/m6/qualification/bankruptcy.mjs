// A batch exports representatives, including only the first bankruptcy per
// group. Rebuild additional bankruptcy saves from sealed command packs only.
// Never query a policy, change a source file, or open a queue.
import assert from 'node:assert/strict';
import {liquidCash} from '../../../packages/oot-core/dist/index.js';
import {hash,replay,save} from '../../../packages/oot-persistence/dist/index.js';
import {cents} from '../../../apps/sim-cli/dist/city-accounts.js';
import {commandLog,keyOf,verifyOrigins} from '../../../apps/sim-cli/dist/city-panel.js';
import {readPack} from '../../../apps/sim-cli/dist/city-worker.js';

export function failures(csv){
    const [head,...rows]=csv.toString().trimEnd().split(/\r?\n/);
    const columns=head.split(','),result=new Map();
    for(const name of ['seed','scenario','policy','reason','bankrupt'])assert.ok(columns.includes(name),name);
    for(const line of rows){
        const row=line.split(',');
        const get=k=>row[columns.indexOf(k)];
        if(get('reason')!=='bankrupt'){
            assert.notEqual(get('bankrupt'),'true');
            continue;
        }
        const key=row.slice(0,3).join('-');
        assert.match(key,/^\d+-[a-z0-9]+-[a-z]+$/);
        assert.ok(!result.has(key),key);
        assert.equal(get('bankrupt'),'true',key);
        const number=k=>{
            const value=get(k);
            assert.match(value,/^-?\d+$/,key);
            assert.ok(Number.isSafeInteger(Number(value)),key);
            return Number(value);
        };
        const seed=number('seed'),prefix=number('prefix'),steps=number('commands');
        assert.ok(seed>0&&prefix>=0&&steps>0,key);
        const initial=get('initial'),final=get('final');
        for(const h of [initial,final])assert.match(h,/^[0-9a-f]{64}$/,key);
        result.set(key,{key,seed,prefix,steps,initial,final,to:number('to'),finish:number('finish')});
    }
    return result;
}

export function failureCommands(c,root,archives){
    let pack;
    return row=>{
        const {key,seed,prefix,steps,initial,final,finish,to}=row;
        const source=archives['seeds/'+seed+'.json.gz'];
        assert.match(source,/^[0-9a-f]{64}$/,key);
        if(pack?.seed!==seed){
            const next=readPack(root,seed,'matrix',source);
            verifyOrigins(c,next);
            pack=next;
        }
        const t=pack.trials.find(x=>keyOf(x)===key);
        assert.ok(t?.origin&&t.reason==='bankrupt'&&!t.error,key);
        assert.deepEqual([t.origin.prefix,t.origin.hash,t.commands.length,t.endHash,t.score.to,t.score.finish],
            [prefix,initial,steps,final,to,finish],key);
        return commandLog(pack,t);
    };
}

export function verifyBankruptcy(row,state){
    const {key,final,to,finish}=row;
    assert.equal(state.bankrupt,true,key);
    assert.deepEqual([hash(state),state.absoluteSlot,cents(liquidCash(state))],[final,to,finish],key);
}

export function bankruptcySave(c,row,commands){
    const state=replay(c,row.seed,commands);
    verifyBankruptcy(row,state);
    return Buffer.from(save(c,row.seed,commands,state));
}

export function coverage(use,inventory,bankrupt,checks,selected){
    // Historical development receipts kept only a few examples. The formal
    // batch and all new receipts must include every failure, even on ties.
    const indexed=Object.hasOwn(inventory,'derivedBankruptcies');
    assert.ok(indexed||!['formal','replication'].includes(use),'MISSING_BANKRUPTCY_INVENTORY');
    const derived=indexed?inventory.derivedBankruptcies:{};
    if(indexed){
        const required=[...bankrupt.keys()].filter(key=>!checks.has(key));
        assert.deepEqual(Object.keys(derived).sort(),required.sort(),'BANKRUPTCY_INVENTORY');
        for(const key of bankrupt.keys())assert.ok(selected.has(key),'MISSING_BANKRUPTCY '+key);
        for(const key of required){
            const entry=derived[key],source=inventory.archives['seeds/'+bankrupt.get(key).seed+'.json.gz'];
            assert.match(entry.sha256,/^[0-9a-f]{64}$/,key);
            assert.match(source,/^[0-9a-f]{64}$/,key);
            assert.equal(entry.source,source,key);
            assert.ok(!inventory.replays[key+'.json'],key);
        }
    }
    return derived;
}
