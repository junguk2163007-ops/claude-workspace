// 기기 저장소(IndexedDB). 같은 GitHub 주소를 쓰는 다른 앱과 겹치지 않게 이름은 kura.
const Store = (() => {
  let db;
  const open = () => db || (db = new Promise((res, rej) => {
    const r = indexedDB.open('kura', 1);
    r.onupgradeneeded = () => {
      r.result.createObjectStore('items', { keyPath: 'id' });
      r.result.createObjectStore('blobs');
      r.result.createObjectStore('kv');
    };
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
  }));
  async function run(store, mode, fn) {
    const d = await open();
    return new Promise((res, rej) => {
      const t = d.transaction(store, mode);
      const req = fn(t.objectStore(store));
      t.oncomplete = () => res(req && req.result);
      t.onerror = t.onabort = () => {
        const e = t.error;
        rej(e && e.name === 'QuotaExceededError' ? new Error('기기 저장 공간이 부족해요') : e || new Error('저장하지 못했어요'));
      };
    });
  }
  const range = id => IDBKeyRange.bound(id + '/', id + '/\uffff');
  return {
    items: () => run('items', 'readonly', s => s.getAll()),
    item: id => run('items', 'readonly', s => s.get(id)),
    putItem: it => run('items', 'readwrite', s => s.put(it)),
    putBlob: (id, n, blob) => run('blobs', 'readwrite', s => s.put(blob, id + '/' + n)),
    blob: (id, n) => run('blobs', 'readonly', s => s.get(id + '/' + n)),
    async remove(id) {
      await run('blobs', 'readwrite', s => s.delete(range(id)));
      await run('items', 'readwrite', s => s.delete(id));
    },
    removeBlobs: id => run('blobs', 'readwrite', s => s.delete(range(id))),
    get: k => run('kv', 'readonly', s => s.get(k)),
    set: (k, v) => run('kv', 'readwrite', s => s.put(v, k))
  };
})();
