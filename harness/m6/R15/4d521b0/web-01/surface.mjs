import {serve,openWindow,sha,json} from '../../../../phase2/vf5-local.mjs';
import assert from 'node:assert/strict';
import {readdirSync,readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {writeFileSync,mkdtempSync,unlinkSync,rmdirSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {loadCityCandidate} from '../../../../../packages/oot-content/dist/index.js';
import {hash,save,restore} from '../../../../../packages/oot-persistence/dist/index.js';
import {createInitialState,dispatchCommand,getViewModel} from '../../../../../packages/oot-core/dist/index.js';

const dir='apps/web/dist',files=Object.fromEntries(readdirSync(dir,{recursive:true}).map(f=>[f.replaceAll('\\','/'),true]));
const start=json('harness/m6/scenarios/start.json'),originals=json('tools/m6-legacy-export/fixtures.json');
const content=loadCityCandidate();
const mid=()=>{
 const {seed,commands}=json('harness/m6/R10/df87a9f/traces.json').traces['build-2'];
 let s=createInitialState(content,seed);
 for(const command of commands){const r=dispatchCommand(s,command,content);assert.equal(r.error,null);s=r.state}
 assert.equal(s.campaign.chapter,2);
 console.log('Chapter 2',s.absoluteSlot,getViewModel(s,content).actors.map(a=>a.id));
 return JSON.parse(save(content,seed,commands,s));
};
const host=await serve({test:{dir,files}});
let win,page,ctx;
const errors=[];
const click=sel=>page.locator(sel).first().click();
const show=sel=>page.locator(sel).first().waitFor({state:'visible'});
const hide=sel=>page.locator(sel).first().waitFor({state:'hidden'});
const key=k=>page.keyboard.press(k);
const act=k=>click('[data-act="'+k+'"]');
const field=async(k,v)=>{
 const btn=page.locator('[data-field="'+k+'"] [data-option="'+v+'"]');
 if(await btn.count())return btn.first().click();
 return page.selectOption('select[data-field="'+k+'"]',v);
};
const saved=async()=>{
 await show('.ui2-hud-save-pill[data-save-kind=saved]');
 return JSON.parse((await storage()).auto.text);
};
const replay=async(name,expected)=>{
 const doc=await saved(),s=restore(content,JSON.stringify(doc)).state;
 assert.equal(hash(s),doc.stateHash);
 if(expected){
  assert.deepEqual(doc.commands,expected.commands);
  assert.equal(doc.stateHash,expected.stateHash);
 }
 const temp=mkdtempSync(join(tmpdir(),'oot-replay-')),path=join(temp,'synthetic.json');
 try{
  writeFileSync(path,JSON.stringify(doc),{flag:'wx'});
  const result=execFileSync(process.execPath,['apps/sim-cli/dist/city.js','replay','--profile','full','--file',path],{encoding:'utf8'});
  assert.ok(result.includes('REPLAY_OK '+doc.stateHash));
 }finally{unlinkSync(path);rmdirSync(temp)}
 console.log(name,doc.commands.length,'commands',s.absoluteSlot,'CLI',doc.stateHash);
 return doc;
};
const shot=async name=>{if(process.env.CITY_SHOT)await page.screenshot({path:join(tmpdir(),'r15-'+name+'.png')})};
const dump=async()=>console.log((await page.locator('body').innerText()).slice(-360),
 await page.locator('button:visible').evaluateAll(a=>a.slice(-8).map(x=>[x.className,x.innerText.slice(0,18),x.ariaLabel].join('|'))));
const storage=async (rows=[],p=page)=>p.evaluate(rows=>new Promise((ok,fail)=>{
 const req=indexedDB.open('out-of-tokens-office-2',1);
 req.onupgradeneeded=()=>req.result.createObjectStore('slots',{keyPath:'id'});
 req.onerror=()=>fail(req.error);
 req.onsuccess=()=>{
  const db=req.result,t=db.transaction('slots',rows.length?'readwrite':'readonly'),store=t.objectStore('slots');
  for(const row of rows)store.put(row);
  const read=store.getAll();
  t.oncomplete=()=>{db.close();ok(Object.fromEntries(read.result.map(r=>[r.id,r])))};
  t.onabort=()=>fail(t.error);
 };
}),rows);
const entry=(id,obj)=>({id,revision:1,text:typeof obj==='string'?obj:JSON.stringify(obj),meta:{lineageId:'r15-'+id},savedAt:1780000000000});
const fresh=async(name,rows,{sw=false,english=false,art=true,fault=false}={})=>{
 await ctx?.close();
 ctx=await win.browser.newContext({viewport:{width:1280,height:720},serviceWorkers:sw?'allow':'block'});
 page=await ctx.newPage();
 page.setDefaultTimeout(6500);
 page.on('pageerror',e=>{errors.push(e.message);console.log('pageerror',e.message.slice(0,120))});
 const url=host.url('test',name);
 if(!art)await page.route('**/art/**',r=>r.fulfill({status:404,body:''}));
 if(fault)await page.route('**/secondary-panels-*.js',r=>r.fulfill({status:503,body:''}),{times:1});
 await page.route('**/seed.html',r=>r.fulfill({contentType:'text/html',body:'<title>Disposable test origin</title>'}));
 await page.goto(url+'seed.html');
 await storage(rows);
 await page.evaluate(en=>{localStorage.setItem('oot-display-locale',en?'1':'0');localStorage.setItem('oot-display-motion',en?'0':'1');localStorage.setItem('oot-display-theme',en?'1':'0');localStorage.setItem('oot-portraits-legacy',en?'1':'0')},english);
 await page.goto(url+'index.html');
 await show('.studio-app');await show('.advance-period:enabled');
 return url;
};
const enter=async()=>{await show('.advance-period:enabled');await key('m');await click('.map-dialog [data-open-city]');await show('.metro')};
const advance=async n=>{for(let i=0;i<n;i++)await act('advance')};
const run=async cb=>{
 try{
  win=await openWindow(true);
  console.log(win.env.browser);
  await cb();
  assert.deepEqual(errors,[]);
  console.log('Uncaught page errors',errors.length);
 }catch(e){if(page&&!page.isClosed())await dump().catch(()=>{});throw e}
 finally{await ctx?.close();await win?.close();await host.close()}
};

export {assert,sha,json,host,content,getViewModel,dispatchCommand,restore,save,start,originals,mid,ctx,page,click,show,hide,key,act,field,shot,storage,entry,fresh,enter,advance,run,saved,replay};
