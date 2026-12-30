// Exercise the two public loaders against the real optional JSON without copying
// it to another worktree. Only the location of that one read is redirected.
// Once integrated, omit the path to test both entries without redirection.
import assert from 'node:assert/strict';
import {existsSync,readFileSync,writeFileSync} from 'node:fs';
import {registerHooks} from 'node:module';
import {pathToFileURL} from 'node:url';
import {dirname,relative,resolve} from 'node:path';
import {createHash} from 'node:crypto';
import {loadCityCandidate,loadLivingCityContent,applySistersSoulPack} from '../../packages/oot-content/dist/index.js';
import {withExpansion} from '../../packages/oot-content/dist/browser.js';
import {hash,hashRules} from '../../packages/oot-persistence/dist/index.js';
import {probeBundle,runBrowsers} from './browser-core.mjs';

const write=process.argv.includes('--write');
const args=process.argv.slice(2).filter(x=>x!=='--write');
assert.ok(args.length<=1&&!args[0]?.startsWith('--'));
const file='content/campaign/m8-sisters-soul.json';
const local=resolve(file),path=resolve(args[0]??'.',file);
const external=local!==path;
const input=readFileSync(path),pack=JSON.parse(input);
const read=key=>JSON.parse(readFileSync('content/campaign/m7-'+key+'.json'));
const bare=withExpansion(loadLivingCityContent(),read('activation'),read('studio'),
    read('handover'),read('families'),read('origins'),read('arena'),undefined);
const expected=applySistersSoulPack(structuredClone(bare),pack);
const actual=loadCityCandidate();
assert.equal(hash(actual),hash(existsSync(local)?applySistersSoulPack(structuredClone(bare),JSON.parse(readFileSync(local))):bare));
const entry='apps/web/src/content.ts';
const extra=new Map();
if(external){
    // Use an isolated import. Both existsSync and readFileSync must resolve the same URL.
    const url=new URL('../../packages/oot-content/dist/index.js?sisters',import.meta.url).href;
    const source=[
        "import * as fs from 'node:fs';",
        'const redirect=p=>p?.href==='+JSON.stringify(pathToFileURL(local).href)+'?'+JSON.stringify(path)+':p;',
        'export const existsSync=p=>fs.existsSync(redirect(p));',
        'export const readFileSync=(p,...args)=>fs.readFileSync(redirect(p),...args);'
    ].join('\n');
    const hooks=registerHooks({resolve(id,context,next){
        if(context.parentURL===url&&id==='node:fs')
            return {url:'data:text/javascript;base64,'+Buffer.from(source).toString('base64'),shortCircuit:true};
        return next(id,context);
    }});
    try{
        const loaded=await import(url);
        assert.equal(hash(loaded.loadCityCandidate()),hash(expected));
    }finally{hooks.deregister();}
    let redirected=0;
    const plugin={name:'read-sibling-soul',enforce:'pre',transform(code,id){
        if(!id.replaceAll('\\','/').endsWith('/oot-content/dist/expansion.js'))return;
        const glob='../../../'+file;
        assert.ok(code.includes(glob));
        const target=relative(dirname(id),path).replaceAll('\\','/');
        assert.ok(target.startsWith('../'));
        redirected++;
        return code.replace(glob,()=>target);
    }};
    extra.set('/sisters.js',await probeBundle(entry,[plugin],'WithSisters'));
    assert.equal(redirected,1);
}
const p=expected.campaign,l=p.living,sisters=Object.keys(pack.barks);
assert.equal(sisters.length,14);
for(const id of sisters){
    assert.deepEqual(l.barks[id],pack.barks[id]);
    assert.notDeepEqual(l.barks[id],bare.campaign.living.barks[id]);
    assert.deepEqual(p.stories.filter(x=>x.character===id).map(x=>x.affinity),[20,40,65,85]);
}
assert.equal(l.duos.length,26);
assert.equal(l.threads.length,36);
const fingerprint=c=>({content:hash(c),rules:hashRules(c)});
const browsers=await runBrowsers(entry,async page=>{
    const primary=await page.evaluate(()=>M7Probe.campaignContent());
    assert.deepEqual(fingerprint(primary),fingerprint(actual));
    if(external)await page.addScriptTag({url:'/sisters.js'});
    const merged=external?await page.evaluate(()=>WithSisters.campaignContent()):primary;
    assert.deepEqual(fingerprint(merged),fingerprint(expected));
    return fingerprint(merged);
},extra);
const result={external,sourceSHA256:createHash('sha256').update(input).digest('hex'),
    sourceBond2:[...new Set(pack.extraStories.filter(x=>x.id.endsWith('-bond-2')).map(x=>x.affinity))],
    effective:[20,40,65,85],sisters:sisters.length,stories:p.stories.length-bare.campaign.stories.length,
    duos:l.duos.length-bare.campaign.living.duos.length,threads:l.threads.length-bare.campaign.living.threads.length,
    standalone:fingerprint(bare),node:fingerprint(expected),browsers};
const report='harness/m7/0210/sisters-compatibility.json';
if(write)writeFileSync(report,JSON.stringify(result,null,2)+'\n');
else if(existsSync(report))assert.deepEqual(result,JSON.parse(readFileSync(report)));
console.log(JSON.stringify(result,null,2));
