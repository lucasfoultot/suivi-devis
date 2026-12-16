// Service worker : rend l'appli installable et rapide à ouvrir.
// Les données (devis) passent toujours par le réseau.
const CACHE = 'suivi-devis-v5';
const FICHIERS = [
  './', './index.html', './styles.css', './app.js', './config.js',
  './manifest.webmanifest', './icon-192.png', './icon-512.png', './logo-blanc.png', './logo-bleu.png'
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FICHIERS)));
  self.skipWaiting();
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((cles) => Promise.all(cles.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
  );
  self.clients.claim();
});

self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  // On ne met en cache que les fichiers de l'appli (même origine, GET)
  if (e.request.method !== 'GET' || url.origin !== self.location.origin) return;
  // Réseau d'abord (pour avoir les mises à jour), cache si pas de réseau
  e.respondWith(
    fetch(e.request)
      .then((rep) => {
        const copie = rep.clone();
        caches.open(CACHE).then((c) => c.put(e.request, copie));
        return rep;
      })
      .catch(() => caches.match(e.request))
  );
});

// Clic sur une notification de relance : ouvre l'appli sur l'accueil
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  e.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((fenetres) => {
      for (const f of fenetres) { if ('focus' in f) return f.focus(); }
      return self.clients.openWindow('./index.html');
    })
  );
});
