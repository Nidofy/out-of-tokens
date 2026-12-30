// Use the normal save encoders and resume from disk-format text at each
// checkpoint. No live State or prepared snapshot crosses the runtime boundary.
import {createInitialState,replayCommands} from '../../packages/oot-core/dist/index.js';
import {hashBrowser,saveBrowser,restoreBrowser} from '../../packages/oot-persistence/dist/browser.js';

let content;
export function initialize(c){content=c;}

export async function resume({name,seed,commands,points},texts,io={hash:hashBrowser,save:saveBrowser,restore:restoreBrowser}){
    const saved=[];
    let state=createInitialState(content,seed),start=0;
    for(const [i,point] of points.entries()){
        const {index,digest}=point;
        if(index<=start||index>commands.length)throw Error('BAD_PREFIX '+name);
        state=replayCommands(state,commands.slice(start,index),content);
        if(await io.hash(state)!==digest)throw Error('BAD_CONTINUATION '+name+' '+index);
        const prefix=commands.slice(0,index);
        const encoded=await io.save(content,seed,prefix,state);
        // Every browser must arrive at the same bytes as Node *before* it
        // receives the source as the next continuation's trusted input.
        const source=texts?texts[i]:encoded;
        if(encoded!==source)throw Error('SAVE_BYTES '+name+' '+index);
        const restored=await io.restore(content,source);
        if(await io.hash(restored.state)!==digest||await io.hash(restored.commands)!==await io.hash(prefix))
            throw Error('RESTORE_PREFIX '+name+' '+index);
        state=restored.state;
        start=index;
        saved.push(encoded);
    }
    if(start!==commands.length)throw Error('INCOMPLETE '+name);
    return saved;
}
