// Counterfactual experiment in a dedicated Node process. Change exactly one
// parameter in memory, and only for the post-graduation leg. Never write a
// replacement engine or use the control to generate release traces or saves.
import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';

// Call once in a new process before loading any game module. The unchanged
// career prefix must produce the same graduation hash in both children.
export async function loadControl(){
    const target=new URL('../../packages/oot-core/dist/referrals.js',import.meta.url);
    let replaced=0;
    const hooks=registerHooks({load(url,context,next){
        const result=next(url,context);
        if(url!==target.href)return result;
        const src=Buffer.from(result.source).toString('utf8');
        assert.ok(src.includes('rate: .3, cap: 4200'));
        assert.equal(src.split('function quote(s, w) {').length,2);
        const source=src.replace('const terms =','const normal =').replace('function quote(s, w) {',
            'function quote(s, w) { const terms = s.campaign.career.chronicle.length ? {...normal, rate: 0} : normal;');
        replaced++;
        return {...result,source};
    }});
    try{
        const toolkit=await import('./balance-kit.mjs');
        assert.equal(replaced,1);
        return toolkit;
    }finally{hooks.deregister();}
}
