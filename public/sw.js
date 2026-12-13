/* Photo cache for hosts that cannot send long cache headers (GitHub Pages sends max-age=600 for everything, so every
   photo was checked again after ten minutes: one round trip each on a far-away link). Photos are served from this
   cache at once, and a copy older than a day is refreshed in the background. HTML, JS and CSS are never touched, so a
   deploy still shows at once. The cache name carries a hash of the media folder (?v=), so adding or replacing a photo
   starts a fresh cache and the old one is deleted. */
const V = new URL(self.location.href).searchParams.get('v') || '0';
const CACHE = `serene-media-${V}`, DAY = 864e5;
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith('serene-media-') && k !== CACHE) await caches.delete(k);
  await self.clients.claim();
})()));
self.addEventListener('fetch', (e) => {
  const req = e.request;
  const u = new URL(req.url);
  if (req.method !== 'GET' || u.origin !== self.location.origin || !/\/media\/[^/]+$/.test(u.pathname) || req.headers.has('range')) return;
  e.respondWith(caches.open(CACHE).then(async (cache) => {
    const hit = await cache.match(req, { ignoreVary: true, ignoreSearch: true });
    const refresh = () => fetch(req).then((res) => { if (res.ok && res.status === 200) cache.put(req, res.clone()); return res; });
    if (!hit) return refresh();
    if (!(Date.now() - Date.parse(hit.headers.get('date') || '') < DAY)) e.waitUntil(refresh().catch(() => undefined));
    return hit;
  }));
});
