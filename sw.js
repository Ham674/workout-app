// Keeps a full copy of the app on the phone so it works in airplane mode.
// Run tests/stamp.js whenever any file changes: it sets the version everywhere.
const VERSION = '1.14.0';
const PREFIX = 'workout-app-';
const CACHE = PREFIX + VERSION;
// Every file with its fingerprint. tests/stamp.js fills this in. If GitHub hands out an older copy of any
// file just after publishing, the update is not installed, and the phone tries again the next time it opens.
const FILES = {
  './': 'sha256-h+iW85LH1dOlthmbPDgOuglCjqUcZ1X9OVQF6Lfis5w=',
  'app.js': 'sha256-Yw28SOatCr5mJSlY16wutKg+cvvBn/fAvluf/J/KhLA=',
  'body3d.js': 'sha256-GFkrNa0OgQml5XgRZ8VQkACkLxz9iutITVrqv0/DwtQ=',
  'exercises.js': 'sha256-e8BX04kFai2Gbj9I6pYsnzJONv/XCv4EN4xL8ucfdT4=',
  'figure3d.js': 'sha256-hJSVYtF09Ic4WhQ3hJmT0aNqxitFOOnwQ258zAG6vAY=',
  'icon-180.png': 'sha256-oH1VqOCkS57cljQOL63rYbKL1HMUDroYzZLIwsphsSg=',
  'icon-192.png': 'sha256-x3sENJwDavpTHfvX4UbGgqnreIbMfuxhHZqluUZXZe4=',
  'icon-512.png': 'sha256-zyHdoHj/fseEfeecVFcnC8849ifFix1LR9gmMXDdA/U=',
  'index.html': 'sha256-h+iW85LH1dOlthmbPDgOuglCjqUcZ1X9OVQF6Lfis5w=',
  'library.js': 'sha256-1owUiCxtbbagg767WDQivu3w8Z6ochJudMU5U33kL7U=',
  'manifest.webmanifest': 'sha256-Od1f1iYNqsdWfKoVp7pFOqmeW3kaK5+3QtxOHHdyP70=',
  'model.js': 'sha256-0aghdqpTDhXKUob3BBP3UVJktaPQID7j3+IS8sBhX8M=',
  'movements.js': 'sha256-0kcrOgT+dPzGzgmRSJpHoaz/agmr4fAzF/AhJIaxY7s=',
  'muscle-map.js': 'sha256-09GdaZbd9MH0V1xrTv6WbxPh1pfB71pD3AWQ4D0fDSE=',
  'pose.js': 'sha256-bwEhDtTbXY7PgAJ1Y66BAXAa4NGXRr9i3xqwnJb9Ilw=',
  'props.js': 'sha256-WCdG9ZbF+j7hR3eBq8wuUJ1RqEEyljW7PRgTtfnTbzs=',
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
