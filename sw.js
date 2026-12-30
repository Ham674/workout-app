// Keeps a full copy of the app on the phone so it works in airplane mode.
// Run tests/stamp.js whenever any file changes: it sets the version everywhere.
const VERSION = '1.58.0';
const PREFIX = 'workout-app-';
const CACHE = PREFIX + VERSION;
// Every file with its fingerprint. tests/stamp.js fills this in. If GitHub hands out an older copy of any
// file just after publishing, the update is not installed, and the phone tries again the next time it opens.
const FILES = {
  './': 'sha256-dzauwTqadvEFdOY0pFfWiX3pJy1mUZCAAKTKbUFSeYA=',
  'app.js': 'sha256-xpF7s63w4WrdNmS7GE+vPdarKYdnIFhWVlAQBzKNohU=',
  'body-view.js': 'sha256-j7V6Kock8nt7HF5Aaa9dAzDLufIPh/8w4KIxXC1ndPQ=',
  'body3d.js': 'sha256-RWbcOuCyd14X3wJUztIM0NPPyV1ZTtoap1WWaY8giTE=',
  'device.js': 'sha256-Ol7xOUtNTz/Vy/sIOiAJ4p6U/CG78g833q6Zu1ToJlg=',
  'exercises.js': 'sha256-6rKKyeyjfIoV5WAZSJOL/R8DBwTGxQ08+1zEKx2mjy8=',
  'figure3d.js': 'sha256-WwGKXrltx0VSToBNtHJeLorlKTn43pLH0tFHYGFoiPo=',
  'icon-180.png': 'sha256-oH1VqOCkS57cljQOL63rYbKL1HMUDroYzZLIwsphsSg=',
  'icon-192.png': 'sha256-x3sENJwDavpTHfvX4UbGgqnreIbMfuxhHZqluUZXZe4=',
  'icon-512.png': 'sha256-zyHdoHj/fseEfeecVFcnC8849ifFix1LR9gmMXDdA/U=',
  'index.html': 'sha256-dzauwTqadvEFdOY0pFfWiX3pJy1mUZCAAKTKbUFSeYA=',
  'language.js': 'sha256-RA150AE/ruWpWciCNnX2l3w6V5sDIC0kb//dYn6knYU=',
  'library.js': 'sha256-eGwBX7ixcbtfbReMg3woZe8Xl99KFmKrYJTALOxA0cs=',
  'manifest.webmanifest': 'sha256-Od1f1iYNqsdWfKoVp7pFOqmeW3kaK5+3QtxOHHdyP70=',
  'model.js': 'sha256-VUrT1dp6auLbDDXRuZLKF7HhYuAJDEemWBeoyBQdwxQ=',
  'movements.js': 'sha256-xBAlEm5E7MuxsfqGEF8ydZLKGG9+mYQodSwH5zFfTYQ=',
  'muscle-map.js': 'sha256-cIZ8RtTw6cnBTLzWrx00wSeeK5A4jyxTDE7CFFNqfCE=',
  'pose.js': 'sha256-a0pdP02JKr8BrVwjGXCtf2PTidRSLuzsNAY2FLbGxWE=',
  'props.js': 'sha256-rnOMskHx59zu7ulb1WU79pX456ew6pL77bkG66kUl24=',
  'recovery.js': 'sha256-Q/5SyOCtGCsetakyV2Q/iXK5FMHAjTHzSCYY7L3aO9o=',
  'reorder.js': 'sha256-6huFEVKAXG9nXpNpa8aadpmgKX+7wvMEWaCL9mMz5HQ=',
  'storage.js': 'sha256-+MIIfBTcdhybz+BEpvp3y3f7iw4axooJegyIscXgLyM=',
  'strength.js': 'sha256-EGJy2xZuW7AAb+7JakRARAzV0IGiIU2n+ga8SZn3bBo=',
  'style.css': 'sha256-GBM5lWVjyT9Xe8qt5yi0eyPMC7ZPtElw2Sb5lnuKxyI=',
  'swipe.js': 'sha256-iwYU8sXlX+HkEOr3b7M/uKylsJQnq07bnTR+PdI+rbs=',
  'text.js': 'sha256-XU1i+cOuOhnT0fZ8y8uJX+DNYOQDIfWehji/qOMKmWw=',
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
