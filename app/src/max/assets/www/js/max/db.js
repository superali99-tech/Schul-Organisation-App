/* Schulplan Max – Ablage im Browser-Speicher (IndexedDB) für Dateien, Fotos und den Geräte-Abgleich */
'use strict';
const MxDB = {
  _p: null,
  open() {
    if (MxDB._p) return MxDB._p;
    MxDB._p = new Promise((res, rej) => {
      if (!window.indexedDB) { rej(new Error('Kein Speicher für Dateien')); return; }
      const r = indexedDB.open('schulplan-max', 1);
      r.onupgradeneeded = () => { ['kv', 'files'].forEach((n) => { if (!r.result.objectStoreNames.contains(n)) r.result.createObjectStore(n); }); };
      r.onsuccess = () => { r.result.onversionchange = () => { r.result.close(); MxDB._p = null; }; res(r.result); };
      r.onerror = () => { MxDB._p = null; rej(r.error || new Error('Speicher nicht verfügbar')); };
    });
    return MxDB._p;
  },
  async _do(store, mode, fn) {
    const db = await MxDB.open();
    return new Promise((res, rej) => { const t = db.transaction(store, mode), q = fn(t.objectStore(store)); t.oncomplete = () => res(q && q.result); t.onabort = t.onerror = () => rej(t.error || new Error('Speichern fehlgeschlagen')); });
  },
  get: (store, key) => MxDB._do(store, 'readonly', (s) => s.get(key)),
  set: (store, key, val) => MxDB._do(store, 'readwrite', (s) => s.put(val, key)),
  del: (store, key) => MxDB._do(store, 'readwrite', (s) => s.delete(key)),
  keys: (store) => MxDB._do(store, 'readonly', (s) => s.getAllKeys()),
  clear: (store) => MxDB._do(store, 'readwrite', (s) => s.clear()),
  // Browser bitten, die Dateien nicht bei Platzmangel zu löschen
  async keep() { try { if (navigator.storage && navigator.storage.persist) return await navigator.storage.persist(); } catch (e) { /* egal */ } return false; },
};
