// Service Worker minimal : sert de couche de lecture pour la Cache Storage
// remplie par lib/offlineDownload.js. Ne fait AUCUNE mise en cache
// automatique du site — uniquement les URLs explicitement téléchargées par
// l'utilisateur via le bouton "Télécharger" sont concernées ; tout le reste
// passe normalement au réseau, sans changement de comportement en ligne.
self.addEventListener('install', () => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;

  event.respondWith(
    caches.match(event.request).then((cached) => cached || fetch(event.request))
  );
});
