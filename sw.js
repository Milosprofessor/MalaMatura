const CACHE_NAME = 'malamatura-v28';

const APP_SHELL_ASSETS = [
  './',
  './index.html',
  './manifest.webmanifest',
  './assets/icon.svg',
  './assets/css/tokens.css',
  './assets/css/base.css',
  './assets/css/components.css',
  './data/curriculum.js',
  './data/ui-strings.js',
  './assets/js/transliterate.js',
  './assets/js/state.js',
  './assets/js/icons.js',
  './assets/js/tasks/registry.js',
  './assets/js/tasks/brojevi-basic.js',
  './assets/js/tasks/algebra-basic.js',
  './assets/js/tasks/geometrija-basic.js',
  './assets/js/tasks/merenje-basic.js',
  './assets/js/tasks/obrada-basic.js',
  './assets/js/tasks/brojevi-intermediate.js',
  './assets/js/tasks/algebra-intermediate.js',
  './assets/js/tasks/geometrija-intermediate.js',
  './assets/js/tasks/merenje-intermediate.js',
  './assets/js/tasks/obrada-intermediate.js',
  './assets/js/tasks/brojevi-advanced.js',
  './assets/js/tasks/algebra-advanced.js',
  './assets/js/tasks/geometrija-advanced.js',
  './assets/js/tasks/merenje-advanced.js',
  './assets/js/tasks/obrada-advanced.js',
  './assets/js/geometry-svg.js',
  './assets/js/measurement-svg.js',
  './assets/js/data-visuals.js',
  './assets/js/practice-ui.js',
  './assets/js/exam-ui.js',
  './assets/js/formulas-ui.js',
  './assets/js/calendar-ui.js',
  './assets/js/ui-render.js',
  './assets/js/app.js'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(APP_SHELL_ASSETS))
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((key) => key !== CACHE_NAME)
          .map((key) => caches.delete(key))
      )
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) {
    return;
  }

  event.respondWith(
    fetch(request)
      .then((response) => {
        if (response && response.status === 200 && response.type === 'basic') {
          const copy = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
        }
        return response;
      })
      .catch(() =>
        caches.match(request).then((cached) => {
          if (cached) return cached;
          if (request.mode === 'navigate') return caches.match('./index.html');
          return undefined;
        })
      )
  );
});
