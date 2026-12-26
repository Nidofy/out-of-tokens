// CACHE, CORE and DEFERRED are generated together from the production files.
const scope = self.registration.scope;
const manifestUrls = new Set([...CORE,...DEFERRED].map(path => new URL(path,scope).href));
const previous = 'oot-previous-' + CACHE;
const marker = new URL('__active_windows__',scope).href;
const moduleUrl = href => href.startsWith(scope) &&
    /^assets\/[\w-]+-[\w-]{8,}\.(?:js|css)$/.test(href.slice(scope.length));
const clientsInScope = async () => (await self.clients.matchAll({type:'window',includeUncontrolled:true}))
    .filter(c => c.url.startsWith(scope)).map(c => c.id);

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

let known, retiring;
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
    return retiring ??= releaseClosed().finally(() => {retiring = undefined});
}
async function activate() {
    if (typeof caches.keys === 'function') await keepOpenWindows(await caches.keys());
    await self.clients.claim();
    const cache = await caches.open(CACHE);
    if (typeof cache.put !== 'function') return;
    for (const f of DEFERRED) {
        const url = new URL(f,scope).href;
        try {
            if (await cache.match(url,{ignoreVary:true})) continue;
            const r = await fetch(url);
            if (r.ok) await cache.put(url,r);
        } catch { /* Optional. The user can reconnect to retry. */ }
    }
}
async function respond(e,url) {
    const req = e.request,cache = await caches.open(CACHE);
    const repair = req.cache === 'reload' && req.integrity && url.href.startsWith(scope+'assets/legacy/');
    if (!repair) {
        const hit = await cache.match(req,{ignoreVary:true});
        if (hit) return hit;
        if (moduleUrl(url.href) && !manifestUrls.has(url.href) && e.clientId &&
            (await oldClients()).some(g => g.ids.includes(e.clientId) && g.urls.includes(url.href))) {
            const fallback = await (await caches.open(previous)).match(req,{ignoreVary:true});
            if (fallback) return fallback;
        }
    }
    try {
        const res = await fetch(req);
        if (manifestUrls.has(url.href) && res.ok && res.status === 200 && typeof cache.put === 'function') {
            try {await cache.put(req,res.clone())} catch { /* A full cache must not break online play. */ }
        }
        return res;
    } catch (error) {
        if (req.mode === 'navigate') return cache.match(new URL('index.html',scope).href,{ignoreVary:true});
        throw error;
    }
}
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE)
    .then(c=>c.addAll(CORE.map(f=>new URL(f,scope).href)))));
self.addEventListener('message',e=>{if(e.data?.type==='ACTIVATE')self.skipWaiting()});
self.addEventListener('activate',e=>e.waitUntil(activate()));
self.addEventListener('fetch',e=>{
    const url = new URL(e.request.url);
    if (e.request.method!=='GET'||!url.href.startsWith(scope)||url.pathname.includes('/api/')) return;
    if (moduleUrl(url.href) && manifestUrls.has(url.href) && e.waitUntil) e.waitUntil(retire());
    e.respondWith(respond(e,url));
});
