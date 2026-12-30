/* Keeps the whole app in the phone, so it opens without internet. The version changes with every build. */
const V = 'gym-log-2026-12-30-79ee9f', FILES = ["app.js", "data.js", "first.js", "icon-180.png", "icon-192.png", "icon-512.png", "index.html", "inter-ext.woff2", "inter.woff2", "local.js", "manifest.webmanifest"];
self.addEventListener('install', e => e.waitUntil((async () => {
  const c = await caches.open(V), l = await Promise.all(FILES.map(async f => { const r = await fetch(f + '?' + V, { cache: 'reload' }); if (!r.ok) throw new Error(f); return [f, r]; }));
  if (!(await l.find(q => q[0] === 'app.js')[1].clone().text()).includes(V.slice(8))) { await caches.delete(V); throw new Error('older files'); }
  for (const [f, r] of l) await c.put(f, r); await self.skipWaiting();
})()));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('gym-log-') && n !== V).map(n => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  if (u.pathname.includes('/ex/')) return e.respondWith(caches.open('gym-pics-1').then(async c => (await c.match(e.request, { ignoreSearch: true })) || fetch(e.request))); // pictures stay between versions
  e.respondWith(caches.open(V).then(async c => (await c.match(e.request.mode === 'navigate' ? 'index.html' : e.request, { ignoreSearch: true })) || fetch(e.request)));
});
