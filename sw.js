// Keeps a full copy of the app on the phone so it works in airplane mode.
// Run tests/stamp.js whenever any file changes: it sets the version everywhere.
const VERSION = '1.28.0';
const PREFIX = 'workout-app-';
const CACHE = PREFIX + VERSION;
// Every file with its fingerprint. tests/stamp.js fills this in. If GitHub hands out an older copy of any
// file just after publishing, the update is not installed, and the phone tries again the next time it opens.
const FILES = {
  './': 'sha256-24T5sx0KRV+mEfw8PL7JVtstayp+w7JkjRBB546bV+A=',
  'app.js': 'sha256-ONc7p8W79Ihzdrbp2q8hIZ3pHiTDrr6FH2i+qEWzGw0=',
  'body3d.js': 'sha256-c8lumCqwKBIIKAK7NbT3oW+55h8nEwfIkJeHm/F3Rhc=',
  'device.js': 'sha256-JMkrUcVVmOxJGcqV/iNKTReKiLKkdec83X4m1aQDzJ8=',
  'exercises.js': 'sha256-kIHmWb8i51hYigS7Rgr3RMbS4HhKsB84yVQSZWVr64U=',
  'figure3d.js': 'sha256-hJSVYtF09Ic4WhQ3hJmT0aNqxitFOOnwQ258zAG6vAY=',
  'icon-180.png': 'sha256-oH1VqOCkS57cljQOL63rYbKL1HMUDroYzZLIwsphsSg=',
  'icon-192.png': 'sha256-x3sENJwDavpTHfvX4UbGgqnreIbMfuxhHZqluUZXZe4=',
  'icon-512.png': 'sha256-zyHdoHj/fseEfeecVFcnC8849ifFix1LR9gmMXDdA/U=',
  'index.html': 'sha256-24T5sx0KRV+mEfw8PL7JVtstayp+w7JkjRBB546bV+A=',
  'language.js': 'sha256-RA150AE/ruWpWciCNnX2l3w6V5sDIC0kb//dYn6knYU=',
  'library.js': 'sha256-zWYm9w2l0kO0n5GJ96saMGZ5RxL5TEknKt1FpjaIECo=',
  'manifest.webmanifest': 'sha256-Od1f1iYNqsdWfKoVp7pFOqmeW3kaK5+3QtxOHHdyP70=',
  'model.js': 'sha256-nUITtMuH6vetkLE2OaSLOCBlL2xq8WZvqmoXEstUe2M=',
  'movements.js': 'sha256-+XN8EczYlIoPcb/nCLVy+YcstHadBEYBtWS2a5FlgNM=',
  'muscle-map.js': 'sha256-+ytMTUUm0qy8vlt18j3fVT7NRH/R39G9WumcA+OZ2qU=',
  'pose.js': 'sha256-4GiTdVlfyoclbzg3Ax3U51zhGOwlQmPDLPcHovWR4po=',
  'props.js': 'sha256-ekVDtTMv78atZu98n1E0mXz2OrnDormnQeHCoO81P24=',
  'recovery.js': 'sha256-xypZaiOv5nnyDz3GfdmV6NKYV+YiMrvf1A4ABJOjbg4=',
  'storage.js': 'sha256-+R/8/+ESPXg0SGWsZvOvVyExlh5WKDvLNAHyLTTITnE=',
  'strength.js': 'sha256-v8S1hGQIBTSZPLX2dlb34dMMkh8sPhW4tpHoHy+we5Y=',
  'style.css': 'sha256-do6GsJjYZ+w3jyL6TBQPk1odMTd/PgNvcZE3W5gtl8k=',
  'swipe.js': 'sha256-iwYU8sXlX+HkEOr3b7M/uKylsJQnq07bnTR+PdI+rbs=',
  'text.js': 'sha256-Z/HlYGg4B10ffqlN/A1ipjumWTfh1EByBXQuPyEX9DM=',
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
