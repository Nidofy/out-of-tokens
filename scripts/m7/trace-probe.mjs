import * as next from '../../packages/oot-core/dist/index.js';
import {hashBrowser} from '../../packages/oot-persistence/dist/browser.js';
let content;
export function initialize(c){content=c;}

// Hash immediately after each accepted command. hashBrowser serializes the
// current state synchronously before its first await. Bounded chunks avoid a
// queue of thousands of whole long-save buffers waiting for WebCrypto.
export async function trace(row,which='candidate',engine=which==='reference'?globalThis.M7Reference:next){
    const hashes=[];
    let state=engine.createInitialState(content,row.seed);
    const size=row.commands.length>1400?12:48;
    const hash=which==='reference'?engine.hashBrowser:hashBrowser;
    for(let i=0;i<row.commands.length;i+=size){
        const pending=[],limit=Math.min(row.commands.length,i+size);
        if(which==='candidate'){
            let cursor=i;
            state=engine.runIsolated(state,content,()=>cursor<limit?{input:row.commands[cursor++]}:null,
                r=>pending.push(hash(r.state)));
        }else{
            for(let k=i;k<limit;k++){
                const r=engine.dispatchCommand(state,row.commands[k],content);
                if(r.error)throw Error(row.name+'/'+k+' '+r.error);
                state=r.state;
                pending.push(hash(state));
            }
        }
        hashes.push(...await Promise.all(pending));
    }
    return hashes;
}
export async function batch(rows,which){
    const answers=[];
    for(const row of rows)answers.push(await trace(row,which));
    return answers;
}
