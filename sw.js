// Keeps a full copy of the app on the phone so it works in airplane mode.
// Run tests/stamp.js whenever any file changes: it sets the version everywhere.
const VERSION = '1.69.0';
const PREFIX = 'workout-app-';
const CACHE = PREFIX + VERSION;
// Every file with its fingerprint. tests/stamp.js fills this in. If GitHub hands out an older copy of any
// file just after publishing, the update is not installed, and the phone tries again the next time it opens.
const FILES = {
  './': 'sha256-xORZ5UhCjUaVS74FrUdncBXuiKqSfM8Ncm5CIdaZYBs=',
  'app.js': 'sha256-yLPSAXO12Y4m8imcYP1rtn2xM1mH8se+6ZWh84tDzHc=',
  'body-view.js': 'sha256-plJ6CJlGuaddLZOGyUO9lWpCLz/jNvE+JCr3djklTcw=',
  'body3d-female.js': 'sha256-x+BL0jYSB0NbYzc9tMnh0kGor5+ijVhe5ixIKIfzbPk=',
  'body3d.js': 'sha256-hGiTi/uVN9c9N4I4pVRYwPza49qYnUvRz5JX4izUVfo=',
  'device.js': 'sha256-yspd30XXiEEQc3y099hupY+pby6m3abfFsjpZrZtMao=',
  'exercises.js': 'sha256-m34nYGDFOwYx/uYwG7bOG8G4/RWck65x9XqRmFeb9s4=',
  'figure3d.js': 'sha256-sodQcuWVZwDICFarXwAldQIdanNULSdRYBTTGHNDrgM=',
  'fit.js': 'sha256-wyOzWr7b4D+1N2ZdfMpZnWyj26vxSnZvHxyDB4IoH5U=',
  'icon-180.png': 'sha256-oH1VqOCkS57cljQOL63rYbKL1HMUDroYzZLIwsphsSg=',
  'icon-192.png': 'sha256-x3sENJwDavpTHfvX4UbGgqnreIbMfuxhHZqluUZXZe4=',
  'icon-512.png': 'sha256-zyHdoHj/fseEfeecVFcnC8849ifFix1LR9gmMXDdA/U=',
  'index.html': 'sha256-xORZ5UhCjUaVS74FrUdncBXuiKqSfM8Ncm5CIdaZYBs=',
  'language.js': 'sha256-RA150AE/ruWpWciCNnX2l3w6V5sDIC0kb//dYn6knYU=',
  'library.js': 'sha256-PStfGO6qJ2IFoJTz1d2PTcRUWRnz/j/ClGVLEWpp7xc=',
  'manifest.webmanifest': 'sha256-Od1f1iYNqsdWfKoVp7pFOqmeW3kaK5+3QtxOHHdyP70=',
  'model.js': 'sha256-ZDlm2NlrKgaGaooHUvagmtf4vBD8H0nJjWosvgn6fvY=',
  'movements.js': 'sha256-UvCfcqUU/kLT4xqIx3fBXApNhaOaEzIvvI+GGehMaP8=',
  'muscle-map-female.js': 'sha256-kXmaRSSRN/eDt8Zyj8HrDruqo/wQnUbHxikrvsGeCzg=',
  'muscle-map.js': 'sha256-kEuIr0iPHqmnunNVaJHRZjywxJbPR5j9ssn1q12sSe4=',
  'pose.js': 'sha256-WZhn74t+nFbpOMFC0yZzF5lpCCfXgzdUV4tYrHBQ39E=',
  'props.js': 'sha256-VfZRszIaiEq8r9lRWKnq5YD1d8CFYGKmRup5fxhWgcI=',
  'recovery.js': 'sha256-xlbABLH/dhLJsULaI1+PvDALfZVlYSWhdgunHbFDd4k=',
  'reorder.js': 'sha256-6huFEVKAXG9nXpNpa8aadpmgKX+7wvMEWaCL9mMz5HQ=',
  'storage.js': 'sha256-+MIIfBTcdhybz+BEpvp3y3f7iw4axooJegyIscXgLyM=',
  'strength.js': 'sha256-eNTpdOt4Y19eyR42xsjGppzqSQc9VuCcMPFpoIV2LYE=',
  'style.css': 'sha256-Ve09PJvObWK9S1VbriizyWUvzGGHpr3hcDVGRh/zj0c=',
  'swipe.js': 'sha256-iwYU8sXlX+HkEOr3b7M/uKylsJQnq07bnTR+PdI+rbs=',
  'text.js': 'sha256-HXIK/11kX10pbD1yIjsQG5XyP978LmU0IWIrk5lO35o=',
  'turntable.js': 'sha256-SuiieNAAVpB/DX3wgC4dODjgVSpb1xFqJU17jPZ1xBw=',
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
