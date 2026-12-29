// Keeps a full copy of the app on the phone so it works in airplane mode.
// Run tests/stamp.js whenever any file changes: it sets the version everywhere.
const VERSION = '1.44.0';
const PREFIX = 'workout-app-';
const CACHE = PREFIX + VERSION;
// Every file with its fingerprint. tests/stamp.js fills this in. If GitHub hands out an older copy of any
// file just after publishing, the update is not installed, and the phone tries again the next time it opens.
const FILES = {
  './': 'sha256-4u0MeVxt+L2JHzoIB1uudGRM5p714rDqoghQ5oPGSUc=',
  'app.js': 'sha256-/o87rmZAYiURVcZo/SvRaRuurN4Pdq1QZK/c/OohaME=',
  'body-view.js': 'sha256-j7V6Kock8nt7HF5Aaa9dAzDLufIPh/8w4KIxXC1ndPQ=',
  'body3d.js': 'sha256-c8lumCqwKBIIKAK7NbT3oW+55h8nEwfIkJeHm/F3Rhc=',
  'device.js': 'sha256-IQeyN64nKXdvVduw05+b09rcqLzCPmlfLYW+lh7v7PQ=',
  'exercises.js': 'sha256-N9stmZzRPEpwU/034XhZ8ZqxUGl94mUq34nNMr/lcXY=',
  'figure3d.js': 'sha256-rFiSaLcjQhIyCO7fxy2F9os2fi5qjAGgKn6lObBWz30=',
  'icon-180.png': 'sha256-oH1VqOCkS57cljQOL63rYbKL1HMUDroYzZLIwsphsSg=',
  'icon-192.png': 'sha256-x3sENJwDavpTHfvX4UbGgqnreIbMfuxhHZqluUZXZe4=',
  'icon-512.png': 'sha256-zyHdoHj/fseEfeecVFcnC8849ifFix1LR9gmMXDdA/U=',
  'index.html': 'sha256-4u0MeVxt+L2JHzoIB1uudGRM5p714rDqoghQ5oPGSUc=',
  'language.js': 'sha256-RA150AE/ruWpWciCNnX2l3w6V5sDIC0kb//dYn6knYU=',
  'library.js': 'sha256-eGwBX7ixcbtfbReMg3woZe8Xl99KFmKrYJTALOxA0cs=',
  'manifest.webmanifest': 'sha256-Od1f1iYNqsdWfKoVp7pFOqmeW3kaK5+3QtxOHHdyP70=',
  'model.js': 'sha256-0ue16uS2+EgE2p2slr2l0cXS5d9gUOoSpkp+BVDJhIg=',
  'movements.js': 'sha256-ZKuM+x6XdTK7lDh36KAoxBTNTgCUtNEAKum0+Ogvuyc=',
  'muscle-map.js': 'sha256-HbLVwlX01dNw9hUdddyGBGrSEYxi3r9yDT+7koYUKR8=',
  'pose.js': 'sha256-hQBZYNfa5f5AxyS/9Ub1qI+iq3PwVi+h/6zSVefKO0c=',
  'props.js': 'sha256-DPXXhUpVBMlMnNHED8zh2vzv4GdAcHw3E44CpxfEMxg=',
  'recovery.js': 'sha256-hgm/oG4m/PCjYKnWtm0wSH9vwp5idIHKqh6XQf0ku0s=',
  'storage.js': 'sha256-+R/8/+ESPXg0SGWsZvOvVyExlh5WKDvLNAHyLTTITnE=',
  'strength.js': 'sha256-v8S1hGQIBTSZPLX2dlb34dMMkh8sPhW4tpHoHy+we5Y=',
  'style.css': 'sha256-hp6VQabQ+ZlqMFX+69F8+PWoQLIyHipsMcyTsZIss7Y=',
  'swipe.js': 'sha256-iwYU8sXlX+HkEOr3b7M/uKylsJQnq07bnTR+PdI+rbs=',
  'text.js': 'sha256-TwmHDlPKXx8xf24IqHV+86aLpQJLZlaeVwhgT9KSJj0=',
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
