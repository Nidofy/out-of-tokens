// The two book files contain the same operations. Accept and advance exchange
// places. Every other command, including the chapter transition, stays fixed.
import assert from 'node:assert/strict';
import {createInitialState,dispatchCommand} from '../../packages/oot-core/dist/index.js';

const workshop={type:'campaign',action:'visit',id:'workshop'};
const member=(character,role='worker')=>({character,role,mode:'local'});

export function jobExamples(c,seed,chapter){
    const common=[...chapter,workshop];
    const accept={type:'accept',job:'handover:0'},advance={type:'advance'};
    const cases=[
        ['book-a',[...chapter,accept,advance]],
        ['book-b',[...chapter,advance,accept]]
    ];
    for(const n of [1,3]){
        const commands=[];
        let state=createInitialState(c,seed);
        const run=cmd=>{
            const next=dispatchCommand(state,cmd,c);
            assert.equal(next.error,null);
            state=next.state;
            commands.push(cmd);
        };
        const step=()=>run(state.pending?{type:'choose',index:0}:advance);
        common.forEach(run);
        const job='handover:'+n;
        const get=()=>state.jobs.find(j=>j.id===job);
        while(state.absoluteSlot<73+12*n)step();
        run({type:'accept',job});
        run({type:'assign',job,team:[member('kimi'),member('bluewhale'),member('qwen','reviewer')]});
        while(get().status==='working'&&state.absoluteSlot<130)step();
        assert.equal(get().status,'hotspot');
        assert.equal(get().progress,29.51);
        const kind=n===1?'loop':'retry';
        assert.equal(get().handover.hotspot,kind);
        cases.push(['rescue-'+kind,commands]);
    }
    return cases;
}

// Restore both untouched files and compare the entire state, including RNG.
// Only the deadline and the two records of when the contract began may differ.
export function compareBooks(a,b){
    const normalize=(s,index)=>{
        const copy=structuredClone(s),j=copy.jobs.find(j=>j.id==='handover:0');
        assert.equal(s.absoluteSlot,74);
        assert.equal(j.status,'accepted');
        assert.equal(j.resumeAt,73+index);
        assert.equal(j.deadline,index===0?78:81);
        assert.deepEqual(copy.ledger.at(-1),{slot:73+index,reason:'advance:handover:0',amount:597.6});
        delete j.resumeAt;
        delete j.deadline;
        delete copy.ledger.at(-1).slot;
        return copy;
    };
    const left=normalize(a,0);
    assert.deepEqual(left,normalize(b,1));
    return left;
}
