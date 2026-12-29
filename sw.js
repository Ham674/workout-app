// Keeps a full copy of the app on the phone so it works in airplane mode.
// Run tests/stamp.js whenever any file changes: it sets the version everywhere.
const VERSION = '1.19.0';
const PREFIX = 'workout-app-';
const CACHE = PREFIX + VERSION;
// Every file with its fingerprint. tests/stamp.js fills this in. If GitHub hands out an older copy of any
// file just after publishing, the update is not installed, and the phone tries again the next time it opens.
const FILES = {
  './': 'sha256-nOqLi1jyXl7l6UDl5bv984Lxfym95j0UN3VDVTkta0A=',
  'app.js': 'sha256-1dxDcZnUnebRfOA8sdP1L94O1mdyOqazxit/0jAry+Q=',
  'body3d.js': 'sha256-c8lumCqwKBIIKAK7NbT3oW+55h8nEwfIkJeHm/F3Rhc=',
  'device.js': 'sha256-HZzyesasIkwP2o+UyFbbRabvPdBZ8K5GGzwYsqXiS5s=',
  'exercises.js': 'sha256-Ixd2fB9FndE4rFrPV2WXtVAmyPOwps1WH9kTAQ+bIrc=',
  'figure3d.js': 'sha256-hJSVYtF09Ic4WhQ3hJmT0aNqxitFOOnwQ258zAG6vAY=',
  'icon-180.png': 'sha256-oH1VqOCkS57cljQOL63rYbKL1HMUDroYzZLIwsphsSg=',
  'icon-192.png': 'sha256-x3sENJwDavpTHfvX4UbGgqnreIbMfuxhHZqluUZXZe4=',
  'icon-512.png': 'sha256-zyHdoHj/fseEfeecVFcnC8849ifFix1LR9gmMXDdA/U=',
  'index.html': 'sha256-nOqLi1jyXl7l6UDl5bv984Lxfym95j0UN3VDVTkta0A=',
  'language.js': 'sha256-RA150AE/ruWpWciCNnX2l3w6V5sDIC0kb//dYn6knYU=',
  'library.js': 'sha256-zWYm9w2l0kO0n5GJ96saMGZ5RxL5TEknKt1FpjaIECo=',
  'manifest.webmanifest': 'sha256-Od1f1iYNqsdWfKoVp7pFOqmeW3kaK5+3QtxOHHdyP70=',
  'model.js': 'sha256-deoh/wcs9K32CeoDyl3p7yAhnSeX3go7daRziLy8hok=',
  'movements.js': 'sha256-FIfe5nbYRvdrO9QLaZ9xAvnMxuOozQJqxZ869VJ7+6I=',
  'muscle-map.js': 'sha256-axs+up+CdRD5obeb3A7pHD4haBiriG4Pus8JaoVNf7A=',
  'pose.js': 'sha256-/AKBDrvBrIN/zj9zZvKPsW6rPjocI1jE9N0bqBVzmGM=',
  'props.js': 'sha256-WCdG9ZbF+j7hR3eBq8wuUJ1RqEEyljW7PRgTtfnTbzs=',
  'recovery.js': 'sha256-3VJR+GWBRx7DXcJGhcjgwCa555zBfgo3pgyq9bIRIDk=',
  'storage.js': 'sha256-+R/8/+ESPXg0SGWsZvOvVyExlh5WKDvLNAHyLTTITnE=',
  'strength.js': 'sha256-wMa0/oPi4VtgnEKsBzihBq1z1n/Hg71/8rDYmn68xls=',
  'style.css': 'sha256-kfMf03bL5E3LC9C/QZUkmEJ0kuu42klwDW6R1dlm4xk=',
  'swipe.js': 'sha256-iwYU8sXlX+HkEOr3b7M/uKylsJQnq07bnTR+PdI+rbs=',
  'text.js': 'sha256-6/DYYv3Gz4ZNrG4LiDIcfnvqERaok+yFqK/XFU2ognY=',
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
