// CACHE, CORE and DEFERRED are generated together from the production files.
const scope = self.registration.scope;
const scopeRoot = new URL(scope);
const indexUrl = new URL('index.html',scope).href;
const manifestUrls = new Set([...CORE,...DEFERRED].map(path => new URL(path,scope).href));
const previous = 'oot-previous-' + CACHE;
const marker = new URL('__active_windows__',scope).href;
const stripRetry = url => {
    if (!url.searchParams.has('vcr4Retry')) return url.href;
    const clean = new URL(url.href);
    clean.searchParams.delete('vcr4Retry');
    return clean.href;
};
const moduleUrl = href => href.startsWith(scope) &&
    /^assets\/[\w-]+-[\w-]{8,}\.(?:js|css)$/.test(href.slice(scope.length));
// Include already-running dedicated module workers in a subsequent cutover.
// Unrelated workers, other scopes, and unhashed entry points do not qualify.
const clientsInScope = async () => (await self.clients.matchAll({type:'all',includeUncontrolled:true}))
    .filter(c => c.url.startsWith(scope) && (c.type === 'window' || c.type === 'worker' && moduleUrl(c.url)))
    .map(c => c.id);

// Activation can happen while an older window has yet to load its saves panel.
// Preserve only its hashed module URLs, scoped to the pre-activation clients.
// Never copy a shell, verifier, data file or old module into the current cache.
// Store the module list separately from the bytes. Two active versions can
// share a module in the current cache and both need it on the next update.
const modules = async cache => (await cache.keys()).map(r => r.url).filter(moduleUrl);
async function assignments(cache) {
    const entry = await cache.match(marker);
    if (!entry) return [];
    const list = await entry.json();
    // The first bridge stored a single list of client IDs.
    if (typeof list[0] === 'string') return [{ids:list,urls:await modules(cache)}];
    return list;
}
const remember = (cache,groups) => cache.put(marker,new Response(JSON.stringify(groups)));
async function keepOpenWindows(keys) {
    const stale = keys.filter(k => k.startsWith('oot-alpha-') && k !== CACHE);
    const obsolete = keys.filter(k => k.startsWith('oot-previous-') && k !== previous);
    if ((stale.length || obsolete.length) && self.clients.matchAll) {
        const live = await clientsInScope();
        const groups = [], sources = [];
        for (const key of obsolete) {
            const cache = await caches.open(key);
            sources.push(cache);
            for (const group of await assignments(cache)) {
                const ids = group.ids.filter(id => live.includes(id));
                if (ids.length) groups.push({ids,urls:group.urls});
            }
        }
        // Do not let A windows acquire B's private module URLs on B -> C.
        const ids = live.filter(id => !groups.some(g => g.ids.includes(id)));
        for (const key of stale) {
            const cache = await caches.open(key);
            sources.push(cache);
            if (ids.length) groups.push({ids,urls:await modules(cache)});
        }
        if (groups.length) {
            const bridge = await caches.open(previous);
            const wanted = new Set(groups.flatMap(g => g.urls));
            for (const url of wanted) {
                if (!moduleUrl(url) || manifestUrls.has(url)) continue;
                for (const cache of sources) {
                    const hit = await cache.match(url,{ignoreVary:true});
                    if (!hit?.ok) continue;
                    await bridge.put(url,hit);
                    break;
                }
            }
            await remember(bridge,groups);
        }
    }
    await Promise.all([...stale,...obsolete].map(k => caches.delete(k)));
}

let known, retiring, updating = Promise.resolve();
// Keep a worker launch and the last-window cleanup from losing each other's
// changes. A second worker can start while the first is still importing.
function updateGroups(task) {
    const next = updating.then(task);
    updating = next.catch(() => {});
    return next;
}
function inheritModules(cache,owner,id) {
    return updateGroups(async () => {
        const groups = await oldClients();
        const group = groups.find(g => g.ids.includes(owner));
        if (!group || groups.some(g => g.ids.includes(id))) return;
        const next = groups.map(g => g === group ? {...g,ids:[...g.ids,id]} : g);
        known = Promise.resolve(next);
        try {await remember(cache,next)} catch { /* A full cache can still use the in-memory grant. */ }
    });
}
function oldClients() {
    return known ??= caches.has(previous).then(present =>
        present ? caches.open(previous).then(assignments) : []);
}
async function releaseClosed() {
    const groups = await oldClients();
    if (!groups.length) return;
    const live = await clientsInScope();
    const next = groups.filter(g => g.ids.some(id => live.includes(id)));
    if (next.length === groups.length) return;
    if (!next.length) await caches.delete(previous);
    else {
        const cache = await caches.open(previous);
        await remember(cache,next);
        for (const url of await modules(cache))
            if (!next.some(g => g.urls.includes(url))) await cache.delete(url);
    }
    known = Promise.resolve(next);
}
function retire() {
    return retiring ??= updateGroups(releaseClosed).finally(() => {retiring = undefined});
}
async function activate() {
    if (typeof caches.keys === 'function') await keepOpenWindows(await caches.keys());
    await self.clients.claim();
}

// Each sender may replace its own background task on a save switch. A client
// supplies IDs, never arbitrary paths. The build computes all file weights.
const warming = new Map();
const inflight = new Map();
function selectWarm(data) {
    const {rooms,looks,owner,sizes,maxBytes} = WARM_DEFERRED;
    if (!Number.isInteger(data.chapter) || !rooms[data.chapter] || !Array.isArray(data.actors) ||
        data.actors.length > 12 || data.actors.some(id=>typeof id !== 'string' || !/^[a-z0-9_]{1,50}$/.test(id))) return null;
    if (data.actors.some(id=>!Object.hasOwn(looks,id)) || new Set(data.actors.map(id=>owner[id])).size!==data.actors.length) return null;
    // Reserve workshop poses, face and topper for all twelve first. A full
    // roster may load its last large profile portrait on first inspection.
    const large=new Set(WARM_DEFERRED.large??[]);
    const all=[...new Set([...rooms[data.chapter],...data.actors.flatMap(id=>looks[id])])];
    const paths=[...all.filter(f=>!large.has(f)),...all.filter(f=>large.has(f)).slice(0,WARM_DEFERRED.largeLimit??12)];
    const bytes = paths.reduce((n,f)=>n+sizes[f],0);
    return Number.isSafeInteger(bytes) && bytes<=maxBytes ? {paths,bytes} : null;
}
async function fill(cache,file) {
    const url = new URL(file,scope).href;
    if (!manifestUrls.has(url)) return false;
    if (await cache.match(url,{ignoreVary:true})) return true;
    if (!inflight.has(url)) inflight.set(url,(async()=>{
        let r;
        try {r = await fetch(url)} catch {return null}
        if (!r.ok || r.status !== 200 || r.redirected) return false;
        try {
            await cache.put(url,r);
            return true;
        } catch {return false}
    })().finally(()=>inflight.delete(url)));
    return inflight.get(url);
}
async function prepare(e) {
    const full = e.data.type==='DOWNLOAD_ALL';
    const reply = data=>e.ports?.[0]?.postMessage({...data,key:CACHE,fullBytes:OFFLINE_BYTES});
    const plan = full ? {paths:[...CORE,...DEFERRED],bytes:OFFLINE_BYTES} : selectWarm(e.data);
    if (!plan) return reply({ok:false,reason:'INVALID_WARM_MANIFEST'});
    const id = e.source?.id ?? 'standalone';
    if (!full) warming.set(id,plan);
    let fetched=0, cursor=0;
    try {
        const cache = await caches.open(CACHE);
        const interrupted = [];
        const next = async()=>{
            while(cursor<plan.paths.length && (full || warming.get(id)===plan)) {
                const file=plan.paths[cursor++],ok=await fill(cache,file);
                if (ok) fetched++;
                else if (!full && ok===null) interrupted.push(file);
                if (full && fetched%25===0) reply({progress:fetched,total:plan.paths.length});
            }
        };
        await Promise.all([next(),next(),next(),next()]);
        // The window may receive 'online' before the worker can fetch the first
        // room textures. Retry interrupted transfers once after the rest of the
        // same plan. Never retry HTTP, storage or validation errors.
        for (const file of interrupted) {
            if (warming.get(id)!==plan || self.navigator?.onLine===false) break;
            if (await fill(cache,file)) fetched++;
        }
    } finally {
        if (!full && warming.get(id)===plan) warming.delete(id);
        reply({ok:fetched===plan.paths.length,fetched,total:plan.paths.length,bytes:plan.bytes});
    }
}
// The fallback is only the response for this request. It never takes the
// missing asset's cache key, so reconnecting can still fetch the original.
async function standIn(cache,url) {
    if (!manifestUrls.has(url) || !url.startsWith(scope+'art/')) return;
    const path = url.slice(scope.length);
    if (/^art\/chibi\/characters\/.+\/rig\.json$/.test(path))
        return new Response('{}',{headers:{'Content-Type':'application/json','Cache-Control':'no-store'}});
    if (!path.endsWith('.webp')) return;
    const room = /\/(incubator|office|campus|lab)(-night)?\.webp$/.test(path);
    const academy=path.match(/^art\/portraits\/academy\/([a-z0-9_]+)-base\.webp$/);
    if(academy){
        const icon=await cache.match(new URL('art/portraits/academy/'+academy[1]+'-avatar.webp',scope).href,{ignoreVary:true});
        if(icon)return icon;
    }
    const face = path.match(/^art\/portraits\/(?:base|flagship|expressions)\/([a-z0-9_]+)[-\.]/);
    if (face) {
        const avatar = await cache.match(new URL('art/portraits/avatars/'+face[1]+'.webp',scope).href,{ignoreVary:true});
        if (avatar) return avatar;
    }
    let file = 'art/story/mascot-paperclip-idle.webp';
    if (room) file='art/garage'+(path.endsWith('-night.webp')?'-night':'')+'.webp';
    if (path.startsWith('art/furniture/')) {
        const kind = /(gpu-rack|liquid-rack|quantum-cluster|mini-node)/.test(path)?'server':
            /arch-board/.test(path)?'whiteboard':/(espresso|rice-cooker)/.test(path)?'coffee':
            /(nap-pod|cat-tree)/.test(path)?'sofa':'basic';
        file='art/furniture/'+kind+'-'+(path.endsWith('-front.webp')?'front':path.endsWith('-preview.webp')?'preview':'back')+'.webp';
    }
    return cache.match(new URL(file,scope).href,{ignoreVary:true});
}
async function respond(e,url) {
    const req = e.request,cache = await caches.open(CACHE);
    const lookupHref = stripRetry(url);
    const isScopeRootNav = req.mode === 'navigate' && url.origin === scopeRoot.origin && url.pathname === scopeRoot.pathname;
    const repair = req.cache === 'reload' && req.integrity && lookupHref.startsWith(scope+'assets/legacy/');
    if (!repair) {
        const hit = await cache.match(req,{ignoreVary:true}) ??
            (lookupHref !== url.href ? await cache.match(lookupHref,{ignoreVary:true}) : undefined) ??
            (isScopeRootNav ? await cache.match(indexUrl,{ignoreVary:true}) : undefined);
        if (hit) return hit;
        if (moduleUrl(lookupHref) && !manifestUrls.has(lookupHref) && e.clientId &&
            (await oldClients()).some(g => g.ids.includes(e.clientId) && g.urls.includes(lookupHref))) {
            const bridge = await caches.open(previous);
            const fallback = await bridge.match(lookupHref,{ignoreVary:true});
            if (fallback) {
                // The worker entry uses its creator's ID. Its static imports
                // use the browser-issued resulting ID, even on a cold start.
                if (req.destination === 'worker' && e.resultingClientId)
                    await inheritModules(bridge,e.clientId,e.resultingClientId);
                return fallback;
            }
        }
    }
    try {
        const res = await fetch(req);
        const cacheKey = isScopeRootNav ? indexUrl : lookupHref;
        if (manifestUrls.has(cacheKey) && res.ok && res.status === 200 && typeof cache.put === 'function') {
            try {await cache.put(cacheKey === url.href ? req : cacheKey,res.clone())} catch { /* A full cache must not break online play. */ }
        }
        if (!res.ok) return await standIn(cache,lookupHref) ?? res;
        return res;
    } catch (error) {
        const fallback = await standIn(cache,lookupHref);
        if (fallback) return fallback;
        if (req.mode === 'navigate') return cache.match(indexUrl,{ignoreVary:true});
        throw error;
    }
}
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE)
    .then(c=>c.addAll(CORE.map(f=>new URL(f,scope).href)))));
self.addEventListener('message',e=>{if(e.data?.type==='ACTIVATE')self.skipWaiting();
    if(e.data?.type==='CHECK_ART')e.waitUntil((async()=>{
        const f=e.data.file,valid=typeof f==='string'&&f.startsWith('art/')&&f.endsWith('.webp')&&(DEFERRED.includes(f)||CORE.includes(f));
        const ok=valid&&(await fill(await caches.open(CACHE),f))===true;
        e.ports?.[0]?.postMessage({ok,key:CACHE});
    })());
    if(['WARM_MANIFEST','DOWNLOAD_ALL'].includes(e.data?.type))e.waitUntil(prepare(e));});
self.addEventListener('activate',e=>e.waitUntil(activate()));
self.addEventListener('fetch',e=>{
    const url = new URL(e.request.url);
    if (e.request.method!=='GET'||!url.href.startsWith(scope)||url.pathname.includes('/api/')) return;
    const lookupHref = stripRetry(url);
    if (moduleUrl(lookupHref) && manifestUrls.has(lookupHref) && e.waitUntil) e.waitUntil(retire());
    e.respondWith(respond(e,url));
});
