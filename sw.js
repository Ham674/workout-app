// Keeps a full copy of the app on the phone so it works in airplane mode.
// Run tests/stamp.js whenever any file changes: it sets the version everywhere.
const VERSION = '1.67.0';
const PREFIX = 'workout-app-';
const CACHE = PREFIX + VERSION;
// Every file with its fingerprint. tests/stamp.js fills this in. If GitHub hands out an older copy of any
// file just after publishing, the update is not installed, and the phone tries again the next time it opens.
const FILES = {
  './': 'sha256-nw09bJjId3ZHOkifHqFxZdEnzVlVib/iOFzkRk2zcak=',
  'app.js': 'sha256-AtZQTy9X7Dilg+2KLOtqmHiiIWTxvfXPFbiKYjZWFic=',
  'body-view.js': 'sha256-j7V6Kock8nt7HF5Aaa9dAzDLufIPh/8w4KIxXC1ndPQ=',
  'body3d-female.js': 'sha256-31hdXvz7tu/G41vds4xJUk9W1v4RBsRH6JyXh4GRx9k=',
  'body3d.js': 'sha256-IUzMVCo4wfDAN17ro8UcGfHGLyatwLTKclCmSmddmTA=',
  'device.js': 'sha256-yspd30XXiEEQc3y099hupY+pby6m3abfFsjpZrZtMao=',
  'exercises.js': 'sha256-Yv6mPGOq57MDGbgDo9tRiCnEN1aN2bMYoijH9+4zcr4=',
  'figure3d.js': 'sha256-QnywkpJY67jsLMdjH8az4sep9SNsgkxMvMPtv9ZPcCU=',
  'fit.js': 'sha256-6l7VdijcUTHAx81k24uE02C0rhf669DJhlwTWZNzqso=',
  'icon-180.png': 'sha256-oH1VqOCkS57cljQOL63rYbKL1HMUDroYzZLIwsphsSg=',
  'icon-192.png': 'sha256-x3sENJwDavpTHfvX4UbGgqnreIbMfuxhHZqluUZXZe4=',
  'icon-512.png': 'sha256-zyHdoHj/fseEfeecVFcnC8849ifFix1LR9gmMXDdA/U=',
  'index.html': 'sha256-nw09bJjId3ZHOkifHqFxZdEnzVlVib/iOFzkRk2zcak=',
  'language.js': 'sha256-RA150AE/ruWpWciCNnX2l3w6V5sDIC0kb//dYn6knYU=',
  'library.js': 'sha256-UqloCkUEZkQm9H3CGhi5sjNUdOoa6r7j90xqrt8wNh8=',
  'manifest.webmanifest': 'sha256-Od1f1iYNqsdWfKoVp7pFOqmeW3kaK5+3QtxOHHdyP70=',
  'model.js': 'sha256-pXoPeyLip++A/4ZSMFpJpbdLQm79IFV6RnFbYNigNOE=',
  'movements.js': 'sha256-n7dOsMm2hPqY5G7U8hqd7laLYiORP0r6iKL2ok7UZVc=',
  'muscle-map-female.js': 'sha256-exfPLujnCFTO1vMCRvnnjbscKaMhbLgkRar3vyB+E1Q=',
  'muscle-map.js': 'sha256-qfRq2keCuMM8EyoKGxof4JOzqtehQZNRJdFDlDBUzf0=',
  'pose.js': 'sha256-MBokVYsxU4nGZvHaBe+5C1VLEbRqT3b/2b6eslKm3bo=',
  'props.js': 'sha256-VfZRszIaiEq8r9lRWKnq5YD1d8CFYGKmRup5fxhWgcI=',
  'recovery.js': 'sha256-Q/5SyOCtGCsetakyV2Q/iXK5FMHAjTHzSCYY7L3aO9o=',
  'reorder.js': 'sha256-6huFEVKAXG9nXpNpa8aadpmgKX+7wvMEWaCL9mMz5HQ=',
  'storage.js': 'sha256-+MIIfBTcdhybz+BEpvp3y3f7iw4axooJegyIscXgLyM=',
  'strength.js': 'sha256-eNTpdOt4Y19eyR42xsjGppzqSQc9VuCcMPFpoIV2LYE=',
  'style.css': 'sha256-lZyqXIqpiRObrmp5ewziPKhIcGdERbbBkFbuVCb4Guc=',
  'swipe.js': 'sha256-iwYU8sXlX+HkEOr3b7M/uKylsJQnq07bnTR+PdI+rbs=',
  'text.js': 'sha256-pUgnqVKjqhkRBB6Auqm/E539mc1fUqCPsT2aldvMTCQ=',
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
