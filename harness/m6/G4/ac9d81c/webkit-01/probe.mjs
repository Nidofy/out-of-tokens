// Run at the repository root after pnpm check. Use a temporary Chrome context and a memory-only Web build.
import {serve} from '../../../../phase2/vf5-local.mjs';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';

const cli=createRequire(resolve('apps/sim-cli/package.json'));
const dependency=name=>import(pathToFileURL(cli.resolve(name)));
const {loadCityCandidate}=await dependency('oot-content');
const {dispatchCommand}=await dependency('oot-core');
const {hash,hashRules,restore,convertLegacyNode}=await dependency('oot-persistence');
const {build}=await import(pathToFileURL(createRequire(resolve('apps/web/package.json')).resolve('vite')));
const read=name=>readFileSync(new URL('../../../scenarios/metro/'+name+'.json',import.meta.url),'utf8');
const c=loadCityCandidate(),start=read('start');
const original=JSON.parse(readFileSync('tools/m6-legacy-export/fixtures.json','utf8'))['0.16.4'].loss;
assert.deepEqual(JSON.parse((await convertLegacyNode(c,JSON.stringify(original))).converted),JSON.parse(start));
const web=resolve('apps/web');
const compiled=await build({root:web,configFile:false,publicDir:false,logLevel:'error',
    build:{write:false,target:'es2022',lib:{entry:'r14-probe',formats:['iife'],name:'r14Probe'}},
    plugins:[{name:'r14-probe',enforce:'pre',
        resolveId(id){if(id.endsWith('r14-probe'))return web+'/r14-probe.ts'},
        load(id){if(id.endsWith('r14-probe.ts'))return `
            import {content,loadCityCandidate} from './src/content';
            import {GameSession} from 'oot-platform';
            import {restoreBrowser,hashBrowser} from 'oot-persistence/browser';
            Object.assign(globalThis,{content,loadCityCandidate,GameSession,restoreBrowser,hashBrowser});
        `}
    }]});
const host=await serve({local:{dir:web,files:{}}});
let win;
try{
    const {webkit}=createRequire(import.meta.url)(process.env.PHASE2_PLAYWRIGHT||'playwright');
    const browser=await webkit.launch({headless:true});
    win={browser,page:await browser.newPage(),close:()=>browser.close()};
    const {page}=win;
    await page.route('**/r14.html',route=>route.fulfill({contentType:'text/html',body:'<title>R14</title>'}));
    await page.goto(host.url('local','replay')+'r14.html');
    await page.addScriptTag({content:(Array.isArray(compiled)?compiled[0]:compiled).output[0].code});
    const meta=await page.evaluate(async start=>{
        const c=await loadCityCandidate();
        window.c=c;
        const wrong=await restoreBrowser(content,start).then(()=>null,e=>e.message);
        return {hash:await hashBrowser(c),wrong};
    },start);
    assert.deepEqual(meta,{hash:hash(c),wrong:'INCOMPATIBLE_SAVE'});
    console.log('WebKit',win.browser.version(),c.version,meta.hash,hashRules(c),meta.wrong);
    for(const name of ['success','failure','decline','breach']){
        const text=read(name),expected=restore(c,text),initial=restore(c,start);
        assert.deepEqual(expected.baseSnapshot,initial.baseSnapshot);
        let s=initial.state;
        const hashes=[hash(s)];
        for(const cmd of expected.commands){
            const r=dispatchCommand(s,cmd,c);
            assert.equal(r.error,null);
            s=r.state;
            hashes.push(hash(s));
        }
        assert.equal(hashes.at(-1),hash(expected.state));
        const browser=await page.evaluate(async({start,text})=>{
            const replay=await restoreBrowser(c,text);
            const game=new GameSession(c);
            await game.importSave(start);
            const hashes=[await hashBrowser(game.workerSnapshot().state)];
            for(const command of replay.commands){
                const result=game.send(command);
                if(result.error)throw Error(result.error);
                hashes.push(await hashBrowser(game.workerSnapshot().state));
            }
            const city=game.getCityView();
            return {hashes,restored:await hashBrowser(replay.state),saved:await game.exportSave(),
                outcome:city.receipts.at(-1).outcome,slot:city.slot};
        },{start,text});
        assert.equal(browser.hashes.length,hashes.length);
        hashes.forEach((h,i)=>assert.equal(browser.hashes[i],h,name+' command prefix '+i));
        assert.equal(browser.restored,hashes.at(-1));
        assert.deepEqual(JSON.parse(browser.saved),JSON.parse(text));
        assert.deepEqual(restore(c,browser.saved),expected);
        console.log(name,browser.outcome,'slot',browser.slot,'commands',expected.commands.length,browser.restored);
    }
    console.log('PASS');
}finally{await win?.close();await host.close()}
