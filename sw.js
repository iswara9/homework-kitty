// Bump VERSION whenever you upload changed files, so iPads pick up the update.
const VERSION = 'kitty-v8';
const FILES = ['./', 'index.html', 'manifest.webmanifest',
  'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png',
  'fonts/fredoka-400.woff2', 'fonts/fredoka-500.woff2', 'fonts/fredoka-600.woff2', 'fonts/fredoka-700.woff2'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES.map(f => new Request(f, {cache: 'reload'})))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  // The game page: try the internet first so updates show right away; use the saved copy when offline.
  if (e.request.mode === 'navigate') {
    e.respondWith(fetch(e.request.url, {cache: 'no-cache'}).then(res => {
      const copy = res.clone(); caches.open(VERSION).then(c => c.put('index.html', copy)); return res;
    }).catch(() => caches.match('index.html')));
    return;
  }
  // Icons, fonts and other files: saved copy first.
  e.respondWith(caches.match(e.request, {ignoreSearch: true}).then(hit => hit || fetch(e.request)));
});
