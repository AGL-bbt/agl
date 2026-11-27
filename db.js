/*
 * AGL Smart Finance — local storage (IndexedDB)
 * All data stays on this phone. Nothing is uploaded anywhere.
 * Schema changes must only ADD stores/indexes in onupgradeneeded so app updates never delete records.
 */
const DB_NAME = 'agl-finance';
const DB_VERSION = 2;
export const STORES = ['days', 'txns', 'allocations', 'stock', 'kv', 'orders'];
const KEYS = { days: 'date', txns: 'id', allocations: 'weekId', stock: 'month', kv: 'key', orders: 'id' };

let dbp = null;

export function openDB() {
  if (dbp) return dbp;
  dbp = new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = (e) => {
      const db = req.result;
      // Version 1 — initial schema. Future versions: add new `if (e.oldVersion < N)` blocks only.
      if (e.oldVersion < 1) {
        for (const s of ['days', 'txns', 'allocations', 'stock', 'kv']) if (!db.objectStoreNames.contains(s)) {
          const os = db.createObjectStore(s, { keyPath: KEYS[s] });
          if (s === 'txns') os.createIndex('date', 'date');
        }
      }
      // Version 2 (app v1.2) — adds Kaunter (POS) orders. Existing stores are left untouched.
      if (e.oldVersion < 2 && !db.objectStoreNames.contains('orders')) {
        db.createObjectStore('orders', { keyPath: 'id' }).createIndex('date', 'date');
      }
    };
    req.onsuccess = () => {
      const db = req.result;
      db.onversionchange = () => { db.close(); location.reload(); };
      resolve(db);
    };
    req.onerror = () => reject(req.error);
    req.onblocked = () => reject(new Error('Pangkalan data disekat. Tutup tab lain aplikasi ini.'));
  });
  return dbp;
}

function done(tx) {
  return new Promise((res, rej) => { tx.oncomplete = () => res(); tx.onerror = () => rej(tx.error); tx.onabort = () => rej(tx.error || new Error('Transaksi dibatalkan')); });
}

export async function getAll(store) {
  const db = await openDB();
  return new Promise((res, rej) => { const r = db.transaction(store).objectStore(store).getAll(); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
}

/** Apply several writes atomically: ops = [{store, put: obj} | {store, del: key}] */
export async function write(ops) {
  const db = await openDB();
  const stores = [...new Set(ops.map(o => o.store))];
  const tx = db.transaction(stores, 'readwrite');
  for (const o of ops) {
    const os = tx.objectStore(o.store);
    if (o.put !== undefined) os.put(o.put); else os.delete(o.del);
  }
  return done(tx);
}

export async function loadAll() {
  const out = {};
  for (const s of STORES) out[s] = await getAll(s);
  return out;
}

/** Replace the whole database in ONE transaction (restore / clear). If anything fails, nothing changes. */
export async function replaceAll(data) {
  const db = await openDB();
  const tx = db.transaction(STORES, 'readwrite');
  for (const s of STORES) {
    const os = tx.objectStore(s);
    os.clear();
    for (const row of (data[s] || [])) os.put(row);
  }
  return done(tx);
}

export async function requestPersistence() {
  try {
    if (navigator.storage && navigator.storage.persist) {
      if (await navigator.storage.persisted()) return true;
      return await navigator.storage.persist();
    }
  } catch (e) { /* ignore */ }
  return false;
}
