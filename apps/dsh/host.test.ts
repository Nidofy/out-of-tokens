import{test,expect}from'vitest';
import{mkdtemp,writeFile,readFile,rm,mkdir}from'node:fs/promises';
import{tmpdir}from'node:os';
import{join,resolve}from'node:path';
import{createServer,request}from'node:http';
import{spawn}from'node:child_process';
import{loadFullContent}from'oot-content';
import{createInitialState}from'oot-core';
import{save}from'oot-persistence';
import{HostSaves}from'oot-platform';
import{FileSaves}from'./src/store.js';
import{apply}from'./src/index.js';
import type{Handler}from'./src/index.js';
import{apply as applyClient}from'./src/client.js';
const content=loadFullContent(),text=save(content,11,[],createInitialState(content,11));
test('Host fetch adapter preserves the browser receiver',async()=>{const original=globalThis.fetch;globalThis.fetch=function(this:unknown){if(this!==globalThis)throw Error('Illegal invocation');return Promise.resolve(new Response(JSON.stringify({records:Array(9).fill(null)})));} as typeof fetch;const client=new HostSaves();try{expect(await client.list()).toHaveLength(9);}finally{await client.close();globalThis.fetch=original;}});
async function profile(){return mkdtemp(join(tmpdir(),'oot-m3-test-'));}
async function clean(dir:string){if(!resolve(dir).startsWith(resolve(tmpdir())+'\\oot-m3-test-')&&!resolve(dir).startsWith(resolve(tmpdir())+'/oot-m3-test-'))throw Error('UNSAFE_TEST_CLEANUP');await rm(dir,{recursive:true,force:true});}
test('Three separate processes contend for exactly one initial revision',async()=>{const dir=await profile();const child=()=>new Promise<string>((resolve,reject)=>{const p=spawn(process.execPath,['--import','tsx','apps/dsh/cas-worker.mjs'],{env:{...process.env,OOT_TEST_PROFILE:dir},windowsHide:true});let out='',err='';p.stdout.on('data',x=>out+=String(x));p.stderr.on('data',x=>err+=String(x));p.on('error',reject);p.on('exit',code=>code===0?resolve(out.trim()):reject(Error(err)));});try{const results=await Promise.all([child(),child(),child()]);expect(results.filter(r=>r==='won')).toHaveLength(1);expect(results.filter(r=>r==='conflict')).toHaveLength(2);}finally{await clean(dir);}},20000);
test('Host CAS serializes independent owners and atomically rotates five backups',async()=>{const dir=await profile(),a=await FileSaves.open(dir,content),b=await FileSaves.open(dir,content);try{const results=await Promise.allSettled([a.write('auto',text,0),b.write('auto',text,0)]);expect(results.filter(r=>r.status==='fulfilled')).toHaveLength(1);expect(results.find(r=>r.status==='rejected')).toMatchObject({reason:{message:'SAVE_CONFLICT'}});for(let i=1;i<=7;i++)await a.write('auto',text,i);const rows=await b.list();expect(rows.find(r=>r?.id==='auto')!.revision).toBe(8);expect(rows.filter(r=>r?.id.startsWith('backup')).map(r=>r!.revision)).toEqual([7,6,5,4,3]);}finally{await a.close();await b.close();await clean(dir);}});
test('Invalid, incompatible and corrupted saves cannot replace a valid file',async()=>{const dir=await profile(),a=await FileSaves.open(dir,content);try{await a.write('manual-1',text,0);const before=await readFile(a.file,'utf8');await expect(a.write('manual-1','{}',1)).rejects.toThrow();await expect(a.write('manual-1',text.replace(content.version,'incompatible-version'),1)).rejects.toThrow();await expect(a.write('../village' as 'auto',text,0)).rejects.toThrow('INVALID_SLOT');expect(await readFile(a.file,'utf8')).toBe(before);await writeFile(a.file,'broken');await expect(a.write('auto',text,0)).rejects.toThrow();expect(await readFile(a.file,'utf8')).toBe('broken');}finally{await a.close();await clean(dir);}});
test('Cancellation and disposal do not reopen an owner or alter another namespace',async()=>{const dir=await profile();await mkdir(join(dir,'ai-village'));await writeFile(join(dir,'ai-village','world.json'),'sentinel');const a=await FileSaves.open(dir,content);try{const stop=new AbortController();stop.abort();await expect(a.write('auto',text,0,stop.signal)).rejects.toThrow();await a.close();await expect(a.write('auto',text,0)).rejects.toThrow('HOST_CLOSED');expect(await readFile(join(dir,'ai-village','world.json'),'utf8')).toBe('sentinel');}finally{await clean(dir);}});
test('Lost write response blocks further writes until explicit read-only reconciliation',async()=>{let posts=0;const client=new HostSaves((async(_url,init)=>{if(init?.method==='POST'){posts++;throw Error('NETWORK_LOST');}return new Response(JSON.stringify({records:[null,null,null,{id:'auto',revision:1,text,savedAt:1},null,null,null,null,null]}));}) as typeof fetch);await expect(client.write('auto',text,0)).rejects.toThrow('NETWORK_LOST');await expect(client.write('auto',text,0)).rejects.toThrow('WRITE_UNCERTAIN');await client.list();await expect(client.write('auto',text,0)).rejects.toThrow('WRITE_UNCERTAIN');expect(posts).toBe(1);expect((await client.read('auto'))?.revision).toBe(1);await client.close();});
async function host(){const dir=await profile();let handler:Handler=async(_q,r)=>r.end(),dispose:()=>Promise<void>=async()=>{};await apply({profileContext:{dir},on(_event,fn){handler=fn;},effect(factory){dispose=factory();}},resolve('apps/dsh/dist'));const server=createServer((q,r)=>{void handler(q,r,()=>{r.writeHead(404);r.end('neighbor');});});await new Promise<void>(r=>server.listen(0,'127.0.0.1',r));const address=server.address();if(!address||typeof address==='string')throw Error('NO_PORT');const base=`http://127.0.0.1:${address.port}`;return{dir,base,dispose,close:async()=>{await dispose();server.closeAllConnections();await new Promise<void>((r,j)=>server.close(e=>e?j(e):r()));await clean(dir);}};}
test('Authenticated route contract serves game and CAS while foreign namespaces fall through',async()=>{const h=await host();try{const client=new HostSaves(fetch,h.base+'/out-of-tokens/api/saves');expect(await client.list()).toHaveLength(9);expect(await client.write('manual-1',text,0)).toBe(1);await expect(client.write('manual-1',text,0)).rejects.toThrow('SAVE_CONFLICT');expect((await client.read('manual-1'))?.text).toBe(text);const web=await fetch(h.base+'/out-of-tokens/web/index.html?dsh=1');expect(web.status).toBe(200);expect(web.headers.get('content-security-policy')).toContain("frame-ancestors 'self'");expect(await(await fetch(h.base+'/nidofy/ai-village/')).text()).toBe('neighbor');expect((await fetch(h.base+'/out-of-tokens/web/%2e%2e%2fcontent.json')).status).toBe(404);await client.close();}finally{await h.close();}});
test('Host refuses foreign origin, malformed JSON and unsupported methods',async()=>{const h=await host();try{expect((await fetch(h.base+'/out-of-tokens/api/saves',{headers:{Origin:'https://foreign.invalid'}})).status).toBe(403);expect((await fetch(h.base+'/out-of-tokens/api/saves',{method:'POST',headers:{'Content-Type':'application/json'},body:'{'})).status).toBe(400);expect((await fetch(h.base+'/out-of-tokens/api/saves',{method:'DELETE'})).status).toBe(404);}finally{await h.close();}});
test('Host unload cancels incomplete request bodies and leaves neighboring routes usable',async()=>{const h=await host();try{const req=request(h.base+'/out-of-tokens/api/saves',{method:'POST',headers:{'Content-Type':'application/json','Content-Length':'999'}},res=>res.resume());const ended=new Promise<void>(r=>{req.once('error',()=>r());req.once('close',()=>r());});req.write('{');await new Promise(r=>setTimeout(r,20));await h.dispose();await ended;expect(await(await fetch(h.base+'/nidofy/ai-village/')).text()).toBe('neighbor');expect((await fetch(h.base+'/out-of-tokens/api/saves')).status).toBe(503);}finally{await h.close();}},15000);

test('0.17.1 · DSH client displays disconnected state visibly and exposes force-close after failed checkpoint',async()=>{
 const listeners=new Map<string,Set<(...args:unknown[])=>void>>();
 const emit=(map:Map<string,Set<(...args:unknown[])=>void>>,type:string,ev:unknown={})=>{for(const fn of map.get(type)??[])fn(ev);};
 class FakeEl {
  tag:string;textContent='';type='';src='';title='';referrerPolicy='';hidden=false;disabled=false;open=false;
  dataset:Record<string,string>={};style:Record<string,string>={};
  sandbox={add:()=>{}};children:FakeEl[]=[];parentNode:FakeEl|null=null;focused=false;
  events=new Map<string,Set<(...args:unknown[])=>void>>();
  contentWindow={postMessage:(()=>{}) as (msg:unknown)=>void};
  constructor(tag:string){this.tag=tag;}
  get isConnected(){return this.parentNode!==null;}
  append(...nodes:FakeEl[]){for(const n of nodes){n.parentNode=this;this.children.push(n);}}
  remove(){if(this.parentNode){this.parentNode.children=this.parentNode.children.filter(c=>c!==this);this.parentNode=null;}}
  setAttribute(){}
  addEventListener(type:string,fn:(...args:unknown[])=>void){if(!this.events.has(type))this.events.set(type,new Set());this.events.get(type)!.add(fn);}
  click(){emit(this.events,'click',{preventDefault(){},stopPropagation(){}});}
  showModal(){this.open=true;}
  close(){this.open=false;}
  focus(){this.focused=true;}
 }
 const body=new FakeEl('body');
 const orig={document:globalThis.document,window:globalThis.window,location:globalThis.location,MutationObserver:globalThis.MutationObserver};
 let connState='disconnected';
 let cleanup:(()=>Promise<void>|void)|undefined;
 try{
  Object.assign(globalThis,{
   location:{origin:'http://localhost:3000'},
   MutationObserver:class{observe(){}disconnect(){}},
   window:{
    addEventListener(type:string,fn:(...args:unknown[])=>void){if(!listeners.has(type))listeners.set(type,new Set());listeners.get(type)!.add(fn);},
    removeEventListener(type:string,fn:(...args:unknown[])=>void){listeners.get(type)?.delete(fn);}
   },
   document:{
    body,
    createElement:(tag:string)=>new FakeEl(tag),
    querySelector:()=>null,
    addEventListener(){},
    removeEventListener(){}
   }
  });
  applyClient({
   get:()=>({state:{getSnapshot:()=>connState,subscribe:()=>()=>{}}}),
   effect:(factory)=>{cleanup=factory();},
   on(){}
  });
  const launch=body.children.find(c=>c.dataset.ootLauncher==='true')!;
  const panel=body.children.find(c=>c.dataset.ootPanel==='true')!;
  const [closeBtn,forceBtn,statusEl,frame]=panel.children as [FakeEl,FakeEl,FakeEl,FakeEl];

  // Disconnected open must visibly show the panel with disconnected status instead of silent failure.
  launch.click();
  expect(panel.open).toBe(true);
  expect(frame.hidden).toBe(true);
  expect(statusEl.textContent).toContain('Disconnected');
  closeBtn.click();
  expect(panel.open).toBe(false);

  // Connected open + ready frame + failed checkpoint must show force-close escape button so user is never trapped.
  connState='connected';
  launch.click();
  expect(panel.open).toBe(true);
  expect(frame.hidden).toBe(false);
  emit(listeners,'message',{origin:'http://localhost:3000',source:frame.contentWindow,data:{type:'oot:ready'}});
  let sentId=0;
  frame.contentWindow.postMessage=(msg:unknown)=>{sentId=(msg as {id:number}).id;};
  closeBtn.click();
  expect(sentId).toBeGreaterThan(0);
  emit(listeners,'message',{origin:'http://localhost:3000',source:frame.contentWindow,data:{type:'oot:checkpoint-result',id:sentId,ok:false}});
  await new Promise(r=>setTimeout(r,10));
  expect(panel.open).toBe(true);
  expect(forceBtn.hidden).toBe(false);
  forceBtn.click();
  expect(panel.open).toBe(false);
  expect(forceBtn.hidden).toBe(true);
  frame.contentWindow.postMessage=(msg:unknown)=>{emit(listeners,'message',{origin:'http://localhost:3000',source:frame.contentWindow,data:{type:'oot:checkpoint-result',id:(msg as {id:number}).id,ok:true}});};
 }finally{
  await cleanup?.();
  Object.assign(globalThis,orig);
 }
});
