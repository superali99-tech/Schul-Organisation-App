/* Schulplan Kids – Neues kommt automatisch (ab 4.1).
   Lehrer-App: schreibt die Updates aller verbundenen Klassen (verschlüsselt und unterschrieben wie die Update-Datei)
   in eine Datei in der eigenen Cloud (Google Drive, OneDrive, Dropbox, Nextcloud …). Die Kinder bekommen den
   Freigabe-Link mit ihrem Code bzw. mit dem nächsten Update.
   Schulplan Kids (Android): schaut etwa alle 15 Minuten nach – dabei wird nur der Anfang der Datei geladen, solange
   sich für die eigene Klasse nichts geändert hat – und zeigt Neues als echte Benachrichtigung.
   Es gibt keinen Server des Anbieters. Die Cloud sieht nur verschlüsselte Daten. */
'use strict';

const KFEED_NAME = 'Schulplan-Kids-Updates.json';
const KPUSH_KEEP = 14 * 86400000;
const KPUSH_MAX = 25;

// Liest die Datei auch dann, wenn eine Cloud beim Überschreiben alte Reste am Ende stehen lässt
function kfParse(text) {
  const s = String(text || '');
  try { return JSON.parse(s); } catch (e) { /* weiter unten */ }
  let depth = 0, str = false, esc = false;
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    if (str) { if (esc) esc = false; else if (ch === '\\') esc = true; else if (ch === '"') str = false; continue; }
    if (ch === '"') str = true;
    else if (ch === '{') depth++;
    else if (ch === '}' && --depth === 0) { try { return JSON.parse(s.slice(0, i + 1)); } catch (e) { return null; } }
  }
  return null;
}

// ------------------------------------------------------------------ Lehrer-App: Was bekommen die Kinder als Benachrichtigung?
const KidsPush = {
  CH: { ausfall: 'Entfällt', raum: 'Raumänderung', verlegung: 'Verlegt', vertretung: 'Vertretung', zusatz: 'Zusatzstunde' },
  per(p) { return p != null && p !== '' ? `${Number(p) + 1}. Stunde` : ''; },
  cut(s, n = 150) { s = String(s || '').replace(/\s+/g, ' ').trim(); return s.length > n ? s.slice(0, n - 1) + '…' : s; },
  // Ein Eintrag für die Benachrichtigung – oder null, wenn er nicht (mehr) wichtig ist
  item(type, it, isNew, td) {
    const sub = (s) => (s ? ' – ' + s : '');
    const cut = KidsPush.cut;
    switch (type) {
      case 'msg':
        if (!kmsgLive(it)) return null;
        return { k: 'msg', ti: `${it.q && it.q.k !== 'fix' ? 'Bitte antworten' : kmsgType(it).l}: ${cut(it.t, 80)}`, tx: cut(kmsgBody(it)) || 'Neue Nachricht von deiner Lehrkraft', at: it.at || 0, r: '/k/msgs' };
      case 'hw':
        if (it.due && it.due < td) return null;
        return { k: 'hw', ti: (isNew ? 'Neue Hausaufgabe' : 'Hausaufgabe geändert') + sub(it.s), tx: cut([it.t, it.due ? 'bis ' + fmtDW(it.due) : ''].filter(Boolean).join(' · ')), r: '/k/hw' };
      case 'ex':
        if (!it.d || it.d < td) return null;
        return { k: 'ex', ti: (isNew ? '' : 'Geändert: ') + (it.k || 'Klassenarbeit') + sub(it.s), tx: cut(`${it.t || it.k || 'Klassenarbeit'} am ${fmtDW(it.d)}`), r: '/k/exams' };
      case 'ls': {
        if (!it.d || it.d < td) return null;
        const when = [fmtDW(it.d), KidsPush.per(it.p)].filter(Boolean).join(', ');
        if (it.st === 'ausgefallen') return { k: 'news', ti: `Fällt aus${sub(it.s)}`, tx: when, r: '/k/plan' };
        if (!it.t && !it.h && !it.m) return null;
        return { k: 'news', ti: `Nächste Stunde${sub(it.s)}`, tx: cut([when + (it.t ? ': ' + it.t : ''), it.h ? 'Hausaufgabe: ' + it.h : '', it.m ? 'Mitbringen: ' + it.m : ''].filter(Boolean).join(' · ')), r: '/k/lessons' };
      }
      case 'ch': {
        if (!it.d || (it.d < td && !(it.td && it.td >= td))) return null;
        const move = it.ty === 'verlegung' && it.td ? ` → ${fmtDW(it.td)}${it.tp != null ? ', ' + KidsPush.per(it.tp) : ''}` : '';
        return { k: 'news', ti: `${KidsPush.CH[it.ty] || 'Stundenplan'}${sub(it.s)}`, tx: cut([fmtDW(it.d) + (it.p != null ? ', ' + KidsPush.per(it.p) : '') + move, it.r && it.ty !== 'ausfall' ? 'Raum ' + it.r : '', it.n].filter(Boolean).join(' · ')), r: '/k/plan' };
      }
      case 'ev':
        if (it.ty === 'ferien' || it.ty === 'feiertag' || (it.e || it.d) < td) return null;
        return { k: 'news', ti: (isNew ? 'Neuer Termin: ' : 'Termin geändert: ') + cut(it.t, 70), tx: cut([fmtDW(it.d) + (it.tm ? ', ' + it.tm + ' Uhr' : ''), it.pl].filter(Boolean).join(' · ')), r: '/k/events' };
      case 'un':
        return isNew ? { k: 'news', ti: 'Neue Unterrichtsreihe', tx: cut(it.t + (it.a ? ' · ab ' + fmtDW(it.a) : '')), r: '/k/units' } : null;
      case 'g':
        return { k: 'g', ti: (isNew ? 'Neue Note' : 'Note geändert') + sub(it.s), tx: cut(`${it.t || 'Bewertung'} – tippe zum Ansehen`), r: '/k/grades' };
      default:
        return null;
    }
  },
  // Geänderte Einträge gegenüber dem letzten Update
  diff(sent, data, types) {
    const out = [];
    types.forEach((type) => (data[type] || []).forEach((it) => {
      const h = kHash(it);
      const prev = sent[type + ':' + it.id];
      if (prev !== h) out.push({ type, it, isNew: prev == null, h });
    }));
    return out;
  },
  add(list, type, id, h, p, now) {
    const pre = `${type}:${id}:`;
    const rest = (list || []).filter((x) => !x.i.startsWith(pre));
    rest.push({ i: pre + h, c: now, at: p.at || now, k: p.k, ti: p.ti, tx: p.tx, r: p.r });
    return rest;
  },
  prune(list, now) { return (list || []).filter((x) => x.c > now - KPUSH_KEEP).slice(-KPUSH_MAX); },
  // Klassenteil (k = Verbindungsdaten der Klasse). Beim allerersten Update gibt es keine Flut an Benachrichtigungen.
  forClass(k, data, now) {
    const td = today();
    const sent = k.sent || {};
    if (k.lastUpdate) {
      KidsPush.diff(sent, data, ['msg', 'hw', 'ex', 'ls', 'ch', 'ev', 'un']).forEach(({ type, it, isNew, h }) => {
        const p = KidsPush.item(type, it, isNew, td);
        if (p) k.push = KidsPush.add(k.push, type, it.id, h, p, now);
      });
      if (KidsPush.diff(sent, data, ['tt']).length) {
        k.push = KidsPush.add(k.push, 'tt', 'plan', hashInt(JSON.stringify(data.tt || [])), { k: 'news', ti: 'Neuer Stundenplan', tx: 'Deine Lehrkraft hat den Stundenplan geändert.', r: '/k/plan' }, now);
      }
    }
    k.push = KidsPush.prune(k.push, now);
    return k.push;
  },
  // Persönlicher Teil eines Kindes (x = Eintrag in k.students): Nachrichten nur an dieses Kind und neue Noten
  forStudent(x, sd, now) {
    const td = today();
    if (x.lastUpd) {
      KidsPush.diff(x.sent || {}, sd, ['msg', 'g']).forEach(({ type, it, isNew, h }) => {
        const p = KidsPush.item(type, it, isNew, td);
        if (p) x.push = KidsPush.add(x.push, type, it.id, h, p, now);
      });
    }
    x.sent = {};
    ['msg', 'g'].forEach((type) => (sd[type] || []).forEach((it) => { x.sent[type + ':' + it.id] = kHash(it); }));
    x.lastUpd = now;
    x.push = KidsPush.prune(x.push, now);
    return x.push;
  },
};

// ------------------------------------------------------------------ Lehrer-App: automatisch verteilen
const KidsFeed = {
  waits: {},
  cache: {}, // Klassen-ID → { rev, upd } (nur im Speicher)
  busy: false,
  info: undefined,
  supported() { return Native.has && typeof window.Android.kfWrite === 'function' && typeof window.Android.kfPick === 'function'; },
  feed() { return (S.kidsHub && S.kidsHub.feed) || null; },
  file() {
    if (KidsFeed.info === undefined) {
      const r = KidsFeed.supported() ? Native.call('kfInfo') : '';
      try { KidsFeed.info = r ? JSON.parse(r) : null; } catch (e) { KidsFeed.info = null; }
    }
    return KidsFeed.info;
  },
  active() { const f = KidsFeed.feed(); return !!(f && f.on && KidsFeed.supported() && KidsFeed.file()); },
  // Der Link, den die Kinder bekommen (nur wenn geprüft bzw. bewusst gespeichert)
  link() { const f = KidsFeed.feed(); return f && f.on && f.direct && KidsFeed.active() ? f.direct : ''; },
  classes() { return activeClasses().filter((c) => KidsHub.connected(c.id).length).map((c) => c.id); },

  // Freigabe-Link der Cloud → direkter Download-Link
  direct(input) {
    const m0 = /https:\/\/[^\s"'<>]+/i.exec(String(input || ''));
    if (!m0) return '';
    const raw = m0[0].replace(/[).,;]+$/, '');
    let url;
    try { url = new URL(raw); } catch (e) { return ''; }
    const host = url.hostname.toLowerCase();
    if (host === 'drive.google.com' || host === 'docs.google.com' || host === 'drive.usercontent.google.com') {
      const m = /\/d\/([\w-]{10,})/.exec(url.pathname);
      const id = m ? m[1] : url.searchParams.get('id');
      return id ? `https://drive.google.com/uc?export=download&id=${id}` : '';
    }
    if (host === 'dropbox.com' || host.endsWith('.dropbox.com')) { url.searchParams.set('dl', '1'); return url.toString(); }
    if (host === '1drv.ms' || host === 'onedrive.live.com') {
      return 'https://api.onedrive.com/v1.0/shares/u!' + btoa(raw).replace(/=+$/, '').replace(/\//g, '_').replace(/\+/g, '-') + '/root/content';
    }
    if (host.endsWith('.sharepoint.com')) { url.searchParams.set('download', '1'); return url.toString(); }
    const nc = /^(.*\/s\/[A-Za-z0-9]{6,})\/?$/.exec(url.pathname); // Nextcloud, ownCloud, viele Schul-Clouds
    if (nc) { url.pathname = nc[1] + '/download'; url.search = ''; return url.toString(); }
    return url.toString();
  },

  // ---------------------------------------------------------------- Veröffentlichen
  // Inhalt einer Klasse (ohne Zeitstempel) → Prüfsumme. Nur wenn sie sich ändert, wird neu geschrieben.
  rev(cid) {
    const k = KidsHub.cls(cid, true);
    const d = KidsHub.classData(cid);
    delete d.at;
    const studs = studentsOf(cid).filter((s) => k.students[s.id]).map((s) => [k.students[s.id].tag, KidsHub.studentData(cid, s.id)]);
    return String(hashInt(JSON.stringify([d, studs, KidsFeed.link(), KidsHub.teacherName()])));
  },
  async publish(force = false) {
    if (!KidsFeed.active()) return false;
    if (KidsFeed.busy) { KidsFeed.again = true; return false; }
    KidsFeed.busy = true;
    try {
      const h = KidsHub.hub();
      const f = h.feed;
      const ids = KidsFeed.classes();
      const revs = {};
      let changed = force || Object.keys(f.cls || {}).sort().join() !== ids.slice().sort().join();
      ids.forEach((cid) => { revs[cid] = KidsFeed.rev(cid); if (revs[cid] !== KidsHub.cls(cid).fh) changed = true; });
      if (!changed) return true;
      const u = [], cr = {};
      for (const cid of ids) {
        const k = KidsHub.cls(cid);
        let e = KidsFeed.cache[cid];
        if (!e || e.rev !== revs[cid]) {
          const { upd } = await KidsHub.buildUpdate(cid);
          e = { rev: revs[cid], upd };
          KidsFeed.cache[cid] = e;
          k.fh = revs[cid];
        }
        u.push(e.upd);
        cr[k.tag] = e.rev;
      }
      // „cr“ steht vorne: Die Kids-App liest nur den Anfang und lädt den Rest nur, wenn sich ihre Klasse geändert hat
      const body = JSON.stringify({ schulplan: 'kids-feed', v: 1, h: h.id, id: f.id, cr, at: Date.now(), t: KidsHub.teacherName(), u });
      const ok = await KidsFeed.write(body);
      f.cls = Object.fromEntries(ids.map((x) => [x, 1]));
      if (ok) { f.last = Date.now(); f.err = ''; } else { f.err = 'Die Cloud-Datei konnte nicht geschrieben werden. Ist sie noch da?'; KidsFeed.cache = {}; ids.forEach((cid) => { KidsHub.cls(cid).fh = ''; }); }
      save();
      if (App.path.startsWith('/kids') && !UI.stack.length) App.refresh();
      return ok;
    } catch (e) {
      console.error(e);
      return false;
    } finally {
      KidsFeed.busy = false;
      if (KidsFeed.again) { KidsFeed.again = false; KidsFeed.schedule(); }
    }
  },
  // Sofort verteilen – wartet kurz, falls gerade schon geschrieben wird
  async publishNow() {
    for (let i = 0; i < 60 && KidsFeed.busy; i++) await new Promise((r) => setTimeout(r, 250));
    return KidsFeed.publish(true);
  },
  write(body) {
    return new Promise((res) => {
      const id = 'kfw' + Date.now() + Math.random().toString(36).slice(2, 6);
      KidsFeed.waits[id] = res;
      Native.call('kfWrite', id, body);
      setTimeout(() => { if (KidsFeed.waits[id]) { delete KidsFeed.waits[id]; res(false); } }, 60000);
    });
  },
  http(url) {
    return new Promise((res) => {
      const id = 'kfh' + Date.now() + Math.random().toString(36).slice(2, 6);
      KidsFeed.waits[id] = res;
      Native.call('kfHttp', id, url);
      setTimeout(() => { if (KidsFeed.waits[id]) { delete KidsFeed.waits[id]; res({ status: 0, body: 'Zeitüberschreitung' }); } }, 45000);
    });
  },
  // Prüft, ob der Link wirklich zur eigenen Datei führt
  async test(url) {
    const f = KidsFeed.feed();
    const r = await KidsFeed.http(url);
    const wait = ' Gerade erst angelegt? Warte einen Moment, bis deine Cloud-App die Datei hochgeladen hat, und prüfe dann noch einmal.';
    if (!r || r.status <= 0) return { ok: false, msg: 'Keine Verbindung zur Cloud (' + ((r && r.body) || 'Netzwerkfehler') + ').' };
    if (r.status === 401 || r.status === 403) return { ok: false, msg: 'Kein Zugriff auf die Datei. Steht die Freigabe auf „Jeder mit dem Link“?' };
    if (r.status === 404) return { ok: false, msg: 'Datei nicht gefunden. Ist der Link vollständig?' + wait };
    if (r.status !== 200 && r.status !== 206) return { ok: false, msg: `Die Cloud antwortet mit Fehler ${r.status}.` };
    const o = kfParse(r.body);
    if (!o) return { ok: false, msg: String(r.body || '').trim() ? 'Der Link führt zu einer Webseite statt direkt zur Datei. Prüfe die Freigabe „Jeder mit dem Link“ (nur ansehen).' : 'Die Datei ist noch leer.' + wait };
    if (o.schulplan !== 'kids-feed' || !f || o.id !== f.id) return { ok: false, msg: 'Das ist nicht deine Schulplan-Kids-Datei.' + wait };
    return { ok: true };
  },

  // ---------------------------------------------------------------- Einrichten
  setup() {
    UI.open({
      title: 'Neues automatisch verteilen',
      body: `<p style="margin-top:0">Schulplan legt eine <b>verschlüsselte Datei</b> in deiner Cloud ab (Google Drive, OneDrive, Dropbox, Nextcloud …) und schreibt jede Änderung von selbst hinein. Die Kinder bekommen den Link einmal – danach kommt Neues automatisch, mit <b>Benachrichtigung</b> auf dem Handy.</p>
        <ol class="kf-ol"><li><b>Datei anlegen</b> – wähle im nächsten Schritt deinen Cloud-Ordner.</li><li><b>Link teilen</b> – in der Cloud-App „Jeder mit dem Link“ (nur ansehen) wählen und den Link kopieren.</li><li><b>Link einfügen</b> – Schulplan prüft ihn.</li></ol>
        <p class="muted small">Ohne den persönlichen Code kann niemand etwas in der Datei lesen. Nutze einen Cloud-Dienst, den deine Schule erlaubt.</p>`,
      foot: `<button class="btn btn-primary" data-kf="create">${icon('plus')}Datei anlegen</button><button class="btn" data-kf="open">${icon('folder-open')}Vorhandene wählen</button>`,
      onMount: (el, m) => {
        el.querySelector('[data-kf="create"]').addEventListener('click', () => { m.close(); Native.call('kfPick', true, KFEED_NAME); });
        el.querySelector('[data-kf="open"]').addEventListener('click', () => { m.close(); Native.call('kfPick', false, ''); });
      },
    });
  },
  async picked(ok, name) {
    KidsFeed.info = undefined;
    if (!ok) { UI.toast('Keine Datei gewählt'); return; }
    const h = KidsHub.hub();
    const old = h.feed || {};
    h.feed = { on: true, id: old.id || KCrypto.newTag(), name: name || KFEED_NAME, url: old.url || '', direct: old.direct || '', last: 0, err: '', cls: {} };
    KidsFeed.cache = {};
    save();
    const ok2 = await KidsFeed.publish(true);
    if (!ok2) { UI.toast('Die Datei konnte nicht geschrieben werden. Wähle einen anderen Ort.', { type: 'err', ms: 5000 }); return; }
    if (old.direct) { UI.toast('Datei verbunden ✓'); App.refresh(); return; }
    KidsFeed.linkForm();
  },
  linkForm() {
    const f = KidsFeed.feed() || {};
    UI.form({
      title: 'Freigabe-Link einfügen',
      submit: 'Prüfen & speichern',
      fields: [
        { type: 'html', html: `<ol class="kf-ol"><li>Öffne <b>${esc(f.name || KFEED_NAME)}</b> in deiner Cloud-App oder auf der Website deiner Cloud.</li><li>Tippe auf <b>Teilen</b> und stelle „<b>Jeder mit dem Link</b>“ (nur ansehen) ein.</li><li><b>Link kopieren</b> und hier einfügen.</li></ol>` },
        { k: 'url', label: 'Link', type: 'textarea', rows: 2, req: true, ph: 'https://…' },
      ],
      values: { url: f.url || '' },
      onSave: async (v, modal) => {
        const direct = KidsFeed.direct(v.url);
        if (!direct) { UI.toast('Das ist kein sicherer Link (https://…)', { type: 'err' }); return false; }
        const btn = modal && modal.el ? modal.el.querySelector('[data-f="save"]') : null;
        if (btn) { btn.disabled = true; btn.textContent = 'Prüfe …'; }
        const r = await KidsFeed.test(direct);
        if (btn) { btn.disabled = false; btn.textContent = 'Prüfen & speichern'; }
        if (!r.ok) {
          const keep = await UI.confirm(`${esc(r.msg)}<br><br>Trotzdem speichern? Die Kinder können dann erst etwas abrufen, wenn der Link funktioniert.`, { ok: 'Trotzdem speichern', cancel: 'Nochmal versuchen' });
          if (!keep) return false;
        }
        const ff = KidsHub.hub().feed;
        ff.url = String(v.url).trim(); ff.direct = direct; ff.tested = r.ok ? Date.now() : 0;
        save();
        await KidsFeed.publish(true); // neuer Link → steht in allen Updates
        App.refresh();
        KidsFeed.done(r.ok);
        return true;
      },
    });
  },
  done(ok) {
    const any = KidsFeed.classes();
    UI.open({
      title: ok ? 'Fertig! 🎉' : 'Gespeichert',
      body: `<p style="margin-top:0">${ok ? 'Der Link funktioniert.' : 'Der Link ist gespeichert.'} Ab jetzt landet jede Änderung für die Kinder automatisch in der Cloud-Datei.</p>
        <div class="banner">${icon('info')}<div><b>Noch ein letzter Schritt:</b> Die Kinder, die schon verbunden sind, brauchen den Link einmal. Schicke dafür jeder Klasse <b>noch ein Update als Datei</b>. Neue Codes enthalten den Link schon.</div></div>`,
      foot: any.length ? `<button class="btn btn-primary" data-kf="send">${icon('share-2')}Update an ${any.length === 1 ? esc(cName(any[0])) : 'eine Klasse'} senden</button><button class="btn" data-kf="later">Später</button>` : '<button class="btn btn-primary" data-kf="later">OK</button>',
      onMount: (el, m) => {
        const s = el.querySelector('[data-kf="send"]');
        if (s) s.addEventListener('click', async () => {
          m.close();
          if (any.length === 1) { KidsHub.sendUpdate(any[0]); return; }
          const id = await UI.pickClass('Update an welche Klasse?');
          if (id) KidsHub.sendUpdate(id);
        });
        el.querySelector('[data-kf="later"]').addEventListener('click', () => m.close());
      },
    });
  },
  off() {
    const f = KidsFeed.feed();
    if (f) { f.on = false; f.direct = ''; f.url = ''; }
    Native.call('kfClear');
    KidsFeed.info = undefined; KidsFeed.cache = {};
    activeClasses().forEach((c) => { const k = KidsHub.cls(c.id); if (k) k.fh = ''; });
    save();
  },

  // ---------------------------------------------------------------- Ansicht in der Lehrer-App
  card() {
    const head = `<div class="section-title">${icon('cloud')}Automatisch verteilen</div>`;
    if (!KidsFeed.supported()) return `${head}<div class="card"><p class="text2 small" style="margin:0">Neues von selbst an die Kinder schicken – mit Benachrichtigung auf ihrem Handy: Das geht in der Schulplan-App für Android, Windows, Mac und Linux.</p></div>`;
    const f = KidsFeed.feed();
    if (!KidsFeed.active()) {
      return `${head}<div class="card kf-card"><p class="text2 small" style="margin-top:0">Jede Änderung landet von selbst bei den Kindern – Hausaufgaben, nächste Stunde, Ausfall, Klassenarbeiten, Nachrichten. ${KIDS_NAME} auf Android meldet sich mit einer <b>Benachrichtigung</b>. Du brauchst nur einen Cloud-Speicher (Google Drive, OneDrive, Dropbox, Nextcloud …).</p>
        <button class="btn btn-primary btn-block" data-act="kf-setup">${icon('cloud')}Einrichten</button></div>`;
    }
    const st = f.err ? `<span class="warn-t">${esc(f.err)}</span>` : f.last ? `Zuletzt verteilt ${esc(relTime(f.last))}` : 'Noch nicht verteilt';
    return `${head}<div class="card kf-card"><div class="kf-row"><div class="li-ic set-ic" style="--lc:#16a34a">${icon('cloud')}</div><div class="li-main"><div class="li-t">Aktiv · ${esc(f.name || KFEED_NAME)}</div><div class="li-s">${st}</div></div></div>
      ${f.direct ? '' : `<div class="banner warn">${icon('triangle-alert')}<div>Es fehlt noch der Freigabe-Link. Ohne ihn können die Kinder nichts abrufen. <a data-act="kf-link">Link einfügen</a></div></div>`}
      <p class="muted small">Schon verbundene Kinder bekommen den Link mit dem nächsten Update als Datei – einmal reicht. Neue Codes enthalten ihn bereits.</p>
      <div class="btn-row"><button class="btn btn-sm" data-act="kf-now">${icon('refresh-cw')}Jetzt verteilen</button><button class="btn btn-sm" data-act="kf-link">${icon('link')}Link ${f.direct ? 'ändern' : 'einfügen'}</button><button class="btn btn-sm btn-ghost danger" data-act="kf-off">${icon('unplug')}Ausschalten</button></div></div>`;
  },
};
KidsFeed.schedule = debounce(() => KidsFeed.publish(false), 15000);
// Jede gespeicherte Änderung → nach kurzer Pause verteilen (nur wenn eingerichtet; unveränderte Klassen werden nicht neu geschrieben)
Store.onSave(() => { if (KidsFeed.active()) KidsFeed.schedule(); });
setTimeout(() => { if (KidsFeed.active()) KidsFeed.publish(false); }, 6000);

App.onKfPicked = (ok, name) => KidsFeed.picked(ok, name);
App.onKfWritten = (id, ok) => { const f = KidsFeed.waits[id]; if (f) { delete KidsFeed.waits[id]; f(!!ok); } };
App.onKfHttp = (id, status, body) => { const f = KidsFeed.waits[id]; if (f) { delete KidsFeed.waits[id]; f({ status: Number(status) || 0, body: String(body || '') }); } };
A['kf-setup'] = () => KidsFeed.setup();
A['kf-link'] = () => KidsFeed.linkForm();
A['kf-now'] = async () => {
  UI.toast('Wird verteilt …');
  const ok = await KidsFeed.publish(true);
  UI.toast(ok ? 'Verteilt ✓' : 'Hat nicht geklappt – ist die Cloud-Datei noch da?', { type: ok ? '' : 'err' });
};
A['kf-off'] = async () => {
  if (!(await UI.confirm('Automatisches Verteilen ausschalten? Die Kinder bekommen Neues dann wieder nur als Datei. Die Datei in deiner Cloud kannst du danach löschen.', { danger: true, ok: 'Ausschalten' }))) return;
  KidsFeed.off(); App.refresh(); UI.toast('Ausgeschaltet');
};

// ------------------------------------------------------------------ Schulplan Kids: automatisch abrufen
const KidsAuto = {
  waits: {},
  busy: false,
  lastCfg: '',
  any() { return Kids.nset().auto !== false && Kids.links().some((l) => l.f); },
  native() { return Native.has && typeof window.Android.kfFetch === 'function'; },
  // Der Android-App sagen, welche Links sie im Hintergrund prüfen soll (und mit welchen Schlüsseln)
  register() {
    if (!KidsAuto.native()) return;
    const n = Kids.nset();
    const feeds = {};
    Kids.links().forEach((l) => {
      if (!l.f || n.auto === false) return;
      (feeds[l.f] = feeds[l.f] || []).push({ id: l.id, h: l.h, c: l.c, k: l.k, s: l.s, tag: l.tag, t: (l.data && l.data.teacher) || l.t || '' });
    });
    const cfg = JSON.stringify({ n: { on: !!n.on, msg: !!n.msg, hw: !!n.hw, ex: !!n.ex, news: n.news !== false, g: n.g !== false, quiet: !!n.quiet, qFrom: n.qFrom || '', qTo: n.qTo || '' }, feeds: Object.entries(feeds).map(([url, links]) => ({ url, links })) });
    if (cfg === KidsAuto.lastCfg) return;
    KidsAuto.lastCfg = cfg;
    Native.call('kfSet', cfg);
  },
  async check(force = false) {
    if (!KidsAuto.any() || KidsAuto.busy) return;
    KidsAuto.busy = true;
    try {
      const list = KidsAuto.native() ? await KidsAuto.nativeFetch(force) : await KidsAuto.webFetch();
      for (const r of list || []) if (r && r.ok && r.body) await KidsAuto.apply(r.body);
    } catch (e) {
      console.warn('KidsAuto', e);
    } finally {
      KidsAuto.busy = false;
    }
  },
  nativeFetch(force) {
    return new Promise((res) => {
      const id = 'kfa' + Date.now() + Math.random().toString(36).slice(2, 6);
      KidsAuto.waits[id] = res;
      Native.call('kfFetch', id, !!force);
      setTimeout(() => { if (KidsAuto.waits[id]) { delete KidsAuto.waits[id]; res([]); } }, 90000);
    });
  },
  // Im Browser klappt das nur, wenn der Cloud-Dienst den Abruf erlaubt – sonst bleibt es bei der Datei
  async webFetch() {
    const out = [];
    for (const url of [...new Set(Kids.links().map((l) => l.f).filter(Boolean))]) {
      try {
        const r = await fetch(url, { cache: 'no-store' });
        if (r.ok) out.push({ url, ok: true, body: await r.text() });
      } catch (e) { /* nicht erlaubt oder offline */ }
    }
    return out;
  },
  async apply(body) {
    const o = kfParse(body);
    if (!o || o.schulplan !== 'kids-feed' || !Array.isArray(o.u)) return;
    for (const upd of o.u) {
      const l = Kids.links().find((x) => x.h === upd.h && x.c === upd.c);
      if (!l || (l.upd && upd.at <= l.upd)) continue;
      await Kids.importUpdate(upd, { quiet: true });
    }
  },
  status() {
    if (!KidsAuto.native()) return null;
    try { return JSON.parse(Native.call('kfStatus') || 'null'); } catch (e) { return null; }
  },
  // Bereits in der App gezeigt → keine zweite Benachrichtigung aus dem Hintergrund
  seen(ids) { if (ids.length && KidsAuto.native()) Native.call('kfSeen', JSON.stringify(ids)); },
};
App.onKfData = (id, json) => {
  const f = KidsAuto.waits[id];
  if (!f) return;
  delete KidsAuto.waits[id];
  let list = [];
  try { list = JSON.parse(json || '[]'); } catch (e) { list = []; }
  f(list);
};
A['kf-check'] = async () => {
  UI.toast('Schaue nach …');
  const before = Kids.links().map((l) => l.upd || 0).join();
  await KidsAuto.check(true);
  const st = KidsAuto.status();
  if (before === Kids.links().map((l) => l.upd || 0).join()) UI.toast(st && st.err ? 'Gerade nicht erreichbar – später nochmal' : 'Alles aktuell ✓', { type: st && st.err ? 'err' : '' });
  if (App.path === '/k/links') App.refresh();
};
