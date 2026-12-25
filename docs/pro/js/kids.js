/* Schulplan Kids – die App für Schülerinnen und Schüler.
   Alles nur ansehen: Stundenplan, Hausaufgaben, Unterrichtsthemen, Planung, Klassenarbeiten, Termine,
   die eigenen Noten und Fehlzeiten. Erstellen kann man nur eine Entschuldigung an die Lehrkraft.
   Aktiv nur in der Ausgabe EDITION = 'kids' (js/edition-flag.js). */
'use strict';

const KTYPES = {
  hw: { c: '#0ea5e9', l: 'Hausaufgaben', one: 'Hausaufgabe', i: 'book-open', nav: '/k/hw', part: 'data' },
  ls: { c: '#6366f1', l: 'Unterrichtsstunden', one: 'Unterrichtsstunde', i: 'notebook-pen', nav: '/k/lessons', part: 'data' },
  un: { c: '#8b5cf6', l: 'Planung', one: 'Unterrichtsreihe', i: 'layers', nav: '/k/units', part: 'data' },
  ex: { c: '#f97316', l: 'Klassenarbeiten', one: 'Klassenarbeit', i: 'file-text', nav: '/k/exams', part: 'data' },
  ev: { c: '#14b8a6', l: 'Termine', one: 'Termin', i: 'calendar', nav: '/k/events', part: 'data' },
  ch: { c: '#ef4444', l: 'Stundenplan-Änderungen', one: 'Änderung', i: 'replace', nav: '/k/plan', part: 'data' },
  g: { c: '#d97706', l: 'Noten', one: 'Note', i: 'award', nav: '/k/grades', part: 'me' },
  att: { c: '#64748b', l: 'Fehlzeiten', one: 'Fehlzeit', i: 'user-check', nav: '/k/absence', part: 'me' },
  obs: { c: '#16a34a', l: 'Vermerke', one: 'Vermerk', i: 'thumbs-up', nav: '/k/obs', part: 'me' },
};
const KOBS = { plus: ['Mitarbeit +', '#16a34a', 'thumbs-up'], minus: ['Mitarbeit –', '#dc2626', 'thumbs-down'], ha: ['Hausaufgabe vergessen', '#ea580c', 'book-open'], mat: ['Material vergessen', '#ca8a04', 'backpack'], stoer: ['Unterrichtsstörung', '#be123c', 'megaphone'], lob: ['Lob', '#7c3aed', 'star'] };
const KATT = { f: ['Gefehlt (unentschuldigt)', '#dc2626'], e: ['Gefehlt (entschuldigt)', '#ea580c'], v: ['Verspätet', '#ca8a04'], b: ['Beurlaubt / Schulveranstaltung', '#0891b2'] };
const KCH = { ausfall: 'Entfällt', raum: 'Raumänderung', verlegung: 'Verlegt', vertretung: 'Vertretung', zusatz: 'Zusatzstunde' };

const Kids = {
  on() { return typeof EDITION !== 'undefined' && EDITION === 'kids'; },
  st() {
    if (!S.kids) S.kids = {};
    const k = S.kids;
    k.links = k.links || []; k.seen = k.seen || {}; k.fresh = k.fresh || {}; k.excuses = k.excuses || []; k.done = k.done || {};
    k.read = k.read || {}; k.outbox = k.outbox || []; k.sentMsgs = k.sentMsgs || []; k.ans = k.ans || {};
    return k;
  },
  links() { return Kids.st().links; },
  first() {
    const l = Kids.links().find((x) => x.me && x.me.me && x.me.me.first) || Kids.links()[0];
    if (!l) return S.settings.teacher || '';
    return (l.me && l.me.me && l.me.me.first) || String(l.n || '').split(' ')[0];
  },
  all(type) {
    const part = KTYPES[type] ? KTYPES[type].part : 'data';
    return Kids.links().flatMap((l) => (((l[part] || {})[type]) || []).map((it) => ({ ...it, _l: l, _k: `${l.id}:${type}:${it.id}` })));
  },
  isNew(it) { return !!Kids.st().fresh[it._k]; },
  newBadge(it) { return Kids.isNew(it) ? '<span class="badge red k-new">Neu</span>' : ''; },
  freshCount(type) { const pre = `:${type}:`; return Object.keys(Kids.st().fresh).filter((k) => k.includes(pre)).length; },
  seenType(...types) {
    const f = Kids.st().fresh;
    let ch = false;
    Object.keys(f).forEach((k) => { if (types.some((t) => k.includes(`:${t}:`))) { delete f[k]; ch = true; } });
    if (ch) save();
  },
  teacherOf(it) { const l = it._l; return (l && ((l.data && l.data.teacher) || l.t)) || ''; },
  set() { const l = Kids.links().find((x) => x.data && x.data.set); return (l && l.data.set) || { periods: defaultPeriods(), days: 5 }; },
  periods() { return Kids.set().periods || defaultPeriods(); },
  days() { return Math.max(5, ...Kids.links().map((l) => (l.data && l.data.set && l.data.set.days) || 5)); },
  wtFor(set, date) {
    if (!set || !set.abWeeks || !set.abRef) return null;
    const diff = Math.round(daysBetween(weekStart(set.abRef), weekStart(date)) / 7);
    return ((diff % 2) + 2) % 2 === 0 ? 'A' : 'B';
  },
  holiday(date) { return Kids.all('ev').find((e) => (e.ty === 'ferien' || e.ty === 'feiertag') && date >= e.d && date <= (e.e || e.d)) || null; },
  lessonsOn(date) {
    const d = dow(date);
    if (d >= Kids.days()) return [];
    const list = [];
    Kids.links().forEach((l) => {
      const dt = l.data;
      if (!dt || !dt.tt) return;
      const wt = Kids.wtFor(dt.set, date);
      const teacher = dt.teacher || l.t;
      const mine = dt.tt.filter((t) => t.d === d && (!t.w || !wt || t.w === wt)).map((t) => ({ p: t.p, s: t.s, c: t.c, r: t.r, t: teacher, _l: l, id: l.id + t.id }));
      (dt.ch || []).forEach((ch) => {
        if (ch.d === date) {
          const x = mine.find((y) => y.p === ch.p);
          if (ch.ty === 'ausfall' && x) { x.cancel = ch.n || 'Entfällt'; }
          if (ch.ty === 'raum' && x) { x.room = ch.r; }
          if (ch.ty === 'verlegung' && x) { x.cancel = ch.td ? `Verlegt auf ${fmtDW(ch.td)}${ch.tp != null ? ', ' + (ch.tp + 1) + '. Std.' : ''}` : 'Verlegt'; }
          if ((ch.ty === 'vertretung' || ch.ty === 'zusatz') && ch.p != null) mine.push({ p: ch.p, s: ch.s || KCH[ch.ty], c: '#9333ea', r: ch.r, t: teacher, extra: KCH[ch.ty], note: ch.n, _l: l, id: l.id + ch.id });
        }
        if (ch.ty === 'verlegung' && ch.td === date && ch.tp != null) {
          const orig = dt.tt.find((t) => t.d === dow(ch.d) && t.p === ch.p);
          mine.push({ p: ch.tp, s: ch.s || (orig && orig.s) || 'Verlegte Stunde', c: (orig && orig.c) || '#ca8a04', r: ch.r || (orig && orig.r) || '', t: teacher, extra: 'Verlegt', _l: l, id: l.id + ch.id + 'm' });
        }
      });
      list.push(...mine);
    });
    const hol = Kids.holiday(date);
    if (hol) list.forEach((x) => { x.holiday = hol; });
    return list.sort((a, b) => a.p - b.p);
  },
  topicFor(date, p, l) {
    const it = Kids.all('ls').find((x) => x.d === date && (x.p == null || x.p === p) && (!l || x._l === l));
    return it || null;
  },

  // ---------------------------------------------------------------- Verbinden & Updates
  async connect(text) {
    const o = await KCrypto.uncode('SPK1.', text);
    if (!o || o.v !== 1 || !o.k || !o.s || !o.p) { UI.toast('Dieser Code ist ungültig', { type: 'err' }); return false; }
    const k = Kids.st();
    const tag = await KCrypto.tagOf(o.s);
    let l = k.links.find((x) => x.h === o.h && x.c === o.c);
    const fresh = !l;
    if (!l) { l = { id: uid(), at: Date.now() }; k.links.push(l); }
    Object.assign(l, { h: o.h, c: o.c, k: o.k, s: o.s, tag, mx: o.mx ? 1 : 0, n: o.n || '', cn: o.cn || '', t: o.t || '', sc: o.sc || '', sub: o.sub || '', pub: { kty: 'EC', crv: 'P-256', x: o.p[0], y: o.p[1] } });
    if (o.f) l.f = String(o.f);
    if (!S.settings.teacher && o.n) S.settings.teacher = String(o.n).split(' ')[0];
    save();
    Native.call('vibrate', 60);
    UI.closeAll();
    App.navigate('/k/links', { root: false });
    UI.toast(fresh ? `Verbunden mit ${o.t || 'deiner Lehrkraft'} (${o.cn}) ✓` : 'Verbindung erneuert ✓', { ms: 4000 });
    if (fresh) Kids.afterConnect(l);
    if (l.f && typeof KidsAuto !== 'undefined') { KidsAuto.register(); setTimeout(() => KidsAuto.check(true), 800); }
    return true;
  },
  afterConnect(l) {
    if (l.f) {
      UI.open({
        title: 'Verbunden! 🎉',
        body: `<div class="kx-head"><div class="kx-ic">${icon('circle-check')}</div><div><b>${esc(l.t || 'Deine Lehrkraft')}</b><span>Klasse ${esc(l.cn)}${l.sub ? ' · ' + esc(l.sub) : ''}</span></div></div>
          <p>Neues von deiner Lehrkraft kommt <b>automatisch</b> – mit Benachrichtigung. Das erste Update lädt gerade.</p>`,
        foot: `<button class="btn btn-primary" data-act="k-close">OK</button>`,
      });
      return;
    }
    UI.open({
      title: 'Verbunden! 🎉',
      body: `<div class="kx-head"><div class="kx-ic">${icon('circle-check')}</div><div><b>${esc(l.t || 'Deine Lehrkraft')}</b><span>Klasse ${esc(l.cn)}${l.sub ? ' · ' + esc(l.sub) : ''}</span></div></div>
        <p>Jetzt fehlt nur noch das <b>Klassen-Update</b>: Deine Lehrkraft teilt es als Datei (z. B. in der Klassen-Gruppe). Tippe die Datei an und öffne sie mit ${KIDS_NAME} – oder nutze <b>„Update-Datei öffnen"</b>.</p>`,
      foot: `<button class="btn btn-primary" data-act="k-open-file">${icon('folder-open')}Update-Datei öffnen</button><button class="btn" data-act="k-close">Später</button>`,
    });
  },
  async importUpdate(obj, opts = {}) {
    const quiet = !!opts.quiet;
    const k = Kids.st();
    const l = k.links.find((x) => x.h === obj.h && x.c === obj.c);
    if (!l && quiet) return false;
    if (!l) { UI.toast(`Dieses Update gehört zu ${obj.t || 'einer Lehrkraft'} (${obj.cn || 'Klasse'}). Verbinde dich zuerst mit deinem persönlichen Code.`, { type: 'err', ms: 6000 }); return false; }
    if (!(await Sig.verify(obj, obj.sig, l.pub))) { if (!quiet) UI.toast('Achtung: Dieses Update ist nicht von deiner Lehrkraft unterschrieben und wurde nicht übernommen.', { type: 'err', ms: 6000 }); return false; }
    if (l.upd && obj.at <= l.upd) { if (quiet) return true; UI.toast('Du hast dieses Update schon ✓'); App.navigate('/k', { root: true }); return true; }
    let data, me = null;
    try { data = await KCrypto.open(l.k, obj.d); } catch (e) { if (!quiet) UI.toast('Das Update konnte nicht geöffnet werden. Frag nach einem neuen Code.', { type: 'err', ms: 5000 }); return false; }
    if (obj.s && obj.s[l.tag]) { try { me = await KCrypto.open(l.s, obj.s[l.tag]); } catch (e) { me = null; } }
    const had = !!l.upd;
    const before = Kids.st().fresh;
    l.data = data; l.me = me; l.upd = obj.at; l.got = Date.now(); l.mx = data.mx ? 1 : 0;
    // Link für automatische Updates (fehlt er, verteilt die Lehrkraft nicht mehr automatisch)
    const fBefore = l.f || '';
    if (!l.fat || obj.at >= l.fat) { l.f = obj.f ? String(obj.f) : ''; l.fat = obj.at; }
    // Nachrichten aus Links, die vor diesem Update kamen, stehen jetzt im Update (oder wurden von der Lehrkraft gelöscht)
    if (l.xm) l.xm = l.xm.filter((m) => (m.pat || 0) > obj.at);
    if (l.xd) l.xd = l.xd.filter((d) => (d.pat || 0) > obj.at); // ebenso Lernkarten
    if (typeof KidsAuto !== 'undefined') {
      KidsAuto.seen([...(data.push || []), ...((me && me.push) || [])].map((x) => `${l.h}:${l.c}|${x.i}`));
      if (l.f !== fBefore) setTimeout(() => KidsAuto.register(), 0);
    }
    // Neu oder geändert?
    const keep = new Set();
    let news = 0;
    Object.entries(KTYPES).forEach(([type, t]) => {
      const list = ((t.part === 'me' ? me : data) || {})[type] || [];
      list.forEach((it) => {
        const key = `${l.id}:${type}:${it.id}`;
        const f = String(hashInt(JSON.stringify(it)));
        keep.add(key);
        if (k.seen[key] !== f) { if (had) { before[key] = Date.now(); news++; } k.seen[key] = f; }
      });
    });
    Object.keys(k.seen).forEach((key) => { if (key.startsWith(l.id + ':') && !keep.has(key)) { delete k.seen[key]; delete k.fresh[key]; } });
    const msgIds = new Set([...(data.msg || []), ...((me && me.msg) || []), ...(l.xm || [])].map((m) => `${l.id}:msg:${m.id}`));
    Object.keys(k.read).forEach((key) => { if (key.startsWith(l.id + ':msg:') && !msgIds.has(key)) delete k.read[key]; });
    const newMsgs = Kids.unreadMsgs().filter((m) => m._l === l).length;
    save();
    const parts = Object.keys(KTYPES).map((type) => [type, Kids.freshCount(type)]).filter(([, n]) => n).map(([type, n]) => `${n} ${n === 1 ? KTYPES[type].one : KTYPES[type].l}`);
    if (newMsgs) parts.unshift(plural(newMsgs, 'Nachricht', 'Nachrichten'));
    if (quiet) {
      if (((had && news) || newMsgs) && parts.length) UI.toast(`Neu von ${data.teacher || l.t || 'deiner Lehrkraft'}: ${parts.slice(0, 3).join(', ')}`, { ms: 4500 });
      else if (!had) UI.toast(`Update von ${data.teacher || l.t} geladen ✓`, { ms: 3500 });
      if (App.path.startsWith('/k') && !UI.stack.length) App.refresh();
      if (typeof navBadges === 'function') navBadges();
      return true;
    }
    Native.call('vibrate', 40);
    UI.closeAll();
    App.navigate('/k', { root: true });
    UI.toast(had || newMsgs ? (parts.length ? `Neu: ${parts.slice(0, 3).join(', ')}` : 'Aktualisiert – nichts Neues') : `Update von ${data.teacher || l.t} geladen ✓`, { ms: 4500 });
    if (!me && data.share && data.share.some((x) => x === 'g' || x === 'att')) setTimeout(() => UI.toast('Deine persönlichen Daten fehlen in diesem Update – frag deine Lehrkraft nach einem neuen Code.', { ms: 6000 }), 4600);
    return true;
  },
  async incoming(text) {
    if (/SPM1\./.test(text)) { await Kids.importMsg(text); return; }
    if (/SPK1\./.test(text)) { await Kids.connect(text); return; }
    let obj = null;
    try { obj = JSON.parse(text); } catch (e) { obj = null; }
    if (obj && obj.schulplan === 'kids-update') { await Kids.importUpdate(obj); return; }
    // Die Cloud-Datei der Lehrkraft (alle Klassen) direkt geöffnet
    if (obj && obj.schulplan === 'kids-feed' && Array.isArray(obj.u)) {
      const mine = obj.u.filter((u) => Kids.links().some((l) => l.h === u.h && l.c === u.c));
      if (!mine.length) { UI.toast(`Diese Datei ist von ${obj.t || 'einer Lehrkraft'}. Verbinde dich zuerst mit deinem persönlichen Code.`, { type: 'err', ms: 6000 }); return; }
      for (const u of mine) await Kids.importUpdate(u);
      return;
    }
    if (/SPE1\./.test(text)) { UI.toast('Das ist eine Entschuldigung oder Nachricht an die Lehrkraft – die öffnet deine Lehrkraft in Schulplan.', { ms: 5000 }); return; }
    if (obj && (obj.schulorga || obj.classes)) { UI.toast('Diese Datei ist für die Lehrer-App Schulplan.', { type: 'err', ms: 5000 }); return; }
    UI.toast('Das ist kein Code und kein Update für Schulplan Kids', { type: 'err' });
  },
  // Nachricht per Link, QR-Code oder Einfügen (SPM1.…) – ganz ohne Datei
  async importMsg(text) {
    const p = await KCrypto.uncode('SPM1.', text);
    if (!p || p.schulplan !== 'kids-msg' || p.v !== 1) { UI.toast('Der Nachrichten-Link ist unvollständig. Öffne bitte den ganzen Link.', { type: 'err', ms: 5000 }); return false; }
    const k = Kids.st();
    const l = k.links.find((x) => x.h === p.h && x.c === p.c);
    if (!l) { UI.toast(`Diese Nachricht ist von ${p.t || 'einer Lehrkraft'} (Klasse ${p.cn || '?'}). Verbinde dich zuerst mit deinem persönlichen Code.`, { type: 'err', ms: 6000 }); return false; }
    if (!(await Sig.verify(p, p.sig, l.pub))) { UI.toast('Achtung: Diese Nachricht ist nicht von deiner Lehrkraft unterschrieben und wurde nicht übernommen.', { type: 'err', ms: 6000 }); return false; }
    const got = [], decks = [];
    let broken = false;
    const take = (o, me) => { (o.msg || []).forEach((m) => got.push({ m, me })); (Array.isArray(o.dk) ? o.dk : []).forEach((d) => { const x = KCards.norm(d); if (x) decks.push(x); }); };
    if (p.d) { try { take(await KCrypto.open(l.k, p.d), false); } catch (e) { broken = true; } }
    if (p.s && p.s[l.tag]) { try { take(await KCrypto.open(l.s, p.s[l.tag]), true); } catch (e) { broken = true; } }
    if (!got.length) {
      UI.toast(broken ? 'Die Nachricht konnte nicht geöffnet werden. Frag deine Lehrkraft nach einem neuen Code.' : 'Diese Nachricht ist für andere Kinder deiner Klasse.', { type: broken ? 'err' : '', ms: 5000 });
      return false;
    }
    // Link fürs automatische Verteilen (verschlüsselt; nur, wenn er neuer ist als der bekannte)
    let f = null;
    if (p.fe) { try { const o = await KCrypto.open(l.k, p.fe); if (o && typeof o.f === 'string') f = o.f; } catch (e) { f = null; } }
    if (f !== null && p.at > (l.fat || 0)) {
      const fBefore = l.f || '';
      l.f = f; l.fat = p.at;
      if (l.f !== fBefore && typeof KidsAuto !== 'undefined') setTimeout(() => { KidsAuto.register(); if (l.f) KidsAuto.check(true); }, 0);
    }
    if (p.at > (l.upd || 0)) l.mx = p.mx ? 1 : 0;
    const now = Date.now();
    const has = new Set([...(((l.data || {}).msg) || []), ...(((l.me || {}).msg) || [])].map((m) => m.id));
    l.xm = (l.xm || []).filter((m) => kmsgLive(m) || (m.at || 0) > now - 30 * 86400000);
    // Lernkarten: Ein neuerer Stapel ersetzt den alten, das Gelernte bleibt
    decks.forEach((d) => { const old = (l.xd || []).find((x) => x.i === d.i); if (old && old.pat > p.at) return; l.xd = [...(l.xd || []).filter((x) => x.i !== d.i), { ...d, pat: p.at }]; });
    let added = 0;
    got.forEach(({ m, me }) => {
      const x = { id: String(m.id || ''), ty: KMSG[m.ty] ? m.ty : 'info', t: String(m.t || '').slice(0, 300), x: String(m.x || '').slice(0, 5000), at: Number(m.at) || p.at, ud: String(m.ud || ''), ut: String(m.ut || ''), me, pat: p.at, a: m.a === 'eltern' ? 'eltern' : '', ...(m.q && typeof m.q === 'object' ? { q: m.q } : {}), ...(m.dk ? { dk: String(m.dk).slice(0, 40) } : {}) };
      if (!x.id) return;
      const i = l.xm.findIndex((y) => y.id === x.id);
      if (i < 0 && !has.has(x.id)) added++;
      if (i >= 0) l.xm[i] = x; else l.xm.push(x);
    });
    save();
    Native.call('vibrate', 40);
    UI.closeAll();
    App.navigate('/k/msgs', { root: false });
    const who = (l.data && l.data.teacher) || p.t || l.t || 'deiner Lehrkraft';
    const later = got.filter(({ m }) => (Number(m.at) || 0) > now + 60000);
    if (!added) UI.toast('Du hast diese Nachricht schon ✓');
    else if (later.length === got.length) UI.toast(`Nachricht von ${who} kommt am ${kmsgTime(Math.min(...later.map(({ m }) => Number(m.at))))} – du wirst dann erinnert ✓`, { ms: 5000 });
    else UI.toast(added === 1 ? `Neue Nachricht von ${who} ✓` : `${added} neue Nachrichten von ${who} ✓`, { ms: 4000 });
    if (typeof navBadges === 'function') navBadges();
    return true;
  },
  async openFile() {
    const f = await Files.pick('.json,application/json,text/plain');
    if (!f) return;
    try { Kids.incoming(await Files.readText(f)); } catch (e) { UI.toast('Datei konnte nicht gelesen werden', { type: 'err' }); }
  },
  async paste() {
    const t = await UI.prompt('Code einfügen', { multiline: true, ph: 'Code SPK1…, Nachrichten-Link deiner Lehrkraft oder den Inhalt der Update-Datei hier einfügen', ok: 'Übernehmen' });
    if (t) Kids.incoming(t);
  },

  // ---------------------------------------------------------------- Entschuldigung
  excuseForm() {
    const links = Kids.links();
    if (!links.length) { UI.toast('Verbinde dich zuerst mit deiner Lehrkraft', { type: 'err' }); App.navigate('/k/links'); return; }
    const name = (links[0].me && links[0].me.me && links[0].me.me.n) || links[0].n || '';
    // Am Wochenende gilt die Entschuldigung meist für den nächsten Schultag
    let day = today();
    while (dow(day) >= 5) day = addDays(day, 1);
    const classes = [...new Set(links.map((l) => l.cn))];
    UI.form({
      title: 'Entschuldigung senden',
      submit: 'Senden',
      fields: [
        { type: 'html', html: `<div class="banner">${icon('info')}<div>Deine Lehrkraft bekommt eine Nachricht mit <b>Name und Klasse</b>. Du schickst sie gleich über WhatsApp, Signal, SMS oder E-Mail.</div></div>` },
        { k: 'name', label: 'Wer fehlt?', req: true },
        { k: 'cls', label: 'Klasse', type: 'select', opts: classes.map((c) => ({ v: c, l: c })) },
        { k: 'from', label: 'Von', type: 'date', half: true, req: true },
        { k: 'to', label: 'Bis', type: 'date', half: true },
        { k: 'ps', label: 'Nur einzelne Stunden? (optional)', ph: 'z. B. 1.–3. Stunde' },
        { k: 'r', label: 'Grund (freiwillig)', type: 'select', opts: [{ v: '', l: 'Keine Angabe' }, ...Object.entries(EXCUSE_REASONS).map(([v, l]) => ({ v, l }))] },
        { k: 'n', label: 'Nachricht an die Lehrkraft (optional)', type: 'textarea', rows: 2, ph: 'z. B. Max hat Fieber und bleibt zu Hause.' },
        { k: 'to_l', label: 'An wen?', type: 'multi', opts: links.map((l) => ({ v: l.id, l: `${l.t || 'Lehrkraft'} · ${l.cn}${l.sub ? ' (' + l.sub + ')' : ''}` })) },
        { k: 'by', label: 'Name eines Elternteils', req: true, ph: 'z. B. Anna Muster', hint: 'Bei Kindern unter 18 schicken Eltern die Entschuldigung.' },
        { k: 'ok', label: 'Ich bin erziehungsberechtigt oder volljährig', type: 'switch' },
      ],
      values: { name, cls: classes[0], from: day, to: day, to_l: links.map((l) => l.id), r: '', by: typeof Account !== 'undefined' && Account.get() && Account.get().role === 'eltern' ? Account.name() : '' },
      onSave: async (v) => {
        if (!v.ok) { UI.toast('Bitte bestätige, dass du erziehungsberechtigt oder volljährig bist', { type: 'err' }); return false; }
        if (v.to && v.to < v.from) { UI.toast('„Bis" liegt vor „Von"', { type: 'err' }); return false; }
        const targets = links.filter((l) => (v.to_l || []).includes(l.id));
        if (!targets.length) { UI.toast('Bitte wähle mindestens eine Lehrkraft', { type: 'err' }); return false; }
        const x = { id: uid(), name: v.name.trim(), cls: v.cls, from: v.from, to: v.to || v.from, ps: v.ps.trim(), r: v.r, n: v.n.trim(), by: v.by.trim(), at: Date.now() };
        const codes = [];
        for (const l of targets) codes.push(`SPE1.${l.h}.${l.c}.${l.tag}.${await KCrypto.seal(l.s, x)}`);
        const range = x.to !== x.from ? `von ${fmtDW(x.from)} bis ${fmtDW(x.to)}` : `am ${fmtDL(x.from)}`;
        const link = Kids.link(codes, targets);
        const msg = `📝 Entschuldigung (${KIDS_NAME})\n${x.name} aus der Klasse ${x.cls} kann ${range}${x.ps ? ' (' + x.ps + ')' : ''} nicht am Unterricht teilnehmen.\nGesendet von: ${x.by}\n\nFür die Lehrkraft – öffnet sich direkt in Schulplan (die Angaben sind verschlüsselt):\n${link}`;
        Kids.st().excuses.unshift({ ...x, teachers: targets.map((l) => l.t || 'Lehrkraft'), sent: Date.now(), text: msg, link, links: targets.map((l) => l.id) });
        save();
        setTimeout(() => {
          App.navigate('/k/excuse');
          Kids.shareSheet({ title: 'Entschuldigung senden', subject: `Entschuldigung: ${x.name}`, sub: range.replace(/^am /, ''), icon: 'mail-check', color: '#16a34a', text: msg, link, targets, shareTitle: 'Entschuldigung', mailSubject: `Entschuldigung: ${x.name}, Klasse ${x.cls}` });
        }, 250);
        return true;
      },
    });
  },

  // ---------------------------------------------------------------- Nachrichten der Lehrkräfte
  allMsgs() {
    return Kids.links().flatMap((l) => {
      const base = [
        ...(((l.data || {}).msg) || []).map((m) => ({ ...m, _me: false })),
        ...(((l.me || {}).msg) || []).map((m) => ({ ...m, _me: true })),
      ];
      const ids = new Set(base.map((m) => m.id));
      const extra = (l.xm || []).filter((m) => !ids.has(m.id)).map((m) => ({ ...m, _me: !!m.me }));
      return [...base, ...extra].map((m) => ({ ...m, _l: l, _k: `${l.id}:msg:${m.id}` }));
    });
  },
  msgs() { const now = Date.now(); return sortBy(Kids.allMsgs().filter((m) => (m.at || 0) <= now), (m) => -(m.at || 0)); },
  unreadMsgs() { const r = Kids.st().read; return Kids.msgs().filter((m) => kmsgLive(m) && !r[m._k]); },
  readMsgs(list) { const r = Kids.st().read; let ch = false; list.forEach((m) => { if (!r[m._k]) { r[m._k] = Date.now(); ch = true; } }); if (ch) save(); },
  // Sprechzeiten der Lehrkraft (Mo–Fr): 0 = gerade erreichbar, sonst Beginn der nächsten Sprechzeit
  contact(links) { const l = (links || Kids.links()).find((x) => x.data && x.data.ct); return l ? { ...l.data.ct, who: l.data.teacher || l.t } : null; },
  nextContact(ct) {
    const td = today();
    for (let i = 0; i < 9; i++) {
      const d = addDays(td, i);
      if (dow(d) >= 5) continue;
      const a = dateTimeMs(d, ct.f), b = dateTimeMs(d, ct.t);
      if (Date.now() < b) return Date.now() >= a ? 0 : a;
    }
    return 0;
  },
  parent() { return typeof Account !== 'undefined' && !!Account.get() && Account.get().role === 'eltern'; },
  // Link zur Landeseite – öffnet die Nachricht direkt in Schulplan (mehrere Lehrkräfte: Codes mit „~“ getrennt)
  // Arbeitet die Lehrkraft mit Schulplan Max, steht „MAX“ am Ende: Dann öffnet die Seite Schulplan Max
  link(codes, links = []) { return (typeof UPD_SITE !== 'undefined' ? UPD_SITE : 'https://superali99-tech.github.io/Schul-Organisation-App/') + 'k/#' + codes.join('~') + (links.length && links.every((l) => l.mx) ? '~MAX' : ''); },
  openMail(href) { window.location.href = href; },
  box: 'in',
  boxNext: '',
  msgForm(o = {}) {
    const links = Kids.links();
    if (!links.length) { UI.toast('Verbinde dich zuerst mit deiner Lehrkraft', { type: 'err' }); App.navigate('/k/links'); return; }
    const me = (links[0].me && links[0].me.me) || {};
    const par = Kids.parent();
    const ct = Kids.contact(links);
    const next = ct ? Kids.nextContact(ct) : 0;
    const dflt = new Date(next || Date.now() + 3600000);
    const to = (o.to || []).filter((id) => links.some((l) => l.id === id));
    UI.form({
      title: o.title || 'Neue Nachricht',
      submit: 'Weiter',
      fields: [
        ct ? { type: 'html', html: `<div class="banner">${icon('clock')}<div>${esc(ct.who || 'Deine Lehrkraft')} liest Nachrichten <b>Mo–Fr ${esc(ct.f)}–${esc(ct.t)} Uhr</b>.${next ? ' Gerade ist keine Sprechzeit – plane die Nachricht einfach für später.' : ''}</div></div>` } : null,
        { k: 'to_l', label: 'An', type: 'multi', opts: links.map((l) => ({ v: l.id, l: `${l.t || 'Lehrkraft'} · ${l.cn}${l.sub ? ' (' + l.sub + ')' : ''}` })) },
        { k: 's', label: 'Betreff', ph: 'Worum geht es? (freiwillig)', maxlength: 160 },
        { k: 'n', label: 'Nachricht', type: 'textarea', rows: 5, req: true, ph: 'z. B. Ich habe eine Frage zur Hausaufgabe …' },
        { k: 'ro', label: 'Ich schreibe als', type: 'seg', opts: [{ v: 'kind', l: 'Schüler:in', i: 'smile' }, { v: 'eltern', l: 'Elternteil', i: 'users' }] },
        { k: 'by', label: 'Dein Name', req: true, ph: 'Dein Name oder der Name eines Elternteils' },
        { k: 'when', label: 'Wann soll die Lehrkraft sie bekommen?', type: 'seg', opts: [{ v: 'now', l: 'Jetzt', i: 'send' }, { v: 'later', l: 'Später', i: 'clock' }] },
        { k: 'd', label: 'Datum', type: 'date', half: true, if: 'when=later' },
        { k: 't', label: 'Uhrzeit', type: 'time', half: true, if: 'when=later' },
        { type: 'html', if: 'when=later', html: '<p class="muted small" style="margin:0 2px">Zur gewählten Zeit erinnert dich die App – dann schickst du die Nachricht mit einem Tipp ab.</p>' },
      ],
      values: { to_l: to.length ? to : links.map((l) => l.id), s: o.s || '', n: '', ro: par ? 'eltern' : 'kind', by: (par && Account.name()) || me.n || Kids.first() || '', when: next ? 'later' : 'now', d: iso(dflt), t: `${pad2(dflt.getHours())}:${pad2(dflt.getMinutes())}` },
      onSave: async (v) => {
        const targets = links.filter((l) => (v.to_l || []).includes(l.id));
        if (!targets.length) { UI.toast('Bitte wähle mindestens eine Lehrkraft', { type: 'err' }); return false; }
        const ro = v.ro === 'eltern' ? 'eltern' : 'kind';
        const x = { id: uid(), kind: 'msg', name: me.n || v.by.trim(), cls: targets[0].cn, t: String(v.s || '').replace(/\s+/g, ' ').trim().slice(0, 160), n: v.n.trim().slice(0, 2000), by: v.by.trim(), ro, at: Date.now() };
        const out = { id: x.id, x, links: targets.map((l) => l.id), teachers: targets.map((l) => l.t || 'Lehrkraft'), when: 0 };
        if (v.when === 'later') {
          if (!v.d || !v.t) { UI.toast('Bitte Datum und Uhrzeit angeben', { type: 'err' }); return false; }
          out.when = dateTimeMs(v.d, v.t);
          if (out.when > Date.now() + 60000) {
            Kids.st().outbox.push(out); save();
            UI.toast(`Geplant für ${kmsgTime(out.when)} – die App erinnert dich dann ✓`, { ms: 4500 });
            setTimeout(() => App.navigate('/k/msgs'), 300);
            return true;
          }
        }
        setTimeout(() => Kids.sendMsg(out), 250);
        return true;
      },
    });
  },
  async sendMsg(o) {
    const k = Kids.st();
    const targets = Kids.links().filter((l) => o.links.includes(l.id));
    if (!targets.length) { UI.toast('Die Verbindung zu dieser Lehrkraft gibt es nicht mehr', { type: 'err' }); return; }
    const x = o.x;
    x.at = Date.now();
    const codes = [];
    for (const l of targets) codes.push(`SPE1.${l.h}.${l.c}.${l.tag}.${await KCrypto.seal(l.s, x)}`);
    const link = Kids.link(codes, targets);
    const kid = x.name && x.name !== x.by ? x.name : '';
    const from = x.ro === 'eltern' ? `${x.by} (${kid ? 'Eltern von ' + kid : 'Elternteil'})` : `${x.by}${kid ? ' für ' + kid : ''}`;
    const text = `💬 Nachricht (${KIDS_NAME})\nVon ${from}, Klasse ${x.cls}, an ${o.teachers.join(', ')}${x.t ? `\nBetreff: ${x.t}` : ''}\n\n${x.n}\n\nFür die Lehrkraft – öffnet sich direkt in Schulplan:\n${link}`;
    k.outbox = k.outbox.filter((y) => y.id !== o.id);
    k.sentMsgs.unshift({ id: o.id, t: x.t || '', n: x.n, ro: x.ro || '', teachers: o.teachers, links: o.links, at: Date.now(), text, link });
    k.sentMsgs = k.sentMsgs.slice(0, 40);
    save();
    Kids.boxNext = 'sent';
    UI.closeAll();
    if (App.path !== '/k/msgs') App.navigate('/k/msgs'); else App.refresh();
    Kids.boxNext = '';
    setTimeout(() => Kids.shareSheet({ title: 'Nachricht senden', subject: x.t || 'Nachricht', sub: 'An ' + o.teachers.join(', '), text, link, targets, shareTitle: 'Nachricht an die Lehrkraft', mailSubject: x.t ? `${x.t} (${KIDS_NAME})` : `Nachricht von ${x.by} (${KIDS_NAME})` }), 150);
  },
  // An die Lehrkraft senden: per E-Mail (wenn sie ihre Adresse teilt), teilen (WhatsApp, Signal …) oder Link kopieren
  shareSheet(o) {
    const desk = !!window.SCHULPLAN_DESKTOP || (!Native.has && !navigator.share);
    const targets = o.targets || [];
    const mails = [...new Set(targets.map((l) => String((l.data && l.data.em) || '').trim()).filter((e) => /^[^@\s,;?&]+@[^@\s,;?&]+\.[^@\s,;?&]+$/.test(e)))];
    const names = targets.map((l) => (l.data && l.data.teacher) || l.t || 'Lehrkraft').join(', ') || 'Deine Lehrkraft';
    const row = (x, ic, t, sub, col) => `<button type="button" class="li" data-x="${x}"><div class="li-ic set-ic" style="--lc:${col}">${icon(ic)}</div><div class="li-main"><div class="li-t">${esc(t)}</div>${sub ? `<div class="li-s">${esc(sub)}</div>` : ''}</div>${icon('chevron-right', 'chev')}</button>`;
    const mail = row('mail', 'mail', mails.length ? `Per E-Mail an ${names}` : 'Per E-Mail', mails.length ? mails.join(', ') : 'Mit deinem E-Mail-Programm', '#0ea5e9');
    UI.open({
      title: o.title, cls: 'km-sheet ks-sheet',
      body: `<div class="km-prev" style="--mc:${o.color || '#0ea5e9'}"><span class="km-ic">${icon(o.icon || 'send')}</span><div><b>${esc(o.subject)}</b>${o.sub ? `<small>${esc(o.sub)}</small>` : ''}</div></div>
        <p class="text2 small km-how">So kommt sie an: Schick sie, wie ihr sonst schreibt. ${esc(names)} tippt auf den Link und hat sie sofort in Schulplan.</p>
        <div class="card pad0 km-ways"><div class="list">
          ${mails.length ? mail : ''}
          ${row('share', desk ? 'copy' : 'share-2', desk ? 'Nachricht kopieren' : 'Teilen', desk ? 'Dann in WhatsApp, Signal, Teams oder eine E-Mail einfügen' : 'WhatsApp, Signal, SMS, E-Mail …', '#16a34a')}
          ${mails.length ? '' : mail}
          ${row('copy', 'link', 'Nur den Link kopieren', '', '#64748b')}
        </div></div>
        <p class="muted small km-safe">${icon('lock')}<span>Verschlüsselt – nur ${targets.length > 1 ? 'deine Lehrkräfte können' : 'deine Lehrkraft kann'} sie in Schulplan öffnen.</span></p>`,
      foot: `<button class="btn btn-primary" data-x="ok">${icon('check')}Fertig</button>`,
      onMount: (el, mm) => {
        el.addEventListener('click', (e) => {
          const b = e.target.closest('[data-x]');
          if (!b) return;
          const x = b.dataset.x;
          if (x === 'ok') mm.close();
          else if (x === 'share') Files.share(o.shareTitle || o.title, o.text);
          else if (x === 'copy') Files.copy(o.link || o.text);
          else if (x === 'mail') {
            const head = `mailto:${mails.join(',')}?subject=${encodeURIComponent(o.mailSubject || o.subject)}&body=`;
            let href = head + encodeURIComponent(o.text);
            if (href.length > 1900) { Files.copy(o.text); href = head + encodeURIComponent('Die Nachricht mit dem Link ist kopiert – bitte hier einfügen.'); }
            Kids.openMail(href);
          }
        });
      },
    });
  },

  // ---------------------------------------------------------------- Benachrichtigungen
  nset() {
    const d = { on: true, auto: true, msg: true, news: true, g: true, hw: true, hwTime: '17:00', ex: true, cards: true, cardsTime: '16:30', lesson: false, lessonMin: 5, brief: false, briefTime: '06:45', quiet: true, qFrom: '20:00', qTo: '07:00' };
    S.settings.knotif = Object.assign(d, S.settings.knotif || {});
    return S.settings.knotif;
  },
  // In der Ruhezeit nichts zeigen – auf das Ende der Ruhezeit verschieben
  adjust(ms) {
    const n = Kids.nset();
    const f = tmin(n.qFrom), t = tmin(n.qTo);
    if (!n.quiet || f == null || t == null || f === t) return ms;
    const d = new Date(ms);
    const m = d.getHours() * 60 + d.getMinutes();
    const quiet = f < t ? m >= f && m < t : m >= f || m < t;
    if (!quiet) return ms;
    return dateTimeMs(f > t && m >= f ? addDays(iso(d), 1) : iso(d), n.qTo);
  },
  reminders() {
    const out = [];
    const n = Kids.nset();
    if (!n.on) return out;
    const nowMs = Date.now();
    const add = (id, time, title, text, route, quiet = true) => { const t = quiet ? Kids.adjust(time) : time; if (t > nowMs && t < nowMs + 30 * 86400000) out.push({ code: hashInt('k' + id), time: t, title, text, route }); };
    const k = Kids.st();
    const td = today();
    if (n.msg) Kids.allMsgs().forEach((m) => { if (m.at > nowMs && kmsgLive(m, m.at)) add('m' + m._k, m.at, `${kmsgType(m).l}: ${m.t}`, [m._l.t || 'Deine Lehrkraft', kmsgBody(m)].filter(Boolean).join(' – ').slice(0, 160), '/k/msgs'); });
    if (n.msg && typeof KAsk !== 'undefined') KAsk.reminders(add);
    if (n.cards) KCards.reminders(add, n);
    if (n.hw) Kids.all('hw').forEach((h) => { if (h.due && !k.done[h._k]) add('hw' + h._k, dateTimeMs(addDays(h.due, -1), n.hwTime || '17:00'), `Morgen fällig: ${h.s || 'Hausaufgabe'}`, h.t, '/k/hw'); });
    if (n.ex) Kids.all('ex').forEach((e) => {
      add('ex' + e._k, dateTimeMs(addDays(e.d, -3), '16:00'), `In 3 Tagen: ${e.t}`, `${e.s || ''} – jetzt lernen lohnt sich!`, '/k/exams');
      add('ex1' + e._k, dateTimeMs(addDays(e.d, -1), '17:00'), `Morgen: ${e.t}`, `${e.s || ''} – du schaffst das! 💪`, '/k/exams');
    });
    if (n.lesson || n.brief) {
      const per = Kids.periods();
      for (let i = 0; i < 7; i++) {
        const d = addDays(td, i);
        if (Kids.holiday(d)) continue;
        const ls = Kids.lessonsOn(d).filter((x) => !x.cancel);
        if (!ls.length) continue;
        if (n.brief) {
          const f = ls[0], p = per[f.p] || {};
          const due = Kids.all('hw').filter((h) => h.due === d && !k.done[h._k]).length;
          const ex = Kids.all('ex').filter((x) => x.d === d);
          add('b' + d, dateTimeMs(d, n.briefTime || '06:45'), `Heute: ${plural(ls.length, 'Stunde', 'Stunden')}${ex.length ? ' · ' + ex[0].t : ''}`, [`${f.p + 1}. Stunde${p.s ? ' um ' + p.s : ''}: ${f.s || 'Unterricht'}`, due ? plural(due, 'Hausaufgabe', 'Hausaufgaben') + ' fällig' : ''].filter(Boolean).join(' · '), '/k', false);
        }
        if (n.lesson) ls.forEach((x) => {
          const p = per[x.p] || {};
          if (!p.s) return;
          add('l' + d + x.p + x.id, dateTimeMs(d, p.s) - (n.lessonMin || 0) * 60000, `${n.lessonMin ? 'Gleich' : 'Jetzt'}: ${x.s || 'Unterricht'}`, [x.room || x.r ? 'Raum ' + (x.room || x.r) : '', `${p.s}–${p.e}`, x.extra || ''].filter(Boolean).join(' · '), '/k/plan', false);
        });
      }
    }
    k.outbox.forEach((o) => add('o' + o.id, o.when, 'Nachricht jetzt senden', `An ${o.teachers.join(', ')}: ${o.x.n.slice(0, 90)}`, '/k/msgs', false));
    return out;
  },

  // ---------------------------------------------------------------- Startbildschirm-Widgets (gleiches Format wie in der Lehrer-App)
  widgetData() {
    const td = today();
    const per = Kids.periods();
    const k = Kids.st();
    const days = {};
    for (let i = 0; i < 8; i++) {
      const d = addDays(td, i);
      days[d] = Kids.lessonsOn(d).filter((x) => !x.holiday).map((x) => {
        const p = per[x.p] || {};
        return { p: x.p, s: p.s || '', e: p.e || '', t: (x.extra && x.extra !== 'Verlegt' ? x.extra + ' · ' : '') + (x.s || 'Unterricht'), r: x.room || x.r || '', x: x.cancel ? 1 : 0, c: x.c || '#ea580c' };
      }).filter((x) => x.s);
    }
    const open = sortBy(Kids.all('hw').filter((h) => !k.done[h._k] && (!h.due || h.due >= addDays(td, -3))), (h) => h.due || '9999');
    const tasks = open.slice(0, 10).map((h) => ({ t: h.t, d: h.due || '', p: h.due && h.due <= addDays(td, 1) ? 1 : 0, k: h.s || '' }));
    const agenda = [];
    const end = addDays(td, 28);
    Kids.all('ex').forEach((e) => { if (e.d >= td && e.d <= end) agenda.push({ d: e.d, t: e.t, s: [e.s, e.k].filter(Boolean).join(' · '), c: '#f97316' }); });
    Kids.all('ev').forEach((e) => {
      if ((e.e || e.d) < td || e.d > end) return;
      const t = EVENT_TYPES[e.ty] || EVENT_TYPES.termin;
      agenda.push({ d: e.d < td ? td : e.d, t: e.t, s: [e.tm ? e.tm + ' Uhr' : t.l, e.pl].filter(Boolean).join(' · '), c: t.c });
    });
    agenda.sort((a, b) => (a.d < b.d ? -1 : a.d > b.d ? 1 : 0));
    return { v: 1, day: td, school: '', days, tasks, taskCount: open.length, agenda: agenda.slice(0, 12) };
  },
  syncReminders: debounce(() => {
    if (Native.has) Native.call('syncReminders', JSON.stringify(Kids.reminders()));
    if (typeof KidsAuto !== 'undefined') KidsAuto.register();
  }, 1500),

  // ---------------------------------------------------------------- Start
  boot() {
    const st = S.settings;
    Kids.st();
    if (!st.kidsInit) { st.kidsInit = true; st.themeColor = 'koralle'; st.startTab = '/k'; save(); applyTheme(); }
    st.startTab = '/k';
    document.body.classList.add('edition-kids');
    document.title = KIDS_NAME;
    const nav = $('#bottomnav');
    const items = [['/k', 'k', 'house', 'Heute'], ['/k/plan', 'kplan', 'calendar-days', 'Stundenplan'], ['/k/hw', 'khw', 'book-open', 'Aufgaben'], ['/k/grades', 'kgrades', 'award', 'Noten'], ['/k/more', 'kmore', 'layout-grid', 'Mehr']];
    nav.innerHTML = items.map(([nv, tab, ic, l]) => `<button data-nav="${nv}" data-root data-tab="${tab}"><span class="nav-ic">${icon(ic)}</span><span class="nav-l">${l}</span></button>`).join('');
    const hash = decodeURIComponent((location.hash || '').slice(1));
    const msgIn = !Native.has && /SPM1\./.test(hash) ? hash : '';
    if (msgIn) { try { history.replaceState(null, '', location.pathname + location.search); } catch (e) { /* egal */ } }
    App.stack = !Native.has && !msgIn && hash.startsWith('/k/') && App.match(hash) ? ['/k', hash] : ['/k'];
    $('#view').addEventListener('scroll', () => $('#topbar').classList.toggle('scrolled', $('#view').scrollTop > 4), { passive: true });
    App.render();
    setTimeout(() => Native.call('appReady'), 0);
    setTimeout(() => { if (typeof Consent !== 'undefined') Consent.boot(); }, 120);
    if (!Lock.unlockedOnce) Lock.maybeLock(true);
    const incoming = Native.has ? Native.call('getIncoming') : '';
    if (incoming) setTimeout(() => App.onIncoming(incoming), 400);
    else if (msgIn && Kids.links().length) setTimeout(() => App.onIncoming(msgIn), 600);
    else if (!st.onboarded) setTimeout(() => Kids.onboarding(), 300);
    if (msgIn && !Kids.links().length) setTimeout(() => UI.toast('Diese Nachricht kannst du lesen, sobald du mit deiner Lehrkraft verbunden bist – mit deinem persönlichen Code.', { ms: 6500 }), 900);
    Store.onSave(Kids.syncReminders);
    setTimeout(() => Kids.syncReminders(), 600);
    if (typeof KidsAuto !== 'undefined') {
      setTimeout(() => KidsAuto.check(true), 2000);
      setInterval(() => { if (!document.hidden && !Lock.active) KidsAuto.check(false); }, 5 * 60000);
      App.onKidsResume = () => setTimeout(() => KidsAuto.check(false), 700);
    }
    setTimeout(() => Update.check(true), 1200);
    setInterval(() => { if ((App.path === '/k' || App.path === '/k/plan') && !UI.stack.length && !document.hidden) App.refresh(); }, 60000);
  },
  onboarding() {
    const st = S.settings;
    UI.open({
      title: '', noHead: true, cls: 'onboarding',
      body: `<div class="ob"><div class="ob-logo kids-ob">${icon('smile')}</div><h2>Willkommen bei ${KIDS_NAME}</h2>
        <p class="muted">Deine Schule in der Hosentasche: sehen, was ansteht – ohne Zettelchaos.</p>
        <div class="ob-feat">
          <div>${icon('calendar-days')}Stundenplan</div><div>${icon('book-open')}Hausaufgaben</div>
          <div>${icon('award')}Deine Noten</div><div>${icon('notebook-pen')}Neue Themen</div>
          <div>${icon('file-text')}Klassenarbeiten</div><div>${icon('mail')}Entschuldigung</div>
        </div></div>
        <form class="form" onsubmit="return false">
          <label class="field"><span>Dein Vorname</span><input name="first" placeholder="z. B. Mia" value="${esc(st.teacher || '')}"></label>
          <label class="cg-check"><input type="checkbox" name="cterms"><span>Ich akzeptiere die <a class="lk" data-legal="terms">Nutzungsbedingungen</a>.</span></label>
          <label class="cg-check"><input type="checkbox" name="cpriv"><span>Ich habe die <a class="lk" data-legal="privacy">Datenschutzerklärung</a> gelesen – unter 16 Jahren zusammen mit meinen Eltern.</span></label>
          <div class="inv-err small" id="ob-err" hidden>Bitte setze beide Haken – frag sonst deine Eltern.</div>
        </form>`,
      foot: `<button class="btn btn-primary btn-block" data-ob="start">Los geht's</button>`,
      onMount: (el, m) => {
        el.querySelector('[data-ob="start"]').addEventListener('click', () => {
          const f = el.querySelector('form');
          if (!(f.cterms.checked && f.cpriv.checked)) { el.querySelector('#ob-err').hidden = false; return; }
          st.teacher = f.first.value.trim(); st.onboarded = true; Consent.set('base'); save(); m.close(); App.refresh();
        });
      },
      onClose: () => { if (!st.onboarded) { st.onboarded = true; save(); } setTimeout(() => Consent.boot(), 200); },
    });
  },
};

A['k-open-file'] = () => { UI.closeAll(); Kids.openFile(); };
A['k-paste'] = () => { UI.closeAll(); Kids.paste(); };
A['k-scan'] = () => { UI.closeAll(); Team.scan('Halte die Kamera auf den QR-Code von deiner Lehrkraft.'); };
A['k-close'] = () => UI.closeTop();
A['k-excuse'] = () => Kids.excuseForm();
A['k-msg'] = () => Kids.msgForm();
A['k-box'] = (el) => { Kids.box = el.dataset.f === 'sent' ? 'sent' : 'in'; App.refresh(); };
A['k-reply'] = (el) => {
  const m = Kids.allMsgs().find((x) => x._k === el.dataset.k);
  if (!m) return;
  Kids.msgForm({ to: [m._l.id], s: ('Re: ' + String(m.t || '').replace(/^((re|aw):\s*)+/i, '')).slice(0, 160), title: 'Antworten' });
};
A['k-sent'] = (el) => {
  const k = Kids.st();
  const x = k.sentMsgs.find((y) => y.id === el.dataset.id);
  if (!x) return;
  UI.open({
    title: x.t || 'Gesendete Nachricht',
    body: `<div class="kx-head"><div class="kx-ic">${icon('mail-check')}</div><div><b>An ${esc(x.teachers.join(', '))}</b><span>${esc(kmsgTime(x.at))}${x.ro === 'eltern' ? ' · als Elternteil' : ''}</span></div></div><div class="card kx-msg"><p>${nl2br(x.n)}</p></div>`,
    foot: `${x.text ? `<button class="btn btn-primary" data-x="again">${icon('share-2')}Nochmal senden</button>` : ''}<button class="btn btn-ghost" data-x="del">${icon('trash-2')}Löschen</button>`,
    onMount: (sheet, m) => sheet.addEventListener('click', (e) => {
      const b = e.target.closest('[data-x]');
      if (!b) return;
      if (b.dataset.x === 'again') {
        m.close();
        setTimeout(() => Kids.shareSheet({ title: 'Nochmal senden', subject: x.t || 'Nachricht', sub: 'An ' + x.teachers.join(', '), text: x.text, link: x.link || '', targets: Kids.links().filter((l) => (x.links || []).includes(l.id)), shareTitle: 'Nachricht an die Lehrkraft', mailSubject: x.t ? `${x.t} (${KIDS_NAME})` : `Nachricht (${KIDS_NAME})` }), 250);
      } else if (b.dataset.x === 'del') {
        const i = k.sentMsgs.indexOf(x);
        k.sentMsgs.splice(i, 1); save(); m.close(); App.refresh();
        UI.toast('Gelöscht', { undo: () => { k.sentMsgs.splice(Math.max(0, i), 0, x); save(); App.refresh(); } });
      }
    }),
  });
};
A['k-ex-again'] = (el) => {
  const x = Kids.st().excuses.find((y) => y.id === el.dataset.id);
  if (x && x.text) Kids.shareSheet({ title: 'Entschuldigung senden', subject: `Entschuldigung: ${x.name}`, sub: excuseRange(x), icon: 'mail-check', color: '#16a34a', text: x.text, link: x.link || '', targets: Kids.links().filter((l) => (x.links || []).includes(l.id)), shareTitle: 'Entschuldigung', mailSubject: `Entschuldigung: ${x.name}, Klasse ${x.cls}` });
};
A['k-out-send'] = (el) => { const o = Kids.st().outbox.find((x) => x.id === el.dataset.id); if (o) Kids.sendMsg(o); };
A['k-out-del'] = async (el) => {
  if (!(await UI.confirm('Diese geplante Nachricht löschen?', { danger: true, ok: 'Löschen' }))) return;
  const k = Kids.st(); k.outbox = k.outbox.filter((x) => x.id !== el.dataset.id); save(); App.refresh();
};
A['k-nset'] = (el) => {
  const n = Kids.nset();
  const key = el.dataset.k;
  n[key] = el.type === 'checkbox' ? el.checked : key === 'lessonMin' ? Number(el.value) : el.value;
  if (key === 'on' && el.checked && typeof requestNotifPermission === 'function') requestNotifPermission();
  save(); App.refresh();
};
A['k-ntest'] = () => {
  const list = Kids.reminders();
  list.push({ code: 1999999998, time: Date.now() + 5000, title: KIDS_NAME, text: 'Test: Benachrichtigungen funktionieren! 🎉', route: '/k/notify' });
  if (Native.has) { Native.call('syncReminders', JSON.stringify(list)); UI.toast('Benachrichtigung kommt in 5 Sekunden'); } else UI.toast('Nur in der Android-App verfügbar');
};
A['k-done'] = (el) => {
  const k = Kids.st();
  if (k.done[el.dataset.k]) delete k.done[el.dataset.k]; else { k.done[el.dataset.k] = Date.now(); Native.call('vibrate', 30); }
  save(); App.refresh();
};
A['k-unlink'] = async (el) => {
  const k = Kids.st();
  const l = k.links.find((x) => x.id === el.dataset.id);
  if (!l || !(await UI.confirm(`Verbindung mit ${esc(l.t || 'Lehrkraft')} (${esc(l.cn)}) entfernen? Die Daten dieser Lehrkraft werden von diesem Gerät gelöscht.`, { danger: true, ok: 'Entfernen' }))) return;
  k.links = k.links.filter((x) => x.id !== l.id);
  Object.keys(k.seen).forEach((key) => { if (key.startsWith(l.id + ':')) { delete k.seen[key]; delete k.fresh[key]; delete k.done[key]; } });
  Object.keys(k.read).forEach((key) => { if (key.startsWith(l.id + ':')) delete k.read[key]; });
  KCards.forget(l.id);
  k.outbox.forEach((o) => { o.links = o.links.filter((x) => x !== l.id); });
  k.outbox = k.outbox.filter((o) => o.links.length);
  save(); App.refresh(); UI.toast('Verbindung entfernt');
};
A['k-wipe'] = async () => {
  if (!(await UI.confirm('Alle Daten von Schulplan Kids auf diesem Gerät löschen? Verbindungen, Noten und gesendete Entschuldigungen sind dann weg.', { danger: true, ok: 'Alles löschen' }))) return;
  const signed = typeof Account !== 'undefined' && Account.signedIn();
  Store.replace({});
  S.settings.onboarded = signed;
  if (signed) Account.applyProfile();
  Store.save.flush();
  location.reload();
};
A['k-theme'] = (el) => { S.settings.theme = el.dataset.v; save(); applyTheme(); App.refresh(); };
A['k-color'] = (el) => { S.settings.themeColor = el.dataset.v; save(); applyTheme(); App.refresh(); };

// ------------------------------------------------------------------ Bausteine
function kEmptyConnect() {
  return `<div class="kids-welcome"><div class="kw-ic">${icon('link')}</div><h2>Verbinde dich mit deiner Lehrkraft</h2>
    <p>Du bekommst von deiner Lehrkraft einen <b>persönlichen QR-Code</b> (auf Papier oder als Nachricht an deine Eltern).</p>
    <div class="kw-btns"><button class="btn btn-primary btn-lg" data-act="k-scan">${icon('scan-line')}QR-Code scannen</button>
    <button class="btn" data-act="k-paste">${icon('clipboard-paste')}Code einfügen</button></div></div>`;
}
function kLessonRow(x, date, nm) {
  const per = Kids.periods()[x.p] || {};
  const s = tmin(per.s), e = tmin(per.e);
  const isToday = date === today();
  const state = isToday && s != null ? (nm >= e ? 'past' : nm >= s ? 'now' : '') : '';
  const topic = Kids.topicFor(date, x.p, x._l);
  const badges = [];
  if (x.cancel) badges.push(`<span class="badge red">${icon('ban')}${esc(x.cancel)}</span>`);
  if (x.room) badges.push(`<span class="badge orange">${icon('door-open')}Raum ${esc(x.room)}</span>`);
  if (x.extra) badges.push(`<span class="badge acc">${esc(x.extra)}</span>`);
  if (topic && Kids.isNew(topic)) badges.push('<span class="badge red">Neu</span>');
  return `<div class="tl-it ${state} ${x.cancel ? 'cancel' : ''}" ${topic ? `data-nav="/k/lessons"` : ''}>
    <div class="tl-time"><b>${x.p + 1}.</b>${esc(per.s || '')}</div>
    <div class="tl-box" style="--c:${x.c || 'var(--accent)'}">
      <div class="tl-t">${esc(x.s || 'Unterricht')}</div>
      <div class="tl-s">${esc([x.room || x.r ? 'Raum ' + (x.room || x.r) : '', x.t || '', per.s ? `${per.s}–${per.e}` : ''].filter(Boolean).join(' · '))}${topic && topic.t ? ' · ' + esc(topic.t) : ''}</div>
      ${x.note ? `<div class="tl-s">${esc(x.note)}</div>` : ''}
      ${badges.length ? `<div class="row row-wrap" style="gap:4px;margin-top:4px">${badges.join('')}</div>` : ''}
    </div></div>`;
}
function kDue(d) {
  const n = daysBetween(today(), d);
  if (n < 0) return `<span class="badge red">überfällig</span>`;
  if (n === 0) return `<span class="badge red">heute</span>`;
  if (n === 1) return `<span class="badge orange">morgen</span>`;
  return `<span class="badge">${esc(fmtDW(d))}</span>`;
}
function kHwItem(h) {
  const done = !!Kids.st().done[h._k];
  return `<div class="li k-hw ${done ? 'done' : ''}"><button class="k-check ${done ? 'on' : ''}" data-act="k-done" data-k="${esc(h._k)}" aria-label="Erledigt">${icon('check')}</button>
    <div class="li-main"><div class="li-t">${esc(h.t)} ${Kids.newBadge(h)}</div><div class="li-s">${esc([h.s, Kids.teacherOf(h)].filter(Boolean).join(' · '))}${h.x ? '<br>' + nl2br(h.x) : ''}</div></div>
    <div class="li-end">${h.due ? kDue(h.due) : ''}${h.tm ? `<small class="muted">${esc(h.tm)} Uhr</small>` : ''}</div></div>`;
}
function kGrade(g) {
  return `<span class="gb gb-l${g.l || 0}">${esc(g.f || '–')}</span>`;
}
function kMsgCard(m, nav) {
  const t = kmsgType(m);
  const unread = !Kids.st().read[m._k];
  const par = m.a === 'eltern' ? `<div class="k-msg-tags"><span class="badge k-par">${icon('users')}${Kids.parent() ? 'An die Eltern' : 'Für deine Eltern'}</span></div>` : '';
  const ask = typeof KAsk !== 'undefined' ? KAsk.card(m, nav) : '', tx = kmsgBody(m);
  const reply = !nav && m._l && !ask ? `<div class="k-msg-ft"><button class="btn btn-sm btn-soft" data-act="k-reply" data-k="${esc(m._k)}">${icon('reply')}Antworten</button></div>` : '';
  return `<div class="k-msg ${unread ? 'unread' : ''}" style="--mc:${t.c}" ${nav ? 'data-nav="/k/msgs"' : ''}><div class="k-msg-h"><span class="k-msg-ic">${icon(t.i)}</span><div class="k-msg-t"><b>${esc(m.t)}</b><small>${esc([t.l, m._l.t || 'Lehrkraft', m._me ? 'nur für dich' : '', kmsgTime(m.at)].filter(Boolean).join(' · '))}</small></div>${unread ? '<span class="badge red">Neu</span>' : ''}</div>${par}${tx ? `<p>${nl2br(tx)}</p>` : ''}${ask}${KCards.msg(m)}${m.ud && !ask ? `<div class="k-msg-until">${icon('calendar-clock')}${esc(kmsgUntil(m))}</div>` : ''}${reply}</div>`;
}
function kSeenLater(...types) { return () => setTimeout(() => Kids.seenType(...types), 2500); }

// ------------------------------------------------------------------ Seiten
App.def('/k', () => {
  const td = today();
  const links = Kids.links();
  const first = Kids.first();
  const h = new Date().getHours();
  const hi = h < 11 ? 'Guten Morgen' : h < 17 ? 'Hallo' : 'Guten Abend';
  let html = `<div class="k-hero"><div class="k-hero-t"><b>${esc(hi)}${first ? ', ' + esc(first) : ''}! 👋</b><span>${esc(fmtDL(td))}</span></div><div class="k-hero-ic">${icon('smile')}</div></div>`;
  if (!links.length) return { title: KIDS_NAME, tab: 'k', icon: 'smile', html: html + kEmptyConnect() };
  if (!links.some((l) => l.data)) {
    const um0 = Kids.unreadMsgs();
    if (um0.length) html += `<div class="section-title">${icon('message-circle')}Nachrichten <span class="badge red">${um0.length}</span></div><div class="k-msgs">${um0.slice(0, 2).map((m) => kMsgCard(m, true)).join('')}</div>`;
    if (typeof KAsk !== 'undefined') html += KAsk.open(um0);
    html += KCards.home();
    html += `<div class="kids-welcome"><div class="kw-ic">${icon('download')}</div><h2>Fast geschafft!</h2><p>Du bist verbunden. Jetzt brauchst du noch das <b>Klassen-Update</b> von deiner Lehrkraft – eine Datei, die sie z. B. in der Klassen-Gruppe teilt.</p><div class="kw-btns"><button class="btn btn-primary btn-lg" data-act="k-open-file">${icon('folder-open')}Update-Datei öffnen</button></div></div>`;
    return { title: KIDS_NAME, tab: 'k', icon: 'smile', html };
  }
  const k = Kids.st();
  const hol = Kids.holiday(td);
  const ls = Kids.lessonsOn(td);
  const nm = nowMin();
  const um = Kids.unreadMsgs();
  if (um.length) html += `<div class="section-title">${icon('message-circle')}Nachrichten <span class="badge red">${um.length}</span></div><div class="k-msgs">${um.slice(0, 2).map((m) => kMsgCard(m, true)).join('')}</div>${um.length > 2 ? `<button class="btn btn-ghost btn-block" data-nav="/k/msgs">Alle ${um.length} Nachrichten ansehen</button>` : ''}`;
  if (typeof KAsk !== 'undefined') html += KAsk.open(um);
  html += KCards.home();
  // Überblick in Zahlen
  const lsToday = hol ? 0 : ls.filter((x) => !x.cancel).length;
  const openHw = Kids.all('hw').filter((x) => !k.done[x._k] && (!x.due || x.due >= td)).length;
  const exSoon = Kids.all('ex').filter((x) => x.d >= td && x.d <= addDays(td, 21)).length;
  html += `<div class="bento-stats">
    <div data-nav="/k/plan" data-root style="--bc:#6366f1"><span class="bs-ic">${icon('clock')}</span><b>${lsToday}</b><span>${lsToday === 1 ? 'Stunde' : 'Stunden'} heute</span></div>
    <div data-nav="/k/hw" data-root style="--bc:#0ea5e9"><span class="bs-ic">${icon('book-open')}</span><b>${openHw}</b><span>${openHw === 1 ? 'Aufgabe' : 'Aufgaben'}</span></div>
    <div data-nav="/k/exams" style="--bc:#f97316"><span class="bs-ic">${icon('file-text')}</span><b>${exSoon}</b><span>Arbeiten bald</span></div>
  </div>`;
  // Jetzt / Als Nächstes
  if (!hol && ls.length) {
    const per = Kids.periods();
    const rows = ls.filter((x) => !x.cancel).map((x) => ({ x, s: tmin((per[x.p] || {}).s), e: tmin((per[x.p] || {}).e) }))
      .filter((r) => r.s != null && r.e != null).sort((a, b) => a.s - b.s);
    const cur = rows.find((r) => nm >= r.s && nm < r.e);
    const next = rows.find((r) => r.s > nm);
    const room = (x) => x.room || x.r;
    if (cur) {
      const pr = (nm - cur.s) / (cur.e - cur.s);
      html += `<div class="now-card is-now" data-nav="/k/plan" data-root><div class="nc-count"><b>${cur.e - nm}</b><span>Min.<br>übrig</span></div>
        <div class="lbl">Jetzt · ${cur.x.p + 1}. Stunde</div><div class="big">${esc(cur.x.s || 'Unterricht')}</div>
        <div class="meta">${room(cur.x) ? 'Raum ' + esc(room(cur.x)) + ' · ' : ''}bis ${mint(cur.e)} Uhr</div>
        <div class="progress"><i style="width:${Math.round(pr * 100)}%"></i></div></div>`;
    } else if (next) {
      const mins = next.s - nm;
      html += `<div class="now-card is-next" data-nav="/k/plan" data-root><div class="nc-count">${mins >= 60 ? `<b>${Math.floor(mins / 60)}:${String(mins % 60).padStart(2, '0')}</b><span>Std.<br>bis dahin</span>` : `<b>${mins}</b><span>Min.<br>bis dahin</span>`}</div>
        <div class="lbl">Als Nächstes · ${next.x.p + 1}. Stunde</div><div class="big">${esc(next.x.s || 'Unterricht')}</div>
        <div class="meta">${mint(next.s)} Uhr${room(next.x) ? ' · Raum ' + esc(room(next.x)) : ''}${next.x.t ? ' · ' + esc(next.x.t) : ''}</div></div>`;
    } else if (rows.length) {
      html += `<div class="banner ok">${icon('circle-check')}<div><b>Schule für heute geschafft!</b> 🎉</div></div>`;
    }
  }
  // Neu für dich
  const news = Object.entries(KTYPES).map(([type, t]) => [type, t, Kids.freshCount(type)]).filter(([, , n]) => n);
  if (news.length) {
    html += `<div class="section-title">${icon('sparkles')}Neu für dich</div><div class="k-news">${news.map(([, t, n]) => `<button class="k-new-tile" data-nav="${t.nav}" style="--kc:${t.c}"><span class="k-new-ic">${icon(t.i)}</span><b>${n}</b><span>${esc(n === 1 ? t.one : t.l)}</span></button>`).join('')}</div>`;
  }
  // Heute
  html += `<div class="section-title">${icon('calendar-days')}Heute</div>`;
  if (hol) html += `<div class="banner ok">${icon('umbrella')}<div><b>${esc(hol.t)}</b> – schulfrei! 🎉</div></div>`;
  else if (ls.length) html += `<div class="card"><div class="tl">${ls.map((x) => kLessonRow(x, td, nm)).join('')}</div></div>`;
  else html += `<div class="card"><p class="text2" style="margin:0">Heute steht kein Unterricht im Plan. ${dow(td) >= 5 ? 'Schönes Wochenende! ☀️' : ''}</p></div>`;
  // Hausaufgaben bald fällig
  const hw = sortBy(Kids.all('hw').filter((x) => x.due && x.due >= td && x.due <= addDays(td, 3) && !k.done[x._k]), 'due');
  html += `<div class="section-title">${icon('book-open')}Hausaufgaben${hw.length ? ` <span class="badge acc">${hw.length}</span>` : ''}</div>`;
  html += hw.length ? `<div class="card pad0"><div class="list">${hw.slice(0, 6).map(kHwItem).join('')}</div></div>` : `<div class="card"><p class="text2" style="margin:0">Für die nächsten Tage ist alles erledigt. 🙌</p></div>`;
  // Klassenarbeiten
  const ex = sortBy(Kids.all('ex').filter((x) => x.d >= td && x.d <= addDays(td, 21)), 'd');
  if (ex.length) html += `<div class="section-title">${icon('file-text')}Bald: Klassenarbeiten</div><div class="card pad0"><div class="list">${ex.map((x) => `<div class="li" data-nav="/k/exams"><div class="k-count"><b>${daysBetween(td, x.d)}</b><small>${daysBetween(td, x.d) === 1 ? 'Tag' : 'Tage'}</small></div><div class="li-main"><div class="li-t">${esc(x.t)} ${Kids.newBadge(x)}</div><div class="li-s">${esc([x.s, fmtDW(x.d)].filter(Boolean).join(' · '))}</div></div></div>`).join('')}</div></div>`;
  // Letzte Noten
  const gr = sortBy(Kids.all('g'), (x) => x.d || '').reverse().slice(0, 3);
  if (gr.length) html += `<div class="section-title">${icon('award')}Letzte Noten</div><div class="card pad0"><div class="list">${gr.map((g) => `<div class="li" data-nav="/k/grades">${kGrade(g)}<div class="li-main"><div class="li-t">${esc(g.t)} ${Kids.newBadge(g)}</div><div class="li-s">${esc([g.s, g.d ? fmtD(g.d) : ''].filter(Boolean).join(' · '))}</div></div></div>`).join('')}</div></div>`;
  html += `<div class="k-actions"><button class="k-excuse-btn" data-act="k-excuse">${icon('mail')}<span><b>Entschuldigung</b><small>Krank oder Arzttermin?</small></span></button><button class="k-excuse-btn k-msg-btn" data-act="k-msg">${icon('message-circle')}<span><b>Nachricht</b><small>An deine Lehrkraft</small></span></button></div>`;
  const old = links.filter((l) => l.data && Date.now() - (l.got || 0) > 7 * 86400000);
  html += `<p class="muted small center" style="margin-top:14px">${links.map((l) => `${esc(l.t || 'Lehrkraft')}: ${l.upd ? 'Stand ' + esc(new Date(l.upd).toLocaleDateString('de-DE')) : 'noch kein Update'}`).join(' · ')}${old.length ? '<br>Älter als eine Woche? Frag nach einem neuen Update.' : ''}</p>`;
  return { title: KIDS_NAME, tab: 'k', icon: 'smile', html, actions: [{ icon: 'folder-open', act: 'k-open-file', label: 'Update öffnen' }] };
});

App.def('/k/plan/:week?', (p) => {
  const td = today();
  const ws = p.week || weekStart(td);
  const days = Kids.days();
  const nm = nowMin();
  let html = `<div class="tt-nav"><button class="btn btn-icon" data-nav="/k/plan/${addDays(ws, -7)}" data-replace>${icon('chevron-left')}</button>
    <div class="tt-week">KW ${isoWeek(ws)}<small>${esc(fmtDS(ws))} – ${esc(fmtDS(addDays(ws, days - 1)))}</small></div>
    <button class="btn btn-icon" data-nav="/k/plan/${addDays(ws, 7)}" data-replace>${icon('chevron-right')}</button></div>`;
  if (!Kids.links().some((l) => l.data && l.data.tt)) return { title: 'Stundenplan', tab: 'kplan', icon: 'calendar-days', html: html + (Kids.links().length ? UI.empty('calendar-days', 'Noch kein Stundenplan. Öffne das Klassen-Update deiner Lehrkraft.') : kEmptyConnect()) };
  for (let i = 0; i < days; i++) {
    const d = addDays(ws, i);
    const hol = Kids.holiday(d);
    const ls = Kids.lessonsOn(d);
    html += `<div class="section-title ${d === td ? 'k-today' : ''}">${esc(WD[dow(d)])} · ${esc(fmtDS(d))}${d === td ? ' <span class="badge acc">Heute</span>' : ''}</div>`;
    if (hol) html += `<div class="banner ok">${icon('umbrella')}<div><b>${esc(hol.t)}</b></div></div>`;
    else html += ls.length ? `<div class="card"><div class="tl">${ls.map((x) => kLessonRow(x, d, nm)).join('')}</div></div>` : `<div class="card"><p class="muted small" style="margin:0">Kein Unterricht im Plan</p></div>`;
  }
  return { title: 'Stundenplan', tab: 'kplan', icon: 'calendar-days', html, mount: kSeenLater('ch') };
});

App.def('/k/hw', () => {
  const td = today();
  const k = Kids.st();
  const all = Kids.all('hw');
  if (!all.length) return { title: 'Hausaufgaben', tab: 'khw', icon: 'book-open', html: Kids.links().length ? UI.empty('book-open', 'Keine Hausaufgaben – super! 🎉') : kEmptyConnect() };
  const open = sortBy(all.filter((h) => !k.done[h._k] && (h.due || td) >= addDays(td, -7)), (h) => h.due || '9');
  const done = sortBy(all.filter((h) => k.done[h._k]), (h) => h.due || '').reverse().slice(0, 15);
  const past = sortBy(all.filter((h) => !k.done[h._k] && h.due && h.due < addDays(td, -7)), 'due').reverse().slice(0, 10);
  let html = UI.stats([{ v: open.length, l: 'offen' }, { v: open.filter((h) => h.due && h.due <= addDays(td, 1)).length, l: 'bis morgen', c: 'var(--danger)' }, { v: done.length, l: 'erledigt', c: 'var(--ok)' }]);
  html += `<div class="section-title">Offen</div>` + (open.length ? `<div class="card pad0"><div class="list">${open.map(kHwItem).join('')}</div></div>` : `<div class="card"><p class="text2" style="margin:0">Alles erledigt! 🙌</p></div>`);
  if (done.length) html += `<div class="section-title">Erledigt</div><div class="card pad0"><div class="list">${done.map(kHwItem).join('')}</div></div>`;
  if (past.length) html += `<div class="section-title">Älter</div><div class="card pad0"><div class="list">${past.map(kHwItem).join('')}</div></div>`;
  html += `<p class="muted small" style="margin:8px 4px">Den Haken setzt nur du – deine Lehrkraft sieht ihn nicht.</p>`;
  return { title: 'Hausaufgaben', tab: 'khw', icon: 'book-open', html, mount: kSeenLater('hw') };
});

App.def('/k/grades', () => {
  const links = Kids.links();
  const all = Kids.all('g');
  if (!links.length) return { title: 'Noten', tab: 'kgrades', icon: 'award', html: kEmptyConnect() };
  let html = '';
  links.forEach((l) => {
    const a = l.me && l.me.avg;
    if (a && (a.all || (a.per || []).length)) {
      html += `<div class="k-avg"><div class="k-avg-v gb-l${a.l || 0}">${esc(a.all || '–')}</div><div><b>Dein Durchschnitt</b><span>${esc(l.t || '')} · ${esc(l.cn)}</span></div></div>`;
      if ((a.per || []).length > 1) html += `<div class="card pad0"><div class="list">${a.per.map((x) => `<div class="li"><div class="li-main"><div class="li-t">${esc(x.s)}</div></div><span class="gb gb-l${x.l}">${esc(x.f)}</span></div>`).join('')}</div></div>`;
    }
  });
  if (!all.length) return { title: 'Noten', tab: 'kgrades', icon: 'award', html: html + UI.empty('award', 'Noch keine Noten. Sobald deine Lehrkraft welche einträgt und ein Update schickt, siehst du sie hier.') };
  const bySub = groupBy(sortBy(all, (g) => g.d || '').reverse(), (g) => g.s || 'Allgemein');
  Object.entries(bySub).forEach(([s, list]) => {
    html += `<div class="section-title">${icon('award')}${esc(s)}</div><div class="card pad0"><div class="list">${list.map((g) => `<div class="li">${kGrade(g)}<div class="li-main"><div class="li-t">${esc(g.t)} ${Kids.newBadge(g)}</div><div class="li-s">${esc([g.k, g.d ? fmtD(g.d) : '', g.p != null && g.mp ? `${fmtNumShort(g.p, 1)} von ${fmtNumShort(Number(g.mp), 1)} Punkten` : ''].filter(Boolean).join(' · '))}${g.n ? `<br><i>„${esc(g.n)}"</i>` : ''}</div></div></div>`).join('')}</div></div>`;
  });
  return { title: 'Noten', tab: 'kgrades', icon: 'award', html, mount: kSeenLater('g') };
});

App.def('/k/lessons', () => {
  const td = today();
  const all = Kids.all('ls');
  if (!all.length) return { title: 'Unterricht', tab: 'kmore', icon: 'notebook-pen', html: UI.empty('notebook-pen', 'Noch keine Unterrichtsstunden.') };
  const next = sortBy(all.filter((x) => x.d >= td), 'd', (x) => x.p ?? 0);
  const past = sortBy(all.filter((x) => x.d < td), 'd', (x) => x.p ?? 0).reverse().slice(0, 40);
  const row = (x) => `<div class="li k-ls"><div class="k-date"><b>${esc(fmtDS(x.d))}</b><small>${esc(WDS[dow(x.d)])}${x.p != null ? ' · ' + (x.p + 1) + '.' : ''}</small></div><div class="li-main"><div class="li-t">${esc(x.t || (x.st === 'ausgefallen' ? 'Stunde ausgefallen' : 'Unterricht'))} ${Kids.newBadge(x)}</div>
    <div class="li-s">${esc([x.s, x.u ? 'Reihe: ' + x.u : '', Kids.teacherOf(x)].filter(Boolean).join(' · '))}</div>
    ${x.h ? `<div class="li-s">${icon('book-open')} ${esc(x.h)}</div>` : ''}${x.m ? `<div class="li-s">${icon('backpack')} ${esc(x.m)}</div>` : ''}${x.c ? `<div class="li-s">${nl2br(x.c)}</div>` : ''}</div>${x.st === 'ausgefallen' ? '<span class="badge red">fiel aus</span>' : x.st === 'geplant' ? '<span class="badge acc">geplant</span>' : ''}</div>`;
  let html = '';
  if (next.length) html += `<div class="section-title">${icon('arrow-right')}So geht's weiter</div><div class="card pad0"><div class="list">${next.map(row).join('')}</div></div>`;
  html += `<div class="section-title">${icon('history')}Letzte Stunden</div><div class="card pad0"><div class="list">${past.map(row).join('') || '<div class="li"><span class="muted">Noch nichts</span></div>'}</div></div>`;
  return { title: 'Unterricht', tab: 'kmore', icon: 'notebook-pen', html, mount: kSeenLater('ls') };
});

App.def('/k/units', () => {
  const all = sortBy(Kids.all('un'), (u) => u.a || '');
  if (!all.length) return { title: 'Planung', tab: 'kmore', icon: 'layers', html: UI.empty('layers', 'Noch keine Unterrichtsreihen.') };
  const td = today();
  const html = all.map((u) => {
    const now = u.a && u.a <= td && (!u.b || u.b >= td);
    return `<div class="card k-unit" style="--uc:${u.col || 'var(--accent)'}"><div class="card-h"><h3>${icon('layers')}${esc(u.t)}</h3>${now ? '<span class="badge green">gerade dran</span>' : ''}${Kids.newBadge(u)}</div>
      <p class="li-s">${esc([u.a ? fmtD(u.a) : '', u.b ? 'bis ' + fmtD(u.b) : '', u.n ? u.n + ' Stunden' : '', Kids.teacherOf(u)].filter(Boolean).join(' · '))}</p>
      ${u.g ? `<div class="k-sub">Das lernst du</div><p>${nl2br(u.g)}</p>` : ''}${u.p ? `<div class="k-sub">Ablauf</div><p>${nl2br(u.p)}</p>` : ''}</div>`;
  }).join('');
  return { title: 'Planung', tab: 'kmore', icon: 'layers', html, mount: kSeenLater('un') };
});

App.def('/k/exams', () => {
  const td = today();
  const all = Kids.all('ex');
  const up = sortBy(all.filter((x) => x.d >= td), 'd');
  const past = sortBy(all.filter((x) => x.d < td), 'd').reverse();
  const row = (x) => `<div class="li"><div class="k-count ${x.d < td ? 'past' : ''}"><b>${x.d >= td ? daysBetween(td, x.d) : '✓'}</b><small>${x.d >= td ? (daysBetween(td, x.d) === 1 ? 'Tag' : 'Tage') : ''}</small></div><div class="li-main"><div class="li-t">${esc(x.t)} ${Kids.newBadge(x)}</div><div class="li-s">${esc([x.s, x.k, fmtDL(x.d)].filter(Boolean).join(' · '))}</div>${x.i ? `<div class="li-s">${icon('list-checks')} ${nl2br(x.i)}</div>` : ''}</div></div>`;
  let html = `<div class="section-title">Kommende</div>` + (up.length ? `<div class="card pad0"><div class="list">${up.map(row).join('')}</div></div>` : `<div class="card"><p class="text2" style="margin:0">Keine Klassenarbeiten in Sicht. 😎</p></div>`);
  if (past.length) html += `<div class="section-title">Vorbei</div><div class="card pad0"><div class="list">${past.slice(0, 15).map(row).join('')}</div></div>`;
  return { title: 'Klassenarbeiten', tab: 'kmore', icon: 'file-text', html, mount: kSeenLater('ex') };
});

App.def('/k/events', () => {
  const td = today();
  const all = sortBy(Kids.all('ev').filter((e) => (e.e || e.d) >= td), 'd');
  const html = all.length ? `<div class="card pad0"><div class="list">${all.map((e) => { const t = EVENT_TYPES[e.ty] || EVENT_TYPES.termin; return `<div class="li"><div class="li-ic set-ic" style="--lc:${t.c}">${icon(t.i)}</div><div class="li-main"><div class="li-t">${esc(e.t)} ${Kids.newBadge(e)}</div><div class="li-s">${esc([e.e && e.e !== e.d ? `${fmtDW(e.d)} – ${fmtDW(e.e)}` : fmtDL(e.d), e.tm ? e.tm + ' Uhr' : '', e.pl].filter(Boolean).join(' · '))}</div></div></div>`; }).join('')}</div></div>` : UI.empty('calendar', 'Keine Termine.');
  return { title: 'Termine & Ferien', tab: 'kmore', icon: 'calendar', html, mount: kSeenLater('ev') };
});

App.def('/k/absence', () => {
  const all = sortBy(Kids.all('att'), 'd').reverse();
  const cnt = (s) => all.filter((x) => x.s === s).length;
  let html = UI.stats([{ v: cnt('f'), l: 'unentschuldigt', c: cnt('f') ? 'var(--danger)' : '' }, { v: cnt('e'), l: 'entschuldigt' }, { v: cnt('v'), l: 'verspätet' }]);
  html += all.length ? `<div class="card pad0"><div class="list">${all.map((x) => { const a = KATT[x.s] || ['', '#888']; return `<div class="li"><i class="dot" style="background:${a[1]}"></i><div class="li-main"><div class="li-t">${esc(a[0])} ${Kids.newBadge(x)}</div><div class="li-s">${esc([fmtDL(x.d), x.p != null ? (x.p + 1) + '. Stunde' : 'ganzer Tag', x.m ? x.m + ' Min.' : '', Kids.teacherOf(x)].filter(Boolean).join(' · '))}</div></div></div>`; }).join('')}</div></div>` : UI.empty('user-check', 'Keine Fehlzeiten eingetragen. 👍');
  html += `<button class="k-excuse-btn" data-act="k-excuse">${icon('mail')}<span><b>Entschuldigung senden</b><small>Für heute oder einen anderen Tag</small></span>${icon('chevron-right')}</button>`;
  return { title: 'Fehlzeiten', tab: 'kmore', icon: 'user-check', html, mount: kSeenLater('att') };
});

App.def('/k/obs', () => {
  const all = sortBy(Kids.all('obs'), 'd').reverse();
  const html = all.length ? `<div class="card pad0"><div class="list">${all.map((o) => { const k = KOBS[o.k] || ['Vermerk', '#64748b', 'info']; return `<div class="li"><div class="li-ic set-ic" style="--lc:${k[1]}">${icon(k[2])}</div><div class="li-main"><div class="li-t">${esc(k[0])} ${Kids.newBadge(o)}</div><div class="li-s">${esc([fmtDL(o.d), o.t, Kids.teacherOf(o)].filter(Boolean).join(' · '))}</div></div></div>`; }).join('')}</div></div>` : UI.empty('thumbs-up', 'Noch keine Vermerke.');
  return { title: 'Mitarbeit & Lob', tab: 'kmore', icon: 'thumbs-up', html, mount: kSeenLater('obs') };
});

App.def('/k/excuse', () => {
  const list = Kids.st().excuses;
  let html = `<button class="k-excuse-btn" data-act="k-excuse">${icon('mail-plus')}<span><b>Neue Entschuldigung</b><small>Deine Lehrkraft bekommt eine Nachricht mit Name und Klasse.</small></span>${icon('chevron-right')}</button>`;
  html += `<div class="section-title">Gesendet</div>`;
  html += list.length ? `<div class="card pad0"><div class="list">${list.slice(0, 30).map((x) => `<div class="li"><div class="li-ic set-ic" style="--lc:#16a34a">${icon('mail-check')}</div><div class="li-main"><div class="li-t">${esc(x.name)} · ${esc(x.cls)}</div><div class="li-s">${esc(excuseRange(x))}${x.r ? ' · ' + esc(EXCUSE_REASONS[x.r] || '') : ''} · an ${esc((x.teachers || []).join(', '))}</div>${x.text ? `<button class="btn btn-sm btn-soft k-again" data-act="k-ex-again" data-id="${esc(x.id)}">${icon('share-2')}Nochmal senden</button>` : ''}</div></div>`).join('')}</div></div>` : `<div class="card"><p class="text2" style="margin:0">Noch keine Entschuldigungen gesendet.</p></div>`;
  html += `<p class="muted small" style="margin:8px 4px">Die Angaben werden verschlüsselt – nur die Lehrkraft kann sie in Schulplan öffnen. Ob die Schule eine schriftliche Entschuldigung zusätzlich verlangt, regelt die Schule.</p>`;
  return { title: 'Entschuldigung', tab: 'kmore', icon: 'mail', html };
});

App.def('/k/msgs', () => {
  const k = Kids.st();
  // Von außen: Posteingang; nach dem Senden: Gesendet; Ordnerwechsel bleibt beim Aktualisieren
  if (Kids.boxNext) Kids.box = Kids.boxNext;
  else if (!(App.view && App.view.kbox)) Kids.box = 'in';
  const f = Kids.box === 'sent' ? 'sent' : 'in';
  const all = Kids.msgs();
  const live = all.filter((m) => kmsgLive(m));
  const old = all.filter((m) => !kmsgLive(m)).slice(0, 15);
  const un = Kids.unreadMsgs().length;
  let html = `<button class="k-excuse-btn k-msg-btn" data-act="k-msg">${icon('pencil')}<span><b>Neue Nachricht</b><small>An deine Lehrkraft – mit Betreff, jetzt oder später</small></span>${icon('chevron-right')}</button>`;
  if (k.outbox.length) html += `<div class="section-title">${icon('clock')}Geplant</div><div class="card pad0"><div class="list">${sortBy(k.outbox, 'when').map((o) => `<div class="li"><div class="li-ic set-ic" style="--lc:#f59e0b">${icon('clock')}</div><div class="li-main"><div class="li-t">${esc(o.x.t || o.x.n.slice(0, 80))}</div><div class="li-s">An ${esc(o.teachers.join(', '))} · ${esc(kmsgTime(o.when))}</div><div class="row" style="gap:6px;margin-top:8px"><button class="btn btn-sm btn-primary" data-act="k-out-send" data-id="${o.id}">${icon('send')}Jetzt senden</button><button class="btn btn-sm btn-ghost" data-act="k-out-del" data-id="${o.id}">${icon('trash-2')}Löschen</button></div></div></div>`).join('')}</div></div>`;
  html += `<div class="ml-tabs k-tabs" role="tablist">${[['in', 'inbox', 'Posteingang', un], ['sent', 'send', 'Gesendet', 0]].map(([v, ic, l, n]) => `<button role="tab" aria-selected="${v === f}" class="${v === f ? 'on' : ''}" data-act="k-box" data-f="${v}">${icon(ic)}<span>${l}</span>${n ? `<i class="ml-n red">${n}</i>` : ''}</button>`).join('')}</div>`;
  if (f === 'in') {
    html += live.length ? `<div class="k-msgs">${live.map((m) => kMsgCard(m)).join('')}</div>` : `<div class="card"><p class="text2" style="margin:0">Gerade keine Nachrichten. Neue kommen automatisch oder per Link von deiner Lehrkraft – tippe einfach auf den Link.</p></div>`;
    if (old.length) html += `<div class="section-title">${icon('history')}Abgelaufen</div><div class="card pad0"><div class="list">${old.map((m) => { const t = kmsgType(m); return `<div class="li"><div class="li-ic set-ic" style="--lc:${t.c}">${icon(t.i)}</div><div class="li-main"><div class="li-t">${esc(m.t)}</div><div class="li-s">${esc([t.l, m._l.t || '', kmsgTime(m.at)].filter(Boolean).join(' · '))}</div></div></div>`; }).join('')}</div></div>`;
    html += `<div class="btn-row km-open"><button class="btn btn-sm btn-soft" data-act="k-scan">${icon('scan-line')}QR-Code scannen</button><button class="btn btn-sm btn-soft" data-act="k-paste">${icon('clipboard-paste')}Link einfügen</button></div>`;
  } else {
    html += k.sentMsgs.length ? `<div class="card pad0"><div class="list">${k.sentMsgs.map((x) => `<button type="button" class="li k-sent" data-act="k-sent" data-id="${esc(x.id)}"><div class="li-ic set-ic" style="--lc:#16a34a">${icon('mail-check')}</div><div class="li-main"><div class="li-t">${esc(x.t || x.n.slice(0, 90))}</div><div class="li-s">${esc(['An ' + x.teachers.join(', '), x.ro === 'eltern' ? 'als Elternteil' : '', kmsgTime(x.at)].filter(Boolean).join(' · '))}</div>${x.t ? `<div class="li-s k-sent-x">${esc(x.n.replace(/\s+/g, ' ').slice(0, 140))}</div>` : ''}</div>${icon('chevron-right', 'chev')}</button>`).join('')}</div></div>`
      : `<div class="card"><p class="text2" style="margin:0">Noch nichts gesendet. Schreib deiner Lehrkraft mit „Neue Nachricht“.</p></div>`;
    html += `<div class="card pad0"><div class="list">${setItem('mail-check', 'Gesendete Entschuldigungen', plural(k.excuses.length, 'Entschuldigung', 'Entschuldigungen'), 'data-nav="/k/excuse"')}</div></div>`;
  }
  html += `<p class="muted small" style="margin:8px 4px">Nachrichten sind verschlüsselt. Was nur für dich ist, sehen andere Kinder nicht.</p>`;
  return { title: 'Postfach', tab: 'kmore', icon: 'inbox', html, kbox: true, actions: [{ icon: 'bell', nav: '/k/notify', label: 'Benachrichtigungen' }], mount: f === 'in' ? () => setTimeout(() => { Kids.readMsgs(live); if (typeof navBadges === 'function') navBadges(); }, 1800) : undefined };
});

App.def('/k/notify', () => {
  const n = Kids.nset();
  const allowed = Native.has ? Native.call('notificationsAllowed') : true;
  const sw = (key, label, hint) => `<label class="field-switch field"><span class="sw-l">${label}${hint ? `<small>${hint}</small>` : ''}</span><input type="checkbox" class="switch" data-change="k-nset" data-k="${key}" ${n[key] ? 'checked' : ''}></label>`;
  const time = (key, label) => `<label class="field"><span>${label}</span><input class="inline-input" type="time" value="${esc(n[key] || '')}" data-change="k-nset" data-k="${key}"></label>`;
  const list = Kids.reminders().sort((a, b) => a.time - b.time);
  const html = `${Native.has && n.on && !allowed ? `<div class="banner warn">${icon('triangle-alert')}<div>Benachrichtigungen sind nicht erlaubt. <a data-act="rem-perm">Jetzt erlauben</a></div></div>` : ''}
    <div class="card">${sw('on', 'Benachrichtigungen', 'Neue Nachrichten und Erinnerungen auf dem Handy')}</div>
    <div class="${n.on ? '' : 'hidden'}">
    <div class="card"><div class="col"><div class="f-section">${icon('message-circle')}Nachrichten</div>
      ${sw('msg', 'Nachrichten von Lehrkräften', 'Zu der Uhrzeit, die deine Lehrkraft festlegt')}
      ${sw('news', 'Neues aus dem Unterricht', 'Nächste Stunde, Ausfall, Vertretung, Termine – sobald es da ist')}
      ${sw('g', 'Neue Noten', 'Nur dass es eine gibt – die Note siehst du in der App')}</div></div>
    <div class="card"><div class="col"><div class="f-section">${icon('moon')}Ruhezeit</div>
      ${sw('quiet', 'Nicht stören', 'In dieser Zeit kommt nichts – danach alles auf einmal')}
      ${n.quiet ? `<div class="frow">${time('qFrom', 'Von')}${time('qTo', 'Bis')}</div>` : ''}</div></div>
    <div class="card"><div class="col"><div class="f-section">${icon('school')}Schule</div>
      ${sw('hw', 'Hausaufgaben', 'Neue Hausaufgaben und am Tag vor der Abgabe')}
      ${n.hw ? time('hwTime', 'Uhrzeit') : ''}
      ${sw('ex', 'Klassenarbeiten', 'Neue Termine, 3 Tage und 1 Tag vorher')}
      ${KCards.decks().length ? sw('cards', 'Lernkarten', 'Wenn Karten zum Üben dran sind') + (n.cards ? time('cardsTime', 'Uhrzeit') : '') : ''}
      ${sw('brief', 'Tagesüberblick am Morgen', 'Wie viele Stunden und was heute fällig ist')}
      ${n.brief ? time('briefTime', 'Uhrzeit') : ''}
      ${sw('lesson', 'Vor jeder Stunde', 'Fach und Raum')}
      ${n.lesson ? `<label class="field"><span>Wann</span><select class="inline-input" data-change="k-nset" data-k="lessonMin">${[[0, 'Zum Stundenbeginn'], [2, '2 Minuten vorher'], [5, '5 Minuten vorher'], [10, '10 Minuten vorher']].map(([v, l]) => `<option value="${v}" ${Number(n.lessonMin) === v ? 'selected' : ''}>${l}</option>`).join('')}</select></label>` : ''}
    </div></div>
    <button class="btn btn-soft btn-block" data-act="k-ntest">${icon('bell')}Test-Benachrichtigung (in 5 Sek.)</button>
    <div class="section-title">Als Nächstes (${list.length})</div><div class="card pad0"><div class="list">${list.slice(0, 12).map((x) => `<div class="li"><div class="li-ic">${icon('bell')}</div><div class="li-main"><div class="li-t">${esc(x.title)}</div><div class="li-s">${esc(kmsgTime(x.time))} · ${esc(x.text)}</div></div></div>`).join('') || '<div class="li muted">Gerade nichts geplant</div>'}</div></div>
    </div>
    ${!Native.has ? '<p class="muted small">Hinweis: Benachrichtigungen kommen in der installierten Android-App.</p>' : ''}`;
  return { title: 'Benachrichtigungen', tab: 'kmore', icon: 'bell', html };
});

App.def('/k/links', () => {
  const links = Kids.links();
  let html = links.length ? `<div class="card pad0"><div class="list">${links.map((l) => `<div class="li"><div class="li-ic set-ic" style="--lc:#e11d48">${icon('user')}</div><div class="li-main"><div class="li-t">${esc(l.t || 'Lehrkraft')} · ${esc(l.cn)}</div><div class="li-s">${esc([l.sub, l.sc, l.upd ? 'Update vom ' + new Date(l.upd).toLocaleDateString('de-DE') : 'noch kein Update'].filter(Boolean).join(' · '))}</div></div><button class="btn btn-icon btn-ghost" data-act="k-unlink" data-id="${l.id}" aria-label="Entfernen">${icon('unplug')}</button></div>`).join('')}</div></div>` : kEmptyConnect();
  html += `<div class="section-title">Hinzufügen & aktualisieren</div><div class="card pad0"><div class="list">
    ${setItem('scan-line', 'QR-Code scannen', 'Code von einer (weiteren) Lehrkraft', 'data-act="k-scan"')}
    ${setItem('clipboard-paste', 'Code einfügen', 'Aus einer Nachricht deiner Eltern', 'data-act="k-paste"')}
    ${setItem('folder-open', 'Update-Datei öffnen', 'Neues von deiner Lehrkraft laden', 'data-act="k-open-file"')}
  </div></div>
  <p class="muted small" style="margin:8px 4px">Jede Lehrkraft schickt ihr eigenes Update. Mit mehreren Lehrkräften verbunden? Dann siehst du alles zusammen.</p>`;
  if (links.length && typeof KidsAuto !== 'undefined') {
    const auto = links.filter((l) => l.f);
    const st = KidsAuto.status();
    const when = st && st.ok ? `Zuletzt nachgesehen ${relTime(st.ok)}` : '';
    html += `<div class="section-title">${icon('cloud')}Neues automatisch</div><div class="card">`;
    if (!auto.length) html += `<p class="text2 small" style="margin:0">Deine Lehrkraft schickt Neues bisher als Datei. Sobald sie das automatische Verteilen einschaltet, kommt alles von selbst – mit Benachrichtigung.</p>`;
    else {
      const on = Kids.nset().auto !== false;
      html += `<label class="field-switch field" style="margin-top:0"><span class="sw-l">Automatisch nachsehen<small>Holt Neues verschlüsselt aus der Cloud deiner Lehrkraft</small></span><input type="checkbox" class="switch" data-change="k-nset" data-k="auto" ${on ? 'checked' : ''}></label>`;
      if (!on) html += `<p class="text2 small" style="margin:0">Ausgeschaltet – Neues kommt nur, wenn du eine Update-Datei öffnest.</p>`;
      else {
        html += `<p class="text2 small">${auto.length === links.length ? 'Neues kommt von selbst' : `Neues von ${esc(auto.map((l) => l.t || 'Lehrkraft').join(', '))} kommt von selbst`}${KidsAuto.native() ? ': Die App schaut etwa alle 15 Minuten nach (nicht in der Ruhezeit) und meldet sich mit einer Benachrichtigung.' : ' – in der Android-App mit Benachrichtigung. Hier im Browser beim Öffnen, wenn der Cloud-Dienst der Lehrkraft das erlaubt.'}</p>`;
        if (st && st.err) html += `<div class="banner warn">${icon('triangle-alert')}<div>Gerade nicht erreichbar: ${esc(st.err)}</div></div>`;
        html += `<div class="row row-wrap" style="gap:8px;align-items:center"><button class="btn btn-sm" data-act="kf-check">${icon('refresh-cw')}Jetzt nachsehen</button>${when ? `<span class="muted small">${esc(when)}</span>` : ''}</div>`;
      }
    }
    html += '</div>';
  }
  return { title: 'Verbindungen', tab: 'kmore', icon: 'link', html };
});

App.def('/k/more', () => {
  const tile = (nav, ic, label, c, n) => `<button class="tile" data-nav="${nav}" style="--tc:${c};--tc-soft:${rgba(c, .13)}">${n ? `<span class="badge red">${n}</span>` : ''}<span class="tile-ic">${icon(ic)}</span>${label}</button>`;
  const um = Kids.unreadMsgs().length;
  const html = `<div class="section-title">Schule</div><div class="tiles">
      ${tile('/k/msgs', 'inbox', 'Postfach', '#0ea5e9', um)}
      ${KCards.decks().length ? tile('/k/cards', 'layers', 'Lernkarten', '#7c3aed', KCards.due()) : ''}
      ${tile('/k/lessons', 'notebook-pen', 'Unterricht & Themen', '#16a34a', Kids.freshCount('ls'))}
      ${tile('/k/units', 'layers', 'Planung', '#0d9488', Kids.freshCount('un'))}
      ${tile('/k/exams', 'file-text', 'Klassen&shy;arbeiten', '#dc2626', Kids.freshCount('ex'))}
      ${tile('/k/events', 'calendar', 'Termine & Ferien', '#2563eb', Kids.freshCount('ev'))}
      ${tile('/k/absence', 'user-check', 'Fehlzeiten', '#ea580c', Kids.freshCount('att'))}
      ${tile('/k/obs', 'thumbs-up', 'Mitarbeit & Lob', '#7c3aed', Kids.freshCount('obs'))}
    </div>
    <div class="k-actions"><button class="k-excuse-btn" data-act="k-excuse">${icon('mail')}<span><b>Entschuldigung</b><small>Krank oder Arzttermin?</small></span></button><button class="k-excuse-btn k-msg-btn" data-act="k-msg">${icon('message-circle')}<span><b>Nachricht</b><small>An deine Lehrkraft</small></span></button></div>
    <div class="section-title">App</div><div class="tiles">
      ${tile('/k/links', 'link', 'Verbindungen', '#e11d48')}
      ${tile('/k/excuse', 'mail-check', 'Gesendete Entschuldigungen', '#16a34a')}
      ${tile('/k/notify', 'bell', 'Benachrichtigungen', '#f59e0b')}
      ${tile('/k/settings', 'settings', 'Einstellungen', '#64748b')}
      ${tile('/legal', 'shield-check', 'Datenschutz & Recht', '#0d9488')}
      ${tile('/update', 'refresh-cw', 'App-Updates', '#8b5cf6', Update.info ? 'Neu' : 0)}
    </div>`;
  return { title: 'Mehr', tab: 'kmore', icon: 'layout-grid', html };
});

App.def('/k/settings', () => {
  const st = S.settings;
  const html = `${typeof Account !== 'undefined' ? Account.settingsCard() : ''}<div class="section-title">Aussehen</div><div class="card">
      <div class="seg">${[['auto', 'Automatisch'], ['light', 'Hell'], ['dark', 'Dunkel']].map(([v, l]) => `<button class="${st.theme === v ? 'on' : ''}" data-act="k-theme" data-v="${v}">${l}</button>`).join('')}</div>
      <div class="themes mt">${THEMES.map((t) => `<label class="theme-o"><input type="radio" name="kth" ${st.themeColor === t.v ? 'checked' : ''} data-act="k-color" data-v="${t.v}"><span style="--ta:${t.a};--tb:${t.b}">${icon('check')}</span><small>${esc(t.l)}</small></label>`).join('')}</div></div>
    <div class="section-title">Benachrichtigungen</div><div class="card pad0"><div class="list">
      ${(() => { const n = Kids.nset(); return setItem('bell', 'Wann du Nachrichten bekommst', !n.on ? 'Aus' : n.quiet ? `Ruhezeit ${n.qFrom}–${n.qTo} Uhr` : 'Jederzeit', 'data-nav="/k/notify"'); })()}
    </div></div>
    <div class="section-title">Sicherheit</div><div class="card pad0"><div class="list">
      ${setItem('lock', 'App-Sperre (PIN)', st.pin ? 'Aktiv' : 'Aus – schützt deine Noten vor neugierigen Blicken', 'data-nav="/settings/security"')}
    </div></div>
    ${typeof Consent !== 'undefined' ? Consent.settingsSection() : ''}
    <div class="section-title">Daten</div><div class="card pad0"><div class="list">
      ${setItem('trash-2', 'Alle Daten löschen', 'Verbindungen, Noten und Entschuldigungen von diesem Gerät entfernen', 'data-act="k-wipe"')}
    </div></div>
    <p class="muted small center">${KIDS_NAME} ${esc(Update.versionName())} · Alles bleibt auf deinem Gerät.</p>`;
  return { title: 'Einstellungen', tab: 'kmore', icon: 'settings', html };
});
