/* Paisa Vasool service worker.
   The point is the shop: no signal, basement aisle, one bar of wifi. The four
   files the page needs are cached on the first visit, so a reload works offline.
   The OCR engine is NOT cached on purpose, it is about 11 MB and only needed if
   you actually scan something. */

var CACHE = 'paisa-vasool-v3';

var CORE = [
  './',
  './index.html',
  './styles.css',
  './app.js',
  './calc.js',
  './manifest.webmanifest',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/apple-touch-icon.png'
];

self.addEventListener('install', function (event) {
  event.waitUntil(
    caches.open(CACHE).then(function (cache) {
      return cache.addAll(CORE);
    }).then(function () {
      return self.skipWaiting();
    })
  );
});

self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.filter(function (k) {
        return k !== CACHE;
      }).map(function (k) {
        return caches.delete(k);
      }));
    }).then(function () {
      return self.clients.claim();
    })
  );
});

self.addEventListener('fetch', function (event) {
  var req = event.request;
  if (req.method !== 'GET') return;

  var url = new URL(req.url);

  /* The Android app is a real file, never the page shell. Let the browser
     handle the download itself (a download click is a navigation request). */
  if (/\.apk$/i.test(url.pathname)) return;

  /* Opening the page: serve the cached shell first, so it opens instantly and
     works with no network at all. */
  if (req.mode === 'navigate') {
    event.respondWith(
      caches.match('./index.html').then(function (hit) {
        return hit || fetch(req).catch(function () {
          return caches.match('./index.html');
        });
      })
    );
    return;
  }

  /* Our own files: cache first, fill the cache on the way past. */
  if (url.origin === self.location.origin) {
    event.respondWith(
      caches.match(req).then(function (hit) {
        if (hit) return hit;
        return fetch(req).then(function (res) {
          if (res && res.ok) {
            var copy = res.clone();
            caches.open(CACHE).then(function (cache) { cache.put(req, copy); });
          }
          return res;
        });
      })
    );
    return;
  }

  /* The webfonts, so the page keeps its look offline. Bounded: only Google
     Fonts, and only what the page actually asks for. */
  if (/(^|\.)fonts\.googleapis\.com$/.test(url.hostname) ||
      /(^|\.)fonts\.gstatic\.com$/.test(url.hostname)) {
    event.respondWith(
      caches.match(req).then(function (hit) {
        if (hit) return hit;
        return fetch(req).then(function (res) {
          if (res && res.ok) {
            var copy = res.clone();
            caches.open(CACHE).then(function (cache) { cache.put(req, copy); });
          }
          return res;
        });
      })
    );
  }
  /* Anything else (the OCR engine from the CDN) stays online only. */
});
