// Run prefixes once. All children are fresh branches on the public command
// interface. Compare terminal states, command results and the unmodified parent.
import {createInitialState,runIsolated,dispatchCommand} from '../../packages/oot-core/dist/index.js';
import {hashBrowser} from '../../packages/oot-persistence/dist/browser.js';

export async function compareBranches(c,groups){
    const results=[];
    for(const {seed,prefix,startHash,children} of groups){
        let i=0;
        const start=runIsolated(createInitialState(c,seed),c,()=>
            i===prefix.length?null:{input:prefix[i++]});
        if(await hashBrowser(start)!==startHash)throw Error('SISTERS_PREFIX');
        for(const {id,commands,endHash} of children){
            let s=start;
            const events=[];
            for(const cmd of commands){
                const r=dispatchCommand(s,cmd,c);
                if(r.error)throw Error(id+' '+r.error);
                events.push(r.events);
                s=r.state;
            }
            const digest=await hashBrowser(s);
            if(digest!==endHash)throw Error('SISTERS_REPLAY '+id);
            results.push({id,state:digest,events:await hashBrowser(events)});
        }
        if(await hashBrowser(start)!==startHash)throw Error('SISTERS_PARENT_MUTATED');
    }
    return results;
}
