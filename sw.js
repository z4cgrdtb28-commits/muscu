// SERVICE WORKER : il garde une copie de l'appli sur le téléphone.
// IMPORTANT : à chaque modification de l'appli, augmenter VERSION,
// sinon le téléphone garde l'ancienne copie.
const VERSION = '1';
const CACHE = `muscu-${VERSION}`;

// Tous les fichiers nécessaires sans réseau.
const FICHIERS = [
  './',
  './index.html',
  './manifest.webmanifest',
  './css/style.css',
  './js/app.js',
  './js/ecran-programme.js',
  './js/icones.js',
  './js/programme.js',
  './polices/inter.woff2',
  './polices/space-grotesk.woff2',
  './icones/icone-180.png',
  './icones/icone-192.png',
  './icones/icone-512.png',
];

// 1. Installation : on copie tous les fichiers.
self.addEventListener('install', (evenement) => {
  evenement.waitUntil(
    caches.open(CACHE)
      .then((cache) => cache.addAll(FICHIERS.map((f) => new Request(f, { cache: 'reload' }))))
      .then(() => self.skipWaiting()),
  );
});

// 2. Activation : on supprime les anciennes copies de CETTE appli.
self.addEventListener('activate', (evenement) => {
  evenement.waitUntil(
    caches.keys()
      .then((noms) => Promise.all(
        noms.filter((nom) => nom.startsWith('muscu-') && nom !== CACHE)
          .map((nom) => caches.delete(nom)),
      ))
      .then(() => self.clients.claim()),
  );
});

// 3. Chaque demande de fichier : la copie du téléphone d'abord, le réseau sinon.
self.addEventListener('fetch', (evenement) => {
  const demande = evenement.request;
  if (demande.method !== 'GET' || new URL(demande.url).origin !== self.location.origin) return;

  evenement.respondWith(
    caches.open(CACHE).then(async (cache) => {
      const copie = await cache.match(demande, { ignoreSearch: true });
      return copie ?? fetch(demande);
    }),
  );
});
