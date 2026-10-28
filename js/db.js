const open = () => new Promise((res, rej) => {
  const r = indexedDB.open('cybershield', 1);
  r.onupgradeneeded = () => r.result.createObjectStore('scans', { keyPath: 'id', autoIncrement: true });
  r.onsuccess = () => res(r.result);
  r.onerror = () => rej(r.error);
});
const tx = async (mode, fn) => {
  const db = await open();
  return new Promise((res, rej) => {
    const t = db.transaction('scans', mode), rq = fn(t.objectStore('scans'));
    t.oncomplete = () => { db.close(); res(rq?.result); };
    t.onerror = () => rej(t.error);
  });
};
export const addScan = s => tx('readwrite', o => o.add(s));
export const allScans = () => tx('readonly', o => o.getAll());
export const delScan = id => tx('readwrite', o => o.delete(id));
export const clearScans = () => tx('readwrite', o => o.clear());
