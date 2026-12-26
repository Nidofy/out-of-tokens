// Both engines use a disposable context and a loopback-only, allowlisted server.
import {createRequire} from 'node:module';
import {homedir} from 'node:os';
import {join} from 'node:path';
import {openWindow} from '../../phase2/vf5-local.mjs';

export async function browserWindow(name='chrome'){
    if(name==='chrome'){
        const win=await openWindow(true);
        return {...win,engine:'Chrome',version:win.env.browser};
    }
    if(name!=='webkit')throw Error('UNKNOWN_BROWSER');
    const library=process.env.PHASE2_PLAYWRIGHT||join(homedir(),
        '.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
    const {webkit}=createRequire(import.meta.url)(library);
    const browser=await webkit.launch({headless:true});
    try{
        return {browser,engine:'WebKit',version:browser.version(),page:await browser.newPage(),close:()=>browser.close()};
    }catch(e){await browser.close();throw e}
}
