// Keeps the last brief on the phone so it opens offline (for example while camping).
// Page and data: network first, saved copy when offline. Fonts and icons: saved copy first.
const CACHE = 'morning-v12';
const CORE = ['./', 'index.html', 'manifest.webmanifest', 'key.json', 'brief.enc.json', 'icon-180.png', 'icon-192.png', 'icon-512.png', 'icon-maskable-512.png',
  'fonts/figtree-latin-400-normal.woff2', 'fonts/figtree-latin-500-normal.woff2', 'fonts/figtree-latin-600-normal.woff2', 'fonts/figtree-latin-700-normal.woff2',
  'fonts/cormorant-garamond-latin-500-normal.woff2', 'fonts/cormorant-garamond-latin-600-normal.woff2', 'fonts/cormorant-garamond-latin-500-italic.woff2'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== location.origin) return;
  const keyReq = new Request(url.origin + url.pathname);            // one saved copy per file, whatever the ?t= stamp
  if (/\.(woff2|png)$/.test(url.pathname)) {
    e.respondWith(caches.match(keyReq).then(hit => hit || fetch(req).then(res => { if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(keyReq, copy)); } return res; })));
    return;
  }
  e.respondWith(fetch(req.mode === 'navigate' ? req : new Request(req, { cache: 'no-store' })).then(res => {
    if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req.mode === 'navigate' ? new Request(url.origin + url.pathname) : keyReq, copy)); }
    return res;
  }).catch(async () => {
    const hit = await caches.match(req.mode === 'navigate' ? new Request(url.origin + url.pathname) : keyReq) || (req.mode === 'navigate' ? await caches.match(new Request(new URL('./', location).href)) : null);
    if (!hit) return Response.error();
    const h = new Headers(hit.headers); h.set('x-morning-offline', '1');
    return new Response(await hit.blob(), { status: 200, headers: h });
  }));
});
