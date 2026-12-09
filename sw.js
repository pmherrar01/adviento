// Service worker: permite instalarlo como app y abrirlo aunque no haya cobertura.
// Código y contenido: primero red (para que tus cambios lleguen), caché si no hay conexión.
// Imágenes, fuentes y audio: caché primero (pesan más y casi nunca cambian).

const VERSION = 'adviento-v4';
const BASE = [
  './', 'index.html', 'css/style.css', 'manifest.webmanifest',
  'js/main.js', 'js/config.js', 'js/contenido.js', 'js/util.js', 'js/fx.js', 'js/sonido.js',
  'js/modal.js', 'js/bloques.js', 'js/juegos.js', 'vendor/mundo.js',
  'assets/icons/icon.svg',
  'assets/fonts/cormorant-garamond-latin-600-italic.woff2', 'assets/fonts/jost-latin-400-normal.woff2',
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(BASE).catch(() => {})).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== VERSION).map((k) => caches.delete(k)))).then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || req.headers.has('range')) return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  const esCodigo = req.mode === 'navigate' || /\.(?:html|js|css|webmanifest)$/.test(url.pathname) || url.pathname.endsWith('/');
  if (esCodigo) {
    e.respondWith(
      fetch(req)
        .then((res) => { if (res.ok) { const copia = res.clone(); caches.open(VERSION).then((c) => c.put(req, copia)); } return res; })
        .catch(() => caches.match(req).then((r) => r || caches.match('index.html'))),
    );
    return;
  }
  e.respondWith(
    caches.match(req).then((r) => r || fetch(req).then((res) => {
      if (res.ok && res.status === 200) { const copia = res.clone(); caches.open(VERSION).then((c) => c.put(req, copia)); }
      return res;
    })),
  );
});
