// Permite abrir la caja sin internet. Con internet siempre trae la última versión.
const CACHE = 'domino-caja-7';
const BASE = ['./', 'estilo.css', 'lector.js', 'lector-datos.js', 'nube.js', 'almacen.js', 'ticket.js', 'club.js', 'compras.js', 'negocio.js', 'correo.js', 'app.js', 'manifest.webmanifest', 'img/acceso.webp', 'img/acceso-celular.webp', 'img/icono-192.png', ...Array.from({length: 10}, (_, i) => `catalogo/${i}.json`), ...Array.from({length: 10}, (_, i) => `precios/${i}.json`), 'precios/info.json'];
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(CACHE).then(c => c.addAll(BASE))); });
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(l => Promise.all(l.filter(k => k.startsWith('domino-caja-') && k !== CACHE).map(k => caches.delete(k)))).then(() => clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url), letra = /^fonts\.(googleapis|gstatic)\.com$/.test(u.hostname);
  if (e.request.method !== 'GET' || (u.origin !== location.origin && !letra) || (!letra && !u.href.startsWith(registration.scope)) || /\/pase\.html$|\.pdf$/.test(u.pathname)) return; // la tarjeta del cliente y el PDF van siempre directo a internet
  e.respondWith((async () => {
    const c = await caches.open(CACHE), clave = /\/(index\.html)?$/.test(u.pathname) ? './' : e.request, hay = await c.match(clave);
    const red = fetch(e.request).then(r => { if (r.ok) c.put(clave, r.clone()); return r; });
    if (!hay) return red;
    if (letra) { red.catch(() => {}); return hay; }
    return Promise.race([red.catch(() => hay), new Promise(r => setTimeout(r, 3500, hay))]);
  })());
});
