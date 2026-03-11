
const CACHE_NAME = 'offline-cache-v1';
const urlsToCache = [
  "./",
  "./index.html",
  "./style.css",
  "./cropper.js",
  "./firebase-app.js",
  "./firebase-auth.js",
  "./firebase-database.js",
  "./firebase-storage.js",
  "./all.min.css"
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => cache.addAll(urlsToCache))
  );
});

self.addEventListener('fetch', event => {
  event.respondWith(
    caches.match(event.request)
      .then(response => {
        if (response) {
          return response; // Return cached version
        }
        return fetch(event.request); // Fetch from network
      })
  );
});
