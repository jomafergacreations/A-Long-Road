// Service worker: la guía funciona sin conexión.
// Sube VERSION cada vez que cambies index.html o datos/ para que el móvil coja la versión nueva.
const VERSION = 'leonida-v14';
const DATOS = ['misiones','golpes','extranos_y_locos','finales','armas','vehiculos','actividades_coleccionables','eventos_aleatorios','personajes','zonas_leonida','mapa_oficial','fuentes','capas','pasos_misiones','trucos','trofeos','dinero','recomendaciones'].map(n => 'datos/' + n + '.json');
const SHELL = ['./', 'index.html', 'manifest.webmanifest', 'icons/icon.svg', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/apple-touch-icon.png', 'mapa-leonida.jpg', ...DATOS];

self.addEventListener('install', e => {
  // La versión nueva espera a que pulses «Actualizar» en la app (salvo en la primera instalación).
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(SHELL)));
});
self.addEventListener('message', e => {
  if (e.data && e.data.type === 'SKIP_WAITING') self.skipWaiting();
  if (e.data && e.data.type === 'VERSION' && e.ports[0]) e.ports[0].postMessage(VERSION);
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (req.mode === 'navigate') {
    e.respondWith(fetch(req, { cache: 'no-store' }).then(r => { caches.open(VERSION).then(c => c.put('index.html', r.clone())); return r; })
      .catch(() => caches.match('index.html')));
    return;
  }
  // Archivos propios y Leaflet (cdnjs): copia guardada, refrescada por detrás.
  if (url.origin === location.origin || url.hostname === 'cdnjs.cloudflare.com') {
    e.respondWith(caches.open(VERSION).then(async c => {
      const hit = await c.match(req);
      const net = fetch(req).then(r => { if (r.ok || r.type === 'opaque') c.put(req, r.clone()); return r; }).catch(() => hit);
      return hit || net;
    }));
  }
});
