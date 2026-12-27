// Работа без интернета: страница сразу открывается из кэша,
// а свежая версия скачивается в фоне и появляется при следующем запуске.
const PREFIX = 'kipia-', CACHE = PREFIX + 'v1';
const FILES = ['./', 'manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/apple-touch-icon.png'];
const FONTS = ['https://fonts.googleapis.com', 'https://fonts.gstatic.com'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  // Кэш общий для всех страниц домена, поэтому удаляем только свои старые версии
  e.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => k.startsWith(PREFIX) && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const { request } = e, { origin } = new URL(request.url);
  if (request.method !== 'GET' || (origin !== location.origin && !FONTS.includes(origin))) return;
  const key = request.mode === 'navigate' ? './' : request;
  const fresh = fetch(request).then(async r => {
    if (r.ok || r.type === 'opaque') await (await caches.open(CACHE)).put(key, r.clone());
    return r;
  });
  e.waitUntil(fresh.catch(() => {}));
  e.respondWith(caches.open(CACHE).then(c => c.match(key)).then(hit => hit || fresh));
});
