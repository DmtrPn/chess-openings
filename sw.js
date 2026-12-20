const CACHE = 'chessref-v2';
const APP = [
  './index.html',
  './data.js',
  './difficulty.js',
  './popularity.js',
  './variations.js',
  './concepts.js',
  './manifest.webmanifest',
  './icons/icon-180.png',
  './icons/icon-192.png',
  './icons/icon-512.png'
];
const FONT_HOSTS = ['fonts.googleapis.com', 'fonts.gstatic.com'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(APP)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

const refresh = async (cache, req) => {
  const res = await fetch(req);
  if (res.ok || res.type === 'opaque') await cache.put(req, res.clone());
  return res;
};

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  const sameOrigin = url.origin === self.location.origin;
  if (!sameOrigin && !FONT_HOSTS.includes(url.hostname)) return;

  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const key = req.mode === 'navigate' ? new Request(new URL('./index.html', self.registration.scope)) : req;
    const cached = await cache.match(key, { ignoreSearch: sameOrigin });
    if (cached) {
      if (sameOrigin) e.waitUntil(refresh(cache, key).catch(() => {}));
      return cached;
    }
    return refresh(cache, key);
  })());
});
