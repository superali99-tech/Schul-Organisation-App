/* Demo-Ausgabe und Schullizenz:
   - Funktionssperren und Grenzen der Demo,
   - Lizenzschlüssel (werden offline über eine digitale Signatur geprüft),
   - Upgrade-Seite mit Bestellung per E-Mail (Rechnung und Überweisung).
   EDITION kommt aus js/edition-flag.js ('full' oder 'demo'). */
'use strict';

// Öffentlicher Prüfschlüssel. Lizenzschlüssel erzeugt nur, wer den geheimen Schlüssel hat (tools/lizenz.js).
const LICENSE_PUB = { kty: 'EC', crv: 'P-256', x: '1MbwEZOP29Y_oFnHiRKA5DsxecJUs7xTwRs0IWAqkiY', y: '3t-Mmlp0NW-p5jdbz9aRXPjJM5U38KeWu1AjMSe_L8I' };
// Früherer Prüfschlüssel (bis Version 5.0): Damit ausgegebene Lizenzschlüssel bleiben gültig
const LICENSE_PUB_OLD = { kty: 'EC', crv: 'P-256', x: 'DSnX50uGhUI_5qR8GhR2NgEl73Mn0I2OWQzH06WixJ0', y: '4ioMf-ZQ2azZ-8ImoNa6fVEwVfFayZGw-lqJ6mtOGyw' };

function lcB64(s) {
  s = String(s).replace(/-/g, '+').replace(/_/g, '/');
  while (s.length % 4) s += '=';
  const b = atob(s);
  const u = new Uint8Array(b.length);
  for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i);
  return u;
}

// Stimmt die Unterschrift eines Lizenzschlüssels { data, sig }?
async function licSigned(p) {
  for (const jwk of [LICENSE_PUB, LICENSE_PUB_OLD]) {
    try {
      const pub = await crypto.subtle.importKey('jwk', jwk, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['verify']);
      if (await crypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, pub, p.sig, new TextEncoder().encode(p.data))) return true;
    } catch (e) { /* nächster Prüfschlüssel */ }
  }
  return false;
}

// Geheime Hausschlüssel für Pro, Schullizenz, Pro-App und die normale Schulplan-App: Im Code steht nur
// ein gesalzener PBKDF2-Fingerabdruck, nie der Schlüssel selbst. Groß-/Kleinschreibung, Leerzeichen und Bindestriche spielen keine Rolle.
const MASTER_KEYS = { pro: { s: '6GPQUmyraupNew-XjhV6oQ', h: 'EmZM4aqYQWIC5hjiF95lcrs26k9fNHyzsLg_Zep1fes' }, lic: { s: 'dw-iMQEI-hMf-2cBHvY35w', h: '9vyH1f4--dvuhVdI8kjViZmgWDxnZPfrrSoWVYOkPj8' }, app: { s: 'rw2rfyxCasGw-dkv5Cs6eQ', h: 'XrIo2mbmjy8JqlAJC_rWJunFirtOqZfEnU57VZnPbx8' }, plan: { s: '7TRJIglmGmyY42XvxfqFMQ', h: 'fR0gQEJiaWeLHAlbUKRNvSG4kE692K-injs3rOv0tJg' } };
MASTER_KEYS.max = { s: 'gEUsZWgReV3ARYNE4_pNqA', h: 'zE1lyAVF-BGPmfDDZEwQbqpjrhaxsEjCRbLM045ALs4' };
// Zugangspasswort von Schulplan Max: Der Prüfwert hängt am Lizenzschlüssel – ohne ihn lässt sich das Passwort nicht durchprobieren
const MAX_PASS = { s: 'NqlBe8vRHaYMippwn3GrAg', h: 'urJ7RJbnnXemUzn3aBXkRVHSz1vVaX7CN404ZKfcetA' };
// Eigene Apps mit eigenem Lizenzschlüssel: Schulplan Pro und Schulplan Max (Max enthält alles aus Pro)
function edOwn() { return typeof EDITION !== 'undefined' && (EDITION === 'pro' || EDITION === 'max'); }
function edMax() { return typeof EDITION !== 'undefined' && EDITION === 'max'; }
// Läuft gerade die Max-Oberfläche? In der Max-App immer, in Schulplan und Schulplan Pro mit dem Max-Abo (Seite max.html, siehe js/maxabo.js)
function mxShell() { return edMax() || (typeof MAX_SHELL !== 'undefined' && MAX_SHELL === true); }
// Eigener Speicher je App: Im Browser liegen Max-App, Schulplan und Schulplan Pro nebeneinander
function mxOwn(n) { return n + (edMax() ? '' : '-' + EDITION); }
// Passwort gegen einen Prüfwert { s, h } prüfen (PBKDF2). Beim Hausschlüssel gehört der Schlüssel zum Prüfwert.
async function maxPassIs(pass, m, key) {
  const t = String(pass || '').trim() + (key ? '|' + String(key).toUpperCase().replace(/[^A-Z0-9]/g, '') : '');
  if (!m || !m.s || !m.h || !String(pass || '').trim() || !(window.crypto && crypto.subtle)) return false;
  try {
    const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(t), 'PBKDF2', false, ['deriveBits']);
    const got = new Uint8Array(await crypto.subtle.deriveBits({ name: 'PBKDF2', salt: lcB64(m.s), iterations: 210000, hash: 'SHA-256' }, base, 256));
    const want = lcB64(m.h);
    let d = got.length ^ want.length;
    for (let i = 0; i < got.length; i++) d |= got[i] ^ want[i];
    return d === 0;
  } catch (e) { return false; }
}
// Schutz vor Ausprobieren: nach 5 falschen Versuchen Wartezeit (30 s, dann immer länger, höchstens 15 Minuten)
const MaxTry = {
  K: 'sp-max-try',
  get() { try { return JSON.parse(localStorage.getItem(MaxTry.K)) || { n: 0, until: 0 }; } catch (e) { return { n: 0, until: 0 }; } },
  set(v) { try { if (v) localStorage.setItem(MaxTry.K, JSON.stringify(v)); else localStorage.removeItem(MaxTry.K); } catch (e) { /* egal */ } },
  left() { return Math.max(0, Math.ceil((MaxTry.get().until - Date.now()) / 1000)); },
  fail() { const t = MaxTry.get(); t.n += 1; if (t.n >= 5) t.until = Date.now() + Math.min(900, 30 * 2 ** (t.n - 5)) * 1000; MaxTry.set(t); },
  text() { const s = MaxTry.left(); return `Zu viele falsche Versuche. Bitte warte ${s >= 60 ? plural(Math.ceil(s / 60), 'Minute', 'Minuten') : plural(s, 'Sekunde', 'Sekunden')}.`; },
};
async function masterKeyIs(kind, input) {
  const m = MASTER_KEYS[kind];
  const k = String(input || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (!m || k.length < 12 || k.length > 40 || !(window.crypto && crypto.subtle)) return false;
  try {
    const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(k), 'PBKDF2', false, ['deriveBits']);
    const got = new Uint8Array(await crypto.subtle.deriveBits({ name: 'PBKDF2', salt: lcB64(m.s), iterations: 210000, hash: 'SHA-256' }, base, 256));
    const want = lcB64(m.h);
    let d = got.length ^ want.length;
    for (let i = 0; i < got.length; i++) d |= got[i] ^ want[i];
    return d === 0;
  } catch (e) { return false; }
}

const License = {
  get() { return (S.settings && S.settings.license) || null; },
  active() { const l = License.get(); return !!(l && l.ok); },
  parse(key) {
    const k = String(key || '').replace(/\s+/g, '');
    const m = /^SPL1-([A-Za-z0-9_-]+)\.([A-Za-z0-9_-]+)$/.exec(k);
    if (!m) return null;
    try { return { key: k, data: m[1], sig: lcB64(m[2]), payload: JSON.parse(new TextDecoder().decode(lcB64(m[1]))) }; } catch (e) { return null; }
  },
  async verify(key) {
    const p = License.parse(key);
    if (!p || !p.payload || p.payload.v !== 1 || !p.payload.s) return null;
    return (await licSigned(p)) ? p : null;
  },
  async activate(key) {
    if (!/^\s*SPL1-/.test(String(key || '')) && (await masterKeyIs('lic', key))) {
      S.settings.license = { ok: true, master: true, key: '', school: S.settings.school || 'Eure Schule', place: '', no: '', date: today(), at: new Date().toISOString() };
      save(); Edition.apply();
      return true;
    }
    const p = await License.verify(key);
    if (!p) return false;
    S.settings.license = { ok: true, key: p.key, school: p.payload.s, place: p.payload.o || '', no: p.payload.n || '', date: p.payload.d || '', at: new Date().toISOString() };
    save(); Edition.apply();
    return true;
  },
  // Beim Start erneut prüfen (falls jemand die gespeicherten Daten verändert hat)
  async recheck() {
    const l = License.get();
    if (l && l.ok && !l.master && !(await License.verify(l.key))) { l.ok = false; save(); Edition.apply(); App.refresh(); }
  },
};

// ----------------------------------------------------------------------------- Demo-Grenzen
const DEMO_LIMITS = { classes: 1, students: 10 };
const DEMO_LOCKS = [
  [/^\/(team|chat)(\/|$)/, 'Kollegium & Chat', 'users', 'Schwarzes Brett, Vertretungen, Chat, Aufsicht, Räume, Umfragen und Aufträge'],
  [/^\/(leader|settings\/leader)(\/|$)/, 'Schulleitermodus', 'crown', 'Cockpit, verbindliche Termine und Mitteilungen, Abwesenheiten, Aufträge und Statistik'],
  [/^\/assistant(\/|$)/, 'Assistent', 'sparkles', 'Erinnerungen, Aufgaben und Termine per Befehl – optional mit KI-Modus'],
  [/^\/(assessment|overview\/stats)(\/|$)|^\/class\/[^/]+\/grades/, 'Noten & Leistungen', 'award', 'Noten, Punkte, Notenschlüssel, Notenspiegel und Zeugnisnoten'],
  [/^\/attendance(\/|$)|^\/class\/[^/]+\/(attendance|behavior)/, 'Anwesenheit & Mitarbeit', 'user-check', 'Fehlzeiten, Verspätungen, Mitarbeit und Beobachtungen'],
  [/^\/(lesson|planning)(\/|$)|^\/class\/[^/]+\/book/, 'Klassenbuch & Planung', 'notebook-pen', 'Stundenthemen, Unterrichtsreihen und Stundenplanung'],
  [/^\/class\/[^/]+\/seating/, 'Sitzplan', 'armchair', 'Sitzpläne mit Gängen, Zufallsverteilung und Druck'],
  [/^\/talks(\/|$)/, 'Elterngespräche', 'handshake', 'Gesprächsprotokolle mit Vereinbarungen und Wiedervorlage'],
  [/^\/room(\/|$)/, 'Räume buchen', 'door-open', 'Computerraum, Aula und Fachräume buchen'],
  [/^\/tool\/(?!(random|timer)(\/|$))/, 'Alle Werkzeuge', 'shuffle', 'Gruppen, Lautstärke-Ampel, Notenrechner, Würfel, Stundenuhr und mehr'],
  [/^\/studio(\/|$)/, 'Designstudio', 'palette', 'Arbeitsblätter, Wochenpläne, Stundenpläne, Urkunden und mehr gestalten und drucken – mit vielen Vorlagen'],
];
const UPGRADE_FEATURES = [
  ['award', 'Noten, Leistungsnachweise & Notenspiegel'], ['user-check', 'Anwesenheit, Mitarbeit & Beobachtungen'],
  ['notebook-pen', 'Klassenbuch & Unterrichtsplanung'], ['users', 'Kollegium: Chat, Vertretungen, Aufsicht, Räume, Umfragen'],
  ['crown', 'Schulleitermodus mit Cockpit und Aufträgen'], ['sparkles', 'Assistent mit optionalem KI-Modus'],
  ['armchair', 'Sitzplan, Elterngespräche & alle Werkzeuge'], ['layers', 'Unbegrenzt Klassen und Schüler:innen'],
  ['palette', 'Designstudio: Arbeitsblätter, Pläne & Urkunden'], ['printer', 'Über 30 Vorlagen zum Gestalten und Drucken'],
];

const Edition = {
  demo() { return EDITION === 'demo' && !License.active(); },
  lockFor(path) { return Edition.demo() ? (DEMO_LOCKS.find(([re]) => re.test(path)) || null) : null; },
  lockView(lock) {
    const [, name, ic, desc] = lock;
    return {
      title: name, tab: 'more',
      html: `<div class="demo-lock"><div class="demo-lock-ic">${icon(ic)}<b>${icon('lock')}</b></div>
        <h2>${esc(name)}</h2><p class="text2">${esc(desc)} – das gibt es mit der <b>Schullizenz</b>.</p>
        <button class="btn btn-primary btn-lg" data-nav="/upgrade">${icon('crown')}Upgrade ansehen</button>
        <p class="muted small">Du nutzt Schulplan Demo. Deine Daten bleiben beim Upgrade erhalten.</p></div>`,
    };
  },
  upsell(text) {
    UI.open({
      title: 'In der Demo begrenzt',
      body: `<div class="demo-lock sm"><div class="demo-lock-ic">${icon('crown')}<b>${icon('lock')}</b></div><p class="text2">${text}</p></div>`,
      foot: `<button class="btn btn-ghost" data-x="later">Später</button><span class="sp"></span><button class="btn btn-primary" data-x="up">${icon('crown')}Upgrade ansehen</button>`,
      onMount: (el, m) => {
        el.querySelector('[data-x="later"]').addEventListener('click', () => m.close());
        el.querySelector('[data-x="up"]').addEventListener('click', () => { m.close(); App.navigate('/upgrade'); });
      },
    });
  },
  apply() {
    document.body.classList.toggle('edition-demo', Edition.demo());
    const max = mxShell(), pro = EDITION === 'pro' && !max;
    document.body.classList.toggle('edition-pro', pro);
    document.body.classList.toggle('edition-max', max);
    document.title = max ? 'Schulplan Max' : { demo: 'Schulplan Demo', pro: 'Schulplan Pro' }[EDITION] || 'Schulplan';
    if (pro) {
      // Schulplan Pro: Startseite heißt „Zentrale“
      const n = document.getElementById('nav-today');
      if (n) n.innerHTML = icon('layout-dashboard');
      const l = document.querySelector('#bottomnav [data-tab="today"] .nav-l');
      if (l) l.textContent = 'Zentrale';
    }
    if (typeof Pro !== 'undefined' && Pro.avail()) Pro.apply();
  },
  afterRender(path, main) {
    if (!Edition.demo()) return;
    const h1 = document.querySelector('#topbar .tb-title h1');
    if (h1 && !h1.querySelector('.demo-pill')) h1.insertAdjacentHTML('beforeend', ' <span class="demo-pill">Demo</span>');
    if (path === '/today' && !main.querySelector('.demo-strip')) {
      main.insertAdjacentHTML('afterbegin', `<button class="demo-strip" data-nav="/upgrade">${icon('crown')}<span><b>Schulplan Demo</b> · eingeschränkte Funktionen</span><em>Upgrade</em></button>`);
    }
  },
  // Lizenz der Vollversion (seit 4.3) – steht in den Einstellungen unter „Erweiterungen“
  licenseSection() {
    if (EDITION === 'full' && typeof AppLicense !== 'undefined') {
      return `<div class="section-title">Lizenz</div><div class="card pad0"><div class="list">${setItem(AppLicense.ok() ? 'badge-check' : 'key', 'Lizenz für Schulplan', AppLicense.label(), 'data-act="acc-license"', AppLicense.ok() ? '<span class="badge pro-b">Aktiv</span>' : '')}</div></div>`;
    }
    return '';
  },
  settingsSection() {
    if (EDITION !== 'demo') return '';
    const l = License.get();
    if (License.active()) return `<div class="section-title">Schullizenz</div><div class="card pad0"><div class="list">${setItem('badge-check', 'Schullizenz aktiv', `Lizenziert für ${l.school}${l.no ? ' · Nr. ' + l.no : ''}`, 'data-nav="/upgrade"')}</div></div>`;
    return `<div class="section-title">Schulplan Demo</div><div class="card pad0"><div class="list">
      ${setItem('crown', 'Upgrade auf die Schullizenz', `${priceText()} je Schule – alle Funktionen für das ganze Kollegium`, 'data-nav="/upgrade"', '<span class="badge acc">Upgrade</span>')}
      ${setItem('key', 'Lizenzschlüssel eingeben', 'Nach dem Kauf freischalten – Daten bleiben erhalten', 'data-act="up-key"')}
    </div></div>`;
  },
  // Aktionen, die in der Demo begrenzt sind
  guards: {
    'class-add': () => activeClasses().length >= DEMO_LIMITS.classes && `In der Demo kannst du <b>eine Klasse</b> anlegen. Mit der Schullizenz unbegrenzt viele.`,
    'student-add': (el) => el && el.dataset && el.dataset.id && studentsOf(el.dataset.id).length >= DEMO_LIMITS.students && `In der Demo sind <b>${DEMO_LIMITS.students} Schüler:innen</b> pro Klasse möglich. Mit der Schullizenz unbegrenzt viele.`,
    'student-bulk': () => 'Listen einfügen gibt es mit der <b>Schullizenz</b>. In der Demo legst du Schüler:innen einzeln an.',
    'student-csv': () => 'Der CSV-Import gibt es mit der <b>Schullizenz</b>.',
    'assess-add': () => 'Noten und Leistungsnachweise gibt es mit der <b>Schullizenz</b>.',
    'att-new': () => 'Anwesenheit erfassen gibt es mit der <b>Schullizenz</b>.',
    'lesson-add': () => 'Das Klassenbuch gibt es mit der <b>Schullizenz</b>.',
    'team-create': () => 'Das Kollegium gibt es mit der <b>Schullizenz</b>.',
  },
  installGuards() {
    Object.entries(Edition.guards).forEach(([name, test]) => {
      const orig = A[name];
      if (typeof orig !== 'function') return;
      A[name] = (...args) => {
        const msg = Edition.demo() && test(...args);
        if (msg) { Edition.upsell(msg); return undefined; }
        return orig(...args);
      };
    });
  },
};
document.addEventListener('DOMContentLoaded', () => Edition.installGuards());

// ----------------------------------------------------------------------------- Upgrade-Seite
App.def('/upgrade', () => {
  const l = License.get();
  let h = '';
  if (License.active()) {
    h += `<div class="up-hero ok"><span class="up-badge">${icon('badge-check')}Schullizenz aktiv</span><h2>${esc(l.school)}</h2>
      <p>Alle Funktionen sind freigeschaltet${l.place ? ' · ' + esc(l.place) : ''}.</p>
      <div class="up-meta">${l.master ? 'Dauerhaft freigeschaltet' : `${l.no ? `Lizenz-Nr. ${esc(l.no)} · ` : ''}${l.date ? 'ausgestellt am ' + esc(fmtD(l.date)) : ''}`}</div></div>
      <div class="btn-row mt"><button class="btn btn-soft" data-act="up-key">${icon('key')}Anderen Schlüssel eingeben</button></div>`;
    return { title: 'Schullizenz', tab: 'more', icon: 'badge-check', html: h };
  }
  const ready = typeof sellerReady === 'function' && sellerReady();
  h += `<div class="up-hero"><span class="up-badge">${icon('crown')}Schullizenz</span>
      <h2>Schulplan für die ganze Schule</h2>
      <p>Alle Funktionen für alle Lehrkräfte eurer Schule – freigeschaltet mit einem Lizenzschlüssel, ohne Neuinstallation und ohne Datenverlust.</p>
      <div class="up-price"><b>${priceText()}</b><span>je Schule · einmalig</span></div>
      <small class="up-vat">${vatText()}</small></div>`;
  h += `<div class="section-title">${icon('lock-open')}Das schaltet die Lizenz frei</div><div class="up-grid">${UPGRADE_FEATURES.map(([ic, t]) => `<div class="up-f">${icon(ic)}<span>${esc(t)}</span></div>`).join('')}</div>`;
  h += `<div class="section-title">${icon('school')}Dazu bekommt ihr</div><div class="card"><ul class="up-list">
      <li>${icon('scroll-text')}Rechnung für den Schulhaushalt – Zahlung per Überweisung (${SHOP.payDays} Tage)</li>
      <li>${icon('badge-check')}Lizenzbescheinigung mit dem Namen eurer Schule</li>
      <li>${icon('mail')}Hilfe per E-Mail bei Einrichtung und Nutzung (${SHOP.supportMonths} Monate)</li>
      <li>${icon('refresh-cw')}Updates der Demo-Version bleiben freigeschaltet</li></ul></div>`;
  h += `<div class="banner">${icon('info')}<div><b>Gut zu wissen:</b> Mit dem Schlüssel der Schullizenz schalten alle Lehrkräfte eurer Schule die Demo-Version <b>und</b> die Vollversion von Schulplan frei – mit Rechnung, Lizenzbescheinigung und Support.</div></div>`;
  h += `<div class="section-title">${icon('list-checks')}So funktioniert's</div><ol class="up-steps">
      <li><b>Bestellen</b><span>Formular ausfüllen – die App bereitet die E-Mail an uns vor.</span></li>
      <li><b>Rechnung bezahlen</b><span>Ihr bekommt die Rechnung per E-Mail und überweist innerhalb von ${SHOP.payDays} Tagen.</span></li>
      <li><b>Freischalten</b><span>Den Lizenzschlüssel aus unserer E-Mail auf jedem Gerät hier eingeben.</span></li></ol>`;
  h += `<div class="btn-row mt2"><button class="btn btn-primary btn-lg" data-act="up-order" ${ready ? '' : 'disabled'}>${icon('send')}Schullizenz bestellen</button>
      <button class="btn btn-soft btn-lg" data-act="up-key">${icon('key')}Lizenzschlüssel eingeben</button></div>`;
  if (!ready) h += `<p class="muted small center">Bestellungen sind in Kürze möglich.</p>`;
  h += `<p class="muted small center mt">Nur für Schulen, Schulträger, Fördervereine und Unternehmen. <a class="lk" data-legal="agb">AGB</a> · <a class="lk" data-legal="privacy">Datenschutz</a> · <a class="lk" data-legal="imprint">Impressum</a></p>`;
  return { title: 'Upgrade', tab: 'more', icon: 'crown', html: h };
});

A['up-key'] = async () => {
  const k = await UI.prompt('Lizenzschlüssel eingeben', { label: 'Füge den Schlüssel aus unserer E-Mail ein. Er wird beim Eingeben verdeckt.', ph: 'SPL1-…', type: 'password', ok: 'Freischalten' });
  if (k === null || !String(k).trim()) return;
  const ok = await License.activate(k);
  if (!ok) { UI.toast('Dieser Lizenzschlüssel ist nicht gültig. Bitte genau so einfügen, wie er in der E-Mail steht.', { type: 'err', ms: 5000 }); return; }
  App.navigate('/upgrade', { root: true });
  UI.toast(`Freigeschaltet für ${S.settings.license.school} – viel Freude mit allen Funktionen!`, { ms: 4500 });
};

A['up-order'] = () => {
  if (!(typeof sellerReady === 'function' && sellerReady())) { UI.toast('Bestellungen sind in Kürze möglich.', { type: 'err' }); return; }
  const st = S.settings;
  UI.form({
    title: 'Schullizenz bestellen',
    fields: [
      { type: 'html', html: `<div class="banner">${icon('info')}<div><b>${priceText()} je Schule</b>, einmalig. ${vatText()}<br><span class="text2">Zahlung per Überweisung nach Rechnung innerhalb von ${SHOP.payDays} Tagen. Den Lizenzschlüssel schicken wir per E-Mail.</span></div></div>` },
      { k: 'school', label: 'Schule / Einrichtung', req: true, ph: 'z. B. Astrid-Lindgren-Schule' },
      { k: 'carrier', label: 'Schulträger (falls die Rechnung an ihn geht)', ph: 'z. B. Stadt Musterstadt' },
      { k: 'address', label: 'Rechnungsanschrift', type: 'textarea', rows: 3, req: true, ph: 'Straße, PLZ, Ort' },
      { k: 'person', label: 'Ansprechperson', req: true, half: true },
      { k: 'email', label: 'Dienstliche E-Mail', type: 'email', req: true, half: true },
      { k: 'phone', label: 'Telefon (optional)', type: 'tel', half: true },
      { k: 'ref', label: 'Bestellzeichen (optional)', half: true },
      { k: 'note', label: 'Anmerkungen (optional)', type: 'textarea', rows: 2 },
      { type: 'html', html: `<p class="small text2" style="margin:4px 0 0">Es gelten die <a class="lk" data-legal="agb">AGB für die Schullizenz</a>. Wie wir eure Angaben verarbeiten, steht in der <a class="lk" data-legal="privacy">Datenschutzerklärung</a>.</p>` },
      { k: 'b2b', label: 'Wir bestellen als Schule, Schulträger, Förderverein oder Unternehmen – nicht als Verbraucher', type: 'switch' },
      { k: 'agb', label: 'Wir akzeptieren die AGB für die Schullizenz', type: 'switch' },
    ],
    values: { school: st.school || '', person: [st.title, st.teacher].filter(Boolean).join(' ') },
    submit: 'Zahlungspflichtig bestellen',
    onSave: (v) => {
      if (!v.b2b) { UI.toast('Die Schullizenz gibt es nur für Schulen, Schulträger, Vereine und Unternehmen', { type: 'err', ms: 4500 }); return false; }
      if (!v.agb) { UI.toast('Bitte die AGB akzeptieren', { type: 'err' }); return false; }
      const lines = [
        'Hiermit bestellen wir die Schulplan-Schullizenz.', '',
        `Schule / Einrichtung: ${v.school}`, v.carrier ? `Schulträger: ${v.carrier}` : '', `Rechnungsanschrift: ${String(v.address).replace(/\n+/g, ', ')}`,
        `Ansprechperson: ${v.person}`, `E-Mail: ${v.email}`, v.phone ? `Telefon: ${v.phone}` : '', v.ref ? `Bestellzeichen: ${v.ref}` : '', v.note ? `Anmerkungen: ${v.note}` : '', '',
        `Preis: ${priceText()} je Schule, einmalig. ${String(vatText()).replace(/<[^>]+>/g, '')}`,
        'Wir bestellen als Schule, Schulträger, Förderverein oder Unternehmen (nicht als Verbraucher).',
        `Wir akzeptieren die AGB für die Schullizenz (Fassung vom ${LEGAL_STAND}).`, '',
        `Gesendet aus Schulplan Demo am ${fmtD(today())}.`,
      ].filter((x, i, a) => x !== '' || (a[i - 1] !== '' && i > 0));
      const subject = `Bestellung Schulplan-Schullizenz – ${v.school}`;
      const text = lines.join('\n');
      const href = `mailto:${SELLER.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(text)}`;
      setTimeout(() => UI.open({
        title: 'Bestellung absenden',
        body: `<p class="text2" style="margin-top:0">Deine Bestellung ist vorbereitet. Tippe auf <b>E-Mail öffnen</b> und sende die Nachricht ab. Danach bekommt ihr Bestätigung und Rechnung per E-Mail.</p>
          <pre class="up-mail">${esc(text)}</pre>
          <p class="muted small">Klappt es nicht? Kopiere den Text und schicke ihn an <b>${esc(SELLER.email)}</b>.</p>`,
        foot: `<button class="btn btn-ghost" data-x="copy">${icon('copy')}Text kopieren</button><span class="sp"></span><a class="btn btn-primary" href="${esc(href)}">${icon('send')}E-Mail öffnen</a>`,
        onMount: (el) => el.querySelector('[data-x="copy"]').addEventListener('click', () => { Files.copy(`An: ${SELLER.email}\nBetreff: ${subject}\n\n${text}`); }),
      }), 250);
    },
  });
};
