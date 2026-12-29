// Keeps a full copy of the app on the phone so it works in airplane mode.
// Run tests/stamp.js whenever any file changes: it sets the version everywhere.
const VERSION = '1.40.2';
const PREFIX = 'workout-app-';
const CACHE = PREFIX + VERSION;
// Every file with its fingerprint. tests/stamp.js fills this in. If GitHub hands out an older copy of any
// file just after publishing, the update is not installed, and the phone tries again the next time it opens.
const FILES = {
  './': 'sha256-YBB31L6Ubr9kXwRseF6XJzbHTAOlBtTh+rw3L6YNw/Y=',
  'app.js': 'sha256-rFoks6V8K1LEbSro8QIcnBm3p47xYStLNwrlDLXnXno=',
  'body-view.js': 'sha256-j7V6Kock8nt7HF5Aaa9dAzDLufIPh/8w4KIxXC1ndPQ=',
  'body3d.js': 'sha256-c8lumCqwKBIIKAK7NbT3oW+55h8nEwfIkJeHm/F3Rhc=',
  'device.js': 'sha256-JMkrUcVVmOxJGcqV/iNKTReKiLKkdec83X4m1aQDzJ8=',
  'exercises.js': 'sha256-6hJU2xk2ZD9zsl8BhqIduVFMiLiQS+XhrzhFXzPgBkE=',
  'figure3d.js': 'sha256-rFiSaLcjQhIyCO7fxy2F9os2fi5qjAGgKn6lObBWz30=',
  'icon-180.png': 'sha256-oH1VqOCkS57cljQOL63rYbKL1HMUDroYzZLIwsphsSg=',
  'icon-192.png': 'sha256-x3sENJwDavpTHfvX4UbGgqnreIbMfuxhHZqluUZXZe4=',
  'icon-512.png': 'sha256-zyHdoHj/fseEfeecVFcnC8849ifFix1LR9gmMXDdA/U=',
  'index.html': 'sha256-YBB31L6Ubr9kXwRseF6XJzbHTAOlBtTh+rw3L6YNw/Y=',
  'language.js': 'sha256-RA150AE/ruWpWciCNnX2l3w6V5sDIC0kb//dYn6knYU=',
  'library.js': 'sha256-TyS+p7DMLlvDDi4Q1RAhURNDX0jueAOUiD8Kkqjqdfg=',
  'manifest.webmanifest': 'sha256-Od1f1iYNqsdWfKoVp7pFOqmeW3kaK5+3QtxOHHdyP70=',
  'model.js': 'sha256-KUQH5rEfPkdBVp9BfUCJlY1K6WQQ5GE0nHLk58t0mwY=',
  'movements.js': 'sha256-TXQqPSxqs7AoupX9xH48j+P2o13W/Lw/5C3iJyUsaCY=',
  'muscle-map.js': 'sha256-HbLVwlX01dNw9hUdddyGBGrSEYxi3r9yDT+7koYUKR8=',
  'pose.js': 'sha256-OCTtRKuzR+wEHKCgLrZ3U+0DDrxk6RYC9+mZWCUqQrg=',
  'props.js': 'sha256-RMgEgBL2ZvlXGvC6BdjLNaBt5g7SsbbB6L3F/fTKxb8=',
  'recovery.js': 'sha256-hgm/oG4m/PCjYKnWtm0wSH9vwp5idIHKqh6XQf0ku0s=',
  'storage.js': 'sha256-+R/8/+ESPXg0SGWsZvOvVyExlh5WKDvLNAHyLTTITnE=',
  'strength.js': 'sha256-v8S1hGQIBTSZPLX2dlb34dMMkh8sPhW4tpHoHy+we5Y=',
  'style.css': 'sha256-cssvKSKxRlj6ErD7eC1a+SoElAHOCIDn3hZpq5Tswnk=',
  'swipe.js': 'sha256-iwYU8sXlX+HkEOr3b7M/uKylsJQnq07bnTR+PdI+rbs=',
  'text.js': 'sha256-EgdtpiVwK9hoSxY1RYb65udGEcfTPMVBu6caK8Lc2pE=',
  'turntable.js': 'sha256-my5xCKlFMiq21eBMP8VOy2IirdCy5B6Ak/FNX1kKXNQ=',
};

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(Object.entries(FILES).map(([f, integrity]) => new Request(f, { cache: 'reload', integrity })))));
});

// Only this app's old copies are removed: other sites on the same
// github.io address share this storage.
self.addEventListener('activate', (event) => {
  event.waitUntil(caches.keys()
    .then((names) => Promise.all(names.filter((n) => n.startsWith(PREFIX) && n !== CACHE).map((n) => caches.delete(n))))
    .then(() => self.clients.claim()));
});

self.addEventListener('message', (event) => {
  if (event.data === 'use-new-version') self.skipWaiting();
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET' || !request.url.startsWith(self.registration.scope)) return;
  event.respondWith(caches.open(CACHE).then(async (cache) => {
    const saved = await cache.match(request.mode === 'navigate' ? 'index.html' : request, { ignoreSearch: true });
    return saved || fetch(request);
  }));
});
