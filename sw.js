/*
 * AGL Smart Finance — service worker (offline support)
 * IMPORTANT: when you update the app, change CACHE_VERSION below.
 * The service worker only caches app files. Your financial records live in
 * IndexedDB and are NEVER touched by updates.
 */
const CACHE_VERSION = 'agl-v1.0.1';
const APP_FILES = [
  './', './index.html', './manifest.webmanifest', './style.css',
  './app.js', './finance.js', './db.js', './charts.js',
  './icon-192.png', './icon-512.png', './icon-maskable-512.png', './apple-touch-icon.png'
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE_VERSION).then(c => c.addAll(APP_FILES.map(u => new Request(u, { cache: 'reload' })))));
  // waits for the user to tap "Kemas kini" before activating (safe update)
});

self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(k => k.startsWith('agl-') && k !== CACHE_VERSION).map(k => caches.delete(k)));
    await self.clients.claim();
  })());
});

self.addEventListener('message', e => { if (e.data === 'SKIP_WAITING') self.skipWaiting(); });

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return; // no third-party requests are ever made
  if (req.mode === 'navigate') {
    e.respondWith(caches.match('./index.html').then(r => r || fetch(req)));
    return;
  }
  e.respondWith(caches.match(req, { ignoreSearch: true }).then(hit => hit || fetch(req).then(res => {
    if (res.ok && res.type === 'basic') { const copy = res.clone(); caches.open(CACHE_VERSION).then(c => c.put(req, copy)); }
    return res;
  })));
});
