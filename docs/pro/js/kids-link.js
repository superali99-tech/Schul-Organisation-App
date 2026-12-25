/* Schulplan Kids – Verbindung zwischen Lehrer-App und Kinder-App (ohne Server).
   - Verbindungscode pro Kind (QR / Zettel): SPK1.…  enthält Klassen- und Kind-Schlüssel und den Prüfschlüssel der Lehrkraft
   - Klassen-Update (Datei): Klassenteil mit Klassenschlüssel, persönlicher Teil pro Kind mit dessen Schlüssel,
     alles mit AES-GCM verschlüsselt und von der Lehrkraft digital unterschrieben (ECDSA P-256)
   - Entschuldigung oder Nachricht vom Kind/von den Eltern an die Lehrkraft: SPE1.…  (mit dem Schlüssel des Kindes verschlüsselt)
   - Nachrichten der Lehrkraft an die ganze Klasse (Klassenteil) oder an einzelne Kinder (persönlicher Teil),
     mit Sendezeit und „gilt bis“ – die Kinder-App zeigt sie erst ab der Sendezeit und erinnert dann
   - Nachricht als Link (ab 4.4.1): SPM1.… hinter „#“ im Link – verschlüsselt und unterschrieben wie das Update,
     ganz ohne Datei. Mit „Automatisch verteilen“ geht sie zusätzlich von selbst über die Cloud-Datei raus.
   Kein Kind kann Daten anderer Kinder lesen. Private Notizen der Lehrkraft werden nie übertragen. */
'use strict';

const KIDS_NAME = 'Schulplan Kids';
const KIDS_SHARE = [
  ['tt', 'Stundenplan & Änderungen', 'calendar-days', true],
  ['hw', 'Hausaufgaben', 'book-open', true],
  ['ls', 'Unterrichtsstunden (Thema, Hausaufgabe, Material)', 'notebook-pen', true],
  ['content', 'Stundenverlauf aus dem Klassenbuch', 'file-text', false],
  ['un', 'Planung: Unterrichtsreihen & Ziele', 'layers', true],
  ['ex', 'Klassenarbeiten & Tests', 'file-text', true],
  ['ev', 'Termine der Klasse & Ferien', 'calendar', true],
  ['g', 'Noten (nur die eigenen)', 'award', true],
  ['avg', 'Notendurchschnitt (nur der eigene)', 'chart-column', true],
  ['att', 'Fehlzeiten & Verspätungen (nur die eigenen)', 'user-check', true],
  ['obs', 'Mitarbeit, Lob & Vermerke (ohne private Notizen)', 'thumbs-up', true],
];
const EXCUSE_REASONS = { krank: 'Krankheit', arzt: 'Arzttermin', familie: 'Familiäre Gründe', sonst: 'Sonstiges' };
// Arten von Nachrichten an die Kinder
const KMSG = {
  info: { l: 'Info', i: 'megaphone', c: '#0ea5e9' },
  unterricht: { l: 'Unterricht', i: 'notebook-pen', c: '#6366f1' },
  ha: { l: 'Hausaufgabe', i: 'book-open', c: '#0891b2' },
  arbeit: { l: 'Klassenarbeit', i: 'file-text', c: '#f97316' },
  termin: { l: 'Termin', i: 'calendar', c: '#14b8a6' },
  ausfall: { l: 'Ausfall', i: 'ban', c: '#ef4444' },
};
const KMSG_DECK = { l: 'Lernkarten', i: 'layers', c: '#7c3aed' };
// Was ist neu seit dem letzten Update? (für den Text in der Klassen-Gruppe)
const KNEWS = { msg: ['Nachricht', 'Nachrichten'], hw: ['Hausaufgabe', 'Hausaufgaben'], ex: ['Klassenarbeit', 'Klassenarbeiten'], ls: ['Unterrichtsstunde', 'Unterrichtsstunden'], un: ['Unterrichtsreihe', 'Unterrichtsreihen'], ev: ['Termin', 'Termine'], ch: ['Stundenplan-Änderung', 'Stundenplan-Änderungen'], tt: ['', ''] };
function kmsgEnd(m) { return m.ud ? dateTimeMs(m.ud, m.ut || '23:59') : 0; }
function kmsgLive(m, at = Date.now()) { const e = kmsgEnd(m); return e ? e > at : (m.at || 0) > at - 21 * 86400000; }
function kmsgTime(ms) { return new Date(ms).toLocaleString('de-DE', { weekday: 'short', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }); }
function kmsgUntil(m) { return m.ud ? `gilt bis ${fmtDW(m.ud)}${m.ut ? ', ' + m.ut + ' Uhr' : ''}` : ''; }
function kmsgType(m) { return m.dk || m.deck ? KMSG_DECK : KMSG[m.ty] || KMSG.info; }
// Fragen an Eltern und Kinder (ab 5.0, gestellt in Schulplan Max): Zustimmung mit Unterschrift, Umfrage, Sprechtag-Termin.
// Die Frage reist als m.q in der Nachricht mit. Ältere Versionen von Schulplan Kids zeigen nur den Text mit diesem Hinweis.
const ASK_NOTE = '\n\nZum Antworten brauchst du die neueste Version von Schulplan Kids.';
// Lernkarten (ab 5.0, angelegt in Schulplan Max): Der Stapel reist als dk neben der Nachricht mit, m.dk nennt seine Kennung.
const DECK_NOTE = '\n\nZum Üben brauchst du die neueste Version von Schulplan Kids.';
function kmsgBody(m) { const x = String(m.x || ''); return m.q ? x.replace(ASK_NOTE, '') : m.dk ? x.replace(DECK_NOTE, '') : x; }
// Prüfsumme eines Eintrags – vergebene Sprechtag-Zeiten (q.x) ändern sich oft und sollen keine neue Benachrichtigung auslösen
function kHash(it) { return hashInt(JSON.stringify(it.q && it.q.x ? { ...it, q: { ...it.q, x: 0 } } : it)); }
// Sprechtag: aus Tagen [Datum, von, bis] (in Minuten) werden nummerierte Termine
function askSlots(z, len) { const o = []; (z || []).forEach(([d, a, b]) => { for (let m = a; m + len <= b && o.length < 400; m += len) o.push({ i: o.length, d, m }); }); return o; }
const askMin = (m) => `${pad2(Math.floor(m / 60))}:${pad2(m % 60)}`;
// Unterschrift: Linien als kurzer Pfad in einem Feld von 300 × 110 – nur Zahlen, M, l und Leerzeichen
const askSign = (g) => (/^M[Ml0-9 .-]{4,6000}$/.test(String(g || '')) ? String(g) : '');
// Ausschnitt eng um die Unterschrift, damit sie auch in Listen gut zu sehen ist
function askSignBox(g) {
  let x = 0, y = 0, a = 300, b = 110, c = 0, d = 0;
  for (const m of askSign(g).matchAll(/([Ml])\s*(-?[\d.]+)[ ]+(-?[\d.]+)/g)) { x = m[1] === 'M' ? +m[2] : x + +m[2]; y = m[1] === 'M' ? +m[3] : y + +m[3]; a = Math.min(a, x); b = Math.min(b, y); c = Math.max(c, x); d = Math.max(d, y); }
  const w = Math.max(c - a, 60), h = Math.max(d - b, 24); return [Math.round((a + c - w) / 2) - 5, Math.round((b + d - h) / 2) - 5, Math.round(w) + 10, Math.round(h) + 10].join(' ');
}
const askSignSVG = (g) => (askSign(g) ? `<svg class="sg-v" viewBox="${askSignBox(g)}" role="img" aria-label="Unterschrift"><path d="${askSign(g)}" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>` : '');
// Antworten sollen in Schulplan Max ankommen, wenn die Lehrkraft damit arbeitet
const kidsMax = () => (typeof Max !== 'undefined' && Max.on() ? { mx: 1 } : {});

// ------------------------------------------------------------------ Gemeinsame Kryptografie
const KCrypto = {
  newKey() { return Codec.b64u(Codec.random(32)); },
  newTag() { return Codec.b64u(Codec.random(9)); },
  async tagOf(keyB64) {
    const h = new Uint8Array(await crypto.subtle.digest('SHA-256', Codec.enc.encode('spk-tag:' + keyB64)));
    return Codec.b64u(h.subarray(0, 9));
  },
  async seal(keyB64, obj) { return Codec.b64u(await Codec.encrypt(await Codec.aesKey(keyB64), await Codec.pack(obj))); },
  async open(keyB64, b64) { return Codec.unpack(await Codec.decrypt(await Codec.aesKey(keyB64), Codec.unb64u(b64))); },
  async code(prefix, obj) { return prefix + Codec.b64u(await Codec.pack(obj)); },
  async uncode(prefix, text) {
    const m = new RegExp(prefix.replace('.', '\\.') + '([A-Za-z0-9_-]{20,})').exec(String(text || ''));
    if (!m) return null;
    try { return await Codec.unpack(Codec.unb64u(m[1])); } catch (e) { return null; }
  },
};
function excuseCodes(text) { return String(text || '').match(/SPE1\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+/g) || []; }
function excuseRange(x) { return x.to && x.to !== x.from ? `${fmtDW(x.from)} bis ${fmtDW(x.to)}` : fmtDL(x.from); }

// ------------------------------------------------------------------ Lehrer-App: Verbindungen verwalten
const KidsHub = {
  hub() {
    if (!S.kidsHub) S.kidsHub = { id: KCrypto.newTag(), sign: null, classes: {}, inbox: [] };
    const h = S.kidsHub;
    h.classes = h.classes || {}; h.inbox = h.inbox || [];
    return h;
  },
  async ensureSign() {
    const h = KidsHub.hub();
    if (!h.sign) { h.sign = await Sig.genKeys(); save(); }
    return h.sign;
  },
  cls(classId, create = false) {
    const h = KidsHub.hub();
    if (!h.classes[classId] && create) {
      h.classes[classId] = { tag: KCrypto.newTag(), ckey: KCrypto.newKey(), share: Object.fromEntries(KIDS_SHARE.map(([k, , , d]) => [k, d])), students: {}, created: Date.now() };
    }
    return h.classes[classId] || null;
  },
  async student(classId, sid, create = false) {
    const c = KidsHub.cls(classId, create);
    if (!c) return null;
    if (!c.students[sid] && create) {
      const skey = KCrypto.newKey();
      c.students[sid] = { skey, tag: await KCrypto.tagOf(skey), at: Date.now() };
      save();
    }
    return c.students[sid] || null;
  },
  teacherName() { const st = S.settings; return [st.title, st.teacher].filter(Boolean).join(' ') || 'Deine Lehrkraft'; },
  unread() { return S.kidsHub ? (S.kidsHub.inbox || []).filter((x) => !x.seen).length : 0; },

  async connectCode(classId, sid) {
    const c = cls(classId), s = stu(sid);
    const sign = await KidsHub.ensureSign();
    const k = KidsHub.cls(classId, true);
    const st = await KidsHub.student(classId, sid, true);
    return KCrypto.code('SPK1.', { v: 1, h: KidsHub.hub().id, c: k.tag, k: k.ckey, s: st.skey, n: sName(s), cn: c.name, t: KidsHub.teacherName(), sc: S.settings.school || '', sub: subjectsOf(classId).map((x) => x.name).join(', '), p: [sign.pub.x, sign.pub.y], ...kidsMax(), ...(typeof KidsFeed !== 'undefined' && KidsFeed.link() ? { f: KidsFeed.link() } : {}) });
  },

  // ---------------------------------------------------------------- Inhalte für die Kinder
  classData(classId) {
    const c = cls(classId);
    const k = KidsHub.cls(classId, true);
    const sh = k.share || {};
    const td = today();
    const st = S.settings;
    const sn = (id) => subName(id) || '';
    const out = {
      v: 1, at: Date.now(),
      cls: { name: c.name, room: c.room || '', subjects: subjectsOf(classId).map((x) => ({ n: x.name, s: x.short || '', c: x.color || '' })) },
      teacher: KidsHub.teacherName(), school: st.school || '',
      set: { periods: st.periods, days: st.days, abWeeks: !!st.abWeeks, abRef: st.abRef, year: st.year, yearStart: st.yearStart, hj2: st.hj2, yearEnd: st.yearEnd, gs: gsOf(classId).id },
      share: Object.keys(sh).filter((x) => sh[x]), ...kidsMax(),
    };
    if (sh.tt) {
      out.tt = S.timetable.filter((t) => t.classId === classId).map((t) => ({ id: t.id, d: t.day, p: t.period, w: t.week && t.week !== 'all' ? t.week : '', s: sn(t.subjectId), c: subjectColor(t.subjectId, classId), r: t.room || c.room || '' }));
      out.ch = S.changes.filter((x) => x.classId === classId && x.date >= addDays(td, -7) && x.date <= addDays(td, 90))
        .map((x) => ({ id: x.id, ty: x.type, d: x.date, p: x.period, r: x.room || '', s: sn(x.subjectId), n: x.note || '', td: x.toDate || '', tp: x.toPeriod ?? null }));
    }
    if (sh.hw) out.hw = S.homework.filter((h) => h.classId === classId && (h.due || td) >= addDays(td, -45)).map((h) => ({ id: h.id, t: h.title, x: h.desc || '', g: h.given || '', due: h.due || '', tm: h.time || '', s: sn(h.subjectId) }));
    if (sh.ls) {
      out.ls = S.lessons.filter((l) => l.classId === classId && (l.topic || l.homework || l.materials || l.status === 'ausgefallen') && l.date >= addDays(td, -120))
        .map((l) => ({ id: l.id, d: l.date, p: l.period ?? null, s: sn(l.subjectId), t: l.topic || '', h: l.homework || '', m: l.materials || '', st: l.status || '', c: sh.content ? l.content || '' : '', u: l.unitId ? ((S.units.find((u) => u.id === l.unitId) || {}).title || '') : '' }));
    }
    if (sh.un) out.un = S.units.filter((u) => u.classId === classId).map((u) => ({ id: u.id, t: u.title, a: u.start || '', b: u.end || '', n: u.lessons || '', g: u.goals || '', p: u.plan || '', col: u.color || '' }));
    if (sh.ex) out.ex = S.assessments.filter((a) => a.classId === classId && a.date && (cat(a.catId) || {}).exam).map((a) => ({ id: a.id, t: a.title, d: a.date, s: sn(a.subjectId), k: (cat(a.catId) || {}).name || '', i: a.notes || '' }));
    if (sh.ev) {
      out.ev = S.events.filter((e) => e.classId === classId || e.type === 'ferien' || e.type === 'feiertag')
        .filter((e) => (e.end || e.date) >= addDays(td, -30))
        .map((e) => ({ id: e.id, t: e.title, ty: e.type, d: e.date, e: e.end || '', tm: e.time || '', et: e.endTime || '', pl: e.place || '' }));
    }
    // Nachrichten an die ganze Klasse (immer, unabhängig von den Freigaben)
    const msg = (k.msgs || []).filter((m) => kmsgLive(m) && !(m.to || []).length).map(KidsHub.msgOut);
    if (msg.length) out.msg = msg;
    // Sprechzeiten: Wann die Lehrkraft Nachrichten von Kindern bekommen möchte
    const r = st.remind || {};
    if (r.kidsHours) out.ct = { f: r.kidsFrom || '07:00', t: r.kidsTo || '17:00' };
    // Dienst-E-Mail (nur wenn die Lehrkraft das einschaltet): Kinder und Eltern schreiben dann direkt per E-Mail
    const em = typeof Account !== 'undefined' ? Account.normEmail(st.email || '') : '';
    if (r.kidsMail && em && Account.validEmail(em)) out.em = em;
    if (KidsHub.more) KidsHub.more(classId, out);
    return out;
  },
  studentData(classId, sid) {
    const k = KidsHub.cls(classId, true);
    const sh = k.share || {};
    const s = stu(sid);
    const gs = gsOf(classId);
    const out = { v: 1, me: { n: sName(s), first: s.firstName || '' } };
    if (sh.g) {
      out.g = assessmentsOf(classId).filter((a) => assessmentGrade(a, sid) != null).map((a) => {
        const g = a.grades[sid] || {};
        const kc = cat(a.catId) || {};
        return { id: a.id, t: a.title, d: a.date || '', s: subName(a.subjectId) || '', k: kc.name || '', ex: !!kc.exam, w: Number(a.weight) || 1, v: g.v, f: gs.format(g.v), l: gs.level(g.v), p: g.p ?? null, mp: a.maxPoints || null, n: g.note || '' };
      });
    }
    if (sh.avg) {
      const subs = subjectsOf(classId);
      const per = subs.map((x) => ({ s: x.name, a: studentAverage(sid, classId, { subjectId: x.id }).avg })).filter((x) => x.a != null).map((x) => ({ s: x.s, f: fmtNum(x.a), l: gs.level(x.a) }));
      const all = studentAverage(sid, classId).avg;
      out.avg = { all: all != null ? fmtNum(all) : '', l: all != null ? gs.level(all) : 0, per };
    }
    if (sh.att) {
      out.att = [];
      S.attendance.filter((r) => r.classId === classId && r.e && r.e[sid]).forEach((r) => { const e = r.e[sid]; out.att.push({ id: r.id, d: r.date, p: r.period ?? null, s: e.s, m: e.m || null }); });
    }
    if (sh.obs) out.obs = S.observations.filter((o) => o.studentId === sid && o.kind !== 'note').map((o) => ({ id: o.id, d: o.date, k: o.kind, t: o.kind === 'lob' || o.kind === 'ha' ? o.text || '' : '' }));
    // Nachrichten nur an dieses Kind (oder an ausgewählte Kinder)
    const msg = (k.msgs || []).filter((m) => kmsgLive(m) && (m.to || []).includes(sid)).map(KidsHub.msgOut);
    if (msg.length) out.msg = msg;
    return out;
  },
  ask: null, // Schulplan Max: ask(m) liefert die Frage zu einer Nachricht, onAnswer(…) trägt die Antwort ein, more(…) ergänzt den Klassenteil, deck(id) liefert einen Kartenstapel
  deck: null,
  more: null,
  onAnswer: null,
  msgOut(m) { const o = { id: m.id, ty: m.ty || 'info', t: m.t, x: m.x || '', at: m.at, ud: m.ud || '', ut: m.ut || '' }; if (m.a === 'eltern') o.a = 'eltern'; const q = KidsHub.ask && KidsHub.ask(m); if (q) { o.q = q; o.x += ASK_NOTE; } if (m.deck && KidsHub.deck && KidsHub.deck(m.deck)) { o.dk = m.deck; o.x += DECK_NOTE; } return o; },
  // Die Kartenstapel zu diesen (fertigen) Nachrichten
  msgDecks(list) { const d = KidsHub.deck ? [...new Set(list.map((m) => m.dk).filter(Boolean))].map((id) => KidsHub.deck(id)).filter(Boolean) : []; return d.length ? { dk: d } : {}; },
  msgs(classId) { const k = KidsHub.cls(classId); return (k && k.msgs) || []; },
  connected(classId) { const k = KidsHub.cls(classId); return k ? studentsOf(classId).filter((s) => k.students[s.id]) : []; },
  // Was hat sich seit dem letzten Update geändert? (nur Klassenteil – keine Noten einzelner Kinder)
  news(classId, data) {
    const k = KidsHub.cls(classId);
    const d = data || KidsHub.classData(classId);
    const sent = (k && k.sent) || {};
    const cnt = {}, now = Date.now() + 60000, msgs = [];
    let n = 0;
    Object.keys(KNEWS).forEach((type) => (d[type] || []).forEach((it) => {
      if (sent[type + ':' + it.id] === kHash(it)) return;
      const key = type === 'msg' && it.at > now ? 'plan' : type; // geplante Nachrichten zählen, aber nicht verraten
      if (key === 'msg') msgs.push(it);
      cnt[key] = (cnt[key] || 0) + 1; n++;
    }));
    const parts = Object.entries(cnt).map(([type, x]) => type === 'tt' ? 'Stundenplan geändert' : type === 'plan' ? plural(x, 'geplante Nachricht', 'geplante Nachrichten') : plural(x, KNEWS[type][0], KNEWS[type][1]));
    return { n, cnt, parts: [...new Set(parts)], msgs, d };
  },
  pending(classId) {
    const k = KidsHub.cls(classId);
    if (!k || !k.lastUpdate || !KidsHub.connected(classId).length) return 0;
    // Nachrichten an einzelne Kinder stehen im persönlichen Teil – zählen, wenn sie nach dem letzten Update geschrieben wurden
    return KidsHub.news(classId).n + (k.msgs || []).filter((m) => (m.to || []).length && m.created > k.lastUpdate && kmsgLive(m)).length;
  },
  async buildUpdate(classId) {
    const c = cls(classId);
    const k = KidsHub.cls(classId, true);
    const sign = await KidsHub.ensureSign();
    const studs = studentsOf(classId).filter((s) => k.students[s.id]);
    const data = KidsHub.classData(classId);
    const news = KidsHub.news(classId, data);
    const now = Date.now();
    const push = typeof KidsPush !== 'undefined';
    // Kurze Einträge für Benachrichtigungen (Hausaufgaben, nächste Stunde, Ausfall …) – verschlüsselt wie alles andere
    if (push) data.push = KidsPush.forClass(k, data, now);
    const upd = { schulplan: 'kids-update', v: 1, h: KidsHub.hub().id, c: k.tag, at: now, cn: c.name, t: KidsHub.teacherName(), d: await KCrypto.seal(k.ckey, data), s: {} };
    const feed = typeof KidsFeed !== 'undefined' ? KidsFeed.link() : '';
    if (feed) upd.f = feed;
    for (const s of studs) {
      const x = k.students[s.id];
      const sd = KidsHub.studentData(classId, s.id);
      if (push) sd.push = KidsPush.forStudent(x, sd, now);
      upd.s[x.tag] = await KCrypto.seal(x.skey, sd);
    }
    upd.sig = await Sig.sign(upd, sign.priv);
    k.sent = {};
    Object.keys(KNEWS).forEach((type) => (data[type] || []).forEach((it) => { k.sent[type + ':' + it.id] = kHash(it); }));
    k.lastUpdate = Date.now(); save();
    return { upd, news };
  },
  async sendUpdate(classId) {
    const c = cls(classId);
    const k = KidsHub.cls(classId, true);
    if (!Object.keys(k.students).length) { UI.toast('Verbinde zuerst Schüler:innen mit Schulplan Kids', { type: 'err' }); return; }
    try {
      const { upd, news } = await KidsHub.buildUpdate(classId);
      const name = `Schulplan-Kids-${c.name.replace(/[^\wäöüÄÖÜß-]+/g, '_')}-${today()}.json`;
      const titles = news.msgs.slice(0, 3).map((m) => `💬 ${kmsgType(m).l}: ${m.t}`);
      const list = news.parts.filter((x) => !/Nachricht/.test(x));
      const text = `Neues aus der Klasse ${c.name} für ${KIDS_NAME} (${KidsHub.teacherName()})${titles.length || list.length ? ':' : '.'}`
        + (titles.length ? '\n' + titles.join('\n') : '') + (list.length ? '\n• ' + list.join('\n• ') : '')
        + `\n\nDatei öffnen mit ${KIDS_NAME} – jede:r sieht nur die eigenen Noten und Nachrichten.`;
      Files.shareFile(name, 'application/json', JSON.stringify(upd), text);
      setTimeout(() => { if (App.path.startsWith('/kids')) App.refresh(); }, 400);
    } catch (e) { console.error(e); UI.toast('Update konnte nicht erstellt werden', { type: 'err' }); }
  },

  // ---------------------------------------------------------------- Nachrichten senden – ohne Datei
  // Die Nachricht(en) als kurzer Code SPM1.… – verschlüsselt (für die Klasse bzw. für einzelne Kinder) und unterschrieben.
  // Der Code steht im Link hinter „#“: Diesen Teil schickt der Browser nie an einen Server.
  async msgCode(classId, list) {
    const c = cls(classId);
    const k = KidsHub.cls(classId, true);
    const sign = await KidsHub.ensureSign();
    const p = { schulplan: 'kids-msg', v: 1, h: KidsHub.hub().id, c: k.tag, at: Date.now(), cn: c.name, t: KidsHub.teacherName(), ...kidsMax() };
    // Adresse fürs automatische Verteilen – verschlüsselt, weil Links oft weitergeleitet werden (z. B. an Eltern)
    if (typeof KidsFeed !== 'undefined') p.fe = await KCrypto.seal(k.ckey, { f: KidsFeed.link() || '' });
    const all = list.filter((m) => !(m.to || []).length).map(KidsHub.msgOut);
    if (all.length) p.d = await KCrypto.seal(k.ckey, { msg: all, ...KidsHub.msgDecks(all) });
    const per = {};
    list.filter((m) => (m.to || []).length).forEach((m) => m.to.forEach((sid) => { if (k.students[sid]) (per[sid] = per[sid] || []).push(KidsHub.msgOut(m)); }));
    if (Object.keys(per).length) {
      p.s = {};
      for (const [sid, ms] of Object.entries(per)) p.s[k.students[sid].tag] = await KCrypto.seal(k.students[sid].skey, { msg: ms, ...KidsHub.msgDecks(ms) });
    }
    p.sig = await Sig.sign(p, sign.priv);
    return KCrypto.code('SPM1.', p);
  },
  openMail(href) { window.location.href = href; },
  msgLink(code) { return (typeof UPD_SITE !== 'undefined' ? UPD_SITE : 'https://superali99-tech.github.io/Schul-Organisation-App/') + 'k/#' + code; },
  // Begleittext: Betreff nur bei sichtbaren Nachrichten an die ganze Klasse – der Nachrichtentext selbst steht nie darin
  msgText(classId, list, link) {
    const c = cls(classId);
    const soon = Date.now() + 60000;
    const open = list.filter((m) => !(m.to || []).length && m.at <= soon);
    const plan = list.filter((m) => m.at > soon);
    const pers = list.filter((m) => (m.to || []).length && m.at <= soon);
    const par = list.every((m) => m.a === 'eltern');
    const lines = [`📬 ${list.length === 1 ? 'Nachricht' : 'Nachrichten'} von ${KidsHub.teacherName()} an ${par ? 'die Eltern der' : 'die'} Klasse ${c.name}${open.length ? ':' : ''}`];
    open.slice(0, 3).forEach((m) => lines.push(`💬 ${kmsgType(m).l}: ${m.t}`));
    if (pers.length) lines.push(pers.length === list.length ? 'Nur für einzelne Kinder – nur sie können sie öffnen.' : `Dazu ${plural(pers.length, 'Nachricht', 'Nachrichten')} für einzelne Kinder.`);
    if (plan.length) lines.push(plan.length === 1 ? `Erscheint am ${kmsgTime(plan[0].at)}.` : `Dazu ${plural(plan.length, 'geplante Nachricht', 'geplante Nachrichten')}.`);
    return `${lines.join('\n')}\n\nÖffnen in ${KIDS_NAME}:\n${link}`;
  },
  // E-Mail-Adressen der Eltern: ganze Klasse oder nur die der ausgewählten Kinder
  msgMails(classId, list) {
    const ids = list.some((m) => !(m.to || []).length) ? studentsOf(classId).map((x) => x.id) : [...new Set(list.flatMap((m) => m.to || []))];
    return [...new Set(ids.map((id) => (stu(id) || {}).parentEmail).filter(Boolean))];
  },
  // Senden: automatisch (wenn eingerichtet) und/oder als Link – eine Datei braucht es nicht mehr
  async sendMsg(classId, ids, opt = {}) {
    const c = cls(classId);
    const k = KidsHub.cls(classId);
    const list = ((k && k.msgs) || []).filter((m) => ids.includes(m.id));
    if (!c || !list.length) { if (opt.onClose) opt.onClose(); return; }
    const feedOn = typeof KidsFeed !== 'undefined' && !!KidsFeed.link();
    if (feedOn) UI.toast('Wird gesendet …', { ms: 1500 });
    const auto = feedOn ? await KidsFeed.publishNow() : false;
    let code;
    try { code = await KidsHub.msgCode(classId, list); } catch (e) { console.error(e); UI.toast('Die Nachricht konnte nicht verschlüsselt werden', { type: 'err' }); return; }
    const link = KidsHub.msgLink(code);
    const text = KidsHub.msgText(classId, list, link);
    const m0 = list[0], tt = kmsgType(m0);
    const soon = Date.now() + 60000;
    const plan = list.every((m) => m.at > soon);
    const anyAll = list.some((m) => !(m.to || []).length);
    const mails = KidsHub.msgMails(classId, list);
    const desk = !!window.SCHULPLAN_DESKTOP || (!Native.has && !navigator.share);
    const mark = (how) => { list.forEach((m) => { m.sent = Date.now(); m.via = how; }); save(); if (App.path.startsWith('/kids')) App.refresh(); };
    if (auto) mark('auto');
    const who = (m) => { const one = (m.to || []).length === 1 && stu(m.to[0]), par = m.a === 'eltern'; return !(m.to || []).length ? `${par ? 'Eltern der' : 'Ganze'} Klasse ${c.name}` : one ? `${par ? 'Eltern von ' : ''}${sName(one)}` : `${par ? 'Eltern von ' : ''}${plural(m.to.length, 'Kind', par ? 'Kindern' : 'Kinder')}`; };
    const prev = list.length === 1
      ? `<div class="km-prev" style="--mc:${tt.c}"><span class="km-ic">${icon(tt.i)}</span><div><b>${esc(m0.t)}</b><small>${esc([tt.l, who(m0), m0.at > soon ? 'erscheint ' + kmsgTime(m0.at) : 'sofort', kmsgUntil(m0)].filter(Boolean).join(' · '))}</small></div></div>`
      : `<div class="km-prev"><span class="km-ic">${icon('message-circle')}</span><div><b>${esc(plural(list.length, 'Nachricht', 'Nachrichten'))}</b><small>Klasse ${esc(c.name)}</small></div></div>`;
    const row = (x, ic, t, sub, col) => `<button type="button" class="li" data-x="${x}"><div class="li-ic set-ic" style="--lc:${col}">${icon(ic)}</div><div class="li-main"><div class="li-t">${esc(t)}</div>${sub ? `<div class="li-s">${esc(sub)}</div>` : ''}</div>${icon('chevron-right', 'chev')}</button>`;
    const ways = `<div class="card pad0 km-ways"><div class="list">
        ${row('share', desk ? 'copy' : 'share-2', desk ? 'Nachricht mit Link kopieren' : 'In die Klassen-Gruppe teilen', desk ? 'Dann in WhatsApp, Signal, Teams oder eine E-Mail einfügen' : 'WhatsApp, Signal, Teams, E-Mail …', '#16a34a')}
        ${row('mail', 'mail', mails.length ? `Per E-Mail an die Eltern (${mails.length})` : 'Per E-Mail', mails.length ? 'Adressen aus der Klassenliste, unsichtbar in Bcc' : 'Mit deinem E-Mail-Programm', '#0ea5e9')}
        ${link.length <= 1500 ? row('qr', 'qr-code', 'QR-Code zeigen', 'Im Unterricht mit Schulplan Kids scannen', '#8b5cf6') : ''}
        ${row('copy', 'link', 'Nur den Link kopieren', '', '#64748b')}
      </div></div>`;
    const safe = `<p class="muted small km-safe">${icon('lock')}<span>Verschlüsselt und von dir unterschrieben – nur ${anyAll ? 'Kinder deiner Klasse' : 'die ausgewählten Kinder'} können sie öffnen.</span></p>`;
    let title, body;
    if (auto) {
      title = plan ? 'Geplant ✓' : 'Gesendet ✓';
      body = `<div class="km-done">${icon('circle-check')}<div><b>${plan ? `Erscheint am ${esc(kmsgTime(m0.at))} bei den Kindern` : 'Die Kinder bekommen sie automatisch'}</b><span>Über „Automatisch verteilen“ – mit Benachrichtigung auf dem Handy. Eine Datei brauchst du nicht.</span></div></div>${prev}
        <p class="text2 small km-how">Kinder, die das automatische Verteilen noch nicht haben, erreichst du zusätzlich per Link:</p>${ways}${safe}`;
    } else {
      title = 'Nachricht senden';
      body = `${prev}${feedOn ? `<div class="banner warn">${icon('triangle-alert')}<div>Automatisch senden hat gerade nicht geklappt – ist die Cloud-Datei noch da? Teile die Nachricht diesmal per Link.</div></div>` : ''}
        <p class="text2 small km-how">${list.some((m) => m.ask && m.fix == null) ? `So kommt sie an: Teile den Link, zum Beispiel in der Eltern-Gruppe. ${m0.a === 'eltern' ? 'Die Eltern' : 'Die Kinder'} tippen darauf und antworten in ${KIDS_NAME}. Die Antwort schicken sie dir genauso zurück.` : m0.deck ? `So kommen sie an: Teile den Link. Die Kinder tippen darauf und üben gleich in ${KIDS_NAME}.` : `So kommt sie an – <b>ganz ohne Datei</b>: Teile den Link. Die Kinder tippen darauf und lesen die Nachricht in ${KIDS_NAME}.`}</p>${ways}
        ${!feedOn && typeof KidsFeed !== 'undefined' && KidsFeed.supported() ? `<div class="banner km-tip">${icon('sparkles')}<div><b>Noch einfacher:</b> Einmal „Automatisch verteilen“ einrichten – dann kommt jede Nachricht von selbst bei den Kindern an, mit Benachrichtigung. <a class="lk" data-x="setup">Jetzt einrichten</a></div></div>` : ''}${safe}`;
    }
    UI.open({
      title, body, cls: 'km-sheet', onClose: opt.onClose,
      foot: `<button class="btn btn-primary" data-x="ok">${icon('check')}Fertig</button>${list.some((m) => m.ask || m.deck) ? '' : `<button class="btn btn-ghost" data-x="file">${icon('file-down')}Ganzes Update als Datei</button>`}`,
      onMount: (el, mm) => {
        el.addEventListener('click', (e) => {
          const b = e.target.closest('[data-x]');
          if (!b) return;
          const x = b.dataset.x;
          if (x === 'ok') mm.close();
          else if (x === 'share') { Files.share(`${KIDS_NAME} · Klasse ${c.name}`, text); mark('link'); }
          else if (x === 'copy') { Files.copy(link); mark('link'); }
          else if (x === 'mail') {
            const subj = list.length === 1 && !(m0.to || []).length && m0.at <= soon ? `Klasse ${c.name}: ${m0.t}` : `Nachricht von ${KidsHub.teacherName()} – Klasse ${c.name}`;
            const head = `mailto:?${mails.length ? 'bcc=' + encodeURIComponent(mails.join(',')) + '&' : ''}subject=${encodeURIComponent(subj)}&body=`;
            let href = head + encodeURIComponent(text);
            if (href.length > 1900) { Files.copy(text); href = head + encodeURIComponent('Die Nachricht mit dem Link ist kopiert – bitte hier einfügen.'); }
            mark('mail');
            KidsHub.openMail(href);
          } else if (x === 'qr') {
            mark('qr');
            UI.open({ title: 'QR-Code für die Klasse', body: `<div class="qr-box km-qr">${qrSVG(link)}</div><p class="center small text2">In ${KIDS_NAME}: <b>Verbinden</b> → <b>QR-Code scannen</b>. Oder einfach mit der Handy-Kamera scannen.</p>` });
          } else if (x === 'setup') { mm.close(); KidsFeed.setup(); }
          else if (x === 'file') { mm.close(); KidsHub.sendUpdate(classId); }
        });
      },
    });
  },

  // ---------------------------------------------------------------- Nachricht an die Kinder schreiben
  msgForm(classId, pre = {}) {
    const ready = activeClasses().filter((c) => KidsHub.connected(c.id).length);
    if (!ready.length) { UI.toast('Verbinde zuerst Schüler:innen einer Klasse mit Schulplan Kids', { type: 'err', ms: 4500 }); return; }
    if (!classId || !ready.some((c) => c.id === classId)) {
      if (ready.length === 1) classId = ready[0].id;
      else { UI.menu('Nachricht an welche Klasse?', ready.map((c) => ({ l: c.name, s: plural(KidsHub.connected(c.id).length, 'Kind verbunden', 'Kinder verbunden'), i: 'users', c: classColor(c), fn: () => KidsHub.msgForm(c.id, pre) }))); return; }
    }
    const c = cls(classId);
    const studs = KidsHub.connected(classId);
    const now = new Date();
    const later = new Date(Date.now() + 3600000);
    UI.form({
      title: `Nachricht an ${c.name}`,
      submit: 'Senden',
      fields: [
        { k: 'who', label: 'An wen?', type: 'seg', opts: [{ v: 'all', l: 'Ganze Klasse', i: 'users' }, { v: 'some', l: 'Ausgewählte', i: 'user-check' }] },
        { k: 'to', label: `Kinder (${studs.length} verbunden)`, type: 'multi', opts: studs.map((s) => ({ v: s.id, l: sName(s) })), if: 'who=some' },
        { k: 'ty', label: 'Worum geht es?', type: 'chips', opts: Object.entries(KMSG).map(([v, m]) => ({ v, l: m.l, i: m.i })) },
        { k: 't', label: 'Betreff', req: true, ph: 'z. B. Morgen Sportzeug mitbringen', maxlength: 120 },
        { k: 'x', label: 'Nachricht', type: 'textarea', rows: 4, ph: 'Was sollen die Kinder wissen?' },
        { type: 'section', label: 'Wann senden?', i: 'send' },
        { k: 'when', type: 'seg', opts: [{ v: 'now', l: 'Sofort', i: 'zap' }, { v: 'later', l: 'Zu einer Uhrzeit', i: 'clock' }] },
        { k: 'sd', label: 'Datum', type: 'date', half: true, if: 'when=later' },
        { k: 'st', label: 'Uhrzeit', type: 'time', half: true, if: 'when=later' },
        { type: 'section', label: 'Bis wann gilt sie?', i: 'calendar-clock' },
        { k: 'ud', label: 'Datum (optional)', type: 'date', half: true },
        { k: 'ut', label: 'Uhrzeit (optional)', type: 'time', half: true },
        { type: 'html', html: `<p class="muted small" style="margin:2px 2px 0">Die Kinder sehen die Nachricht ab der Sendezeit und bekommen dann eine Benachrichtigung. Gesendet wird ohne Datei: automatisch (wenn eingerichtet) oder als Link, z. B. in der Klassen-Gruppe. Nach dem „gilt bis“ verschwindet sie aus der Liste.</p>` },
      ],
      values: { who: pre.to && pre.to.length ? 'some' : 'all', to: pre.to || [], ty: pre.ty || 'info', t: pre.t || '', x: '', when: 'now', sd: iso(later), st: `${pad2(later.getHours())}:00`, ud: '', ut: '' },
      onSave: async (v) => {
        const to = v.who === 'some' ? (v.to || []) : [];
        if (v.who === 'some' && !to.length) { UI.toast('Bitte wähle mindestens ein Kind', { type: 'err' }); return false; }
        let at = Date.now();
        if (v.when === 'later') {
          if (!v.sd || !v.st) { UI.toast('Bitte Datum und Uhrzeit zum Senden angeben', { type: 'err' }); return false; }
          at = dateTimeMs(v.sd, v.st);
          if (at < Date.now() - 60000) { UI.toast('Die Sendezeit liegt in der Vergangenheit', { type: 'err' }); return false; }
        }
        if (v.ut && !v.ud) v.ud = v.when === 'later' ? v.sd : iso(now);
        if (v.ud && dateTimeMs(v.ud, v.ut || '23:59') <= at) { UI.toast('„Gilt bis“ muss nach der Sendezeit liegen', { type: 'err' }); return false; }
        const k = KidsHub.cls(classId, true);
        k.msgs = (k.msgs || []).filter((m) => kmsgEnd(m) ? kmsgEnd(m) > Date.now() - 60 * 86400000 : m.at > Date.now() - 90 * 86400000);
        const msg = { id: uid(), ty: v.ty || 'info', t: v.t.trim(), x: (v.x || '').trim(), at, ud: v.ud || '', ut: v.ut || '', to, created: Date.now(), reply: pre.reply || '' };
        k.msgs.unshift(msg);
        save();
        setTimeout(() => KidsHub.sendMsg(classId, [msg.id]), 300);
        return true;
      },
    });
  },

  // ---------------------------------------------------------------- Entschuldigungen empfangen
  async importExcuses(text, { quiet = false } = {}) {
    const h = S.kidsHub;
    const codes = excuseCodes(text);
    if (!codes.length) return 0;
    let added = 0, foreign = 0, dup = 0, answers = 0;
    const got = [];
    for (const code of codes) {
      const [, hub, ctag, stag, data] = code.split('.');
      if (!h || hub !== h.id) { foreign++; continue; }
      const classId = Object.keys(h.classes).find((id) => h.classes[id].tag === ctag);
      if (!classId) { foreign++; continue; }
      const k = h.classes[classId];
      const sid = Object.keys(k.students).find((id) => k.students[id].tag === stag);
      if (!sid) { foreign++; continue; }
      let x;
      try { x = await KCrypto.open(k.students[sid].skey, data); } catch (e) { foreign++; continue; }
      const isMsg = x && x.kind === 'msg';
      if (!x || (!x.from && !isMsg) || (isMsg && !String(x.n || '').trim())) { foreign++; continue; }
      if (isMsg && x.q && KidsHub.onAnswer && KidsHub.onAnswer(classId, sid, x, quiet)) { answers++; continue; }
      if (h.inbox.some((y) => y.xid === x.id)) { dup++; continue; }
      const item = { id: uid(), xid: x.id, kind: isMsg ? 'msg' : 'ex', classId, sid, from: isMsg ? '' : x.from, to: isMsg ? '' : x.to || x.from, reason: isMsg ? '' : x.r || '', note: String(x.n || '').slice(0, isMsg ? 2000 : 600), by: String(x.by || '').slice(0, 80), name: String(x.name || '').slice(0, 80), periods: isMsg ? '' : x.ps || '', created: x.at || Date.now(), received: Date.now(), seen: false, applied: isMsg };
      if (isMsg && x.t) item.subj = String(x.t).replace(/\s+/g, ' ').slice(0, 160);
      if (x.ro === 'eltern' || x.ro === 'kind') item.ro = x.ro;
      h.inbox.unshift(item);
      got.push(item);
      added++;
    }
    if (added) {
      save();
      Native.call('vibrate', 60);
      if (!quiet) KidsHub.showExcuse(got[0], got.length);
      if (App.path.startsWith('/mail')) App.refresh();
      if (typeof navBadges === 'function') navBadges();
    } else if (!quiet && !answers) {
      UI.toast(dup ? 'Diese Nachricht ist schon da' : foreign ? 'Diese Nachricht gehört zu einer anderen Lehrkraft oder Klasse' : 'Keine Entschuldigung oder Nachricht erkannt', { type: dup ? '' : 'err', ms: 4500 });
    }
    return added + answers;
  },
  showExcuse(x, more = 1) {
    x.seen = true; save();
    const s = stu(x.sid), c = cls(x.classId);
    if (x.kind === 'msg') {
      UI.open({
        title: 'Nachricht',
        body: `<div class="kx-head"><div class="kx-ic">${icon('message-circle')}</div><div><b>${esc(s ? sName(s) : x.name || 'Schüler:in')}</b><span>Klasse ${esc(c ? c.name : '?')}${x.by ? ' · von ' + esc(x.by) + (x.ro === 'eltern' ? ' (Eltern)' : '') : ''}</span></div></div>
          <div class="card kx-msg">${x.subj ? `<b class="kx-subj">${esc(x.subj)}</b>` : ''}<p>${nl2br(x.note)}</p><small class="muted">${esc(kmsgTime(x.created))}</small></div>
          ${more > 1 ? `<p class="small text2">${more - 1} weitere Nachricht(en) liegen im Postfach.</p>` : ''}`,
        foot: `<button class="btn btn-primary" data-act="kx-reply" data-id="${x.id}">${icon('send')}Antworten</button><button class="btn" data-act="kx-close">Schließen</button>`,
      });
      return;
    }
    const days = [];
    for (let d = x.from; d <= x.to && days.length < 21; d = addDays(d, 1)) days.push(d);
    UI.open({
      title: 'Entschuldigung',
      body: `<div class="kx-head"><div class="kx-ic">${icon('mail-check')}</div><div><b>${esc(s ? sName(s) : x.name || 'Schüler:in')}</b><span>Klasse ${esc(c ? c.name : '?')}</span></div></div>
        <div class="card"><dl class="kv">
          <dt>Fehlt</dt><dd>${esc(excuseRange(x))}${x.periods ? ' · ' + esc(x.periods) : ''}</dd>
          ${x.reason ? `<dt>Grund</dt><dd>${esc(EXCUSE_REASONS[x.reason] || x.reason)}</dd>` : ''}
          ${x.note ? `<dt>Nachricht</dt><dd>${nl2br(x.note)}</dd>` : ''}
          ${x.by ? `<dt>Von</dt><dd>${esc(x.by)}</dd>` : ''}
          <dt>Gesendet</dt><dd>${esc(new Date(x.created).toLocaleString('de-DE', { dateStyle: 'short', timeStyle: 'short' }))}</dd>
        </dl></div>
        ${more > 1 ? `<p class="small text2">${more - 1} weitere Entschuldigung(en) liegen im Postfach.</p>` : ''}
        ${x.applied ? `<div class="banner ok">${icon('circle-check')}<div>Im Klassenbuch als <b>entschuldigt</b> eingetragen.</div></div>` : ''}`,
      foot: `${x.applied ? '' : `<button class="btn btn-primary" data-act="kx-apply" data-id="${x.id}">${icon('user-check')}Als entschuldigt eintragen</button>`}<button class="btn" data-act="kx-close">Schließen</button>`,
    });
  },
  applyExcuse(x) {
    const s = stu(x.sid);
    if (!s) return 0;
    let n = 0;
    for (let d = x.from; d <= x.to && n < 120; d = addDays(d, 1)) {
      if (dow(d) >= S.settings.days) continue;
      const ls = lessonsOn(d).filter((l) => l.classId === x.classId && !l.cancelled);
      const periods = ls.length ? ls.map((l) => l.period) : [null];
      periods.forEach((p) => {
        const r = attEnsure(x.classId, d, p);
        const cur = r.e[x.sid];
        if (!cur || cur.s === 'f') { r.e[x.sid] = { ...(cur || {}), s: 'e', n: 'Entschuldigt über Schulplan Kids' }; n++; }
      });
    }
    x.applied = true; save();
    return n;
  },
};

A['kx-close'] = () => { UI.closeTop(); if (App.path.startsWith('/kids') || App.path === '/today') App.refresh(); };
A['kx-apply'] = (el) => {
  const x = (S.kidsHub.inbox || []).find((y) => y.id === el.dataset.id);
  if (!x) return;
  const n = KidsHub.applyExcuse(x);
  UI.closeTop();
  UI.toast(n ? `Eingetragen: ${plural(n, 'Stunde', 'Stunden')} entschuldigt ✓` : 'Schon eingetragen ✓');
  App.refresh();
};
A['kx-reply'] = (el) => {
  const x = (S.kidsHub.inbox || []).find((y) => y.id === el.dataset.id);
  if (!x) return;
  UI.closeTop();
  const k = KidsHub.cls(x.classId);
  if (!k || !k.students[x.sid]) { UI.toast('Dieses Kind ist nicht mehr verbunden', { type: 'err' }); return; }
  const it = typeof Mail !== 'undefined' && Mail.find('k-' + x.id);
  if (it) { Mail.reply(it); return; }
  KidsHub.msgForm(x.classId, { to: [x.sid], ty: 'info', t: 'Antwort auf deine Nachricht', reply: x.id });
};
A['kx-open'] = (el) => { const x = (S.kidsHub.inbox || []).find((y) => y.id === el.dataset.id); if (x) KidsHub.showExcuse(x); };
A['kx-del'] = async (el) => {
  if (!(await UI.confirm('Diesen Eintrag aus dem Postfach löschen?', { danger: true, ok: 'Löschen' }))) return;
  S.kidsHub.inbox = S.kidsHub.inbox.filter((y) => y.id !== el.dataset.id); save(); App.refresh();
};
A['kx-paste'] = async () => {
  const t = await UI.prompt('Nachricht einfügen', { multiline: true, ph: 'Entschuldigung oder Nachricht mit dem Code SPE1… hier einfügen', ok: 'Übernehmen' });
  if (t) KidsHub.importExcuses(t);
};

// ------------------------------------------------------------------ Lehrer-App: Seiten
App.def('/kids', () => {
  const h = KidsHub.hub();
  const list = activeClasses();
  let html = `<div class="kids-hero"><div class="kids-logo">${icon('smile')}</div><div><b>${KIDS_NAME}</b><span>Die App für deine Schüler:innen: Stundenplan, Hausaufgaben, Themen, Planung und die <b>eigenen</b> Noten – nur ansehen. Eltern können Entschuldigungen schicken.</span></div></div>`;
  const inbox = h.inbox || [];
  const anyKids = list.some((c) => KidsHub.connected(c.id).length);
  html += `<button class="k-excuse-btn kids-write" data-act="kids-msg" ${anyKids ? '' : 'disabled'}>${icon('send')}<span><b>Nachricht an die Kinder</b><small>${anyKids ? 'An die ganze Klasse oder einzelne Kinder – sofort oder zu einer Uhrzeit' : 'Verbinde zuerst Kinder mit ' + KIDS_NAME}</small></span>${icon('chevron-right')}</button>`;
  html += `<div class="section-title">${icon('mail')}Postfach${KidsHub.unread() ? ` <span class="badge red">${KidsHub.unread()} neu</span>` : ''}</div>`;
  html += inbox.length ? `<div class="card pad0"><div class="list">${inbox.slice(0, 30).map((x) => {
    const s = stu(x.sid);
    const msg = x.kind === 'msg';
    const sub = msg ? String(x.note || '').replace(/\s+/g, ' ').slice(0, 90) : excuseRange(x) + (x.reason ? ' · ' + (EXCUSE_REASONS[x.reason] || '') : '');
    return `<div class="li" data-act="kx-open" data-id="${x.id}"><div class="li-ic set-ic" style="--lc:${msg ? '#0ea5e9' : x.applied ? '#16a34a' : '#ea580c'}">${icon(msg ? 'message-circle' : x.applied ? 'circle-check' : 'mail')}</div><div class="li-main"><div class="li-t">${esc(s ? sName(s) : x.name)} · ${esc(cName(x.classId))}${x.seen ? '' : ' <span class="badge red">Neu</span>'}</div><div class="li-s">${msg ? 'Nachricht: ' : 'Entschuldigung: '}${esc(sub)}</div></div><button class="btn btn-icon btn-ghost" data-act="kx-del" data-id="${x.id}" aria-label="Löschen">${icon('trash-2')}</button></div>`;
  }).join('')}</div></div>` : `<div class="card"><p class="text2" style="margin:0">Noch nichts da. Wenn Kinder oder Eltern in ${KIDS_NAME} eine Entschuldigung oder Nachricht senden, bekommst du sie z. B. per WhatsApp, Signal oder E-Mail. Teile sie mit Schulplan oder füge sie hier ein.</p></div>`;
  html += `<div class="btn-row"><button class="btn" data-act="kx-paste">${icon('clipboard-paste')}Nachricht einfügen</button><button class="btn" data-nav="/settings/reminders">${icon('bell')}Zeiten & Erinnerungen</button></div>`;
  if (typeof KidsFeed !== 'undefined') html += KidsFeed.card();
  html += `<div class="section-title">${icon('users')}Klassen verbinden</div>`;
  html += list.length ? `<div class="card pad0"><div class="list">${list.map((c) => {
    const k = h.classes[c.id];
    const n = k ? studentsOf(c.id).filter((s) => k.students[s.id]).length : 0;
    const pend = n ? KidsHub.pending(c.id) : 0;
    return `<div class="li" data-nav="/kids/${c.id}"><div class="li-ic set-ic" style="--lc:${classColor(c)}">${icon('users')}</div><div class="li-main"><div class="li-t">${esc(c.name)}${pend ? ' <span class="badge orange">Neues nicht gesendet</span>' : ''}</div><div class="li-s">${n ? `${n} von ${studentsOf(c.id).length} verbunden${k.lastUpdate ? ' · Update ' + esc(relDay(iso(new Date(k.lastUpdate)))) : ''}` : 'Noch nicht verbunden'}</div></div>${icon('chevron-right', 'chev')}</div>`;
  }).join('')}</div></div>` : UI.empty('users', 'Lege zuerst eine Klasse an.');
  html += `<div class="section-title">${icon('shield-check')}So bleibt es sicher</div><div class="card"><ul class="up-list">
    <li>Jedes Kind bekommt einen eigenen Code und sieht <b>nur die eigenen</b> Noten und Fehlzeiten.</li>
    <li>Alles ist Ende-zu-Ende verschlüsselt und von dir digital unterschrieben – niemand kann Updates fälschen.</li>
    <li>Es gibt keinen Server: Nachrichten teilst du als Link, Updates als Datei (z. B. in der Klassen-Gruppe oder per E-Mail) – oder alles geht automatisch über deine eigene Cloud. Auch dort liegt alles nur verschlüsselt.</li>
    <li>Private Notizen, Beobachtungen und Gesprächsprotokolle werden nie übertragen.</li></ul></div>`;
  return { title: KIDS_NAME, tab: 'more', icon: 'smile', html };
});

App.def('/kids/:classId', (p) => {
  const c = cls(p.classId);
  if (!c) return { title: KIDS_NAME, html: UI.empty('users', 'Klasse nicht gefunden.') };
  const k = KidsHub.cls(c.id);
  const studs = studentsOf(c.id);
  const sh = (k && k.share) || Object.fromEntries(KIDS_SHARE.map(([x, , , d]) => [x, d]));
  const n = k ? studs.filter((s) => k.students[s.id]).length : 0;
  let html = UI.stats([{ v: n, l: 'verbunden' }, { v: studs.length - n, l: 'noch nicht' }, { v: k && k.lastUpdate ? fmtDS(iso(new Date(k.lastUpdate))) : '–', l: 'letztes Update' }]);
  const news = n && k ? KidsHub.news(c.id) : { n: 0, parts: [] };
  html += `<div class="card kids-send"><div class="card-h"><h3>${icon('send')}Update an die Klasse</h3>${news.n && k.lastUpdate ? '<span class="badge orange">Neues da</span>' : ''}</div>
    <p class="text2 small">${typeof KidsFeed !== 'undefined' && KidsFeed.link() ? `${icon('cloud')} <b>Wird automatisch verteilt.</b> Eine Datei brauchst du nur noch einmal für Kinder, die den Link noch nicht haben. ` : ''}${news.n && k.lastUpdate ? `Seit dem letzten Update neu: <b>${esc(news.parts.join(', '))}</b>. ` : ''}Erstellt eine verschlüsselte Datei mit allem, was du unten freigibst. Teile sie in der Klassen-Gruppe, per E-Mail oder in der Schul-Cloud. Die Kinder öffnen sie mit ${KIDS_NAME}.</p>
    <button class="btn btn-primary btn-block" data-act="kids-send" data-id="${c.id}" ${n ? '' : 'disabled'}>${icon('share-2')}Update jetzt senden</button></div>`;
  // Nachrichten an die Klasse
  const msgs = (k && k.msgs) || [];
  const nowMs = Date.now();
  const mrow = (m) => {
    const t = kmsgType(m);
    const who = (m.to || []).length ? (m.to.length === 1 ? (stu(m.to[0]) ? sName(stu(m.to[0])) : '1 Kind') : plural(m.to.length, 'Kind', 'Kinder')) : 'Ganze Klasse';
    const state = (m.at > nowMs ? `<span class="badge acc">${icon('clock')}${esc(kmsgTime(m.at))}</span>` : kmsgLive(m) ? '<span class="badge green">aktiv</span>' : '<span class="badge">abgelaufen</span>')
      + (m.sent ? `<span class="badge">${icon(m.via === 'auto' ? 'cloud' : 'send')}${m.via === 'auto' ? 'automatisch gesendet' : 'gesendet'}</span>` : '');
    return `<div class="li"><div class="li-ic set-ic" style="--lc:${t.c}">${icon(t.i)}</div><div class="li-main"><div class="li-t">${esc(m.t)}</div><div class="li-s">${esc([t.l, who, kmsgUntil(m)].filter(Boolean).join(' · '))}</div><div class="row row-wrap" style="gap:4px;margin-top:4px">${state}</div></div>${kmsgLive(m) ? `<button class="btn btn-icon btn-ghost" data-act="kids-msg-send" data-c="${c.id}" data-id="${m.id}" aria-label="Senden" title="Senden">${icon('send')}</button>` : ''}<button class="btn btn-icon btn-ghost" data-act="kids-msg-del" data-c="${c.id}" data-id="${m.id}" aria-label="Löschen">${icon('trash-2')}</button></div>`;
  };
  html += `<div class="section-title">${icon('message-circle')}Nachrichten an die Kinder</div>
    <div class="card pad0"><div class="list">${msgs.slice(0, 12).map(mrow).join('')}
    <button class="li li-add" data-act="kids-msg" data-id="${c.id}" ${n ? '' : 'disabled'}><div class="li-ic set-ic" style="--lc:var(--accent)">${icon('plus')}</div><div class="li-main"><div class="li-t">Neue Nachricht</div><div class="li-s">${n ? 'An alle oder einzelne Kinder · sofort oder geplant · mit „gilt bis“' : 'Verbinde zuerst Kinder (unten)'}</div></div></button></div></div>`;
  html += `<div class="section-title">${icon('qr-code')}Schüler:innen verbinden</div>
    <div class="btn-row"><button class="btn" data-act="kids-print" data-id="${c.id}" ${studs.length ? '' : 'disabled'}>${icon('printer')}Alle Codes drucken</button></div>
    ${studs.length ? `<div class="card pad0"><div class="list">${studs.map((s) => {
      const on = k && k.students[s.id];
      return `<div class="li" data-act="kids-code" data-c="${c.id}" data-s="${s.id}">${UI.avatar(s, 'sm')}<div class="li-main"><div class="li-t">${esc(sName(s))}</div><div class="li-s">${on ? 'Code erstellt · ' + esc(fmtD(iso(new Date(on.at)))) : 'Noch kein Code'}</div></div>${on ? '<span class="badge ok">verbunden</span>' : icon('qr-code', 'chev')}</div>`;
    }).join('')}</div></div>` : UI.empty('users', 'Diese Klasse hat noch keine Schüler:innen.')}`;
  html += `<div class="section-title">${icon('eye')}Das sehen die Kinder</div><div class="card pad0"><div class="list">${KIDS_SHARE.map(([key, label, ic]) => `<label class="li"><div class="li-ic set-ic" style="--lc:${setColor(ic)}">${icon(ic)}</div><div class="li-main"><div class="li-t">${esc(label)}</div></div><input type="checkbox" class="switch" data-act="kids-share" data-c="${c.id}" data-k="${key}" ${sh[key] ? 'checked' : ''}></label>`).join('')}</div></div>
    <p class="muted small" style="margin:0 4px">Nie übertragen werden: private Notizen, Beobachtungen vom Typ „Notiz", Elterngespräche, Sitzplan und Daten anderer Kinder.</p>`;
  if (k) html += `<button class="btn btn-ghost danger mt" data-act="kids-reset" data-id="${c.id}">${icon('rotate-ccw')}Alle Codes dieser Klasse ungültig machen</button>`;
  return { title: `${KIDS_NAME} · ${c.name}`, tab: 'more', icon: 'smile', html };
});

A['kids-share'] = (el) => {
  const k = KidsHub.cls(el.dataset.c, true);
  k.share[el.dataset.k] = el.checked;
  save();
};
A['kids-send'] = (el) => KidsHub.sendUpdate(el.dataset.id);
A['kids-msg'] = (el) => KidsHub.msgForm(el.dataset.id || '');
A['kids-msg-send'] = (el) => KidsHub.sendMsg(el.dataset.c, [el.dataset.id]);
// Von überall (Heute, Mehr, Einstellungen): Nachricht an Schüler:innen in Schulplan Kids
A['kids-msg-go'] = () => {
  if (activeClasses().some((c) => KidsHub.connected(c.id).length)) { KidsHub.msgForm(''); return; }
  App.navigate('/kids');
  setTimeout(() => UI.toast(`Verbinde zuerst Schüler:innen mit ${KIDS_NAME} – dann kannst du ihnen Nachrichten senden.`, { ms: 5000 }), 350);
};
A['kids-msg-del'] = async (el) => {
  const k = KidsHub.cls(el.dataset.c);
  if (!k || !(await UI.confirm('Diese Nachricht löschen? Beim nächsten Update verschwindet sie auch bei den Kindern.', { danger: true, ok: 'Löschen' }))) return;
  k.msgs = (k.msgs || []).filter((m) => m.id !== el.dataset.id); save(); App.refresh(); UI.toast('Nachricht gelöscht');
};
A['kids-code'] = async (el) => {
  const c = cls(el.dataset.c), s = stu(el.dataset.s);
  const code = await KidsHub.connectCode(c.id, s.id);
  App.refresh();
  UI.open({
    title: `${sName(s)} verbinden`,
    body: `<div class="qr-box">${qrSVG(code)}</div>
      <p class="center small text2">In ${KIDS_NAME}: <b>Verbinden</b> → <b>QR-Code scannen</b>. Oder den Code als Nachricht an die Eltern schicken.</p>
      <div class="banner warn">${icon('shield-alert')}<div>Der Code gehört nur zu <b>${esc(sName(s))}</b>. Wer ihn hat, sieht die Noten dieses Kindes – bitte nur persönlich oder an die Eltern geben.</div></div>`,
    foot: `<button class="btn" data-act="kids-code-share" data-c="${c.id}" data-s="${s.id}">${icon('share-2')}Als Nachricht</button><button class="btn" data-act="kids-code-new" data-c="${c.id}" data-s="${s.id}">${icon('rotate-ccw')}Neuer Code</button>`,
  });
};
A['kids-code-share'] = async (el) => {
  const c = cls(el.dataset.c), s = stu(el.dataset.s);
  const code = await KidsHub.connectCode(c.id, s.id);
  Files.share(`${KIDS_NAME}: ${sName(s)}`, `Hallo! So verbindest du ${KIDS_NAME} mit der Klasse ${c.name} (${KidsHub.teacherName()}):\n1. ${KIDS_NAME} öffnen → „Verbinden"\n2. „Code einfügen" und diese ganze Nachricht einfügen.\n\nPersönlicher Code für ${sName(s)} – bitte nicht weitergeben:\n${code}`);
};
A['kids-code-new'] = async (el) => {
  if (!(await UI.confirm('Neuen Code erstellen? Der alte Code bekommt dann keine Updates mehr.', { ok: 'Neuer Code' }))) return;
  const k = KidsHub.cls(el.dataset.c, true);
  delete k.students[el.dataset.s];
  save();
  UI.closeTop();
  A['kids-code'](el);
};
A['kids-reset'] = async (el) => {
  if (!(await UI.confirm('Alle Codes dieser Klasse ungültig machen? Danach brauchen alle Kinder einen neuen Code.', { danger: true, ok: 'Ungültig machen' }))) return;
  delete KidsHub.hub().classes[el.dataset.id];
  save(); App.refresh(); UI.toast('Alle Codes zurückgesetzt');
};
A['kids-print'] = async (el) => {
  const c = cls(el.dataset.id);
  const studs = studentsOf(c.id);
  let h = `<p style="margin:0 0 8px">${esc(KIDS_NAME)} · Klasse ${esc(c.name)} · ${esc(KidsHub.teacherName())} – Zettel ausschneiden und persönlich übergeben.</p><div class="kids-slips">`;
  for (const s of studs) {
    const code = await KidsHub.connectCode(c.id, s.id);
    h += `<div class="kids-slip"><div class="kq">${qrSVG(code)}</div><div><b>${esc(sName(s))}</b><br>Klasse ${esc(c.name)}<br><small>${esc(KIDS_NAME)} öffnen → Verbinden → QR-Code scannen.<br>Nur für dich – nicht weitergeben.</small></div></div>`;
  }
  h += '</div>';
  App.refresh();
  Print.show(`${KIDS_NAME} – Codes ${c.name}`, h);
};
