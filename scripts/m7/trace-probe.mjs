import * as next from '../../packages/oot-core/dist/index.js';
import {hashBrowser} from '../../packages/oot-persistence/dist/browser.js';
let content;
export function initialize(c){content=c;}

// Hash immediately after each accepted command. hashBrowser serializes the
// current state synchronously before its first await. Bounded chunks avoid a
// queue of thousands of whole long-save buffers waiting for WebCrypto.
export async function trace(row,which='candidate',engine=globalThis.M7Reference??next){
    const hashes=[];
    let state=engine.createInitialState(content,row.seed);
    const size=row.commands.length>1400?12:48;
    const fail=()=>{throw Error(row.name+' expected atomic rejection at '+row.reject.index);};
    const hash=engine.hashBrowser??hashBrowser;
    for(let i=0;i<row.commands.length;i+=size){
        if(i&&row.commands.length>1400&&i%1200===0)console.log('verified-prefix',row.name,i);
        const pending=[],limit=Math.min(row.commands.length,i+size);
        if(which==='candidate'){
            let cursor=i;
            state=engine.runIsolated(state,content,frame=>{
                if(cursor<limit&&cursor===row.reject?.index){
                    const input=row.commands[cursor++];
                    const r=engine.dispatchCommand(frame,input,content);
                    if(r.error!==row.reject.error||r.state!==frame||r.events.length)fail();
                    let failed=false,tried=false;
                    try{engine.runIsolated(frame,content,()=>{if(tried)return null;tried=true;return {input};});}
                    catch(e){failed=e.message==='REPLAY_COMMAND:'+r.error;}
                    if(!failed)fail();
                    pending.push(hash(frame));
                }
                return cursor<limit?{input:row.commands[cursor++]}:null;
            },r=>pending.push(hash(r.state)));
        }else{
            for(let k=i;k<limit;k++){
                const r=engine.dispatchCommand(state,row.commands[k],content);
                if(k===row.reject?.index){
                    if(r.error!==row.reject.error||r.state!==state||r.events.length)fail();
                }else if(r.error)throw Error(row.name+'/'+k+' '+r.error);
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
