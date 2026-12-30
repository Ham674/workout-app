// Keeps a full copy of the app on the phone so it works in airplane mode.
// Run tests/stamp.js whenever any file changes: it sets the version everywhere.
const VERSION = '1.64.2';
const PREFIX = 'workout-app-';
const CACHE = PREFIX + VERSION;
// Every file with its fingerprint. tests/stamp.js fills this in. If GitHub hands out an older copy of any
// file just after publishing, the update is not installed, and the phone tries again the next time it opens.
const FILES = {
  './': 'sha256-0xCVyoouVtIzoczokPgHloULdlmnMCnnA7GnFdpMw8o=',
  'app.js': 'sha256-5texdugXXKbnGwVzMSBbT6TtrRVgq0bW2iBl32fZOxg=',
  'body-view.js': 'sha256-j7V6Kock8nt7HF5Aaa9dAzDLufIPh/8w4KIxXC1ndPQ=',
  'body3d.js': 'sha256-/winlsAuAtzXzxdH3xTUx4ZY8SwWyShir0P/P0wF460=',
  'device.js': 'sha256-yspd30XXiEEQc3y099hupY+pby6m3abfFsjpZrZtMao=',
  'exercises.js': 'sha256-84n+822vPu6wtqicSHH8fdpDc67CpVyaksay4WURBfg=',
  'figure3d.js': 'sha256-WwGKXrltx0VSToBNtHJeLorlKTn43pLH0tFHYGFoiPo=',
  'icon-180.png': 'sha256-oH1VqOCkS57cljQOL63rYbKL1HMUDroYzZLIwsphsSg=',
  'icon-192.png': 'sha256-x3sENJwDavpTHfvX4UbGgqnreIbMfuxhHZqluUZXZe4=',
  'icon-512.png': 'sha256-zyHdoHj/fseEfeecVFcnC8849ifFix1LR9gmMXDdA/U=',
  'index.html': 'sha256-0xCVyoouVtIzoczokPgHloULdlmnMCnnA7GnFdpMw8o=',
  'language.js': 'sha256-RA150AE/ruWpWciCNnX2l3w6V5sDIC0kb//dYn6knYU=',
  'library.js': 'sha256-eGwBX7ixcbtfbReMg3woZe8Xl99KFmKrYJTALOxA0cs=',
  'manifest.webmanifest': 'sha256-Od1f1iYNqsdWfKoVp7pFOqmeW3kaK5+3QtxOHHdyP70=',
  'model.js': 'sha256-h9JJ8vUsVr0JV6d7g7j04X0fypNusSQVkzB9WMYYt44=',
  'movements.js': 'sha256-gO3ErVMeWzfhJrdp3Vr0avbq8I1dwy4ShrSi28BrVbI=',
  'muscle-map.js': 'sha256-Ul6xG058eK0FWNirO1yxlWopFhsDGKKVfMra3ABLZS8=',
  'pose.js': 'sha256-4PSaFA7afI1mzSNLvEpWoptInaeVTjFsGOsIKGBGrZg=',
  'props.js': 'sha256-6sNWZkbdYE3BvuX3+S4vp1RHSS8O/XLFu97LyjVmaNY=',
  'recovery.js': 'sha256-Q/5SyOCtGCsetakyV2Q/iXK5FMHAjTHzSCYY7L3aO9o=',
  'reorder.js': 'sha256-6huFEVKAXG9nXpNpa8aadpmgKX+7wvMEWaCL9mMz5HQ=',
  'storage.js': 'sha256-+MIIfBTcdhybz+BEpvp3y3f7iw4axooJegyIscXgLyM=',
  'strength.js': 'sha256-eNTpdOt4Y19eyR42xsjGppzqSQc9VuCcMPFpoIV2LYE=',
  'style.css': 'sha256-ji6SdmPn5+Ern19tT69vT8AYBB0R+7h/oqyFXj1TvlQ=',
  'swipe.js': 'sha256-iwYU8sXlX+HkEOr3b7M/uKylsJQnq07bnTR+PdI+rbs=',
  'text.js': 'sha256-U5qQ2+DxrPb5Xesnt+SIVpAI1WMWC1Un+FggjU1yGZQ=',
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
