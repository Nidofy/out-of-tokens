import {test,expect} from 'vitest';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';

test.each(['http://localhost/assets/scene.js','http://localhost/deep-link'])('offline Vary: Origin cache serves %s',async url=>{
 const listeners:Record<string,(event:unknown)=>void>={};
 const scope='http://localhost/';const payload=new Response('offline-ok',{headers:{Vary:'Origin'}});
 const cache={match:async(request:string|Request,options?:CacheQueryOptions)=>{
  const target=typeof request==='string'?request:request.url;
  return options?.ignoreVary&&(target.endsWith('/scene.js')||target.endsWith('/index.html'))?payload.clone():undefined;
 }};
 runInNewContext(readFileSync(new URL('./dist/sw.js',import.meta.url),'utf8'),{URL,self:{registration:{scope},addEventListener:(name:string,fn:(event:unknown)=>void)=>listeners[name]=fn},caches:{open:async()=>cache,match:cache.match},fetch:async()=>{throw Error('SERVER_STOPPED');}});
 let response:Promise<Response>|undefined;
 listeners.fetch!({request:{url,method:'GET',mode:url.endsWith('deep-link')?'navigate':'cors'},respondWith:(r:Promise<Response>)=>response=r});
 expect(await (await response)!.text()).toBe('offline-ok');
});

test('activate evicts stale oot-alpha caches while preserving current and unrelated caches',async()=>{
 const listeners:Record<string,(event:unknown)=>void>={};
 const scope='http://localhost/';
 const manifest=JSON.parse(readFileSync(new URL('./dist/offline-assets.json',import.meta.url),'utf8')) as {key:string;coreAssets:string[];deferredAssets:string[]};
 const deleted:string[]=[],putUrls:string[]=[];
 const cache={
  match:async()=>undefined,
  addAll:async()=>undefined,
  put:async(req:string|Request)=>{putUrls.push(typeof req==='string'?req:req.url);}
 };
 let claimed=false;
 runInNewContext(readFileSync(new URL('./dist/sw.js',import.meta.url),'utf8'),{
  URL,
  self:{registration:{scope},clients:{claim:async()=>{claimed=true;}},addEventListener:(name:string,fn:(event:unknown)=>void)=>listeners[name]=fn},
  caches:{
   open:async()=>cache,
   match:async()=>undefined,
   keys:async()=>['oot-alpha-stale000001','oot-alpha-stale000002',manifest.key,'other-app-v1'],
   delete:async(k:string)=>{deleted.push(k);return true;}
  },
  fetch:async()=>new Response('warm-ok',{status:200})
 });
 let activated:Promise<unknown>|undefined;
 listeners.activate!({waitUntil:(p:Promise<unknown>)=>activated=p});
 await activated;
 expect(claimed).toBe(true);
 expect(deleted).toEqual(['oot-alpha-stale000001','oot-alpha-stale000002']);
 expect(putUrls.length).toBe(manifest.deferredAssets.length);
});
