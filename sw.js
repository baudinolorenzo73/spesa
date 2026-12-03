importScripts('./versione.js');

const VERSIONE_APP = self.VERSIONE || '6.3.18';
const CACHE = 'lista-spesa-' + VERSIONE_APP + '-menu-backup-fix1';
const FILE_APP = [
  './',
  './index.html',
  './manifest.webmanifest',
  './pwa.js',
  './cloud-ai.js',
  './versione.js',
  './menu-settimanale.json',
  './icone/icona-192.png',
  './icone/icona-512.png',
  './icone/icona-maskable-512.png',
  './icone/logo-lollo.png',
  './lib/tailwind.css',
  './lib/lucide.min.js',
  './lib/xlsx.full.min.js',
  './lib/html2pdf.bundle.min.js',
  './lib/docx.umd.js'
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE)
      .then(cache => cache.addAll(FILE_APP))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys
        .filter(key =>
          (key.startsWith('lista-spesa-') && key !== CACHE) ||
          key.startsWith('pubblica-')
        )
        .map(key => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;

  if (event.request.mode === 'navigate') {
    event.respondWith(
      fetch(event.request, { cache: 'no-store' })
        .then(response => {
          const copy = response.clone();
          caches.open(CACHE).then(cache => cache.put('./index.html', copy));
          return response;
        })
        .catch(() => caches.match('./index.html'))
    );
    return;
  }

  event.respondWith(
    caches.match(event.request).then(cached => cached || fetch(event.request).then(response => {
      if (response.ok) {
        const copy = response.clone();
        caches.open(CACHE).then(cache => cache.put(event.request, copy));
      }
      return response;
    }))
  );
});

self.addEventListener('message', event => {
  if (event.data && event.data.tipo === 'attiva') self.skipWaiting();
  if (event.data && event.data.tipo === 'versione' && event.ports && event.ports[0]) {
    event.ports[0].postMessage(VERSIONE_APP);
  }
});
