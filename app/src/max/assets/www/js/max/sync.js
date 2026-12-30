/* Schulplan Max – Handy und PC auf gleichem Stand (Nr. 6)
   Eine Ende-zu-Ende verschlüsselte Datei in der eigenen Cloud. Es gibt keinen Server von Schulplan. */
'use strict';

// Bleibt auf jedem Gerät eigen: Konto, Lizenzen, Sperre, Aussehen, Kacheln
const SY_OWN = ['account', 'proApp', 'maxApp', 'maxAbo', 'baseColor', 'maxColor', 'proInit', 'consent', 'license', 'planKey', 'pro', 'onboarded', 'pin', 'secure', 'lockDelay', 'theme', 'fontScale', 'lastBackup', 'updateUrl', 'updAuto', 'updNews', 'seenVersion', 'appBadge', 'startTab', 'ai', 'teamPromoHidden', 'kidsInit'];
const SY_OWN_MAX = ['home', 'cmd', 'beamer'];
const SY_NAMES = { classes: ['Klasse', 'Klassen'], students: ['Kind', 'Kinder'], assessments: ['Arbeit mit Noten', 'Arbeiten mit Noten'], attendance: ['Anwesenheitsliste', 'Anwesenheitslisten'], lessons: ['Klassenbuch-Eintrag', 'Klassenbuch-Einträge'], homework: ['Hausaufgabe', 'Hausaufgaben'], tasks: ['Aufgabe', 'Aufgaben'], events: ['Termin', 'Termine'], notes: ['Notiz', 'Notizen'], observations: ['Beobachtung', 'Beobachtungen'], timetable: ['Stunde im Stundenplan', 'Stunden im Stundenplan'], talks: ['Gespräch', 'Gespräche'], units: ['Unterrichtsreihe', 'Unterrichtsreihen'], subjects: ['Fach', 'Fächer'], changes: ['Planänderung', 'Planänderungen'] };
const syHash = (s) => { let a = 0xdeadbeef, b = 0x41c6ce57; for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); } a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909); b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909); return (4294967296 * (2097151 & b) + (a >>> 0)).toString(36); };

const MxSync = {
  KEY: Max.own('sp-max-sync'), FILE: 'Schulplan-Max-Abgleich.json', _c: undefined, busy: false, again: false, waits: {}, pend: null, applying: false,
  cfg() { if (MxSync._c === undefined) { try { MxSync._c = JSON.parse(localStorage.getItem(MxSync.KEY)) || null; } catch (e) { MxSync._c = null; } } return MxSync._c; },
  put(c) { MxSync._c = c; try { if (c) localStorage.setItem(MxSync.KEY, JSON.stringify(c)); else localStorage.removeItem(MxSync.KEY); } catch (e) { /* voll */ } },
  on() { return !!MxSync.cfg(); },
  devName() { const u = navigator.userAgent; return window.SCHULPLAN_DESKTOP || !/Android|iPhone|iPad/.test(u) ? (/Mac/.test(u) ? 'Mac' : /Linux/.test(u) && !/Android/.test(u) ? 'Linux-PC' : 'PC') : /iPad|Tablet/.test(u) || (/Android/.test(u) && !/Mobile/.test(u)) ? 'Tablet' : /iPhone/.test(u) ? 'iPhone' : 'Handy'; },
  // --------------------------------------------------------------- Zugriff auf die Datei
  kind() { return Native.has && typeof window.Android.mxRead === 'function' ? 'native' : window.showSaveFilePicker && window.isSecureContext ? 'fs' : 'hand'; },
  req(fn, ...a) { return new Promise((res) => { const id = uid(); MxSync.waits[id] = res; Native.call(fn, id, ...a); setTimeout(() => { if (MxSync.waits[id]) { delete MxSync.waits[id]; res({ ok: false, t: 'Zeitüberschreitung' }); } }, 45000); }); },
  async pick(create) {
    const k = MxSync.kind();
    if (k === 'native') return new Promise((res) => { App.onMxPicked = (ok, name) => res(ok ? name || MxSync.FILE : null); Native.call('mxPick', !!create, MxSync.FILE); });
    const types = [{ description: 'Schulplan Max', accept: { 'application/json': ['.json'] } }];
    try { const h = create ? await window.showSaveFilePicker({ suggestedName: MxSync.FILE, types }) : (await window.showOpenFilePicker({ types }))[0]; if (h.requestPermission && (await h.requestPermission({ mode: 'readwrite' })) !== 'granted') return null; await MxDB.set('kv', 'sync-handle', h); MxSync.h = h; return h.name; } catch (e) { if (e.name !== 'AbortError') console.warn(e); return null; }
  },
  async handle(ask) {
    if (!MxSync.h) MxSync.h = await MxDB.get('kv', 'sync-handle');
    const h = MxSync.h; if (!h) throw new Error('Die Datei ist nicht mehr verbunden');
    let p = h.queryPermission ? await h.queryPermission({ mode: 'readwrite' }) : 'granted';
    if (p !== 'granted' && ask) p = await h.requestPermission({ mode: 'readwrite' });
    if (p !== 'granted') { const e = new Error('warten'); e.wait = true; throw e; }
    return h;
  },
  async read(ask) {
    if (MxSync.cfg().mode === 'native') { const r = await MxSync.req('mxRead'); if (!r.ok) throw new Error('Die Datei ist gerade nicht erreichbar'); return r.t || ''; }
    const h = await MxSync.handle(ask); return (await h.getFile()).text();
  },
  async write(t) {
    if (MxSync.cfg().mode === 'native') { const r = await MxSync.req('mxWrite', t); if (!r.ok) throw new Error('Die Datei konnte nicht gespeichert werden'); return; }
    const w = await (await MxSync.handle()).createWritable(); await w.write(t); await w.close();
  },
  // --------------------------------------------------------------- Verpacken
  strip() { const d = JSON.parse(JSON.stringify(S)); SY_OWN.forEach((k) => delete d.settings[k]); if (d.max) SY_OWN_MAX.forEach((k) => delete d.max[k]); delete d.created; return d; },
  async seal(data, vv) {
    const c = MxSync.cfg(), at = new Date().toISOString(), rev = uid(), devs = { ...(c.devs || {}), [c.dev]: { n: c.name, at } };
    const ct = await Codec.encrypt(await Codec.aesKey(c.k), await Codec.pack({ v: 1, dv: DATA_VERSION, vv, at, chg: c.chg, by: c.dev, devs, data }));
    return { rev, at, devs, text: JSON.stringify({ schulplan: 'max-sync', v: 1, id: c.id, rev, at, data: Codec.b64u(ct) }) };
  },
  async unseal(text, k, id) {
    let o; try { o = typeof text === 'string' ? JSON.parse(text) : text; } catch (e) { throw new Error('Das ist keine Abgleich-Datei'); }
    if (!o || o.schulplan !== 'max-sync') throw new Error('Das ist keine Abgleich-Datei');
    if (o.id !== id) throw new Error('Diese Datei gehört zu einem anderen Abgleich');
    let p; try { p = await Codec.unpack(await Codec.decrypt(await Codec.aesKey(k), Codec.unb64u(o.data))); } catch (e) { throw new Error('Die Datei passt nicht zum Schlüssel oder ist beschädigt'); }
    if ((p.dv || 0) > DATA_VERSION) throw new Error('Das andere Gerät hat eine neuere Version. Bitte Schulplan Max hier aktualisieren.');
    p.rev = o.rev; return p;
  },
  // Gemerkte gemeinsame Stände: Damit wird auch gleichzeitiges Schreiben richtig zusammengeführt
  async snaps() { return (await MxDB.get('kv', 'sync-snaps')) || []; },
  async remember(vv, data) { const l = await MxSync.snaps(); l.push({ vv, z: await Codec.pack(data) }); await MxDB.set('kv', 'sync-snaps', l.slice(-8)); },
  async base(vv) { const l = await MxSync.snaps(); for (let i = l.length - 1; i >= 0; i--) if (MxMerge.covers(vv, l[i].vv)) { try { return await Codec.unpack(l[i].z); } catch (e) { /* nächster */ } } return null; },
  // Was hat sich geändert? (für Hinweise und Verlauf)
  diff(a, b) {
    const out = []; let gone = 0, had = 0;
    Object.keys(SY_NAMES).forEach((k) => { const x = new Map((a[k] || []).map((o) => [o.id, o])), y = b[k] || []; let n = 0; const ids = new Set(); y.forEach((o) => { ids.add(o.id); if (!x.has(o.id) || !MxMerge.same(x.get(o.id), o)) n++; }); let g = 0; x.forEach((o, id) => { if (!ids.has(id)) g++; }); if (['students', 'classes', 'assessments'].includes(k)) { gone += g; had += x.size; } if (n + g) out.push(plural(n + g, ...SY_NAMES[k])); });
    return { text: out.slice(0, 4).join(', ') + (out.length > 4 ? ' und mehr' : ''), gone, had };
  },
  say(l) { const [k, id] = l.path, nm = SY_NAMES[k] ? SY_NAMES[k][0] : 'Einstellung', o = id && SY_NAMES[k] ? byId(k, id) : null; return `${nm}${o ? ` „${o.title || o.name || (o.firstName ? sName(o) : '') || (o.date ? fmtD(o.date) : '')}“` : ''}`.replace(' „“', ''); },
  note(t, i = 'refresh-cw') { const c = MxSync.cfg(); if (!c) return; c.log = [{ at: new Date().toISOString(), t, i }, ...(c.log || [])].slice(0, 30); },
  // --------------------------------------------------------------- Abgleichen
  async run(o = {}) {
    const c = MxSync.cfg(); if (!c || c.mode === 'hand') return;
    if (MxSync.busy) { MxSync.again = true; return; }
    MxSync.busy = true; MxSync.show();
    try {
      const raw = await MxSync.read(o.ask), local = MxSync.strip(), str = JSON.stringify(local), hash = syHash(str), dirty = hash !== c.hash;
      const head = raw && raw.trim() ? JSON.parse(raw) : null;
      if (head && head.rev === c.rev && !dirty) { c.err = ''; c.wait = false; c.at = new Date().toISOString(); MxSync.put(c); }
      else await MxSync.step(head, local, dirty, o, (t) => MxSync.write(t));
      c.err = ''; c.wait = false;
    } catch (e) {
      if (e.wait) { c.wait = true; c.err = ''; } else if (e.hold) c.err = ''; else { c.err = e instanceof SyntaxError ? 'Die Datei ist unvollständig. Vielleicht lädt deine Cloud noch.' : e.message; if (o.loud) UI.toast(c.err, { type: 'err', ms: 5000 }); }
      MxSync.put(c);
    } finally { MxSync.busy = false; MxSync.show(); if (MxSync.again) { MxSync.again = false; MxSync.soon(1500); } }
  },
  async step(head, local, dirty, o, write) {
    const c = MxSync.cfg(); let vv = { ...(c.vv || {}) }, data = local;
    if (head) {
      const R = await MxSync.unseal(head, c.k, c.id), base = o.replace ? null : await MxSync.base(R.vv);
      const newer = (c.chg || '') > (R.chg || R.at || '') ? 'mine' : 'theirs'; // wer zuletzt etwas geändert hat, nicht wer zuletzt gespeichert hat
      const res = o.replace ? { data: R.data, log: [] } : MxMerge.run(base, local, R.data, newer); data = MxMerge.tidy(res.data);
      const d = MxSync.diff(local, data);
      if (!o.force && !o.replace && d.gone >= 8 && d.gone / Math.max(1, d.had) >= 0.25) { c.ask = { at: R.at, t: d.gone }; const e = new Error('Rückfrage'); e.hold = true; throw e; }
      c.ask = null; Object.keys(R.vv).forEach((k) => { vv[k] = Math.max(vv[k] || 0, R.vv[k]); }); c.devs = { ...(c.devs || {}), ...R.devs };
      if (!MxMerge.same(data, local)) { if (o.replace) await MxDB.set('kv', 'sync-before', await Codec.pack(local)); MxSync.apply(data); if (d.text) { const from = (R.devs[R.by] || {}).n || 'anderes Gerät'; MxSync.note(`Von ${from}: ${d.text}`, 'cloud-download'); if (!o.quiet) MxSync.hint = `Von ${from}: ${d.text}`; } }
      res.log.slice(0, 5).forEach((l) => MxSync.note(`${MxSync.say(l)} wurde auf beiden Geräten geändert. Die neuere Fassung gilt.`, 'git-merge'));
      await MxSync.remember(R.vv, R.data); c.rev = R.rev;
      if (MxMerge.same(data, R.data) && MxMerge.covers(R.vv, c.vv || {})) { c.vv = R.vv; c.hash = syHash(JSON.stringify(MxSync.strip())); c.at = new Date().toISOString(); MxSync.put(c); return false; }
    }
    vv[c.dev] = (vv[c.dev] || 0) + 1; const z = await MxSync.seal(data, vv); await write(z.text);
    await MxSync.remember(vv, data); Object.assign(c, { vv, rev: z.rev, devs: z.devs, at: z.at, hash: syHash(JSON.stringify(MxSync.strip())) }); MxSync.put(c); return true;
  },
  apply(data) {
    const own = {}, ownM = {}; SY_OWN.forEach((k) => { if (S.settings[k] !== undefined) own[k] = S.settings[k]; }); SY_OWN_MAX.forEach((k) => { if (S.max && S.max[k] !== undefined) ownM[k] = S.max[k]; });
    const d = JSON.parse(JSON.stringify(data)); d.settings = { ...d.settings, ...own }; d.max = { ...(d.max || {}), ...ownM }; d.created = S.created;
    MxMerge.apply(S, Store.migrate(d)); MxSync.applying = true; Store.save.flush(); MxSync.applying = false; applyTheme();
    const f = document.activeElement, typing = f && /^(INPUT|TEXTAREA|SELECT)$/.test(f.tagName) || (f && f.isContentEditable);
    if (!UI.stack.length && !typing && !MxCmd.el && !/^\/(studio|mx\/(cockpit|tafel))/.test(App.path)) App.refresh(); else MxShell.drawSide(App.path, App._main || {});
  },
  soon: (() => { let t = 0; return (ms = 5000) => { clearTimeout(t); t = setTimeout(() => MxSync.run(), ms); }; })(),
  boot() {
    if (MxSync._b) return; MxSync._b = true;
    Store.onSave(() => { if (MxSync.applying || !MxSync.on()) return; const c = MxSync.cfg(); c.chg = new Date().toISOString(); MxSync.soon(5000); });
    const wake = () => { if (document.visibilityState === 'visible') { if (MxSync.on() && Date.now() - (MxSync.lastRun || 0) > 15000) { MxSync.lastRun = Date.now(); MxSync.run(); } } else if (MxSync.on()) MxSync.run(); };
    document.addEventListener('visibilitychange', wake); window.addEventListener('focus', wake); setInterval(() => { if (MxSync.on() && document.visibilityState === 'visible') MxSync.run(); }, 120000);
    if (MxSync.on()) MxSync.soon(1200);
  },
  // --------------------------------------------------------------- Oberfläche
  ago(at) { if (!at) return 'noch nie'; const m = Math.floor((Date.now() - new Date(at)) / 60000); return m < 1 ? 'gerade eben' : m < 60 ? `vor ${m} Min.` : m < 1440 ? `vor ${Math.floor(m / 60)} Std.` : `am ${fmtD(at.slice(0, 10))}`; },
  status() { const c = MxSync.cfg(); if (!c) return ['cloud-off', 'Abgleich ist aus', '']; if (c.ask) return ['triangle-alert', 'Rückfrage zum Abgleich', 'warn']; if (c.wait) return ['cloud-off', 'Abgleich fortsetzen', 'warn']; if (c.err) return ['cloud-off', 'Abgleich gestört', 'warn']; if (MxSync.busy) return ['refresh-cw', 'Gleicht ab …', '']; return ['cloud', c.mode === 'hand' ? `Stand ${MxSync.ago(c.at)}` : `Abgeglichen ${MxSync.ago(c.at)}`, '']; },
  sideItem() { if (!MxSync.on()) return ''; const [i, t, k] = MxSync.status(); return `<button class="sd-i sd-sync ${k}" ${MxSync.cfg().wait ? 'data-act="sy-go"' : 'data-nav="/mx/sync" data-root'}>${icon(i)}<span>${t}</span></button>`; },
  short() { return MxSync.on() ? (MxSync.cfg().err || MxSync.cfg().ask || MxSync.cfg().wait ? '!' : '') : ''; },
  show() { if (App.path === '/mx/sync' && !UI.stack.length) App.refresh(); else if (App._main) MxShell.drawSide(App.path, App._main); if (MxSync.hint && !MxSync.busy) { UI.toast(MxSync.hint, { ms: 4500 }); MxSync.hint = ''; } },
  code() { const c = MxSync.cfg(); return 'SPX1.' + Codec.b64u(Codec.enc.encode(JSON.stringify({ k: c.k, id: c.id, n: c.name }))); },
  parse(t) { const m = /SPX1\.([\w-]+)/.exec(t || ''); if (!m) return null; try { const o = JSON.parse(Codec.dec.decode(Codec.unb64u(m[1]))); return o.k && o.id ? o : null; } catch (e) { return null; } },
  fresh(x) { return { id: x.id, k: x.k, dev: uid(), name: MxSync.devName(), mode: MxSync.kind(), vv: {}, devs: {}, log: [], chg: new Date().toISOString() }; },
  async create() {
    const mode = MxSync.kind(), c = MxSync.fresh({ id: uid(), k: Codec.b64u(Codec.random(32)) });
    if (mode !== 'hand') { const name = await MxSync.pick(true); if (!name) return; c.file = name; MxSync.put(c); let t = ''; try { t = await MxSync.read(true); } catch (e) { /* neu */ } if (t && /"max-sync"/.test(t)) { MxSync.put(null); UI.toast('In dieser Datei liegt schon ein Abgleich. Verbinde dieses Gerät mit dem Code vom anderen Gerät.', { type: 'err', ms: 7000 }); return; } }
    MxSync.put(c); await MxDB.set('kv', 'sync-snaps', []); MxDB.keep();
    if (mode !== 'hand') { MxSync.busy = true; try { await MxSync.step(null, MxSync.strip(), true, {}, (t) => MxSync.write(t)); } catch (e) { c.err = e.message; MxSync.put(c); } MxSync.busy = false; } App.refresh(); if (!c.err) MxSync.invite();
  },
  empty: () => !S.classes.length && !S.students.length,
  async join() {
    const p = MxSync.pend; if (!p) return; const mode = MxSync.kind(), old = MxSync.cfg(); let name = '';
    if (mode !== 'hand') { name = await MxSync.pick(false); if (!name) return; }
    const c = MxSync.fresh(p); c.file = name; MxSync.put(c); let head;
    try { const raw = mode === 'hand' ? p.file : await MxSync.read(true); if (!raw) throw new Error('Die Datei ist noch leer. Warte kurz, bis deine Cloud sie geladen hat.'); head = JSON.parse(raw); await MxSync.unseal(head, c.k, c.id); } catch (e) { MxSync.put(old || null); UI.toast(e instanceof SyntaxError ? 'Das ist keine Abgleich-Datei' : e.message, { type: 'err', ms: 6000 }); return; }
    let how = 'neu';
    if (!MxSync.empty()) { how = await UI.menu('Auf diesem Gerät sind schon Daten', [{ v: 'neu', l: 'Daten vom anderen Gerät übernehmen', s: 'Die Daten hier werden ersetzt', i: 'cloud-download' }, { v: 'both', l: 'Beides zusammenführen', s: 'Für verschiedene Klassen auf beiden Geräten', i: 'merge' }]); if (!how) { MxSync.put(old || null); return; } }
    await MxDB.set('kv', 'sync-snaps', []); MxDB.keep(); MxSync.pend = null; MxSync.busy = true;
    try { await MxSync.step(head, MxSync.strip(), true, { replace: how === 'neu', force: true, quiet: true }, async (t) => { if (mode === 'hand') MxSync.out = t; else await MxSync.write(t); }); UI.toast('Verbunden. Beide Geräte haben jetzt denselben Stand.', { ms: 5000 }); } catch (e) { c.err = e.message; MxSync.put(c); }
    MxSync.busy = false; App.navigate('/mx/sync', { root: true });
  },
  // Ohne automatischen Zugriff (iPhone, Firefox, Safari): Datei von Hand schicken und öffnen
  async give() { const c = MxSync.cfg(), l = MxSync.strip(); let text = ''; await MxSync.step(null, l, true, {}, async (t) => { text = t; }); Files.shareFile(MxSync.FILE, 'application/json', text, `Stand von ${c.name}, in Schulplan Max öffnen`); App.refresh(); },
  async take(obj) {
    const c = MxSync.cfg(); if (!c) { if (MxSync.pend) { MxSync.pend.file = JSON.stringify(obj); MxSync.join(); } else UI.toast('Verbinde dieses Gerät zuerst mit dem Code vom anderen Gerät', { type: 'err', ms: 5000 }); return; }
    try { const back = await MxSync.step(obj, MxSync.strip(), true, {}, async () => {}); UI.toast(back ? 'Übernommen. Schick deinen Stand zurück, damit beide gleich sind.' : 'Übernommen. Beide Geräte sind gleich.', { ms: 5500 }); } catch (e) { if (e.hold) MxSync.take2 = obj; else UI.toast(e.message, { type: 'err', ms: 5000 }); } App.refresh();
  },
  invite() {
    const code = MxSync.code(), c = MxSync.cfg();
    UI.open({ title: 'Zweites Gerät verbinden', body: `<ol class="sy-ol"><li>Öffne Schulplan Max auf dem anderen Gerät und dort „Handy und PC abgleichen“.</li><li>Tippe auf „Mit Code verbinden“ und scanne diesen Code.</li>${c.mode === 'hand' ? '' : `<li>Wähle dann dieselbe Datei <b>${esc(c.file || MxSync.FILE)}</b> in deiner Cloud.</li>`}</ol><div class="qr-box">${qrSVG(code)}</div><p class="sy-hint">${icon('shield-check')}Der Code ist der Schlüssel zu deinen Daten. Zeig ihn nur deinen eigenen Geräten.</p>`, foot: `<button class="btn btn-ghost" data-close>Fertig</button><button class="btn" data-act="sy-copy">${icon('copy')}Code kopieren</button>` });
  },
  page() {
    const c = MxSync.cfg(), k = MxSync.kind();
    if (!c) return { title: 'Handy und PC', tab: 'more', cls: 'syp', html: `
      <div class="sy-hero"><div class="sy-pic">${icon('laptop')}<i></i><i></i><i></i>${icon('smartphone')}</div><h2>Überall derselbe Stand</h2><p>Was du am PC einträgst, ist auch auf dem Handy da. Deine Daten liegen verschlüsselt in deiner eigenen Cloud, zum Beispiel OneDrive, Google Drive oder Nextcloud. Nur deine Geräte haben den Schlüssel.</p></div>
      ${MxSync.pend ? `<div class="card sy-step"><h3>Code erkannt</h3><p>${k === 'hand' ? 'Öffne jetzt die Datei, die dir das andere Gerät geschickt hat.' : `Wähle jetzt in deiner Cloud dieselbe Datei, die ${esc(MxSync.pend.n || 'das andere Gerät')} benutzt.`}</p><div class="row"><button class="btn" data-act="sy-cancel">Abbrechen</button><button class="btn btn-primary sp" data-act="${k === 'hand' ? 'sy-take' : 'sy-join'}">${icon('folder-open')}Datei auswählen</button></div></div>`
      : `<button class="sy-opt" data-act="sy-new">${icon('cloud-upload')}<span><b>Hier anfangen</b>${k === 'hand' ? 'Auf diesem Gerät sind die richtigen Daten' : 'Hier sind die richtigen Daten. Ich lege die Datei in deiner Cloud an.'}</span>${icon('chevron-right')}</button>
      <button class="sy-opt" data-act="sy-code">${icon('qr-code')}<span><b>Mit Code verbinden</b>Das andere Gerät gleicht schon ab</span>${icon('chevron-right')}</button>`}
      ${k === 'hand' ? `<p class="sy-hint">${icon('info')}Auf diesem Gerät geht es halb automatisch: Du schickst den Stand als Datei, zum Beispiel mit AirDrop. In der Android-App, der Windows-App und in Chrome oder Edge am PC läuft es von selbst.</p>` : ''}` };
    const [i, t, w] = MxSync.status(), devs = Object.entries(c.devs || {}).sort((a, b) => (a[0] === c.dev ? -1 : b[0] === c.dev ? 1 : a[1].at < b[1].at ? 1 : -1));
    return { title: 'Handy und PC', tab: 'more', cls: 'syp', html: `
      <div class="card sy-now ${w}">${icon(i, MxSync.busy ? 'spin' : '')}<div><b>${t}</b><span>${c.mode === 'hand' ? 'Von Hand abgleichen' : esc(c.file || '')}</span></div>${c.mode === 'hand' ? '' : `<button class="btn btn-sm" data-act="sy-go">${c.wait ? 'Fortsetzen' : 'Jetzt abgleichen'}</button>`}</div>
      ${c.wait ? `<p class="sy-hint">${icon('info')}Der Browser fragt nach jedem Neustart einmal, ob Schulplan Max die Datei benutzen darf.</p>` : ''}
      ${c.err ? `<div class="banner warn">${icon('triangle-alert')}<div>${esc(c.err)}</div></div>` : ''}
      ${c.ask ? `<div class="card sy-step"><h3>Wirklich so viel gelöscht?</h3><p>Auf dem anderen Gerät fehlen ${c.ask.t} Klassen, Kinder oder Arbeiten, die hier noch da sind. Soll das hier auch gelöscht werden?</p><div class="row"><button class="btn sp" data-act="sy-keep">Nein, behalten</button><button class="btn btn-danger" data-act="sy-force">Ja, löschen</button></div></div>` : ''}
      ${c.mode === 'hand' ? `<div class="row sy-two"><button class="btn btn-primary" data-act="sy-give">${icon('share-2')}Stand senden</button><button class="btn" data-act="sy-take">${icon('folder-open')}Stand öffnen</button></div>` : ''}
      <div class="section-title">Geräte</div><div class="card pad0"><div class="list">${devs.map(([id, d]) => `<div class="li${id === c.dev ? ' tap" data-act="sy-name' : ''}"><div class="li-ic">${icon(/Handy|iPhone/.test(d.n) ? 'smartphone' : /Tablet|iPad/.test(d.n) ? 'tablet-smartphone' : 'laptop')}</div><div class="li-main"><div class="li-t">${esc(d.n)}</div><div class="li-s">${id === c.dev ? 'Dieses Gerät, zum Umbenennen tippen' : `Zuletzt geändert ${MxSync.ago(d.at)}`}</div></div></div>`).join('')}<div class="li tap" data-act="sy-invite"><div class="li-ic">${icon('plus')}</div><div class="li-main"><div class="li-t">Weiteres Gerät verbinden</div></div></div></div></div>
      ${(c.log || []).length ? `<div class="section-title">Zuletzt abgeglichen</div><div class="card pad0"><div class="list">${c.log.slice(0, 12).map((l) => `<div class="li"><div class="li-ic">${icon(l.i || 'refresh-cw')}</div><div class="li-main"><div class="li-t wrap">${esc(l.t)}</div><div class="li-s">${MxSync.ago(l.at)}</div></div></div>`).join('')}</div></div>` : ''}
      <p class="sy-hint">${icon('shield-check')}Die Datei ist mit AES-256 verschlüsselt. Fotos und Dateien aus der Ablage bleiben auf dem Gerät, auf dem du sie gespeichert hast.</p>
      <button class="btn btn-ghost btn-danger-t" data-act="sy-off">${icon('unplug')}Abgleich auf diesem Gerät beenden</button>` };
  },
};
App.onMxData = (id, ok, t) => { const f = MxSync.waits[id]; if (f) { delete MxSync.waits[id]; f({ ok, t }); } };
App.onMxWritten = (id, ok) => { const f = MxSync.waits[id]; if (f) { delete MxSync.waits[id]; f({ ok }); } };

if (Max.on()) {
  Max.onBoot.push(() => MxSync.boot());
  App.def('/mx/sync', () => MxSync.page());
  const inc = App.onIncoming;
  App.onIncoming = async (text) => {
    const t = String(text || ''), p = MxSync.parse(t);
    if (p) { UI.closeAll(); if (MxSync.on() && MxSync.cfg().id === p.id) { UI.toast('Dieses Gerät ist schon verbunden'); return; } MxSync.pend = p; App.navigate('/mx/sync', { root: true }); return; }
    if (/"schulplan"\s*:\s*"max-sync"/.test(t.slice(0, 200))) { UI.closeAll(); try { await MxSync.take(JSON.parse(t)); } catch (e) { UI.toast('Die Datei ist beschädigt', { type: 'err' }); } return; }
    return inc(text);
  };
  A['sy-new'] = () => MxSync.create(); A['sy-join'] = () => MxSync.join(); A['sy-cancel'] = () => { MxSync.pend = null; App.refresh(); }; A['sy-go'] = () => MxSync.run({ ask: true, loud: true });
  A['sy-invite'] = () => MxSync.invite(); A['sy-copy'] = () => { Files.copy(MxSync.code()); UI.toast('Code kopiert'); }; A['sy-give'] = () => MxSync.give();
  A['sy-take'] = async () => { const f = await Files.pick('.json,application/json'); if (!f) return; const t = await Files.readText(f); try { await MxSync.take(JSON.parse(t)); } catch (e) { UI.toast('Das ist keine Abgleich-Datei', { type: 'err' }); } };
  A['sy-code'] = async () => { const v = await UI.menu('Mit Code verbinden', [{ v: 'scan', l: 'Code mit der Kamera scannen', i: 'scan-line' }, { v: 'type', l: 'Code einfügen', i: 'clipboard-paste' }]); if (v === 'scan') Team.scan('Halte die Kamera auf den Code auf dem anderen Gerät.'); else if (v === 'type') { const t = await UI.prompt('Code einfügen', { ph: 'SPX1.…', multiline: true, ok: 'Verbinden' }); if (t) { if (MxSync.parse(t)) App.onIncoming(t); else UI.toast('Der Code ist unvollständig', { type: 'err' }); } } };
  A['sy-name'] = async () => { const c = MxSync.cfg(), n = await UI.prompt('Name dieses Geräts', { value: c.name }); if (n && n.trim()) { c.name = n.trim().slice(0, 30); c.devs = { ...(c.devs || {}), [c.dev]: { n: c.name, at: new Date().toISOString() } }; c.hash = ''; MxSync.put(c); App.refresh(); MxSync.soon(500); } };
  A['sy-force'] = async () => { if (MxSync.take2) { const o = MxSync.take2; MxSync.take2 = null; await MxSync.step(o, MxSync.strip(), true, { force: true }, async () => {}); App.refresh(); } else MxSync.run({ force: true, loud: true }); };
  // Behalten: Der eigene Stand gilt, die Datei bekommt alles zurück
  A['sy-keep'] = async () => { const c = MxSync.cfg(); c.ask = null; MxSync.put(c); await MxDB.set('kv', 'sync-snaps', []); MxSync.run({ loud: true, force: true }); };
  A['sy-off'] = async () => { if (!(await UI.confirm('Den Abgleich auf diesem Gerät beenden? Deine Daten bleiben hier, werden aber nicht mehr abgeglichen.', { ok: 'Beenden', danger: true }))) return; Native.call('mxClear'); MxSync.h = null; try { await MxDB.del('kv', 'sync-handle'); await MxDB.del('kv', 'sync-snaps'); } catch (e) { /* egal */ } MxSync.put(null); App.refresh(); UI.toast('Abgleich beendet'); };
  // „Alle Daten löschen“ und „Konto löschen“: erst den Abgleich trennen (das andere Gerät behält seine Daten), dann Dateien, Tafeln und Scans leeren
  App.onWipe = () => {
    Native.call('mxClear'); MxSync.h = null; MxSync.pend = null; MxSync.put(null); MxFiles.cache.clear(); MxBoard.th.clear(); MxBoard.cur = null;
    const all = Promise.all(['kv', 'files'].map((n) => MxDB.clear(n).catch(() => {})));
    return Promise.race([all, new Promise((r) => { setTimeout(r, 4000); })]);
  };
}
