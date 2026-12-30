/* Schulplan Max – Ablage im Browser-Speicher (IndexedDB) für Dateien, Fotos und den Geräte-Abgleich.
   Liegt bei den gemeinsamen Dateien: Wird ein Kind gelöscht, verschwinden seine Fotos und Scans auch in der normalen Ansicht. */
'use strict';
const MxDB = {
  _p: null,
  open() {
    if (MxDB._p) return MxDB._p;
    MxDB._p = new Promise((res, rej) => {
      if (!window.indexedDB) { rej(new Error('Kein Speicher für Dateien')); return; }
      const r = indexedDB.open(mxOwn('schulplan-max'), 1);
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

// Inhalte (Dateien, Scans der Ankreuztests) passend zu den Einträgen halten
const MxKeep = {
  // Alles, wozu ein Inhalt nur auf diesem Gerät liegt
  refs() { const m = (S && S.max) || {}; return new Set([...((m.files || {}).list || []).map((f) => f.id), ...((m.tests || {}).list || []).flatMap((t) => [...Object.keys(t.res || {}), ...(t.loose || []).map((x) => x.id)].map((k) => `scan:${t.id}:${k}`))]); },
  onDel: null, // zusätzlicher Zwischenspeicher der Max-Ansicht
  del: (k) => { if (MxKeep.onDel) MxKeep.onDel(k); return MxDB.del(k.startsWith('scan:') ? 'kv' : 'files', k).catch(() => {}); },
  // Kind oder Klasse gelöscht: Inhalte gehen mit, sobald „Rückgängig“ nicht mehr geht. Wird die App vorher geschlossen, beim nächsten Start.
  wait: 20000,
  forget() {
    const was = MxKeep.refs(); if (!was.size) return;
    setTimeout(async () => {
      const is = MxKeep.refs(), l = [...was].filter((k) => !is.has(k)); if (!l.length) return;
      await MxDB.set('kv', 'del', [...((await MxDB.get('kv', 'del').catch(() => null)) || []), ...l]).catch(() => {}); setTimeout(() => MxKeep.purge(), MxKeep.wait);
    });
  },
  async purge() { const l = (await MxDB.get('kv', 'del').catch(() => null)) || [], is = MxKeep.refs(); for (const k of l) if (!is.has(k)) await MxKeep.del(k); if (l.length) await MxDB.del('kv', 'del').catch(() => {}); },
  // Inhalte ohne Eintrag nach zwei Wochen aufräumen
  async tidy() {
    await MxKeep.purge(); const have = MxKeep.refs(), keys = [...await MxDB.keys('files').catch(() => []), ...(await MxDB.keys('kv').catch(() => [])).filter((k) => String(k).startsWith('scan:'))], o = (await MxDB.get('kv', 'orph').catch(() => null)) || {}, n = {};
    for (const k of keys) { if (have.has(k)) continue; if (o[k] && daysBetween(o[k], today()) > 14) await MxKeep.del(k); else n[k] = o[k] || today(); }
    await MxDB.set('kv', 'orph', n).catch(() => {});
  },
};
