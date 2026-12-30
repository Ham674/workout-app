// All reading and writing of saved data lives in this file. The screens never
// touch IndexedDB directly, so this file can be replaced when the app is
// wrapped with Capacitor.
import { DATA_VERSION, STORES, upgradeData } from './model.js';

const DB_NAME = 'workout-app';
const KEYS = { meta: 'key' };
let db = null;
let opening = null;
let onProblem = () => {};

export function whenSavingFails(callback) {
  onProblem = callback;
}

function connect() {
  if (db) return Promise.resolve(db);
  if (opening) return opening;
  opening = new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DATA_VERSION);
    request.onupgradeneeded = (event) => {
      const database = request.result;
      const tx = request.transaction;
      for (const store of STORES) {
        if (!database.objectStoreNames.contains(store)) {
          database.createObjectStore(store, { keyPath: KEYS[store] || 'id' });
        }
      }
      // Older saved data is upgraded in place, never wiped.
      if (event.oldVersion > 0) {
        // If anything goes wrong the whole upgrade is undone and the old data stays.
        readAll(tx).then((old) => writeAll(tx, upgradeData(old, event.oldVersion))).catch(() => tx.abort());
      }
    };
    request.onsuccess = () => {
      db = request.result;
      db.onclose = () => { db = null; };
      db.onversionchange = () => { db.close(); db = null; };
      resolve(db);
    };
    request.onerror = () => reject(request.error);
  }).finally(() => { opening = null; });
  return opening;
}

function readAll(tx) {
  return Promise.all(STORES.map((store) => new Promise((resolve, reject) => {
    const request = tx.objectStore(store).getAll();
    request.onsuccess = () => resolve([store, request.result]);
    request.onerror = () => reject(request.error);
  }))).then(Object.fromEntries);
}

function writeAll(tx, data) {
  for (const store of STORES) {
    const target = tx.objectStore(store);
    target.clear();
    for (const record of data[store] || []) target.put(record);
  }
}

// Starts the write straight away, so it is under way before the app can close.
function write(stores, work) {
  const attempt = () => new Promise((resolve, reject) => {
    const tx = db.transaction(stores, 'readwrite', { durability: 'strict' });
    tx.oncomplete = () => resolve();
    tx.onabort = () => reject(tx.error || new Error('The save was stopped.'));
    work(tx);
    // Finished off here and now. Otherwise the last of several quick saves waits for the page, and is lost if the app closes just then.
    tx.commit?.();
  });
  const first = db ? attemptSafely(attempt) : connect().then(attempt);
  return first
    .catch(() => {
      // iOS sometimes drops the connection in the background. Reconnect once.
      try { if (db) db.close(); } catch { /* already closed */ }
      db = null;
      return connect().then(attempt);
    })
    .then(() => onProblem(null), (error) => { onProblem(error); throw error; });
}

function attemptSafely(attempt) {
  try { return attempt(); } catch (error) { return Promise.reject(error); }
}

export async function loadEverything() {
  await connect();
  return readAll(db.transaction(STORES, 'readonly'));
}

export function save(store, record) {
  return write([store], (tx) => tx.objectStore(store).put(record));
}

export function remove(store, id) {
  return write([store], (tx) => tx.objectStore(store).delete(id));
}

// One transaction: either everything is replaced or nothing changes.
export function replaceEverything(data) {
  return write(STORES, (tx) => writeAll(tx, data));
}

// Saves records to several stores together, or none of them.
export function saveTogether(data) {
  const stores = Object.keys(data);
  return write(stores, (tx) => {
    for (const store of stores) for (const record of data[store]) tx.objectStore(store).put(record);
  });
}

export function removeTogether(ids) {
  const stores = Object.keys(ids);
  return write(stores, (tx) => {
    for (const store of stores) for (const id of ids[store]) tx.objectStore(store).delete(id);
  });
}

export async function askToKeepData() {
  if (!navigator.storage?.persist) return false;
  try {
    return (await navigator.storage.persisted()) || (await navigator.storage.persist());
  } catch {
    return false;
  }
}
