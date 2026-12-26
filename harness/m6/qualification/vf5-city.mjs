// Supplemental production-game probe. Keep separate from the office lab's VF5 rows.
import {waitForReading} from './await-reading.mjs';
import {openWindow,serve,sha,json} from '../../phase2/vf5-local.mjs';
import {pct} from '../../phase2/vf5-metrics.mjs';
import {writeFileSync,mkdirSync,readdirSync} from 'node:fs';
import {join} from 'node:path';
import assert from 'node:assert/strict';

const dir='apps/web/dist',out=process.argv[2];
const inventory=json(join(dir,'offline-assets.json'));
const files=Object.fromEntries(readdirSync(dir,{recursive:true,withFileTypes:true}).filter(f=>f.isFile())
    .map(f=>[join(f.parentPath,f.name).replaceAll('\\','/').slice(dir.length+1),true]));
const fixture=json('harness/m6/scenarios/metro/start.json');
assert.equal(fixture.engineVersion,'0.17.0');
mkdirSync(out);
const host=await serve({city:{dir,files}}),url=host.url('city','performance');
const save=(name,row)=>writeFileSync(join(out,name+'.json'),JSON.stringify(row,null,2)+'\n',{flag:'wx',flush:true});
let win;
const errors=[];
try{
    win=await openWindow(false);
    const {page,env}=win;
    page.on('pageerror',e=>errors.push(e.message));
    const entry={id:'auto',revision:1,text:JSON.stringify(fixture),meta:{lineageId:'vf5-test'},savedAt:1780000000000};
    await page.route('**/seed.html',r=>r.fulfill({contentType:'text/html',body:'<title>Isolated origin</title>'}));
    await page.goto(url+'seed.html');
    await page.evaluate(entry=>new Promise((ok,fail)=>{
        const r=indexedDB.open('out-of-tokens-office-2',1);
        r.onupgradeneeded=()=>r.result.createObjectStore('slots',{keyPath:'id'});
        r.onerror=()=>fail(r.error);
        r.onsuccess=()=>{
            const db=r.result,t=db.transaction('slots','readwrite');
            t.objectStore('slots').put(entry);
            t.oncomplete=()=>{db.close();ok()};
            t.onabort=()=>fail(t.error);
        };
        localStorage.setItem('oot-display-locale','0');
        localStorage.setItem('oot-display-theme','0');
    }),entry);
    await page.goto(url+'index.html');
    await page.waitForSelector('.advance-period:enabled');
    await page.keyboard.press('m');
    await page.waitForSelector('.map-dialog [data-open-city]');
    await waitForReading(()=>page.evaluate(async key=>
        (await navigator.serviceWorker.getRegistration())?.active?.state==='activated'&&await caches.has(key),
        inventory.key),'active worker and cache',90000);
    const open='.map-dialog [data-open-city]',back='.metro [data-show-campus]';
    await page.evaluate(({open,back})=>{
        const frames=[],inputs=[],interruptions=[];
        const start=performance.now();
        let last=start,active=true;
        const frame=()=>{
            const now=performance.now();
            frames.push([now,now-last]);last=now;
            if(active)requestAnimationFrame(frame);
        };
        const environment=()=>({width:innerWidth,height:innerHeight,dpr:devicePixelRatio,
            reduced:matchMedia('(prefers-reduced-motion: reduce)').matches,
            focus:document.hasFocus(),visibility:document.visibilityState,
            motion:document.documentElement.dataset.motion,theme:document.documentElement.dataset.theme});
        const opening=environment();
        window.addEventListener('blur',()=>interruptions.push('blur'));
        document.addEventListener('visibilitychange',()=>interruptions.push('visibility'));
        document.addEventListener('pointerdown',e=>{
            const begins=e.target.closest(open)?'open':e.target.closest(back)?'return':null;
            if(!begins)return;
            const row={name:begins,start:performance.now(),trusted:e.isTrusted};
            inputs.push(row);
            const paint=()=>{
                if(!document.querySelector(begins==='open'?back:open)){
                    requestAnimationFrame(paint);return;
                }
                requestAnimationFrame(()=>{row.ms=performance.now()-row.start});
            };
            requestAnimationFrame(paint);
        },true);
        requestAnimationFrame(frame);
        window.probe={inputs,frames,end(){
            active=false;
            return {opening,final:environment(),frames:frames.slice(1),inputs,interruptions};
        }};
    },{open,back});
    for(let i=0;i<12;i++){
        await page.locator(i%2?back:open).first().click();
        await page.waitForFunction(i=>!!window.probe.inputs[i]?.ms,i);
    }
    await page.waitForFunction(()=>window.probe.frames.length>=181);
    const sample=await page.evaluate(()=>window.probe.end());
    const after=await page.evaluate(()=>new Promise((ok,fail)=>{
        const r=indexedDB.open('out-of-tokens-office-2');
        r.onerror=()=>fail(r.error);
        r.onsuccess=()=>{
            const db=r.result,q=db.transaction('slots').objectStore('slots').get('auto');
            q.onsuccess=()=>{db.close();ok(q.result.text)};
            q.onerror=()=>fail(q.error);
        };
    }));
    const frames=sample.frames.map(x=>x[1]);
    const latencies=name=>sample.inputs.filter(x=>x.name===name).map(x=>x.ms);
    const metrics={key:inventory.key,original:sha(entry.text),after:sha(after),max:Math.max(...frames),
        frame95:pct(frames),open95:pct(latencies('open')),back95:pct(latencies('return'))};
    save('sample',{env,sample,metrics,errors});
    assert.equal(after,entry.text);
    assert.deepEqual(errors,[]);
    assert.deepEqual(sample.interruptions,[]);
    assert.equal(sample.inputs.length,12);
    assert.ok(sample.inputs.every((x,i)=>x.trusted&&x.ms>0&&x.name===(i%2?'return':'open')));
    assert.ok(!env.headless&&sample.opening.focus&&sample.opening.visibility==='visible');
    assert.deepEqual(sample.opening,sample.final);
    assert.equal(sample.opening.reduced,env.original.reduce);
    assert.equal(sample.opening.motion,'full');
    assert.deepEqual([sample.opening.width,sample.opening.height],[1280,720]);
    assert.ok(Math.abs(sample.opening.dpr-1)<.02);
    console.log(metrics);
}catch(error){
    save('failure',{error:String(error),errors});
    throw error;
}finally{
    try{await win?.close()}finally{await host.close()}
}
