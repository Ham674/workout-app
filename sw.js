// Keeps a full copy of the app on the phone so it works in airplane mode.
// Run tests/stamp.js whenever any file changes: it sets the version everywhere.
const VERSION = '1.49.0';
const PREFIX = 'workout-app-';
const CACHE = PREFIX + VERSION;
// Every file with its fingerprint. tests/stamp.js fills this in. If GitHub hands out an older copy of any
// file just after publishing, the update is not installed, and the phone tries again the next time it opens.
const FILES = {
  './': 'sha256-pQQTycWXolwu65Otr8PIkcI4dMMIPVbuabHmof2msQE=',
  'app.js': 'sha256-Na/qRG1yoJIRjtMhjvOxE9Q/M8152ZpB9BH0zKKbd2w=',
  'body-view.js': 'sha256-j7V6Kock8nt7HF5Aaa9dAzDLufIPh/8w4KIxXC1ndPQ=',
  'body3d.js': 'sha256-c8lumCqwKBIIKAK7NbT3oW+55h8nEwfIkJeHm/F3Rhc=',
  'device.js': 'sha256-IQeyN64nKXdvVduw05+b09rcqLzCPmlfLYW+lh7v7PQ=',
  'exercises.js': 'sha256-OVYs8+wcngwnEPcDabNyR+A+uqAFNt870oQ2oQVok0I=',
  'figure3d.js': 'sha256-WwGKXrltx0VSToBNtHJeLorlKTn43pLH0tFHYGFoiPo=',
  'icon-180.png': 'sha256-oH1VqOCkS57cljQOL63rYbKL1HMUDroYzZLIwsphsSg=',
  'icon-192.png': 'sha256-x3sENJwDavpTHfvX4UbGgqnreIbMfuxhHZqluUZXZe4=',
  'icon-512.png': 'sha256-zyHdoHj/fseEfeecVFcnC8849ifFix1LR9gmMXDdA/U=',
  'index.html': 'sha256-pQQTycWXolwu65Otr8PIkcI4dMMIPVbuabHmof2msQE=',
  'language.js': 'sha256-RA150AE/ruWpWciCNnX2l3w6V5sDIC0kb//dYn6knYU=',
  'library.js': 'sha256-eGwBX7ixcbtfbReMg3woZe8Xl99KFmKrYJTALOxA0cs=',
  'manifest.webmanifest': 'sha256-Od1f1iYNqsdWfKoVp7pFOqmeW3kaK5+3QtxOHHdyP70=',
  'model.js': 'sha256-W/7e9vxtZ5ltVZWQcFuJgxcl9jOJ/7ds4pCrEoRxoa8=',
  'movements.js': 'sha256-Y3pRd6Gyg1Qmpjvt+JK/rdilSNTND5lEEEBvgfLf9MY=',
  'muscle-map.js': 'sha256-VAJU7eUgKbaT24sFLyP4XI+SdxPnajhGh4kJhgYohbE=',
  'pose.js': 'sha256-mg0kNTqhWTjxxPURmLqKr2Bm42/p4/J961gfm2q8+Jk=',
  'props.js': 'sha256-y5822R2INFe2wR7d+ThvuBeQ+8Li5C8Na7h1hirXh0s=',
  'recovery.js': 'sha256-hgm/oG4m/PCjYKnWtm0wSH9vwp5idIHKqh6XQf0ku0s=',
  'storage.js': 'sha256-+R/8/+ESPXg0SGWsZvOvVyExlh5WKDvLNAHyLTTITnE=',
  'strength.js': 'sha256-v8S1hGQIBTSZPLX2dlb34dMMkh8sPhW4tpHoHy+we5Y=',
  'style.css': 'sha256-LVa7Sc3xkQfUW0LAgz+7AdpJJvvg5LBd1z4tBuvcTds=',
  'swipe.js': 'sha256-iwYU8sXlX+HkEOr3b7M/uKylsJQnq07bnTR+PdI+rbs=',
  'text.js': 'sha256-kfWDK/OROMsGYDrs6sjruZaNgec9rXpnZHO9k7ZTXBk=',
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
