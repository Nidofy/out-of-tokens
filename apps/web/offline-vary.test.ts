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

test('X04 · only windows present before activation may finish loading their old panel, even after worker restart',async()=>{
    const scope='https://example.test/office/';
    const script=readFileSync(new URL('./dist/sw.js',import.meta.url),'utf8');
    const meta=JSON.parse(readFileSync(new URL('./dist/offline-assets.json',import.meta.url),'utf8'));
    const entry=scope+meta.coreAssets.find((name:string)=>name.startsWith('assets/index-')&&name.endsWith('.js'));
    const stale='oot-alpha-before',bridge='oot-previous-'+meta.key;
    const old=scope+'assets/secondary-panels-abcdefgh.js',legacy=scope+'assets/legacy/old/snapshot.js';
    let windows=['first','second'];
    const stores=new Map<string,Map<string,Response>>();
    const name=(q:string|Request)=>typeof q==='string'?q:q.url;
    const caches={
        open:async(key:string)=>{
            const store=stores.get(key)??new Map<string,Response>();
            stores.set(key,store);
            return {
                keys:async()=>[...store.keys()].map(x=>new Request(x)),
                put:async(q:string|Request,data:Response)=>{store.set(name(q),data.clone())},
                match:async(q:string|Request)=>store.get(name(q))?.clone()
            };
        },
        has:async(key:string)=>stores.has(key),
        keys:async()=>[...stores.keys()],
        delete:async(key:string)=>stores.delete(key)
    };
    const oldCache=await caches.open(stale);
    for(const u of [old,legacy,scope+'index.html',scope+'assets/unhashed.js',entry])
        await oldCache.put(u,new Response('previous'));
    await (await caches.open(meta.key)).put(entry,new Response('current'));
    function start(){
        const events:Record<string,(e:unknown)=>void>={};
        const self={registration:{scope},clients:{claim:async()=>{},matchAll:async()=>windows.map(id=>({id,url:scope}))},
            addEventListener:(name:string,fn:(e:unknown)=>void)=>events[name]=fn};
        runInNewContext(script,{URL,self,Response,caches,fetch:async()=>new Response('missing',{status:404})});
        const get=async(url:string,clientId:string)=>{
            let result:Promise<Response>|undefined;
            const pending:Promise<unknown>[]=[];
            events.fetch!({request:new Request(url),clientId,respondWith:(p:Promise<Response>)=>result=p,
                waitUntil:(p:Promise<unknown>)=>pending.push(p)});
            await Promise.all(pending);
            return (await result)!.text();
        };
        return {events,get};
    }
    let active:Promise<unknown>|undefined;
    const worker=start();
    worker.events.activate!({waitUntil:(p:Promise<unknown>)=>active=p});
    await active;
    expect(stores.has(stale)).toBe(false);
    expect([...stores.get(bridge)!.keys()].sort()).toEqual([scope+'__active_windows__',old].sort());
    expect(await worker.get(old,'first')).toBe('previous');
    expect(await worker.get(old,'new-window')).toBe('missing');
    expect(await worker.get(legacy,'second')).toBe('missing');
    windows=['second','new-window'];
    const restarted=start();
    expect(await restarted.get(entry,'new-window')).toBe('current');
    expect(await restarted.get(old,'second')).toBe('previous');
    expect(stores.get(meta.key)?.has(old)).toBe(false);
    windows=['new-window'];
    expect(await restarted.get(entry,'new-window')).toBe('current');
    expect(stores.has(bridge)).toBe(false);
    expect(await restarted.get(old,'second')).toBe('missing');
});
