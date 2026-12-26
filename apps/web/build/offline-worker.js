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
async function keepOpenWindows(keys) {
    const stale = keys.filter(k => k.startsWith('oot-alpha-') && k !== CACHE);
    if (stale.length && self.clients.matchAll) {
        const ids = await clientsInScope();
        if (ids.length) {
            const bridge = await caches.open(previous);
            await bridge.put(marker,new Response(JSON.stringify(ids)));
            for (const key of stale) {
                const cache = await caches.open(key);
                for (const req of await cache.keys()) {
                    if (!moduleUrl(req.url) || manifestUrls.has(req.url)) continue;
                    const hit = await cache.match(req,{ignoreVary:true});
                    if (hit?.ok) await bridge.put(req,hit);
                }
            }
        }
    }
    const obsolete = keys.filter(k => k.startsWith('oot-previous-') && k !== previous);
    await Promise.all([...stale,...obsolete].map(k => caches.delete(k)));
}

let known;
async function oldClients() {
    if (!known) known = (async ()=>{
        if (!await caches.has(previous)) return [];
        const response = await (await caches.open(previous)).match(marker);
        return response ? response.json() : [];
    })();
    return known;
}
async function retire() {
    const ids = await oldClients();
    if (!ids.length) return;
    const live = await clientsInScope();
    if (!ids.some(id => live.includes(id))) {
        await caches.delete(previous);
        known = Promise.resolve([]);
    }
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
        if (moduleUrl(url.href) && !manifestUrls.has(url.href) && e.clientId && (await oldClients()).includes(e.clientId)) {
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
