// Garde l'appli disponible hors connexion ; la page se met à jour dès qu'il y a du réseau.
const C = 'winter-arc-v92', FILES = ['./', 'index.html', 'standalone.js', 'langue.js', 'fonds/barre.jpg', 'fonds/halteres.jpg', 'fonds/repas.jpg', 'fonds/kettlebell.jpg', 'manifest.json', 'gopeak2-180.png', 'gopeak2-192.png', 'gopeak2-512.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(C).then(c => c.addAll(FILES))); self.skipWaiting() });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== C).map(x => caches.delete(x))))); self.clients.claim() });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(r => { const copy = r.clone(); caches.open(C).then(c => c.put(e.request, copy)); return r }).catch(() => caches.match(e.request, { ignoreSearch: true })));
});
