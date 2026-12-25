// Test-only entry, compiled independently of the two shipped workers.
import {content} from 'office-content';
import {saveBrowser,replay} from 'oot-persistence/browser';
self.onmessage=async ({data:{seed,commands}})=>{
    const state=replay(content,seed,commands);
    self.postMessage(await saveBrowser(content,seed,commands,state));
};
