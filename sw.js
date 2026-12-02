/* Service worker for Lexia.
   Bump VERSION after every change to the app files.
   This site shares its origin (homaei.github.io) with other apps, so cache names
   are prefixed with "lexia-" and only "lexia-" caches are ever deleted. */
const VERSION = 'lexia-v0.5.0';
const SHELL_CACHE = `${VERSION}-shell`;
const FONT_CACHE = 'lexia-fonts';
const SHELL = [
  './',
  './index.html',
  './css/app.css',
  './js/app.js',
  './js/i18n.js',
  './js/ipa.js',
  './js/speech.js',
  './js/sha256.js',
  './js/conjugate.js',
  './js/lessons.js',
  './vocab/a1.json',
  './vocab/a2.json',
  './vocab/b1.json',
  './vocab/phrases.json',
  './manifest.webmanifest',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/apple-touch-icon.png'
];

self.addEventListener('install', event => {
  event.waitUntil(caches.open(SHELL_CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k.startsWith('lexia-') && k !== SHELL_CACHE && k !== FONT_CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  // Google Fonts: stale-while-revalidate
  if (url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com') {
    event.respondWith(
      caches.open(FONT_CACHE).then(async cache => {
        const cached = await cache.match(req);
        const network = fetch(req).then(res => {
          if (res && (res.ok || res.type === 'opaque')) cache.put(req, res.clone());
          return res;
        }).catch(() => cached);
        return cached || network;
      })
    );
    return;
  }

  if (url.origin !== self.location.origin) return;
  const scope = new URL(self.registration.scope);
  if (!url.pathname.startsWith(scope.pathname)) return;

  // Page navigations: network first, cache when offline
  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req).then(res => {
        const copy = res.clone();
        caches.open(SHELL_CACHE).then(c => c.put('./index.html', copy));
        return res;
      }).catch(() => caches.match('./index.html').then(r => r || caches.match('./')))
    );
    return;
  }

  // App files: cache first (the version query on vocab files changes with each release)
  event.respondWith(
    caches.match(req, { ignoreSearch: url.pathname.endsWith('.json') }).then(cached => cached || fetch(req).then(res => {
      if (res.ok) { const copy = res.clone(); caches.open(SHELL_CACHE).then(c => c.put(req, copy)); }
      return res;
    }))
  );
});
