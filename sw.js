// Keeps a full copy of the app on the phone so it works in airplane mode.
// Run tests/stamp.js whenever any file changes: it sets the version everywhere.
const VERSION = '1.10.0';
const PREFIX = 'workout-app-';
const CACHE = PREFIX + VERSION;
// Every file with its fingerprint. tests/stamp.js fills this in. If GitHub hands out an older copy of any
// file just after publishing, the update is not installed, and the phone tries again the next time it opens.
const FILES = {
  './': 'sha256-652fFy52KkI0z1WqbAierHh5Xd+k5esEWmi5CV/UYEU=',
  'app.js': 'sha256-8s7u39WwWpa+U2nBG+yjR+zml5Qc7Xwyc3YTlkgGa28=',
  'body3d.js': 'sha256-4uZO4Gx0t9n5VZ9yTdY0ndRUNTeSDst6kabP+yon9Sc=',
  'exercises.js': 'sha256-ObIbp715wIDYSjvPurnx0jNNBd6xOBNAdtXgJYnxy2E=',
  'figure3d.js': 'sha256-wbpBjoHF6G2JxzSJucB4979ak1su+HnwnpnpQAAuWBk=',
  'icon-180.png': 'sha256-oH1VqOCkS57cljQOL63rYbKL1HMUDroYzZLIwsphsSg=',
  'icon-192.png': 'sha256-x3sENJwDavpTHfvX4UbGgqnreIbMfuxhHZqluUZXZe4=',
  'icon-512.png': 'sha256-zyHdoHj/fseEfeecVFcnC8849ifFix1LR9gmMXDdA/U=',
  'index.html': 'sha256-652fFy52KkI0z1WqbAierHh5Xd+k5esEWmi5CV/UYEU=',
  'library.js': 'sha256-1owUiCxtbbagg767WDQivu3w8Z6ochJudMU5U33kL7U=',
  'manifest.webmanifest': 'sha256-Od1f1iYNqsdWfKoVp7pFOqmeW3kaK5+3QtxOHHdyP70=',
  'model.js': 'sha256-0aghdqpTDhXKUob3BBP3UVJktaPQID7j3+IS8sBhX8M=',
  'movements.js': 'sha256-FDhi2XCLdmBbg+PxhUIdtnU6FI/iPhfjAHrjYCKI+s0=',
  'muscle-map.js': 'sha256-09GdaZbd9MH0V1xrTv6WbxPh1pfB71pD3AWQ4D0fDSE=',
  'pose.js': 'sha256-K2c/R4ZSYunTLvsaBcVWx+XRz06Cp/TIE0QpshCPPPg=',
  'props.js': 'sha256-+WDgTwaDhSsOS7LF2DEFK/SBvOLIwqC8a8RHRNvVmsw=',
  'storage.js': 'sha256-+R/8/+ESPXg0SGWsZvOvVyExlh5WKDvLNAHyLTTITnE=',
  'style.css': 'sha256-kj8gzSbFhh5/s3Gd3irlaBxx0QZuCblRm58kBlYJcnA=',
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
