/* Service worker de Control de Abastecimiento URIP III
   - Permite instalar la app ("Descargar la app web") y abrirla aunque falle la conexión.
   - IMPORTANTE: cada vez que publique una versión nueva de index.html, cambie VERSION
     (por ejemplo 'v3.1'). Así los usuarios ven el aviso "Hay una nueva versión" y la actualizan. */
const VERSION = 'v3.2';
const CACHE = 'urip-' + VERSION;
const APP = ['./', './index.html', './manifest.webmanifest', './icono-dipol-192.png', './icono-dipol-512.png', './apple-touch-icon.png', './logo-dipol.webp'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => Promise.all(APP.map(u => c.add(u).catch(() => null)))));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith('urip-') && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('message', e => { if (e.data === 'SKIP_WAITING') self.skipWaiting(); });

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  /* Base de datos y servicios externos de datos: siempre por red (nunca se guardan) */
  if (url.hostname.endsWith('supabase.co') || url.hostname.endsWith('projectnaptha.com')) return;
  /* Librerías y fuentes con versión fija: primero lo guardado */
  if (url.hostname === 'cdn.jsdelivr.net' || url.hostname === 'fonts.gstatic.com' || url.hostname === 'fonts.googleapis.com') {
    e.respondWith(caches.open(CACHE).then(c => c.match(req).then(hit => hit || fetch(req).then(r => {
      if (r && r.ok && r.type === 'cors') c.put(req, r.clone());
      return r;
    }))));
    return;
  }
  /* La app (mismo sitio): primero la red; si no hay conexión, lo guardado */
  if (url.origin === self.location.origin) {
    e.respondWith(fetch(req).then(r => {
      if (r && r.ok && r.type === 'basic') { const copia = r.clone(); caches.open(CACHE).then(c => c.put(req, copia)); }
      return r;
    }).catch(() => caches.match(req).then(hit => hit || (req.mode === 'navigate' ? caches.match('./index.html') : Response.error()))));
  }
});
