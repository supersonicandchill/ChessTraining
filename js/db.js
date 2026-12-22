// Everything stays in this browser (IndexedDB). Nothing is sent anywhere.
const STORES = ['states', 'attempts', 'games', 'personal'];
let dbp;
function open() {
  return dbp ||= new Promise((res, rej) => {
    const r = indexedDB.open('chess-training', 1);
    r.onupgradeneeded = () => STORES.forEach(s => r.result.objectStoreNames.contains(s) || r.result.createObjectStore(s, { keyPath: 'id', autoIncrement: s === 'attempts' }));
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
  });
}
async function run(store, mode, fn) {
  const db = await open();
  return new Promise((res, rej) => {
    const tx = db.transaction(store, mode), req = fn(tx.objectStore(store));
    tx.oncomplete = () => res(req?.result);
    tx.onerror = tx.onabort = () => rej(tx.error);
  });
}
export const all = s => run(s, 'readonly', o => o.getAll());
export const put = (s, v) => run(s, 'readwrite', o => o.put(v));
export const del = (s, id) => run(s, 'readwrite', o => o.delete(id));
