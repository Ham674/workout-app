// Keeps a full copy of the app on the phone so it works in airplane mode.
// Run tests/stamp.js whenever any file changes: it sets the version everywhere.
const VERSION = '1.15.0';
const PREFIX = 'workout-app-';
const CACHE = PREFIX + VERSION;
// Every file with its fingerprint. tests/stamp.js fills this in. If GitHub hands out an older copy of any
// file just after publishing, the update is not installed, and the phone tries again the next time it opens.
const FILES = {
  './': 'sha256-ny50H2KTSqKCoOANE/PfGplzoyOpPpPJ0C4kVMhWRdI=',
  'app.js': 'sha256-Q74zVuERIbjMF4O6XPWuri/Q0Gkb5+j89mK0lT+p1SM=',
  'body3d.js': 'sha256-c8lumCqwKBIIKAK7NbT3oW+55h8nEwfIkJeHm/F3Rhc=',
  'device.js': 'sha256-HZzyesasIkwP2o+UyFbbRabvPdBZ8K5GGzwYsqXiS5s=',
  'exercises.js': 'sha256-Ixd2fB9FndE4rFrPV2WXtVAmyPOwps1WH9kTAQ+bIrc=',
  'figure3d.js': 'sha256-hJSVYtF09Ic4WhQ3hJmT0aNqxitFOOnwQ258zAG6vAY=',
  'icon-180.png': 'sha256-oH1VqOCkS57cljQOL63rYbKL1HMUDroYzZLIwsphsSg=',
  'icon-192.png': 'sha256-x3sENJwDavpTHfvX4UbGgqnreIbMfuxhHZqluUZXZe4=',
  'icon-512.png': 'sha256-zyHdoHj/fseEfeecVFcnC8849ifFix1LR9gmMXDdA/U=',
  'index.html': 'sha256-ny50H2KTSqKCoOANE/PfGplzoyOpPpPJ0C4kVMhWRdI=',
  'library.js': 'sha256-1owUiCxtbbagg767WDQivu3w8Z6ochJudMU5U33kL7U=',
  'manifest.webmanifest': 'sha256-Od1f1iYNqsdWfKoVp7pFOqmeW3kaK5+3QtxOHHdyP70=',
  'model.js': 'sha256-ihKRzkLF49XVRKNl92bziKceYjB4jMGIrjbvuTuzQaA=',
  'movements.js': 'sha256-FIfe5nbYRvdrO9QLaZ9xAvnMxuOozQJqxZ869VJ7+6I=',
  'muscle-map.js': 'sha256-09GdaZbd9MH0V1xrTv6WbxPh1pfB71pD3AWQ4D0fDSE=',
  'pose.js': 'sha256-/AKBDrvBrIN/zj9zZvKPsW6rPjocI1jE9N0bqBVzmGM=',
  'props.js': 'sha256-WCdG9ZbF+j7hR3eBq8wuUJ1RqEEyljW7PRgTtfnTbzs=',
  'storage.js': 'sha256-+R/8/+ESPXg0SGWsZvOvVyExlh5WKDvLNAHyLTTITnE=',
  'style.css': 'sha256-cnaX0aU/XUefsaMKRha0sXzx6dctg9xf/6VOyr4D3VM=',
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
