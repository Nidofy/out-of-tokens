import {test,expect} from 'vitest';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';

test.each([
    ['reconnect',true,2,true],
    ['offline',false,1,false],
    ['interrupted',true,2,false],
    ['partial',true,1,false]
] as const)('X04 · %s only retries interrupted warm files in a live online plan',async(mode,onLine,attempts,success)=>{
    const scope='https://example.test/game/',events:Record<string,(e:unknown)=>void>={};
    const files=['art/scenes/office.webp','art/scenes/office-night.webp','art/other.webp'];
    const warm={rooms:{2:files},looks:{},owner:{},sizes:Object.fromEntries(files.map(f=>[f,10])),maxBytes:30};
    const source=readFileSync(new URL('./build/offline-worker.js',import.meta.url),'utf8');
    const script='const CORE=[],DEFERRED='+JSON.stringify(files)+',WARM_DEFERRED='+JSON.stringify(warm)+
        ',CACHE="oot-alpha-test",OFFLINE_BYTES=30;\n'+source;
    const self={registration:{scope},navigator:{onLine},addEventListener:(name:string,fn:(e:unknown)=>void)=>events[name]=fn};
    const {stores,caches}=windowLab(scope,()=>['active']);
    const seen=new Map<string,number>();
    const fetch=async(url:string)=>{
        const n=(seen.get(url)??0)+1;
        seen.set(url,n);
        if(url.includes('/scenes/')){
            if(mode==='partial')return new Response('part',{status:206});
            if(mode!=='reconnect'||n===1)throw new TypeError('Network unavailable');
        }
        return new Response('ok');
    };
    runInNewContext(script,{URL,self,Response,caches,fetch});
    let finished:Promise<unknown>|undefined,reply:unknown;
    events.message!({source:{id:'active'},data:{type:'WARM_MANIFEST',chapter:2,actors:[]},
        ports:[{postMessage:(data:unknown)=>reply=data}],waitUntil:(p:Promise<unknown>)=>finished=p});
    await finished;
    expect(reply).toMatchObject({ok:success,fetched:success?3:1,total:3,bytes:30});
    expect(files.map(file=>seen.get(scope+file))).toEqual([attempts,attempts,1]);
    expect(stores.get('oot-alpha-test')!.size).toBe(success?3:1);
});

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
 expect(putUrls).toEqual([]);
});

test('X04 · only windows present before activation may finish loading their old panel, even after worker restart',async()=>{
    const scope='https://example.test/office/';
    const script=readFileSync(new URL('./dist/sw.js',import.meta.url),'utf8');
    const meta=JSON.parse(readFileSync(new URL('./dist/offline-assets.json',import.meta.url),'utf8'));
    const entry=scope+meta.coreAssets.find((name:string)=>name.startsWith('assets/index-')&&name.endsWith('.js'));
    const stale='oot-alpha-before',bridge='oot-previous-'+meta.key;
    const old=scope+'assets/secondary-panels-abcdefgh.js',legacy=scope+'assets/legacy/old/snapshot.js';
    let windows=['first','second'];
    const {stores,caches,start}=windowLab(scope,()=>windows);
    const oldCache=await caches.open(stale);
    for(const u of [old,legacy,scope+'index.html',scope+'assets/unhashed.js',entry])
        await oldCache.put(u,new Response('previous'));
    await (await caches.open(meta.key)).put(entry,new Response('current'));
    let active:Promise<unknown>|undefined;
    const worker=start(script);
    worker.events.activate!({waitUntil:(p:Promise<unknown>)=>active=p});
    await active;
    expect(stores.has(stale)).toBe(false);
    expect([...stores.get(bridge)!.keys()].sort()).toEqual([scope+'__active_windows__',old].sort());
    expect(await worker.get(old,'first')).toBe('previous');
    expect(await worker.get(old,'new-window')).toBe('missing');
    expect(await worker.get(legacy,'second')).toBe('missing');
    windows=['second','new-window'];
    const restarted=start(script);
    expect(await restarted.get(entry,'new-window')).toBe('current');
    expect(await restarted.get(old,'second')).toBe('previous');
    expect(stores.get(meta.key)?.has(old)).toBe(false);
    windows=['new-window'];
    expect(await restarted.get(entry,'new-window')).toBe('current');
    expect(stores.has(bridge)).toBe(false);
    expect(await restarted.get(old,'second')).toBe('missing');
});

test('X04 · three live releases retain only their own lazy modules and drop each cohort on close',async()=>{
    const scope='https://example.test/game/',windows=['A'];
    const {stores,caches,start}=windowLab(scope,()=>windows);
    const moduleOf=(id:string)=>'assets/panel-'+id.repeat(8)+'.js';
    const shared='assets/chunk-abcdefgh.css',third='oot-alpha-c',bridge='oot-previous-'+third;
    const source=readFileSync(new URL('./build/offline-worker.js',import.meta.url),'utf8');
    async function upgrade(id:string,activate=true){
        const key='oot-alpha-'+id;
        const urls=[moduleOf(id),...(id==='c'?[]:[shared])];
        const code='const CORE='+JSON.stringify(urls)+',DEFERRED=[],CACHE='+JSON.stringify(key)+';\n'+source;
        const current=await caches.open(key);
        for(const url of urls)await current.put(scope+url,new Response(url));
        const worker=start(code);
        if(activate){
            let ready:Promise<unknown>|undefined;
            worker.events.activate!({waitUntil:(p:Promise<unknown>)=>ready=p});
            await ready;
        }
        return worker.get;
    }
    await upgrade('a');
    const middle=await upgrade('b');
    expect(await middle(scope+moduleOf('a'),'A')).toBe(moduleOf('a'));
    windows.push('B');
    await upgrade('c');
    windows.push('C');
    // A worker restart must not grant cross-generation access.
    const get=await upgrade('c',false);
    for(const id of ['A','B','C']){
        for(const target of ['a','b']){
            const url=moduleOf(target);
            expect(await get(scope+url,id)).toBe(target===id.toLowerCase()?url:'missing');
        }
        expect(await get(scope+shared,id)).toBe(id==='C'?'missing':shared);
    }
    expect([...stores.keys()].sort()).toEqual([third,bridge]);
    windows.shift();
    expect(await get(scope+moduleOf('c'),'C')).toBe(moduleOf('c'));
    expect(stores.get(bridge)?.has(scope+moduleOf('a'))).toBe(false);
    expect(await get(scope+shared,'B')).toBe(shared);
    expect(await get(scope+moduleOf('b'),'B')).toBe(moduleOf('b'));
    windows.shift();
    await get(scope+moduleOf('c'),'C');
    expect([...stores.keys()]).toEqual([third]);
});

function windowLab(scope:string,clients:()=>string[],workers:()=>{id:string;url:string}[]=()=>[]){
    const stores=new Map<string,Map<string,Response>>();
    const name=(q:string|Request)=>typeof q==='string'?q:q.url;
    const caches={
        open:async(key:string)=>{
            const store=stores.get(key)??new Map<string,Response>();
            stores.set(key,store);
            return {
                delete:async(q:string|Request)=>store.delete(name(q)),
                keys:async()=>[...store.keys()].map(x=>new Request(x)),
                put:async(q:string|Request,data:Response)=>{store.set(name(q),data.clone())},
                match:async(q:string|Request)=>store.get(name(q))?.clone()
            };
        },
        has:async(key:string)=>stores.has(key),
        keys:async()=>[...stores.keys()],
        delete:async(key:string)=>stores.delete(key)
    };
    function start(script:string){
        const events:Record<string,(e:unknown)=>void>={};
        const self={registration:{scope},clients:{claim:async()=>{},matchAll:async({type}:{type:string})=>[
            ...clients().map(id=>({id,url:scope,type:'window'})),
            ...(type==='all'?workers().map(w=>({...w,type:'worker'})):[])
        ]},
            addEventListener:(name:string,fn:(e:unknown)=>void)=>events[name]=fn};
        runInNewContext(script,{URL,self,Response,caches,fetch:async()=>new Response('missing',{status:404})});
        const get=async(url:string,clientId:string,destination:RequestDestination='',resultingClientId='')=>{
            let result:Promise<Response>|undefined;
            const pending:Promise<unknown>[]=[];
            const request=Object.defineProperty(new Request(url),'destination',{value:destination});
            events.fetch!({request,clientId,resultingClientId,respondWith:(p:Promise<Response>)=>result=p,
                waitUntil:(p:Promise<unknown>)=>pending.push(p)});
            await Promise.all(pending);
            return (await result)!.text();
        };
        return {events,get};
    }
    return {stores,caches,start};
}

test('X04 · only an old entry fetched by its own tab can pass the module list to its workers',async()=>{
    const scope='https://example.test/game/';
    let windows=['old'];
    let workers=[{id:'booting',url:scope+'assets/save-encoder-worker-ijklmnop.js'},
        {id:'outside',url:'https://example.test/assets/save-encoder-worker-ijklmnop.js'},
        {id:'plain',url:scope+'assets/worker.js'}];
    const {stores,caches,start}=windowLab(scope,()=>windows,()=>workers);
    const source=readFileSync(new URL('./build/offline-worker.js',import.meta.url),'utf8');
    const script='const CORE=["assets/index-12345678.js"],DEFERRED=[],CACHE="oot-alpha-current";\n'+source;
    const previous=await caches.open('oot-alpha-earlier');
    const a=scope+'assets/experience-worker-abcdefgh.js',b=scope+'assets/save-encoder-worker-ijklmnop.js';
    const chunk=scope+'assets/content-abcdefgh.js',page=scope+'assets/index-12345678.js';
    for(const url of [a,b,chunk])await previous.put(url,new Response(url));
    await (await caches.open('oot-alpha-current')).put(page,new Response('current'));
    const worker=start(script);
    let ready:Promise<unknown>|undefined;
    worker.events.activate!({waitUntil:(p:Promise<unknown>)=>ready=p});
    await ready;
    windows.push('new');
    const get=worker.get;
    expect(await get(a,'new','worker','unbound')).toBe('missing');
    expect(await get(a,'old','script','not-worker')).toBe(a);
    expect(await get(page,'old','worker','new-build')).toBe('current');
    const results=await Promise.all([get(a,'old','worker','advice'),get(b,'old','worker','encode')]);
    expect(results).toEqual([a,b]);
    const after=start(script);
    for(const client of ['advice','encode','booting'])expect(await after.get(chunk,client,'worker')).toBe(chunk);
    for(const client of ['new','unbound','not-worker','new-build','plain','outside',''])
        expect(await after.get(chunk,client,'worker')).toBe('missing');
    expect(stores.get('oot-alpha-current')?.has(chunk)).toBe(false);
    windows=['new'];
    workers=[];
    await after.get(page,'new');
    expect(await after.get(chunk,'advice','worker')).toBe('missing');
    expect(stores.has('oot-previous-oot-alpha-current')).toBe(false);
});

test('0.17.1 · root navigation hits cached index.html online and ?vcr4Retry hits current and bridge caches',async()=>{
    const scope='https://example.test/game/';
    const source=readFileSync(new URL('./build/offline-worker.js',import.meta.url),'utf8');
    const currentChunk='assets/secondary-panels-12345678.js';
    const oldChunk='assets/secondary-panels-abcdefgh.js';
    const script='const CORE=["index.html",'+JSON.stringify(currentChunk)+'],DEFERRED=["assets/partial-12345678.js"],CACHE="oot-alpha-v2";\n'+source;
    const windows=['old'];
    const {stores,caches}=windowLab(scope,()=>windows);
    await (await caches.open('oot-alpha-v1')).put(scope+oldChunk,new Response('old-module'));
    const cur=await caches.open('oot-alpha-v2');
    await cur.put(scope+'index.html',new Response('cached-shell'));
    await cur.put(scope+currentChunk,new Response('current-module'));
    let networkCalls=0;
    const events:Record<string,(e:unknown)=>void>={};
    const self={registration:{scope},clients:{claim:async()=>{},matchAll:async()=>windows.map(id=>({id,url:scope,type:'window'}))},
        addEventListener:(name:string,fn:(e:unknown)=>void)=>events[name]=fn};
    runInNewContext(script,{URL,self,Response,caches,fetch:async()=>{networkCalls++;return new Response('partial',{status:206});}});
    let ready:Promise<unknown>|undefined;
    events.activate!({waitUntil:(p:Promise<unknown>)=>ready=p});
    await ready;
    // Non-200 (206 Partial Content) deferred warmup response must not be cached.
    expect(stores.get('oot-alpha-v2')?.has(scope+'assets/partial-12345678.js')).toBe(false);
    const beforeNavCalls=networkCalls;
    const req=(url:string,mode:RequestMode='cors',clientId='old')=>{
        let result:Promise<Response>|undefined;
        const pending:Promise<unknown>[]=[];
        const request=Object.defineProperty(new Request(url),'mode',{value:mode});
        events.fetch!({request,clientId,resultingClientId:'',respondWith:(p:Promise<Response>)=>result=p,
            waitUntil:(p:Promise<unknown>)=>pending.push(p)});
        return Promise.all(pending).then(()=>result!.then(r=>r.text()));
    };
    // Root '/' navigation must hit cached index.html without hitting the network.
    expect(await req(scope,'navigate','new')).toBe('cached-shell');
    expect(networkCalls).toBe(beforeNavCalls);
    // ?vcr4Retry=1 must hit both the current cache and the cross-generation bridge cache.
    expect(await req(scope+currentChunk+'?vcr4Retry=1','cors','new')).toBe('current-module');
    expect(await req(scope+oldChunk+'?vcr4Retry=2','cors','old')).toBe('old-module');
    expect(networkCalls).toBe(beforeNavCalls);
});
