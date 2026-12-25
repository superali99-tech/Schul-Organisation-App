/* Schulplan Max – Ablage (Nr. 10): Fotos und Dateien zu Stunde, Klasse oder Kind. Die Dateien liegen nur auf diesem Gerät. */
'use strict';

const FI_MAX = 60 * 1024 * 1024;
const FI_KIND = [[/^image\//, 'image', 'Foto', '#1d63c9'], [/pdf$/, 'file-text', 'PDF', '#cc1f2e'], [/^video\//, 'circle-play', 'Video', '#8632dd'], [/^audio\//, 'volume-2', 'Ton', '#0b7f74'], [/word|opendocument\.text|rtf/, 'file-text', 'Text', '#1d63c9'], [/sheet|excel|csv/, 'table', 'Tabelle', '#137338'], [/presentation|powerpoint/, 'presentation', 'Folien', '#c9410c'], [/zip|compressed/, 'files', 'Archiv', '#52607a']];
const FI_EXT = { pdf: 'application/pdf', jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp', gif: 'image/gif', heic: 'image/heic', docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', doc: 'application/msword', odt: 'application/vnd.oasis.opendocument.text', xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', xls: 'application/vnd.ms-excel', csv: 'text/csv', pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation', ppt: 'application/vnd.ms-powerpoint', txt: 'text/plain', mp3: 'audio/mpeg', m4a: 'audio/mp4', wav: 'audio/wav', mp4: 'video/mp4', zip: 'application/zip' };

const MxFiles = {
  st() { return Max.part('files', { list: [] }); },
  get: (id) => MxFiles.st().list.find((f) => f.id === id),
  kind(f) { const k = FI_KIND.find((x) => x[0].test(f.t || '')); return k ? { i: k[1], l: k[2], c: k[3] } : { i: 'file-text', l: (/\.([a-z0-9]{1,5})$/i.exec(f.n) || [0, 'Datei'])[1].toUpperCase(), c: '#52607a' }; },
  size: (n) => (n > 1048576 ? `${fmtNum(n / 1048576, n > 10485760 ? 0 : 1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`),
  // Wo gehört die Datei hin?
  place(on) {
    if (!on || !on.k) return { t: 'Ohne Zuordnung', i: 'files' };
    if (on.k === 'lesson') return { t: mxList([`${on.p + 1}. Stunde`, cName(on.c), on.s ? subName(on.s) : '']), d: on.d, i: 'clock', nav: `/lesson/${on.d}/${on.p}`, c: cls(on.c) };
    if (on.k === 'class') return { t: 'Klasse ' + (cName(on.c) || '?'), i: 'users', nav: `/class/${on.c}`, c: cls(on.c) };
    if (on.k === 'student') { const s = stu(on.id); return { t: s ? sName(s) : 'Gelöschtes Kind', i: 'user-round', nav: s ? `/student/${s.id}` : '', c: s && cls(s.classId), s }; }
    return { t: 'Ohne Zuordnung', i: 'files' };
  },
  cid(on) { return !on ? '' : on.k === 'student' ? (stu(on.id) || {}).classId || '' : on.c || ''; },
  at(on) { return MxFiles.st().list.filter((f) => f.on && f.on.k === on.k && (on.k === 'lesson' ? f.on.d === on.d && f.on.p === on.p : on.k === 'class' ? f.on.c === on.c : f.on.id === on.id)); },
  async thumb(c, max = 420) { const k = Math.min(1, max / Math.max(c.width, c.height)), t = document.createElement('canvas'); t.width = Math.max(1, Math.round(c.width * k)); t.height = Math.max(1, Math.round(c.height * k)); t.getContext('2d').drawImage(c, 0, 0, t.width, t.height); return t.toDataURL('image/jpeg', 0.78); },
  async add(list, on, o = {}) {
    const ids = []; let big = 0, bad = 0;
    for (const f of list) {
      try {
        if (f.size > FI_MAX) { big++; continue; }
        const ext = (/\.([a-z0-9]+)$/i.exec(f.name || '') || [0, ''])[1].toLowerCase(); let t = f.type || FI_EXT[ext] || 'application/octet-stream', data = f, th = '', n = f.name || '', w = 0, h = 0;
        if (/^image\//.test(t) && !/svg|gif/.test(t)) { try { const c = await MxCam.canvas(f, 2200); w = c.width; h = c.height; th = await MxFiles.thumb(c); const j = await new Promise((r) => c.toBlob(r, 'image/jpeg', 0.84)); if (j && (j.size < f.size || t !== 'image/jpeg')) { data = j; t = 'image/jpeg'; n = n.replace(/\.[a-z0-9]+$/i, '') + (n ? '.jpg' : ''); } } catch (e) { /* bleibt, wie es ist */ } }
        if (!n) n = `Foto ${fmtDS(today())} ${pad2(now().getHours())}-${pad2(now().getMinutes())}${ids.length ? ` (${ids.length + 1})` : ''}.jpg`;
        const id = uid(); await MxDB.set('files', id, { d: await data.arrayBuffer(), t, th }); MxFiles.st().list.push({ id, n, t, z: data.size, w, h, on: on || null, at: new Date(now()).toISOString() }); ids.push(id);
      } catch (e) { console.error(e); bad++; }
    }
    if (ids.length) { save(); MxDB.keep(); }
    if (big) UI.toast(`${plural(big, 'Datei ist', 'Dateien sind')} größer als 60 MB und ${big === 1 ? 'passt' : 'passen'} nicht hinein`, { type: 'err', ms: 5000 }); else if (bad) UI.toast('Der Speicher auf diesem Gerät ist voll', { type: 'err', ms: 5000 });
    if (ids.length && !o.quiet) UI.toast(ids.length === 1 ? 'Abgelegt' : `${ids.length} Dateien abgelegt`, { undo: () => MxFiles.remove(ids, true) });
    return ids;
  },
  // Löschen mit Rückgängig: der Inhalt verschwindet erst nach ein paar Sekunden
  remove(ids, now_) {
    const st = MxFiles.st(), old = st.list.filter((f) => ids.includes(f.id)); st.list = st.list.filter((f) => !ids.includes(f.id)); save(); let kept = false; const kill = () => { if (!kept) ids.forEach((id) => { if (!MxFiles.get(id)) MxDB.del('files', id).catch(() => {}); }); };
    App.refresh(); if (now_) { kill(); return; } setTimeout(kill, 9000); UI.toast(ids.length === 1 ? 'Gelöscht' : `${ids.length} gelöscht`, { undo: () => { kept = true; MxFiles.st().list.push(...old); save(); App.refresh(); } });
  },
  cache: new Map(),
  async rec(id) { let r = MxFiles.cache.get(id); if (!r) { r = await MxDB.get('files', id).catch(() => null); if (r) { MxFiles.cache.set(id, r); if (MxFiles.cache.size > 60) MxFiles.cache.delete(MxFiles.cache.keys().next().value); } } return r || null; },
  async blob(id) { const r = await MxDB.get('files', id).catch(() => null); return r ? new Blob([r.d], { type: r.t }) : null; },
  b64: (blob) => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result).split(',')[1] || ''); r.onerror = rej; r.readAsDataURL(blob); }),
  // Vorschaubilder nachladen
  paint(root) { (root || document).querySelectorAll('[data-fi]:not(.ok)').forEach(async (el) => { el.classList.add('ok'); const r = await MxFiles.rec(el.dataset.fi); if (!r) { el.classList.add('away'); return; } if (r.th) el.style.backgroundImage = `url(${r.th})`; }); },
  cell(f, sel) { const k = MxFiles.kind(f), img = /^image\//.test(f.t); return `<button class="fi-c" data-nav="/mx/ablage/${f.id}"><span class="fi-p${img ? '' : ' doc'}" data-fi="${f.id}"${img ? '' : ` style="--k:${k.c}"`}>${img ? '' : icon(k.i) + `<b>${esc(k.l)}</b>`}<em>${icon('smartphone')}anderes Gerät</em></span>${sel ? '' : `<small>${esc(img ? f.n.replace(/\.[a-z0-9]{1,5}$/i, '') : f.n)}</small>`}</button>`; },
  // Karte für Stunde, Klasse oder Kind
  card(on, title = 'Fotos und Dateien') { const l = sortBy(MxFiles.at(on), 'at'), wb = MxBoard.inCard(on), d = `data-on="${esc(JSON.stringify(on))}"`; return `<div class="card fi-card"><div class="card-h"><h3>${title}</h3></div>${wb.length ? `<div class="wb-ls in">${wb.map((b) => MxBoard.cell(b, b.pg > 1 ? `Tafel, ${b.pg} Seiten` : 'Tafel')).join('')}</div>` : ''}${l.length ? `<div class="fi-g">${l.map((f) => MxFiles.cell(f)).join('')}</div>` : ''}<div class="fi-b"><button class="btn" data-act="fi-cam" ${d}>${icon('camera')}Foto</button><button class="btn" data-act="fi-add" ${d}>${icon('paperclip')}Datei</button>${on && on.k === 'lesson' ? `<button class="btn" data-act="wb-new" ${d}>${icon('pen-tool')}Tafel</button>` : ''}</div></div>`; },
  q: '', f: '',
  page() {
    const all = MxFiles.st().list, cs = activeClasses().filter((c) => all.some((f) => MxFiles.cid(f.on) === c.id)), w = MxFiles.q.trim().toLowerCase().split(/\s+/).filter(Boolean);
    const l = all.filter((f) => (!MxFiles.f || MxFiles.cid(f.on) === MxFiles.f) && w.every((x) => `${f.n} ${MxFiles.place(f.on).t} ${f.on && f.on.d ? fmtD(f.on.d) : ''} ${MxFiles.kind(f).l}`.toLowerCase().includes(x)));
    const g = new Map(); l.forEach((f) => { const p = MxFiles.place(f.on), d = p.d || f.at.slice(0, 10), k = f.on && f.on.k ? JSON.stringify(f.on) : 'x'; if (!g.has(k)) g.set(k, { p, d, l: [] }); const o = g.get(k); o.l.push(f); if (!p.d && d > o.d) o.d = d; });
    const gs = [...g.values()].sort((a, b) => (a.d < b.d ? 1 : a.d > b.d ? -1 : 0)), z = sum(all.map((f) => f.z || 0));
    return { title: 'Ablage', sub: all.length ? `${plural(all.length, 'Datei', 'Dateien')}, ${MxFiles.size(z)}` : 'Fotos und Dateien zu jeder Stunde', tab: 'more', cls: 'fip', actions: all.length ? [{ icon: 'ellipsis', act: 'fi-menu', label: 'Mehr' }] : [], fab: { act: 'fi-new', label: 'Hinzufügen', icon: 'plus' }, html: `
      ${all.length > 5 ? `<div class="search fi-s">${icon('search')}<input id="fi-q" type="search" placeholder="Name, Klasse oder Datum" value="${esc(MxFiles.q)}" data-input="fi-q"></div>` : ''}
      ${cs.length > 1 ? `<div class="chips"><button class="chip${MxFiles.f ? '' : ' on'}" data-act="fi-f" data-v="">Alle</button>${cs.map((c) => `<button class="chip${MxFiles.f === c.id ? ' on' : ''}" data-act="fi-f" data-v="${c.id}">${esc(c.name)}</button>`).join('')}</div>` : ''}
      ${gs.map((o) => `<div class="fi-h">${o.p.c ? mxMark(o.p.c) : mxIc(o.p.i, '#52607a')}<div><b>${esc(o.p.t)}</b><span>${o.p.d ? fmtDL(o.p.d) : `zuletzt ${mxLow(relDay(o.d))}`}</span></div>${o.p.nav ? `<button class="btn btn-icon" data-nav="${o.p.nav}" aria-label="Öffnen">${icon('arrow-right')}</button>` : ''}</div><div class="fi-g big">${sortBy(o.l, 'at').map((f) => MxFiles.cell(f)).join('')}</div>`).join('')}
      ${all.length ? (l.length ? '' : UI.empty('search', 'Nichts gefunden.')) : `<div class="card ax-none fi-none">${icon('camera')}<h3>Noch nichts abgelegt</h3><p>Tafelbild fotografieren, Arbeitsblatt anhängen, Heftseite festhalten: Alles liegt danach bei der richtigen Stunde.</p><button class="btn btn-primary mt" data-act="fi-new">${icon('plus')}Erste Datei ablegen</button></div>`}
      <p class="sy-hint">${icon('info')}Die Dateien liegen nur auf diesem Gerät. In Sicherung und Geräte-Abgleich steht die Liste, nicht der Inhalt.</p>` };
  },
  one(p) {
    const f = MxFiles.get(p.id); if (!f) return { title: 'Ablage', tab: 'more', html: UI.empty('files', 'Diese Datei gibt es nicht mehr.', '<button class="btn btn-primary" data-nav="/mx/ablage">Zur Ablage</button>') };
    const pl = MxFiles.place(f.on), k = MxFiles.kind(f), img = /^image\//.test(f.t);
    return { title: f.n.replace(/\.[a-z0-9]{1,5}$/i, ''), sub: `${k.l}, ${MxFiles.size(f.z)}`, tab: 'more', cls: 'fi-one', actions: [{ icon: 'ellipsis', act: 'fi-more', id: f.id, label: 'Mehr' }], html: `
      <div class="fi-v" id="fi-v" data-id="${f.id}"><div class="fi-w">${icon('loader', 'spin')}</div></div>
      <div class="fi-b"><button class="btn btn-primary" data-act="fi-open" data-id="${f.id}">${icon(img ? 'maximize' : 'square-arrow-out-up-right')}${img ? 'Groß ansehen' : 'Öffnen'}</button><button class="btn" data-act="fi-share" data-id="${f.id}">${icon('share-2')}Teilen</button></div>
      <div class="card pad0"><div class="list"><div class="li${pl.nav ? ` tap" data-nav="${pl.nav}` : ''}"><div class="li-ic">${icon(pl.i)}</div><div class="li-main"><div class="li-t wrap">${esc(pl.t)}</div><div class="li-s">${pl.d ? fmtDL(pl.d) : `abgelegt ${mxLow(relDay(f.at.slice(0, 10)))}`}</div></div><button class="btn btn-sm" data-act="fi-move" data-id="${f.id}">Ändern</button></div></div></div>
      <div class="card"><label class="field"><span>Notiz</span><textarea class="inline-input" data-input="fi-note" data-id="${f.id}" rows="2" placeholder="Was ist darauf zu sehen?">${esc(f.x || '')}</textarea></label></div>`, mount: (el) => MxFiles.view(el, f) };
  },
  async view(el, f) {
    const box = el.querySelector('#fi-v'), b = await MxFiles.blob(f.id); if (!box || !box.isConnected) return; const k = MxFiles.kind(f), big = (t) => `<div class="fi-no" style="--k:${k.c}">${icon(k.i)}<b>${esc(k.l)}</b>${t ? `<p>${t}</p>` : ''}</div>`;
    if (!b) { box.innerHTML = big('Diese Datei liegt auf deinem anderen Gerät.'); el.querySelectorAll('[data-act="fi-open"], [data-act="fi-share"]').forEach((x) => { x.disabled = true; }); return; }
    const u = URL.createObjectURL(b); setTimeout(() => URL.revokeObjectURL(u), 600000);
    if (/^image\//.test(f.t)) box.innerHTML = `<img src="${u}" alt="" data-act="fi-open" data-id="${f.id}">`; else if (/^video\//.test(f.t)) box.innerHTML = `<video src="${u}" controls playsinline></video>`; else if (/^audio\//.test(f.t)) box.innerHTML = big('') + `<audio src="${u}" controls></audio>`;
    else if (/pdf$/.test(f.t) && !Native.has && navigator.pdfViewerEnabled !== false) box.innerHTML = `<iframe src="${u}#toolbar=0" title="${esc(f.n)}"></iframe>`; else if (/^text\//.test(f.t) && f.z < 300000) box.innerHTML = `<pre>${esc((await b.text()).slice(0, 20000))}</pre>`; else box.innerHTML = big('');
  },
  async full(f) {
    const b = await MxFiles.blob(f.id); if (!b) return; const u = URL.createObjectURL(b), el = document.createElement('div'); el.id = 'fi-full'; el.innerHTML = `<img src="${u}" alt=""><button aria-label="Schließen">${icon('x')}</button>`; document.body.appendChild(el);
    const img = el.firstChild; let s = 1, x = 0, y = 0; const pts = new Map(); let d0 = 0, s0 = 1, moved = 0; const set = () => { img.style.transform = `translate(${x}px,${y}px) scale(${s})`; }, shut = () => { el.remove(); URL.revokeObjectURL(u); MxFiles.big = null; }; MxFiles.big = { close: shut };
    el.querySelector('button').onclick = shut; el.addEventListener('wheel', (e) => { e.preventDefault(); s = clamp(s * (e.deltaY < 0 ? 1.15 : 0.87), 1, 8); if (s === 1) x = y = 0; set(); }, { passive: false });
    el.addEventListener('pointerdown', (e) => { pts.set(e.pointerId, e); moved = 0; if (pts.size === 2) { const [a, c] = [...pts.values()]; d0 = Math.hypot(a.clientX - c.clientX, a.clientY - c.clientY); s0 = s; } });
    el.addEventListener('pointermove', (e) => { const o = pts.get(e.pointerId); if (!o) return; if (pts.size === 1 && s > 1) { x += e.clientX - o.clientX; y += e.clientY - o.clientY; } moved += Math.abs(e.clientX - o.clientX) + Math.abs(e.clientY - o.clientY); pts.set(e.pointerId, e); if (pts.size === 2) { const [a, c] = [...pts.values()]; s = clamp(s0 * Math.hypot(a.clientX - c.clientX, a.clientY - c.clientY) / (d0 || 1), 1, 8); if (s === 1) x = y = 0; } set(); });
    const up = (e) => pts.delete(e.pointerId); el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up); el.addEventListener('dblclick', () => { s = s > 1 ? 1 : 2.5; x = y = 0; set(); }); el.addEventListener('click', (e) => { if (e.target === el && moved < 6) shut(); });
  },
  async out(f, share) {
    const b = await MxFiles.blob(f.id); if (!b) { UI.toast('Diese Datei liegt auf deinem anderen Gerät', { type: 'err' }); return; } const n = /\.[a-z0-9]{1,5}$/i.test(f.n) ? f.n : f.n + '.' + ((Object.entries(FI_EXT).find((x) => x[1] === f.t) || ['bin'])[0]);
    if (Native.has) { const d = await MxFiles.b64(b); if (typeof window.Android !== 'undefined' && typeof window.Android.openFile === 'function') Native.call('openFile', n, f.t, d, !!share); else Files.save(n, f.t, d, true); return; }
    if (share) { try { const file = new File([b], n, { type: f.t }); if (navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file] }); return; } } catch (e) { if (e.name === 'AbortError') return; } }
    const u = URL.createObjectURL(b), a = document.createElement('a'); a.href = u; if (share || !/pdf|^text|^image|^video|^audio/.test(f.t)) a.download = n; else a.target = '_blank'; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 60000); if (a.download) UI.toast('Datei gespeichert');
  },
  // ZIP ohne Kompression (Fotos und PDF sind schon klein)
  crc: null,
  zip(files) {
    if (!MxFiles.crc) MxFiles.crc = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; }); const T = MxFiles.crc, en = new TextEncoder(), out = [], dir = []; let off = 0;
    files.forEach((f) => { const d = new Uint8Array(f.d), n = en.encode(f.n); let c = 0xffffffff; for (let i = 0; i < d.length; i++) c = T[(c ^ d[i]) & 255] ^ (c >>> 8); c = (c ^ 0xffffffff) >>> 0; const t = new Date(f.at || Date.now()), tm = (t.getHours() << 11) | (t.getMinutes() << 5) | (t.getSeconds() >> 1), dt = ((t.getFullYear() - 1980) << 9) | ((t.getMonth() + 1) << 5) | t.getDate(); const h = (sig, cen) => { const v = new DataView(new ArrayBuffer(cen ? 46 : 30)); let p = 0; const w = (x, s) => { if (s === 4) v.setUint32(p, x, true); else v.setUint16(p, x, true); p += s; }; w(sig, 4); if (cen) w(20, 2); w(20, 2); w(0x800, 2); w(0, 2); w(tm, 2); w(dt, 2); w(c, 4); w(d.length, 4); w(d.length, 4); w(n.length, 2); w(0, 2); if (cen) { w(0, 2); w(0, 2); w(0, 2); w(0, 4); w(off, 4); } return new Uint8Array(v.buffer); }; dir.push(h(0x02014b50, true), n); out.push(h(0x04034b50), n, d); off += 30 + n.length + d.length; });
    const ds = sum(dir.map((x) => x.length)), e = new DataView(new ArrayBuffer(22)); e.setUint32(0, 0x06054b50, true); e.setUint16(8, files.length, true); e.setUint16(10, files.length, true); e.setUint32(12, ds, true); e.setUint32(16, off, true); return new Blob([...out, ...dir, new Uint8Array(e.buffer)], { type: 'application/zip' });
  },
  async export() {
    const l = MxFiles.st().list, used = new Set(), parts = [[]]; let z = 0; UI.toast('Dateien werden gesammelt …');
    for (const f of l) { const r = await MxDB.get('files', f.id).catch(() => null); if (!r) continue; const p = MxFiles.place(f.on), dir = (p.d ? `${p.d} ${p.t}` : p.t).replace(/[\\/:*?"<>|]/g, '-'); let n = `${dir}/${f.n.replace(/[\\/:*?"<>|]/g, '-')}`, i = 2; while (used.has(n)) n = `${dir}/${f.n.replace(/(\.[a-z0-9]+)?$/i, ` (${i++})$1`)}`; used.add(n); if (z + r.d.byteLength > (Native.has ? 45e6 : 500e6)) { parts.push([]); z = 0; } z += r.d.byteLength; parts[parts.length - 1].push({ n, d: r.d, at: f.at }); }
    if (!used.size) { UI.toast('Auf diesem Gerät liegen keine Dateien', { type: 'err' }); return; }
    for (let i = 0; i < parts.length; i++) { const b = MxFiles.zip(parts[i]), n = `Schulplan-Ablage-${today()}${parts.length > 1 ? `-Teil-${i + 1}` : ''}.zip`; if (Native.has) Files.save(n, 'application/zip', await MxFiles.b64(b), true); else { const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = n; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); } if (i < parts.length - 1) await UI.confirm(`Teil ${i + 1} von ${parts.length} ist gespeichert.`, { ok: 'Nächster Teil' }); }
  },
  // Ziel wählen: laufende Stunde, letzte Stunden, Klasse, Kind
  async where(cur) {
    const opts = [], seen = new Set(), add = (l, d) => { const k = d + l.period; if (seen.has(k) || !cls(l.classId)) return; seen.add(k); opts.push({ l: mxList([cName(l.classId), subName(l.subjectId)]), s: `${relDay(d)}, ${l.period + 1}. Stunde`, i: 'clock', v: { k: 'lesson', d, p: l.period, c: l.classId, s: l.subjectId || '' } }); };
    const { cur: c } = nowNext(); if (c) add(c.l, today()); for (let i = 0; i < 5 && opts.length < 5; i++) { const d = addDays(today(), -i); [...lessonsOn(d)].reverse().forEach((l) => { const p = periodTime(l.period); if (!l.cancelled && !l.holiday && (i || (p && tmin(p.s) <= nowMin())) && opts.length < 5) add(l, d); }); }
    const v = await UI.menu('Wohin gehört das?', [...opts, { l: 'Zu einer Klasse', i: 'users', v: 'c' }, { l: 'Zu einem Kind', i: 'user-round', v: 's' }, { l: 'Ohne Zuordnung', i: 'files', v: 'x' }]); if (!v) return undefined; if (v === 'x') return null; if (typeof v === 'object') return v;
    const cid = await UI.pickClass(v === 's' ? 'Klasse des Kindes' : 'Welche Klasse?'); if (!cid) return undefined; const id = cid.id || cid; if (v === 'c') return { k: 'class', c: id }; await new Promise((r) => setTimeout(r, 250)); const s = await UI.menu(cName(id), studentsOf(id).map((x) => ({ l: sName(x), v: x.id, i: 'user-round' }))); return s ? { k: 'student', id: s } : undefined;
  },
  cam(on, after) { const ids = []; return MxCam.open({ multi: true, hint: MxFiles.place(on).t, shot: async (b) => { ids.push(...await MxFiles.add([b], on, { quiet: true })); }, close: () => { if (ids.length) { App.refresh(); UI.toast(ids.length === 1 ? 'Foto abgelegt' : `${ids.length} Fotos abgelegt`, { undo: () => MxFiles.remove(ids, true) }); } if (after) after(ids); } }); },
  async pick(on) { const l = await MxCam.pick('', true); if (l.length) { await MxFiles.add(l, on); App.refresh(); } },
  // Alles, wozu ein Inhalt nur auf diesem Gerät liegt: Dateien und die Bilder der Ankreuztests
  have() { return new Set([...MxFiles.st().list.map((f) => f.id), ...((S.max.tests || {}).list || []).flatMap((t) => [...Object.keys(t.res || {}), ...(t.loose || []).map((x) => x.id)].map((k) => `scan:${t.id}:${k}`))]); },
  del: (k) => MxDB.del(k.startsWith('scan:') ? 'kv' : 'files', k).catch(() => {}),
  // Kind oder Klasse gelöscht: Inhalte gehen mit, sobald „Rückgängig“ nicht mehr geht. Wird die App vorher geschlossen, beim nächsten Start.
  wait: 20000,
  forget() {
    const was = MxFiles.have();
    setTimeout(async () => {
      const is = MxFiles.have(), l = [...was].filter((k) => !is.has(k)); if (!l.length) return;
      await MxDB.set('kv', 'del', [...((await MxDB.get('kv', 'del').catch(() => null)) || []), ...l]).catch(() => {}); setTimeout(() => MxFiles.purge(), MxFiles.wait);
    });
  },
  async purge() { const l = (await MxDB.get('kv', 'del').catch(() => null)) || [], is = MxFiles.have(); for (const k of l) if (!is.has(k)) { await MxFiles.del(k); MxFiles.cache.delete(k); } if (l.length) await MxDB.del('kv', 'del').catch(() => {}); },
  // Inhalte ohne Eintrag nach zwei Wochen aufräumen
  async tidy() {
    await MxFiles.purge(); const have = MxFiles.have(), keys = [...await MxDB.keys('files').catch(() => []), ...(await MxDB.keys('kv').catch(() => [])).filter((k) => String(k).startsWith('scan:'))], o = (await MxDB.get('kv', 'orph').catch(() => null)) || {}, n = {};
    for (const k of keys) { if (have.has(k)) continue; if (o[k] && daysBetween(o[k], today()) > 14) await MxFiles.del(k); else n[k] = o[k] || today(); }
    await MxDB.set('kv', 'orph', n).catch(() => {});
  },
};

if (Max.on()) {
  App.def('/mx/ablage', () => MxFiles.page()); App.def('/mx/ablage/:id', (p) => MxFiles.one(p));
  Max.onDraw.push((el) => MxFiles.paint(el)); Max.onBoot.push(() => setTimeout(() => MxFiles.tidy().catch(() => {}), 9000)); App.onForget = () => MxFiles.forget();
  const on_ = (el) => { try { return JSON.parse(el.dataset.on); } catch (e) { return null; } };
  A['fi-cam'] = (el) => MxFiles.cam(on_(el)); A['fi-add'] = (el) => MxFiles.pick(on_(el));
  A['fi-new'] = async () => { const v = await UI.menu('Hinzufügen', [{ l: 'Foto aufnehmen', i: 'camera', v: 'cam' }, { l: 'Fotos oder Dateien auswählen', i: 'paperclip', v: 'file' }]); if (!v) return; if (v === 'file') { const l = await MxCam.pick('', true); if (!l.length) return; const on = await MxFiles.where(); await MxFiles.add(l, on === undefined ? null : on); App.refresh(); return; } setTimeout(async () => { const on = await MxFiles.where(); if (on !== undefined) MxFiles.cam(on); }, 250); };
  A['fi-f'] = (el) => { MxFiles.f = el.dataset.v; App.render(false); };
  A['fi-q'] = debounce((el) => { MxFiles.q = el.value; const p = el.selectionStart; App.render(false); const i = $('#fi-q'); if (i) { i.focus(); i.setSelectionRange(p, p); } }, 220);
  A['fi-note'] = (el) => { MxFiles.get(el.dataset.id).x = el.value; save(); };
  A['fi-open'] = (el) => { const f = MxFiles.get(el.dataset.id); if (/^image\//.test(f.t)) MxFiles.full(f); else MxFiles.out(f, false); };
  A['fi-share'] = (el) => MxFiles.out(MxFiles.get(el.dataset.id), true);
  A['fi-move'] = async (el) => { const f = MxFiles.get(el.dataset.id), old = f.on, on = await MxFiles.where(); if (on === undefined) return; f.on = on; save(); App.refresh(); UI.toast('Verschoben', { undo: () => { f.on = old; save(); App.refresh(); } }); };
  A['fi-more'] = (el) => { const f = MxFiles.get(el.dataset.id), img = /^image\//.test(f.t); UI.menu(f.n, [img ? { l: 'Auf dem Beamer zeigen', i: 'projector', fn: async () => { const b = await MxFiles.blob(f.id); if (!b) return; MxBeamer.board = await new Promise((r) => { const x = new FileReader(); x.onload = () => r(x.result); x.readAsDataURL(b); }); MxBeamer.send(); App.navigate('/mx/beamer'); } } : null, img ? { l: 'Drucken', i: 'printer', fn: async () => { const b = await MxFiles.blob(f.id); if (!b) return; const u = await new Promise((r) => { const x = new FileReader(); x.onload = () => r(x.result); x.readAsDataURL(b); }); Print.show(f.n, `<div class="fi-pr"><img src="${u}" alt=""></div>`, { raw: true, page: f.w > f.h ? 'A4 landscape' : 'A4' }); } } : null, { l: 'Umbenennen', i: 'pencil', fn: async () => { const e = (/\.[a-z0-9]{1,5}$/i.exec(f.n) || [''])[0], n = await UI.prompt('Name', { value: f.n.slice(0, f.n.length - e.length) }); if (n && n.trim()) { f.n = n.trim() + e; save(); App.refresh(); } } }, { l: 'Löschen', i: 'trash-2', danger: true, fn: () => { App.back(); MxFiles.remove([f.id]); } }]); };
  A['fi-menu'] = () => UI.menu('Ablage', [{ l: 'Alle Dateien sichern', s: 'Als ZIP-Datei, nach Stunden sortiert', i: 'download', fn: () => MxFiles.export() }]);
  // Auf der Seite jeder Stunde
  Max.page('/lesson/:date/:period', (p, old) => { const v = old(p), l = lessonAt(p.date, Number(p.period)); if (v && l && cls(l.classId)) v.html += MxFiles.card({ k: 'lesson', d: p.date, p: Number(p.period), c: l.classId, s: l.subjectId || '' }); return v; });
  const hb = App.handleBack; App.handleBack = function () { if (MxFiles.big) { MxFiles.big.close(); return true; } return hb.apply(App, arguments); };
  MX_TILES.ablage = { l: 'Ablage', i: 'files', g: 'Organisation', sz: ['s', 'k', 'm'], nav: '/mx/ablage', draw: () => { const n = MxFiles.st().list.length; return { n, sub: n === 1 ? 'Datei' : 'Dateien' }; } };
  MX_TILES.foto = { l: 'Foto zur Stunde', i: 'camera', g: 'Unterricht', sz: ['k', 's'], act: 'fi-quick' };
  A['fi-quick'] = async () => { const { cur } = nowNext(), l = cur && cur.l, on = l && cls(l.classId) ? { k: 'lesson', d: today(), p: l.period, c: l.classId, s: l.subjectId || '' } : await MxFiles.where(); if (on !== undefined) MxFiles.cam(on); };
}
