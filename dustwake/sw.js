// sw.js — lets an installed Dustwake start with no signal. The network always comes
// first, so nobody is ever left on an old version; the copy is only for when it fails.
const NAME = 'dustwake-2.6b';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((n) => n.startsWith('dustwake-') && n !== NAME).map((n) => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('fetch', (e) => {
  const r = e.request; if (r.method !== 'GET' || new URL(r.url).origin !== location.origin || r.headers.has('range')) return;
  const key = r.mode === 'navigate' ? new Request(new URL('index.html', self.registration.scope)) : r;
  e.respondWith(fetch(r).then((res) => { if (res.ok && res.type === 'basic') { const copy = res.clone(); e.waitUntil(caches.open(NAME).then((c) => c.put(key, copy))); } return res; }).catch(async () => (await caches.match(key)) || Response.error()));
});
