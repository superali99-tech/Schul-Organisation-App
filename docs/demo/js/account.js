/* Anmeldung: E-Mail-Adresse oder Telefonnummer, Code direkt in der App, Profil.
   In Schulplan und Schulplan Pro zuerst der Lizenzschlüssel. Konto und Daten bleiben auf diesem Gerät – es gibt keinen Server. */
'use strict';

const AUTH = { codeMin: 10, resendS: 30, tries: 5 };
function authEd() { return typeof EDITION !== 'undefined' ? EDITION : 'full'; }
function authKids() { return authEd() === 'kids'; }
function authAppName() { return { kids: 'Schulplan Kids', demo: 'Schulplan Demo', pro: 'Schulplan Pro', max: 'Schulplan Max' }[authEd()] || 'Schulplan'; }
function authAppIcon() { return { kids: 'smile', pro: 'gem', max: 'layers' }[authEd()] || 'graduation-cap'; }
const AUTH_EMPTY_WIDGET = () => JSON.stringify({ v: 1, day: today(), school: '', days: {}, tasks: [], taskCount: 0, agenda: [] });

// ------------------------------------------------------------------ Lizenz der Schulplan Pro-App
// Gültig sind der geheime Schlüssel des Anbieters (nur als Prüfwert im Code) oder ein signierter Pro-Schlüssel (SPP1-…).
const ProLicense = {
  // Schulplan Max merkt sich die Lizenz getrennt: Eine Sicherung aus der Pro-App schaltet Max nicht frei
  st() { const s = S.settings, k = edMax() ? 'maxApp' : 'proApp'; if (!s[k] || typeof s[k] !== 'object') s[k] = {}; return s[k]; },
  ok() { const p = ProLicense.st(); return !!(p.ok && (p.master || (p.until && today() <= p.until))); },
  expired() { const p = ProLicense.st(); return !!(p.ok && !p.master && p.until && today() > p.until); },
  label() {
    const p = ProLicense.st();
    if (!ProLicense.ok()) return ProLicense.expired() ? 'Lizenz abgelaufen am ' + fmtD(p.until) : 'Noch keine Lizenz';
    return p.master ? 'Unbegrenzt lizenziert' : 'Lizenziert bis ' + fmtD(p.until) + (p.name ? ' · ' + p.name : '');
  },
  async activate(key, pass) {
    const raw = String(key || '').trim();
    if (!raw) return 'empty';
    if (edMax()) return ProLicense.activateMax(raw, pass);
    if (!/^SPP1-/i.test(raw) && (await masterKeyIs('app', raw))) {
      Object.assign(ProLicense.st(), { ok: true, master: true, key: '', name: '', no: '', until: '', at: new Date().toISOString() });
      save();
      return 'ok';
    }
    const p = typeof Pro !== 'undefined' ? await Pro.verify(raw) : null;
    if (!p) return 'invalid';
    if (p.payload.u < today()) return 'expired';
    Object.assign(ProLicense.st(), { ok: true, master: false, key: p.key, name: p.payload.n || '', no: p.payload.no || '', until: p.payload.u, at: new Date().toISOString() });
    save();
    return 'ok';
  },
  // Schulplan Max: Lizenzschlüssel und Zugangspasswort (einmal beim Freischalten)
  async activateMax(raw, pass) {
    const r = await maxKeyCheck(raw, pass);
    if (typeof r === 'string') return r;
    Object.assign(ProLicense.st(), r);
    save();
    return 'ok';
  },
  async recheck() {
    const p = ProLicense.st();
    if (!p.ok || !p.key || p.master || typeof Pro === 'undefined') return;
    const k = await Pro.verify(p.key);
    if (!k || (edMax() && k.payload.p !== 'max')) { p.ok = false; save(); }
  },
};

// ------------------------------------------------------------------ Lizenz von Schulplan und der Pro-App
// Schulplan (Vollversion) und die Pro-App brauchen einen Lizenzschlüssel, Schulplan Kids und Schulplan Demo nicht.
// Schulplan schalten frei: der eigene Schulplan-Schlüssel (Hausschlüssel), die Schullizenz (Hausschlüssel oder
// signierter Schlüssel SPL1-…), ein Pro-Schlüssel aus dem Abo (Hausschlüssel oder SPP1-…) oder der Hausschlüssel der Pro-App.
const AppLicense = {
  needed() { return authEd() === 'full' || edOwn(); },
  full() { return authEd() === 'full'; },
  // eigener Schlüssel der normalen Schulplan-App (gilt nur dort, nicht in Demo und Pro-App)
  plan() { const k = S.settings && S.settings.planKey; return !!(k && k.ok); },
  ok() {
    if (edOwn()) return ProLicense.ok() || MaxAbo.keyActive();
    if (!AppLicense.full()) return true;
    return AppLicense.plan() || (typeof License !== 'undefined' && License.active()) || ProLicense.ok() || (typeof Pro !== 'undefined' && Pro.keyActive()) || MaxAbo.keyActive();
  },
  // Datum, an dem der zuletzt gültige befristete Schlüssel abgelaufen ist (sonst '')
  expired() {
    if (AppLicense.ok()) return '';
    const ex = (p) => (p.ok && !p.master && p.until && today() > p.until ? p.until : ''), max = MaxAbo.avail() ? ex(MaxAbo.get()) : '';
    if (edOwn()) return [ex(ProLicense.st()), max].sort().pop();
    if (!AppLicense.full() || typeof Pro === 'undefined') return '';
    return [ex(Pro.st()), max].sort().pop();
  },
  label() {
    if (MaxAbo.keyActive() && !(edOwn() && ProLicense.ok())) { const p = MaxAbo.get(); return p.master ? 'Max-Schlüssel · unbegrenzt' : 'Max-Schlüssel · gültig bis ' + fmtD(p.until); }
    if (edOwn()) return ProLicense.label();
    if (!AppLicense.full()) return '';
    if (AppLicense.plan()) return 'Schulplan-Schlüssel · unbegrenzt';
    const l = typeof License !== 'undefined' ? License.get() : null;
    if (l && l.ok) return l.master ? 'Schullizenz · unbegrenzt' : 'Schullizenz' + (l.school ? ' · ' + l.school : '');
    if (typeof Pro !== 'undefined' && Pro.keyActive()) { const p = Pro.st(); return p.master ? 'Pro-Schlüssel · unbegrenzt' : 'Pro-Schlüssel · gültig bis ' + fmtD(p.until); }
    if (ProLicense.ok()) return 'Pro-App-Schlüssel · unbegrenzt';
    const ex = AppLicense.expired();
    return ex ? 'Lizenz abgelaufen am ' + fmtD(ex) : 'Noch keine Lizenz';
  },
  async activate(key, pass) {
    const raw = String(key || '').trim();
    if (edMax()) return ProLicense.activate(key, pass);
    if (!raw) return 'empty';
    // Ein Max-Schlüssel (mit Zugangspasswort) schaltet auch Schulplan und Schulplan Pro frei
    if (/^SPP1-/i.test(raw) && (await MaxAbo.isKey(raw))) return MaxAbo.activate(raw, pass);
    if (edOwn()) { const r = await ProLicense.activate(key, pass); return r === 'invalid' ? MaxAbo.activate(raw, pass, true) : r; }
    if (/^SPL1-/i.test(raw)) return (await License.activate(raw)) ? 'ok' : 'invalid';
    if (/^SPP1-/i.test(raw)) return typeof Pro !== 'undefined' ? Pro.activate(raw) : 'invalid';
    if (await masterKeyIs('plan', raw)) {
      S.settings.planKey = { ok: true, at: new Date().toISOString() };
      save();
      return 'ok';
    }
    if (await License.activate(raw)) return 'ok';
    if (typeof Pro !== 'undefined' && (await Pro.activate(raw)) === 'ok') return 'ok';
    if (await masterKeyIs('app', raw)) {
      Object.assign(ProLicense.st(), { ok: true, master: true, key: '', name: '', no: '', until: '', at: new Date().toISOString() });
      save();
      return 'ok';
    }
    return MaxAbo.activate(raw, pass, true);
  },
};

// ------------------------------------------------------------------ Konto
const Account = {
  get() { const a = S.settings && S.settings.account; return a && typeof a === 'object' ? a : null; },
  signedIn() {
    const a = Account.get();
    return !!(a && a.signedIn && a.verifiedAt && (a.method === 'phone' ? a.phone : a.email) && a.first && a.last);
  },
  // Muss sich jemand anmelden (oder in Schulplan bzw. Schulplan Pro erst die Lizenz eingeben)?
  needed() { return (AppLicense.needed() && !AppLicense.ok()) || !Account.signedIn(); },
  name(a = Account.get()) { return a ? [a.first, a.last].filter(Boolean).join(' ') : ''; },
  initials(a = Account.get()) {
    const n = a ? [a.first, a.last].filter(Boolean).map((x) => String(x).trim().charAt(0)) : [];
    return (n.join('') || '?').toUpperCase().slice(0, 2);
  },
  ident(a = Account.get()) { if (!a) return ''; return a.method === 'phone' ? Account.fmtPhone(a.phone) : a.email || ''; },
  normEmail(v) { return String(v || '').trim().toLowerCase(); },
  validEmail(v) { return v.length <= 254 && /^[^\s@]+@([\p{L}\p{N}-]+\.)+\p{L}{2,}$/u.test(v); },
  normPhone(v) {
    let s = String(v || '').trim().replace(/[\s\-/().]/g, '');
    if (s.startsWith('00')) s = '+' + s.slice(2);
    else if (/^0\d/.test(s)) s = '+49' + s.slice(1);
    return s;
  },
  validPhone(v) { return /^\+[1-9]\d{6,14}$/.test(v); },
  fmtPhone(p) {
    if (!p) return '';
    const m = /^\+49(1[5-7]\d|\d{3,4})(\d{3,})$/.exec(p);
    return m ? `+49 ${m[1]} ${m[2]}` : p;
  },
  // Gehört diese Adresse/Nummer zum Konto auf diesem Gerät?
  matches(method, v) {
    const a = Account.get();
    return !!(a && a.verifiedAt && (method === 'phone' ? a.phone === v : a.email === v));
  },
  // Profil in die Einstellungen übernehmen (Begrüßung, Kollegium, Briefe …)
  applyProfile() {
    const a = Account.get();
    if (!a) return;
    const st = S.settings;
    if (authKids()) { st.teacher = a.first || ''; return; }
    st.title = a.title || '';
    st.teacher = a.last || '';
    st.school = a.school || '';
  },
  // Erinnerungen und Widgets leeren (Abmelden, Konto löschen)
  quiet() {
    Native.call('syncReminders', '[]');
    Native.call('updateWidgets', AUTH_EMPTY_WIDGET());
  },
  signOut() {
    const a = Account.get();
    if (a) { a.signedIn = false; a.outAt = new Date().toISOString(); }
    Store.save.flush();
    Account.quiet();
    location.reload();
  },
  // Alle Daten von diesem Gerät entfernen (neues Konto oder Konto löschen)
  wipe(keepLicense) {
    const lic = { proApp: S.settings.proApp, maxApp: S.settings.maxApp, license: S.settings.license, pro: S.settings.pro, maxAbo: S.settings.maxAbo };
    const look = { theme: S.settings.theme, themeColor: S.settings.themeColor, kidsInit: S.settings.kidsInit };
    const done = App.onWipe ? App.onWipe() : null; // eigene Speicher einer Ausgabe leeren
    Store.replace(authKids() ? {} : defaultData(), { fresh: true });
    Object.assign(S.settings, look);
    if (keepLicense) Object.keys(lic).forEach((k) => { if (lic[k]) S.settings[k] = lic[k]; });
    Store.save.flush();
    Native.call('clearBackups');
    ['-defekt', '-rest'].forEach((k) => { try { localStorage.removeItem(Store.key + k); } catch (e) { /* egal */ } });
    Account.quiet();
    return done;
  },
  // Beim Start: erst anmelden (und in Schulplan bzw. Schulplan Pro die Lizenz prüfen), dann geht es weiter
  ensure(cont) {
    if (!Account.needed()) { cont(); return; }
    if (authKids()) {
      document.body.classList.add('edition-kids');
      if (!S.settings.kidsInit) { S.settings.themeColor = 'koralle'; applyTheme(); }
    }
    if (mxShell()) document.body.classList.add('edition-max');
    if (edOwn()) { if (!mxShell()) document.body.classList.add('edition-' + authEd()); ProApp.init(); }
    document.title = authAppName();
    setTimeout(() => Native.call('appReady'), 0);
    Auth.open({ mode: 'login', done: cont });
    if (S.settings.pin) Lock.maybeLock(true);
  },
  // Karte oben in den Einstellungen
  settingsCard() {
    const a = Account.get();
    if (!a || !a.verifiedAt) return '';
    const sub = [Account.ident(), AppLicense.needed() ? AppLicense.label() : ''].filter(Boolean).join(' · ');
    const out = Account.signedIn() ? setItem('log-out', 'Abmelden', 'Deine Daten bleiben auf diesem Gerät', 'data-act="acc-signout"') : '';
    return `<div class="card pad0 acc-card"><div class="list"><div class="li" data-nav="/settings/account"><div class="acc-av">${esc(Account.initials())}</div><div class="li-main"><div class="li-t">${esc(Account.name() || 'Dein Konto')}</div><div class="li-s">${esc(sub)}</div></div>${icon('chevron-right', 'chev')}</div>${out}</div></div>`;
  },
};

// ------------------------------------------------------------------ Anmelde-Bildschirm
const Auth = {
  // kind: 'in' = Anmelden, 'up' = Registrieren · other: mit anderer Adresse als dem Konto auf diesem Gerät · pend: Adresse ohne Konto auf diesem Gerät
  active: false, el: null, o: null, step: '', ses: null, f: null, wipe: false, busy: false, tick: 0, pushT: 0, returning: false, kind: 'up', other: false, pend: null,
  open(o) {
    Auth.close(true);
    const a = Account.get();
    const login = o.mode === 'login';
    Auth.o = o; Auth.active = true; Auth.ses = null; Auth.wipe = false; Auth.busy = false; Auth.returning = false;
    Auth.kind = a && a.verifiedAt ? 'in' : 'up'; Auth.other = false; Auth.pend = null;
    Auth.f = { method: (a && a.method) || 'email', email: login && a ? a.email || '' : '', phone: login && a && a.phone ? Account.fmtPhone(a.phone) : '' };
    const el = document.createElement('div');
    el.id = 'auth';
    el.className = 'au';
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-modal', 'true');
    el.setAttribute('aria-label', o.mode === 'change' ? 'Anmeldedaten ändern' : 'Anmelden');
    el.addEventListener('submit', (e) => { e.preventDefault(); Auth.submit(); });
    el.addEventListener('click', (e) => {
      const b = e.target.closest('[data-au]');
      if (b) { e.preventDefault(); Auth.act(b.dataset.au, b); }
    });
    document.body.appendChild(el);
    document.body.classList.add('auth-on');
    Auth.el = el;
    Auth.go(login && AppLicense.needed() && !AppLicense.ok() ? 'license' : 'start');
  },
  close(silent) {
    clearInterval(Auth.tick);
    Auth.hidePush();
    const el = Auth.el;
    Auth.el = null; Auth.active = false; Auth.ses = null;
    document.body.classList.remove('auth-on');
    if (!el) return;
    if (silent) { el.remove(); return; }
    el.classList.add('out');
    setTimeout(() => el.remove(), 280);
  },
  steps() {
    const login = Auth.o.mode === 'login';
    return [...(login && AppLicense.needed() ? ['license'] : []), 'start', 'code', ...(login && !Auth.willReturn() ? ['profile'] : [])];
  },
  go(step) {
    Auth.step = step;
    clearInterval(Auth.tick);
    const el = Auth.el;
    if (!el) return;
    const all = Auth.steps();
    const idx = all.indexOf(step === 'none' ? 'start' : step);
    const dots = `<div class="au-steps" aria-hidden="true">${all.map((s, i) => `<i class="${i < idx ? 'done' : i === idx ? 'on' : ''}"></i>`).join('')}</div>`;
    const left = step === 'code' || step === 'none' ? `<button type="button" class="au-x" data-au="back" aria-label="Zurück">${icon('chevron-left')}</button>` : '<span class="au-sp"></span>';
    const right = Auth.o.mode === 'change' ? `<button type="button" class="au-x" data-au="cancel" aria-label="Abbrechen">${icon('x')}</button>` : '<span class="au-sp"></span>';
    const tabs = step === 'start' && Auth.o.mode === 'login' ? `<div class="au-tabs" role="tablist" aria-label="Anmelden oder registrieren">${[['in', 'log-in', 'Anmelden'], ['up', 'user-plus', 'Registrieren']].map(([k, ic, l]) => `<button type="button" role="tab" aria-selected="${Auth.kind === k}" class="${Auth.kind === k ? 'on' : ''}" data-au="k" data-k="${k}">${icon(ic)}<span>${l}</span></button>`).join('')}</div>` : '';
    el.innerHTML = `<div class="au-card" data-step="${step}" data-kind="${Auth.kind}"><div class="au-top">${left}${dots}${right}</div>${tabs}${Auth['v_' + step]()}</div>`;
    el.scrollTop = 0;
    Auth.mount();
  },

  // ---------------------------------------------------------------- Schritte
  v_license() {
    const pro = edOwn(), max = edMax();
    const p = ProLicense.st();
    const ex = AppLicense.expired();
    const feats = max ? ['Startseite aus Kacheln, die du selbst zusammenstellst', 'Stunden-Cockpit, Beamer-Ansicht und digitale Tafel', 'Zeugnis-Assistent, Notenvorschau und Test-Scanner', 'Alles aus Schulplan und Schulplan Pro']
      : pro ? ['Pro-Zentrale: alles Wichtige auf einen Blick', 'Arbeitszeit, Klassenarbeiten-Planer und Korrekturen', 'Auswertungen, KI-Assistent ohne API, Vorlagen', 'Alles aus Schulplan – und viel mehr']
      : ['Stundenplan, Klassen, Noten und Anwesenheit', 'Designstudio mit vielen Vorlagen zum Drucken', 'Kollegium, Chat und Nachrichten an Schulplan Kids', 'Alle Daten bleiben auf deinem Gerät'];
    const old = !pro && !ex && (Account.signedIn() || S.settings.onboarded);
    return `<div class="au-ic">${icon(pro ? authAppIcon() : 'key')}</div>
      <h2>${esc(authAppName())} freischalten</h2>
      <p class="au-lead">${max ? 'Gib deinen Lizenzschlüssel und das Zugangspasswort ein. Das brauchst du nur beim ersten Mal.' : pro ? 'Gib deinen Lizenzschlüssel ein. Danach meldest du dich an – wie bei Schulplan.' : 'Gib den Lizenzschlüssel ein – zum Beispiel aus der Schullizenz deiner Schule. Ein Pro-Schlüssel oder ein Max-Schlüssel funktioniert auch.' + (Account.signedIn() ? '' : ' Danach meldest du dich an.')}</p>
      ${old ? `<div class="banner">${icon('info')}<div>Neu: Schulplan wird jetzt mit einem Lizenzschlüssel freigeschaltet. Deine Daten bleiben erhalten – du kannst sie jederzeit sichern.</div></div>` : ''}
      ${ex ? `<div class="banner warn">${icon('hourglass')}<div>Deine Lizenz ist am ${fmtD(ex)} abgelaufen. Deine Daten bleiben erhalten – gib einen neuen Schlüssel ein.</div></div>` : ''}
      <form class="au-f" novalidate autocomplete="off">
        <label class="field"><span>Lizenzschlüssel</span><input id="au-key" class="au-key" autocomplete="off" autocapitalize="characters" autocorrect="off" spellcheck="false" placeholder="XXXX-XXXX-XXXX-XXXX-XXXX" enterkeyhint="go"></label>
        ${max || MaxAbo.avail() ? `<label class="field" id="au-pass-f" ${max ? '' : 'hidden'}><span>Zugangspasswort</span><span class="au-pw"><input id="au-pass" type="password" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" placeholder="Passwort" enterkeyhint="go"><button type="button" data-au="eye" aria-label="Passwort anzeigen">${icon('eye')}</button></span></label>` : ''}
        <div class="au-err" id="au-err" role="alert" hidden></div>
        <button class="btn btn-primary btn-block btn-lg" type="submit">${icon(max ? 'lock-open' : 'key')}<span>Freischalten</span></button>
      </form>
      <ul class="au-list">${feats.map((t) => `<li>${icon('circle-check')}<span>${t}</span></li>`).join('')}</ul>
      ${p.at || Account.get() || S.settings.onboarded ? `<div class="au-links"><button type="button" class="btn btn-ghost btn-sm" data-au="backup">${icon('download')}Daten sichern</button></div>` : ''}
      <p class="au-fine">Noch keinen Schlüssel? <a class="lk" href="mailto:${esc(SELLER.email)}?subject=${encodeURIComponent('Lizenz für ' + authAppName())}">Lizenz anfragen</a> · ${pro ? `Es gelten die <a class="lk" data-legal="agbpro">AGB von Schulplan Pro</a>.` : `Zum Ausprobieren gibt es Schulplan Demo. Es gelten die <a class="lk" data-legal="terms">Nutzungsbedingungen</a> und die <a class="lk" data-legal="agb">AGB für die Schullizenz</a>.`}</p>`;
  },
  v_start() {
    const f = Auth.f;
    const a = Account.get();
    const ch = Auth.o.mode === 'change';
    const has = !!(a && a.verifiedAt);
    const inn = !ch && Auth.kind === 'in';
    const who = Auth.useWho();
    const old = !ch && !has && !inn && S.settings.onboarded;
    const ph = f.method === 'phone';
    const nm = Account.name(a);
    const title = ch ? 'Neue Anmeldedaten' : inn ? (has ? 'Willkommen zurück' : 'Anmelden') : has ? 'Neues Konto' : 'Willkommen bei ' + authAppName();
    const lead = ch ? 'Gib deine neue E-Mail-Adresse oder Telefonnummer ein. Du bestätigst sie mit einem Code.'
      : who ? 'Melde dich wieder an. Deine Daten sind noch auf diesem Gerät – du bekommst nur einen Code direkt in der App.'
        : inn ? 'Melde dich mit der E-Mail-Adresse oder Telefonnummer deines Kontos an. Du bekommst einen Code direkt in der App.'
          : 'Erstelle dein Konto mit deiner E-Mail-Adresse oder Telefonnummer. Du bekommst einen Code direkt in der App.';
    const links = [
      who ? `<button type="button" class="btn btn-ghost btn-sm" data-au="other">${icon('at-sign')}Mit anderer Adresse</button>` : '',
      inn && has && !who ? `<button type="button" class="btn btn-ghost btn-sm" data-au="who">${icon('user-round')}<span>Als ${esc(a.first || nm || Account.ident(a))} anmelden</span></button>` : '',
      inn && !has && Auth.canRestore() ? `<button type="button" class="btn btn-ghost btn-sm" data-au="restore">${icon('folder-open')}Sicherung laden</button>` : '',
      has && !ch ? `<button type="button" class="btn btn-ghost btn-sm" data-au="backup">${icon('download')}Daten sichern</button>` : '',
    ].filter(Boolean).join('');
    const field = `<div class="seg au-seg" role="radiogroup" aria-label="${inn ? 'Anmelden' : ch ? 'Ändern' : 'Registrieren'} mit">
          <button type="button" role="radio" aria-checked="${!ph}" class="${ph ? '' : 'on'}" data-au="m" data-m="email">${icon('mail')}E-Mail</button>
          <button type="button" role="radio" aria-checked="${ph}" class="${ph ? 'on' : ''}" data-au="m" data-m="phone">${icon('phone')}Telefon</button>
        </div>
        <label class="field"><span>${ph ? 'Telefonnummer' : 'E-Mail-Adresse'}</span>
          <input id="au-id" ${ph ? 'type="tel" inputmode="tel" autocomplete="tel" placeholder="z. B. 0176 12345678"' : 'type="email" inputmode="email" autocomplete="email" autocapitalize="off" placeholder="name@beispiel.de"'} spellcheck="false" enterkeyhint="send" maxlength="254" value="${esc(ph ? f.phone : f.email)}"></label>`;
    const card = who ? `<div class="au-who"><div class="acc-av">${esc(Account.initials(a))}</div><div class="au-who-m"><b>${esc(nm || 'Dein Konto')}</b><span>${esc(Account.ident(a))}</span></div>${icon('circle-check', 'au-who-ok')}</div>` : '';
    return `<div class="au-ic">${icon(ch ? (ph ? 'phone' : 'at-sign') : authAppIcon())}</div>
      <h2>${esc(title)}</h2>
      <p class="au-lead">${lead}</p>
      ${old ? `<div class="banner">${icon('sparkles')}<div><b>Neu:</b> Melde dich einmal an. Alle deine Einträge bleiben erhalten.</div></div>` : ''}
      <form class="au-f" novalidate>
        ${who ? card : field}
        <div class="au-err" id="au-err" role="alert" hidden></div>
        <button class="btn btn-primary btn-block btn-lg" type="submit"><span>${ch ? 'Code senden' : inn ? 'Anmelden' : 'Registrieren'}</span>${icon('arrow-right')}</button>
      </form>
      ${links ? `<div class="au-links">${links}</div>` : ''}
      <p class="au-fine">${icon('shield-check')}Der Code erscheint direkt in der App. Dein Konto und deine Daten bleiben auf diesem Gerät.<br><a class="lk" data-legal="privacy">Datenschutz</a> · <a class="lk" data-legal="terms">Nutzungsbedingungen</a></p>`;
  },
  // Anmelden mit einer Adresse, zu der es auf diesem Gerät kein Konto gibt
  v_none() {
    const p = Auth.pend || {};
    const rs = Auth.canRestore();
    const opt = (au, ic, t, s) => `<button type="button" class="au-opt" data-au="${au}"><span class="au-opt-ic">${icon(ic)}</span><span class="au-opt-m"><b>${t}</b><small>${s}</small></span>${icon('chevron-right', 'chev')}</button>`;
    return `<div class="au-ic au-soft">${icon('smartphone')}</div>
      <h2>Kein Konto auf diesem Gerät</h2>
      <p class="au-lead">Für <b>${esc(p.label || '')}</b> gibt es hier noch kein Konto. ${esc(authAppName())} speichert dein Konto nur auf deinem Gerät – ohne Server.</p>
      <div class="au-opts">
        ${rs ? opt('restore', 'folder-open', 'Sicherung laden', 'Konto und Daten von deinem anderen Gerät übernehmen') : ''}
        ${opt('reg', 'user-plus', 'Jetzt registrieren', 'Mit dieser Adresse ein neues Konto anlegen')}
      </div>
      <p class="au-fine">${icon('info')}${rs ? 'So holst du deine Daten vom alten Gerät: dort <b>Einstellungen → Datensicherung → Sicherung exportieren</b> tippen.' : 'Auf einem neuen Gerät legst du dein Konto einfach neu an. Die Verbindung zu deinen Lehrkräften richtest du danach wieder ein.'}<br><a class="lk" data-au="back">Andere Adresse eingeben</a></p>`;
  },
  v_code() {
    const s = Auth.ses;
    return `<div class="au-ic">${icon('message-square-text')}</div>
      <h2>Code eingeben</h2>
      <p class="au-lead">Dein Code ist gerade oben als Benachrichtigung erschienen. Er gilt für <b>${esc(s.label)}</b>.</p>
      <form class="au-f" novalidate autocomplete="off">
        <div class="au-otp" id="au-otp"><input id="au-code" inputmode="numeric" pattern="[0-9]*" autocomplete="one-time-code" aria-label="6-stelliger Code" enterkeyhint="done">${'<i></i>'.repeat(3)}<b></b>${'<i></i>'.repeat(3)}</div>
        <div class="au-err" id="au-err" role="alert" hidden></div>
        <button class="btn btn-primary btn-block btn-lg" type="submit" id="au-go" disabled>${icon('check')}<span>Bestätigen</span></button>
      </form>
      <div class="au-links">
        <button type="button" class="btn btn-ghost btn-sm" data-au="show">${icon('bell-ring')}Code noch mal zeigen</button>
        <button type="button" class="btn btn-ghost btn-sm" data-au="resend" id="au-resend" disabled>${icon('refresh-cw')}<span>Neuer Code</span></button>
      </div>
      <p class="au-fine">Der Code ist ${AUTH.codeMin} Minuten gültig. <a class="lk" data-au="back">${s.method === 'phone' ? 'Nummer' : 'Adresse'} ändern</a></p>`;
  },
  v_profile() {
    const a = Account.get() || {};
    const st = S.settings;
    const kids = authKids();
    const s = Auth.ses || {};
    const fresh = !st.onboarded;
    const first = a.first || (kids ? st.teacher || '' : '');
    const last = a.last || (kids ? '' : st.teacher || '');
    const needC = typeof Consent !== 'undefined' && !Consent.ok('base');
    const om = s.method === 'phone' ? 'email' : 'phone';
    const ov = om === 'email' ? a.email || '' : Account.fmtPhone(a.phone);
    const title = a.title !== undefined ? a.title : st.title || '';
    return `<div class="au-ic au-ok">${icon('badge-check')}</div>
      <h2>${Auth.returning ? 'Schön, dass du wieder da bist' : 'Fast geschafft'}</h2>
      <p class="au-lead">Bestätigt: <b>${esc(s.label || Account.ident())}</b>. ${kids ? 'Erzähl noch kurz, wer die App nutzt.' : 'Vervollständige jetzt dein Profil.'}</p>
      <form class="au-f form" novalidate>
        ${kids
    ? `<div class="field"><span>Ich bin</span><div class="seg seg-form">${[['kind', 'Schüler:in'], ['eltern', 'Elternteil']].map(([v, l]) => `<label class="seg-o"><input type="radio" name="role" value="${v}" ${(a.role || 'kind') === v ? 'checked' : ''}><span>${l}</span></label>`).join('')}</div></div>`
    : `<label class="field au-title"><span>Anrede</span><select name="title">${['', 'Frau', 'Herr'].map((v) => `<option value="${v}" ${title === v ? 'selected' : ''}>${v || '–'}</option>`).join('')}</select></label>`}
        <div class="frow"><label class="field"><span>Vorname *</span><input name="first" autocomplete="given-name" maxlength="60" value="${esc(first)}" placeholder="${kids ? 'z. B. Mia' : 'z. B. Julia'}"></label>
        <label class="field"><span>Nachname *</span><input name="last" autocomplete="family-name" maxlength="60" value="${esc(last)}" placeholder="${kids ? 'z. B. Weber' : 'z. B. Schneider'}"></label></div>
        ${kids
    ? `<label class="field"><span>Klasse (freiwillig)</span><input name="cls" maxlength="12" placeholder="z. B. 5b" value="${esc(a.cls || '')}"></label>`
    : `<label class="field"><span>Schule</span><input name="school" autocomplete="organization" maxlength="120" placeholder="z. B. Astrid Lindgren Schule" value="${esc(a.school !== undefined ? a.school : st.school || '')}"></label>`}
        ${!kids && fresh ? `<div class="field"><span>Notensystem</span><div class="seg seg-form"><label class="seg-o"><input type="radio" name="gs" value="noten" ${st.gradeSystem !== 'punkte' ? 'checked' : ''}><span>Noten 1–6</span></label><label class="seg-o"><input type="radio" name="gs" value="punkte" ${st.gradeSystem === 'punkte' ? 'checked' : ''}><span>Punkte 0–15</span></label></div></div>` : ''}
        <label class="field"><span>${om === 'email' ? 'E-Mail-Adresse (freiwillig)' : 'Telefonnummer (freiwillig)'}</span><input name="other" ${om === 'email' ? 'type="email" inputmode="email" autocomplete="email" autocapitalize="off"' : 'type="tel" inputmode="tel" autocomplete="tel"'} maxlength="254" spellcheck="false" value="${esc(ov)}"></label>
        ${needC ? `<label class="cg-check"><input type="checkbox" name="cterms"><span>Ich akzeptiere die <a class="lk" data-legal="terms">Nutzungsbedingungen</a>.</span></label>
        <label class="cg-check"><input type="checkbox" name="cpriv"><span>Ich habe die <a class="lk" data-legal="privacy">Datenschutzerklärung</a> gelesen${kids ? ' – unter 16 Jahren zusammen mit meinen Eltern' : ''}.</span></label>` : ''}
        <div class="au-err" id="au-err" role="alert" hidden></div>
        <button class="btn btn-primary btn-block btn-lg" type="submit">${icon('check')}<span>${Auth.returning ? 'Weiter' : 'Los geht\'s'}</span></button>
      </form>
      ${kids ? `<p class="au-fine">${icon('users')}Unter 16? Richte die App am besten zusammen mit deinen Eltern ein.</p>` : ''}`;
  },

  // ---------------------------------------------------------------- Verhalten
  mount() {
    const el = Auth.el;
    const step = Auth.step;
    const focus = (sel) => setTimeout(() => { const x = Auth.el && Auth.el.querySelector(sel); if (x && !x.value) x.focus(); }, 320);
    if (step === 'license') focus('#au-key');
    if (step === 'start') focus('#au-id');
    if (step === 'code') {
      const inp = el.querySelector('#au-code');
      const boxes = [...el.querySelectorAll('.au-otp i')];
      const go = el.querySelector('#au-go');
      const draw = () => {
        const v = inp.value.replace(/\D/g, '').slice(0, 6);
        if (inp.value !== v) inp.value = v;
        const foc = document.activeElement === inp;
        boxes.forEach((b, i) => {
          b.textContent = v[i] || '';
          b.classList.toggle('fill', !!v[i]);
          b.classList.toggle('cur', foc && i === Math.min(v.length, 5));
        });
        go.disabled = v.length < 6;
      };
      const end = () => { try { const n = inp.value.length; inp.setSelectionRange(n, n); } catch (e) { /* ignore */ } };
      inp.addEventListener('input', () => {
        Auth.err('');
        el.querySelector('#au-otp').classList.remove('err');
        draw();
        if (inp.value.length === 6) setTimeout(() => Auth.doCode(), 140);
      });
      inp.addEventListener('focus', () => { draw(); end(); });
      inp.addEventListener('click', end);
      inp.addEventListener('blur', draw);
      draw();
      setTimeout(() => { if (Auth.step === 'code') inp.focus(); }, 380);
      const rs = el.querySelector('#au-resend');
      const upd = () => {
        const s = Auth.ses;
        if (!s || !rs.isConnected) { clearInterval(Auth.tick); return; }
        const left = Math.ceil((s.sentAt + AUTH.resendS * 1000 - Date.now()) / 1000);
        const can = left <= 0 || s.tries >= AUTH.tries || Date.now() > s.exp;
        rs.disabled = !can;
        rs.querySelector('span').textContent = can ? 'Neuer Code' : `Neuer Code (${left} s)`;
      };
      upd();
      Auth.tick = setInterval(upd, 1000);
    }
  },
  // Eingabe merken, bevor der Schritt neu gezeichnet wird
  keep() {
    const inp = Auth.el && Auth.el.querySelector('#au-id');
    if (inp) Auth.f[Auth.f.method] = inp.value;
  },
  act(name, b) {
    const focusId = () => setTimeout(() => { const x = Auth.el && Auth.el.querySelector('#au-id'); if (x) x.focus(); }, 60);
    if (name === 'k') {
      const k = b.dataset.k === 'in' ? 'in' : 'up';
      if (k === Auth.kind) return;
      Auth.keep();
      const a = Account.get();
      Auth.kind = k; Auth.other = false;
      if (k === 'up' && a && a.verifiedAt) { Auth.f.email = ''; Auth.f.phone = ''; }
      Auth.go('start');
      if (!Auth.useWho()) focusId();
      return;
    }
    if (name === 'other') { Auth.other = true; Auth.f.email = ''; Auth.f.phone = ''; Auth.go('start'); focusId(); return; }
    if (name === 'who') { Auth.other = false; Auth.go('start'); return; }
    if (name === 'restore') { Auth.restore(); return; }
    if (name === 'reg') {
      if (!Auth.pend) { Auth.go('start'); return; }
      Auth.kind = 'up';
      Auth.newCode(Auth.pend);
      Auth.go('code');
      setTimeout(() => Auth.push(), 450);
      return;
    }
    if (name === 'm') {
      Auth.keep();
      Auth.f.method = b.dataset.m === 'phone' ? 'phone' : 'email';
      Auth.go('start');
      setTimeout(() => { const x = Auth.el && Auth.el.querySelector('#au-id'); if (x) x.focus(); }, 60);
    } else if (name === 'back') { Auth.hidePush(); Auth.go('start'); }
    else if (name === 'eye') { const x = Auth.el.querySelector('#au-pass'); if (x) { x.type = x.type === 'password' ? 'text' : 'password'; b.innerHTML = icon(x.type === 'password' ? 'eye' : 'eye-off'); x.focus(); } }
    else if (name === 'cancel') Auth.close();
    else if (name === 'show') Auth.push();
    else if (name === 'resend') { Auth.newCode(); Auth.go('code'); setTimeout(() => Auth.push(), 250); }
    else if (name === 'backup' && typeof A['backup-export'] === 'function') A['backup-export']();
  },
  // Android-Zurück-Taste
  back() {
    if (!Auth.active) return false;
    if (Auth.step === 'code' || Auth.step === 'none') { Auth.hidePush(); Auth.go('start'); return true; }
    if (Auth.o && Auth.o.mode === 'change') { Auth.close(); return true; }
    return false;
  },
  err(msg) {
    const e = Auth.el && Auth.el.querySelector('#au-err');
    if (!e) return;
    e.innerHTML = msg ? `${icon('triangle-alert')}<span>${msg}</span>` : '';
    e.hidden = !msg;
  },
  shake(x) {
    if (!x) return;
    x.classList.remove('au-shake');
    void x.offsetWidth;
    x.classList.add('au-shake');
    Native.call('vibrate', 120);
  },
  wait(on) {
    const b = Auth.el && Auth.el.querySelector('button[type=submit]');
    if (b) b.disabled = on;
    Auth.busy = on;
  },
  submit() {
    if (Auth.busy) return;
    const fn = { license: Auth.doLicense, start: Auth.doStart, code: Auth.doCode, profile: Auth.doProfile }[Auth.step];
    if (fn) fn();
  },
  async doLicense() {
    const inp = Auth.el.querySelector('#au-key');
    const v = inp.value.trim();
    if (!v) { Auth.err('Bitte gib deinen Lizenzschlüssel ein.'); inp.focus(); return; }
    const pw = Auth.el.querySelector('#au-pass');
    const pf = Auth.el.querySelector('#au-pass-f');
    if (pw && !pf.hidden && !pw.value.trim()) { Auth.err('Bitte gib das Zugangspasswort ein.'); pw.focus(); return; }
    Auth.wait(true);
    let r;
    try { r = await AppLicense.activate(v, pw && !pf.hidden ? pw.value : ''); } catch (e) { r = 'invalid'; }
    Auth.wait(false);
    if (r === 'needpass') {
      pf.hidden = false; Auth.err('');
      UI.toast('Das ist ein Schlüssel für Schulplan Max. Gib noch das Zugangspasswort ein.', { ms: 5000 });
      pw.focus();
      return;
    }
    if (r === 'ok') {
      Native.call('vibrate', 40);
      UI.toast(authAppName() + ' ist freigeschaltet ✓');
      if (Account.signedIn()) Auth.finish(); else Auth.go('start');
      return;
    }
    Auth.err(r === 'wait' || r === 'pass' || r === 'pro' ? maxKeyError(r) : r === 'expired' ? 'Dieser Schlüssel ist abgelaufen. Bitte nutze einen aktuellen Schlüssel.' : 'Dieser Lizenzschlüssel ist ungültig. Prüfe bitte die Schreibweise.');
    Auth.shake(r === 'pass' ? pw : inp);
  },
  // Zeigt der Startschritt das Konto auf diesem Gerät (nur „Anmelden“ tippen)?
  useWho() {
    const a = Account.get();
    return !!(Auth.o && Auth.o.mode === 'login' && Auth.kind === 'in' && !Auth.other && a && a.verifiedAt && (a.method === 'phone' ? a.phone : a.email));
  },
  // Meldet sich jemand mit dem Konto auf diesem Gerät wieder an? Dann entfällt das Profil.
  willReturn() {
    const a = Account.get();
    if (!a || !a.verifiedAt || !a.first || !a.last || Auth.wipe) return false;
    const s = Auth.ses;
    return s ? Account.matches(s.method, s.value) : Auth.useWho();
  },
  canRestore() { return !authKids() && typeof validBackup === 'function' && typeof Files !== 'undefined'; },
  async doStart() {
    const f = Auth.f;
    const a = Account.get();
    let method;
    let v;
    if (Auth.useWho()) {
      method = a.method === 'phone' ? 'phone' : 'email';
      v = method === 'phone' ? a.phone : a.email;
    } else {
      const inp = Auth.el.querySelector('#au-id');
      method = f.method === 'phone' ? 'phone' : 'email';
      const isPh = method === 'phone';
      f[method] = inp.value;
      v = isPh ? Account.normPhone(inp.value) : Account.normEmail(inp.value);
      if (!inp.value.trim()) { Auth.err(isPh ? 'Bitte gib deine Telefonnummer ein.' : 'Bitte gib deine E-Mail-Adresse ein.'); inp.focus(); return; }
      if (isPh ? !Account.validPhone(v) : !Account.validEmail(v)) {
        Auth.err(isPh ? 'Das ist keine gültige Telefonnummer. Beispiel: 0176 12345678 oder +49 176 12345678.' : 'Das ist keine gültige E-Mail-Adresse. Beispiel: name@beispiel.de');
        Auth.shake(inp); inp.focus();
        return;
      }
    }
    const ph = method === 'phone';
    const base = { method, value: v, label: ph ? Account.fmtPhone(v) : v };
    Auth.wipe = false;
    if (Auth.o.mode === 'change') {
      if (a && a.method === method && (ph ? a.phone : a.email) === v) { Auth.err(ph ? 'Das ist schon deine Telefonnummer.' : 'Das ist schon deine E-Mail-Adresse.'); return; }
    } else if (a && a.verifiedAt && !Account.matches(method, v)) {
      // Anderes Konto auf diesem Gerät: als dieses Konto anmelden, Sicherung laden, Daten behalten oder neu beginnen
      const inn = Auth.kind === 'in';
      const who = Account.name(a) || Account.ident(a);
      const c = await UI.menu(`Auf diesem Gerät ist das Konto von ${who}`, [
        inn && { v: 'me', i: 'log-in', l: `Als ${a.first || who} anmelden`, s: Account.ident(a) },
        inn && Auth.canRestore() && { v: 'restore', i: 'folder-open', l: 'Sicherung laden', s: 'Konto und Daten aus einer Sicherungsdatei übernehmen' },
        { v: 'keep', i: 'user-round', l: 'Daten behalten', s: 'Ich bin dieselbe Person – nur die Anmeldedaten sind neu' },
        { v: 'backup', i: 'download', l: 'Daten zuerst sichern', s: 'Sicherungsdatei speichern, dann neu wählen' },
        { v: 'wipe', i: 'trash-2', l: 'Neu beginnen', s: 'Die bisherigen Daten von diesem Gerät löschen', danger: true },
      ]);
      if (!c || !Auth.active) return;
      if (c === 'me') { Auth.other = false; Auth.go('start'); Auth.doStart(); return; }
      if (c === 'restore') { Auth.pend = base; Auth.restore(); return; }
      if (c === 'backup') { if (typeof A['backup-export'] === 'function') A['backup-export'](); return; }
      if (c === 'wipe') {
        if (!(await UI.confirm(`Wirklich alle Daten von <b>${esc(Account.ident(a))}</b> auf diesem Gerät löschen? Das lässt sich nicht rückgängig machen.`, { title: 'Neu beginnen', danger: true, ok: 'Löschen' }))) return;
        Auth.wipe = true;
      }
    } else if (Auth.o.mode === 'login' && Auth.kind === 'in' && !(a && a.verifiedAt)) {
      // Anmelden ohne Konto auf diesem Gerät: Sicherung laden oder registrieren
      Auth.pend = base;
      Auth.go('none');
      return;
    }
    Auth.newCode(base);
    Auth.go('code');
    setTimeout(() => Auth.push(), 450);
  },
  // Sicherung (mit Konto) auf einem neuen Gerät laden – danach mit Code anmelden
  async restore() {
    if (!Auth.canRestore() || Auth.busy) return;
    const file = await Files.pick();
    if (!file || !Auth.active) return;
    let d = null;
    try { d = JSON.parse(await Files.readText(file)); } catch (e) { d = null; }
    if (d && d.schulplan === 'backup-enc') {
      if (typeof vaultOpen !== 'function') { UI.toast('Diese Sicherung ist verschlüsselt – bitte die App aktualisieren', { type: 'err' }); return; }
      d = await vaultOpen(d);
      if (!d) return;
    }
    if (!validBackup(d)) { UI.toast('Das ist keine Schulplan-Sicherung', { type: 'err', ms: 3500 }); return; }
    const mine = (S.classes && S.classes.length) || (S.students && S.students.length);
    if (mine && !(await UI.confirm(`Sicherung mit ${plural(d.classes.length, 'Klasse', 'Klassen')} und ${d.students.length} Schüler:innen laden? <b>Die Daten auf diesem Gerät werden ersetzt.</b>`, { title: 'Sicherung laden', danger: true, ok: 'Laden' }))) return;
    if (!Auth.active) return;
    const acc = d.settings.account && typeof d.settings.account === 'object' ? d.settings.account : null;
    Store.replace(d);
    if (acc) S.settings.account = acc;
    const a = Account.get();
    if (a) a.signedIn = false;
    Store.save.flush();
    if (typeof applyTheme === 'function') applyTheme();
    UI.toast('Sicherung geladen ✓');
    const p = Auth.pend;
    Auth.other = false;
    if (a && a.verifiedAt && (a.method === 'phone' ? a.phone : a.email)) {
      Auth.kind = 'in';
      if (p && Account.matches(p.method, p.value)) { Auth.newCode(p); Auth.go('code'); setTimeout(() => Auth.push(), 450); return; }
      Auth.go('start');
      return;
    }
    // Ältere Sicherung ohne Konto: mit der eingegebenen Adresse registrieren
    Auth.kind = 'up';
    if (p) { Auth.newCode(p); Auth.go('code'); setTimeout(() => Auth.push(), 450); return; }
    Auth.go('start');
  },
  newCode(base) {
    const n = crypto.getRandomValues(new Uint32Array(1))[0] % 1000000;
    Auth.ses = { ...(base || Auth.ses), code: String(n).padStart(6, '0'), exp: Date.now() + AUTH.codeMin * 60000, tries: 0, sentAt: Date.now() };
  },
  // Code als Benachrichtigung oben in der App
  push() {
    const s = Auth.ses;
    if (!s || !Auth.active) return;
    const old = document.getElementById('au-push');
    if (old) old.remove();
    const el = document.createElement('div');
    el.id = 'au-push';
    el.className = 'apush';
    el.setAttribute('role', 'status');
    el.setAttribute('aria-live', 'polite');
    el.innerHTML = `<div class="apush-ic">${icon(authAppIcon())}</div><div class="apush-m"><div class="apush-h"><b>${esc(authAppName())}</b><span>jetzt</span></div><div class="apush-t">Dein Anmeldecode: <span class="apush-code">${s.code.slice(0, 3)} ${s.code.slice(3)}</span></div><div class="apush-s">Gültig für ${AUTH.codeMin} Minuten. Gib den Code nicht weiter.</div></div>`;
    el.addEventListener('click', () => Auth.hidePush());
    let y0 = null;
    el.addEventListener('touchstart', (e) => { y0 = e.touches[0].clientY; }, { passive: true });
    el.addEventListener('touchmove', (e) => { if (y0 !== null && e.touches[0].clientY - y0 < -24) { y0 = null; Auth.hidePush(); } }, { passive: true });
    document.body.appendChild(el);
    requestAnimationFrame(() => requestAnimationFrame(() => el.classList.add('in')));
    Native.call('vibrate', 60);
    clearTimeout(Auth.pushT);
    Auth.pushT = setTimeout(() => Auth.hidePush(), 30000);
  },
  hidePush() {
    clearTimeout(Auth.pushT);
    const el = document.getElementById('au-push');
    if (!el) return;
    el.id = '';
    el.classList.remove('in');
    el.classList.add('out');
    setTimeout(() => el.remove(), 320);
  },
  doCode() {
    if (Auth.step !== 'code' || !Auth.el) return;
    const s = Auth.ses;
    const inp = Auth.el.querySelector('#au-code');
    const otp = Auth.el.querySelector('#au-otp');
    const v = (inp.value || '').replace(/\D/g, '');
    const fail = (msg) => {
      Auth.err(msg);
      inp.value = '';
      inp.dispatchEvent(new Event('blur'));
      otp.classList.remove('err');
      void otp.offsetWidth;
      otp.classList.add('err');
      Native.call('vibrate', 160);
      setTimeout(() => inp.focus(), 60);
    };
    if (v.length < 6) { Auth.err('Bitte gib alle 6 Ziffern ein.'); return; }
    if (!s || Date.now() > s.exp) { fail('Der Code ist abgelaufen. Tippe auf „Neuer Code“.'); return; }
    if (s.tries >= AUTH.tries) { fail('Zu viele Versuche. Tippe auf „Neuer Code“.'); return; }
    if (v !== s.code) {
      s.tries++;
      const left = AUTH.tries - s.tries;
      fail(left > 0 ? `Der Code stimmt nicht. Noch ${plural(left, 'Versuch', 'Versuche')}.` : 'Zu viele Versuche. Tippe auf „Neuer Code“.');
      return;
    }
    Auth.hidePush();
    Native.call('vibrate', 30);
    Auth.verified();
  },
  verified() {
    const s = Auth.ses;
    const now = new Date().toISOString();
    const key = s.method === 'phone' ? 'phone' : 'email';
    if (Auth.o.mode === 'change') {
      const a = Account.get();
      a[key] = s.value; a.method = s.method; a.verifiedAt = now;
      Store.save.flush();
      Auth.close();
      UI.toast(s.method === 'phone' ? 'Telefonnummer geändert ✓' : 'E-Mail-Adresse geändert ✓');
      App.refresh();
      return;
    }
    if (Auth.wipe) Account.wipe(true);
    const prev = Account.get();
    Auth.returning = !!(prev && prev.verifiedAt && prev.first && Account.matches(s.method, s.value));
    const a = prev && !Auth.wipe ? prev : {};
    Object.assign(a, { id: a.id || uid(), createdAt: a.createdAt || now, method: s.method, [key]: s.value, verifiedAt: now, signedIn: false });
    S.settings.account = a;
    if (Auth.returning && a.last) {
      // Wieder angemeldet: Profil ist schon da, neue Rechtstexte fragt die App danach ab
      Object.assign(a, { signedIn: true, lastAt: now });
      S.settings.onboarded = true;
      Account.applyProfile();
      Store.save.flush();
      Auth.finish();
      return;
    }
    Store.save.flush();
    Auth.go('profile');
  },
  doProfile() {
    const f = Auth.el.querySelector('form');
    const kids = authKids();
    const a = Account.get();
    const s = Auth.ses || { method: a.method };
    const first = f.first.value.trim().replace(/\s+/g, ' ');
    const last = f.last.value.trim().replace(/\s+/g, ' ');
    if (!first || !last) { Auth.err('Bitte gib Vor- und Nachnamen ein.'); (first ? f.last : f.first).focus(); return; }
    const om = s.method === 'phone' ? 'email' : 'phone';
    const raw = f.other.value.trim();
    let ov = '';
    if (raw) {
      ov = om === 'phone' ? Account.normPhone(raw) : Account.normEmail(raw);
      if (om === 'phone' ? !Account.validPhone(ov) : !Account.validEmail(ov)) {
        Auth.err(om === 'phone' ? 'Die Telefonnummer stimmt nicht – lass das Feld sonst einfach leer.' : 'Die E-Mail-Adresse stimmt nicht – lass das Feld sonst einfach leer.');
        f.other.focus();
        return;
      }
    }
    if (f.cterms && !(f.cterms.checked && f.cpriv.checked)) {
      Auth.err(kids ? 'Bitte setze beide Haken – frag sonst deine Eltern.' : 'Bitte stimme den Nutzungsbedingungen zu und bestätige die Datenschutzerklärung.');
      return;
    }
    Object.assign(a, { first: first.slice(0, 60), last: last.slice(0, 60), [om]: ov, signedIn: true, lastAt: new Date().toISOString() });
    if (kids) {
      const r = f.querySelector('input[name=role]:checked');
      a.role = r ? r.value : 'kind';
      a.cls = f.cls.value.trim().slice(0, 12);
    } else {
      a.title = f.title.value;
      a.school = f.school.value.trim().slice(0, 120);
      const gs = f.querySelector('input[name=gs]:checked');
      if (gs) S.settings.gradeSystem = gs.value;
    }
    if (f.cterms) Consent.set('base');
    S.settings.onboarded = true;
    Account.applyProfile();
    Store.save.flush();
    Auth.finish();
  },
  finish() {
    const o = Auth.o;
    const el = Auth.el;
    clearInterval(Auth.tick);
    Auth.hidePush();
    Auth.active = false; Auth.el = null; Auth.ses = null;
    document.body.classList.remove('auth-on');
    if (o && o.done) { try { o.done(); } catch (e) { console.error(e); } }
    if (el) { el.classList.add('out'); setTimeout(() => el.remove(), 280); }
    const a = Account.get();
    if (o && o.mode === 'login' && a && a.first) setTimeout(() => UI.toast(Auth.returning ? `Willkommen zurück, ${a.first}!` : `Willkommen, ${a.first}!`), 450);
  },
};

// ------------------------------------------------------------------ Einstellungen: Konto
App.def('/settings/account', () => {
  const a = Account.get() || {};
  const kids = authKids();
  const ph = a.method === 'phone';
  const other = ph ? a.email : Account.fmtPhone(a.phone);
  const prof = kids ? [a.role === 'eltern' ? 'Elternteil' : 'Schüler:in', a.cls ? 'Klasse ' + a.cls : ''] : [a.title, a.school];
  const html = `<div class="card acc-hero"><div class="acc-av lg">${esc(Account.initials())}</div><div class="acc-hm"><b>${esc([kids ? '' : a.title, Account.name()].filter(Boolean).join(' ') || 'Dein Konto')}</b><span>${esc(Account.ident())}</span>${a.verifiedAt ? `<span class="acc-ok">${icon('badge-check')}Bestätigt am ${fmtD(String(a.verifiedAt).slice(0, 10))}</span>` : ''}</div></div>
    <div class="section-title">Konto</div><div class="card pad0"><div class="list">
      ${setItem('user-round', 'Name & Profil', prof.filter(Boolean).join(' · ') || 'Name ändern', 'data-act="acc-edit"')}
      ${setItem(ph ? 'phone' : 'at-sign', ph ? 'Telefonnummer ändern' : 'E-Mail-Adresse ändern', 'Neue Anmeldedaten mit Code bestätigen', 'data-act="acc-change"')}
      ${setItem(ph ? 'mail' : 'phone', ph ? 'E-Mail-Adresse (freiwillig)' : 'Telefonnummer (freiwillig)', other || 'Nicht angegeben', 'data-act="acc-edit"')}
    </div></div>
    ${AppLicense.needed() ? `<div class="section-title">Lizenz</div><div class="card pad0"><div class="list">${setItem('key', 'Lizenz für ' + authAppName(), AppLicense.label(), 'data-act="acc-license"', AppLicense.ok() ? '<span class="badge pro-b">Aktiv</span>' : '')}</div></div>` : ''}
    <div class="section-title">Abmelden & Löschen</div><div class="card pad0"><div class="list">
      ${setItem('log-out', 'Abmelden', 'Deine Daten bleiben auf diesem Gerät', 'data-act="acc-signout"')}
      ${setItem('trash-2', 'Konto und alle Daten löschen', 'Alles von diesem Gerät entfernen', 'data-act="acc-delete" style="color:var(--danger)"')}
    </div></div>
    <p class="muted small acc-note">${icon('shield-check')}<span>Dein Konto wird nur auf diesem Gerät gespeichert und nicht an einen Server gesendet. Der Code beim Anmelden erscheint direkt in der App.</span></p>`;
  return { title: 'Konto', tab: kids ? 'kmore' : 'more', icon: 'user-round', back: true, html };
});

A['acc-edit'] = () => {
  const a = Account.get();
  if (!a) return;
  const kids = authKids();
  const ph = a.method === 'phone';
  UI.form({
    title: 'Name & Profil',
    fields: [
      kids ? { k: 'role', label: 'Ich bin', type: 'seg', opts: [{ v: 'kind', l: 'Schüler:in' }, { v: 'eltern', l: 'Elternteil' }] }
        : { k: 'title', label: 'Anrede', type: 'select', opts: [{ v: '', l: '–' }, { v: 'Frau', l: 'Frau' }, { v: 'Herr', l: 'Herr' }] },
      { k: 'first', label: 'Vorname', req: true, half: true, maxlength: 60 },
      { k: 'last', label: 'Nachname', req: true, half: true, maxlength: 60 },
      kids ? { k: 'cls', label: 'Klasse (freiwillig)', ph: 'z. B. 5b', maxlength: 12 } : { k: 'school', label: 'Schule', ph: 'z. B. Astrid Lindgren Schule', maxlength: 120 },
      { k: 'other', label: ph ? 'E-Mail-Adresse (freiwillig)' : 'Telefonnummer (freiwillig)', type: ph ? 'email' : 'tel' },
    ],
    values: { ...a, role: a.role || 'kind', other: ph ? a.email || '' : Account.fmtPhone(a.phone) },
    onSave: (v) => {
      const om = ph ? 'email' : 'phone';
      let ov = '';
      if (v.other) {
        ov = ph ? Account.normEmail(v.other) : Account.normPhone(v.other);
        if (ph ? !Account.validEmail(ov) : !Account.validPhone(ov)) { UI.toast(ph ? 'Die E-Mail-Adresse stimmt nicht' : 'Die Telefonnummer stimmt nicht', { type: 'err' }); return false; }
      }
      Object.assign(a, { first: v.first.replace(/\s+/g, ' '), last: v.last.replace(/\s+/g, ' '), [om]: ov });
      if (kids) { a.role = v.role || 'kind'; a.cls = v.cls || ''; } else { a.title = v.title; a.school = v.school; }
      Account.applyProfile();
      save();
      App.refresh();
      return true;
    },
  });
};
A['acc-change'] = () => Auth.open({ mode: 'change' });
A['acc-license'] = async () => {
  if (edMax()) {
    UI.form({
      title: 'Lizenzschlüssel ändern', submit: 'Freischalten',
      fields: [
        { type: 'html', html: `<p class="text2" style="margin:0">${esc(AppLicense.label())}. Deine Daten bleiben erhalten.</p>` },
        { k: 'key', label: 'Neuer Lizenzschlüssel', req: true, ph: 'MAX-…' },
        { k: 'pass', label: 'Zugangspasswort', type: 'password', req: true },
      ],
      onSave: async (v) => {
        const r = await AppLicense.activate(v.key, v.pass);
        if (r === 'ok') { UI.toast('Lizenz aktualisiert ✓'); App.refresh(); return true; }
        UI.toast({ wait: MaxTry.text(), pass: 'Das Zugangspasswort stimmt nicht', pro: 'Das ist ein Schlüssel für Schulplan Pro', expired: 'Dieser Schlüssel ist abgelaufen' }[r] || 'Dieser Lizenzschlüssel ist ungültig', { type: 'err', ms: 4000 });
        return false;
      },
    });
    return;
  }
  if (mxShell()) { A['max-key'](); return; }
  const v = await UI.prompt('Lizenzschlüssel', { ph: 'XXXX-XXXX-XXXX-XXXX-XXXX', label: `${AppLicense.label()}. Neuen Schlüssel eingeben – deine Daten bleiben erhalten.`, ok: 'Freischalten' });
  if (v === null || !v.trim()) return;
  const r = await AppLicense.activate(v);
  if (r === 'needpass' || r === 'wait') { A['max-key'](null, null, v.trim()); return; }
  if (r === 'ok') { UI.toast('Lizenz aktualisiert ✓'); if (!MaxAbo.check()) App.refresh(); return; }
  UI.toast(r === 'expired' ? 'Dieser Schlüssel ist abgelaufen' : 'Dieser Lizenzschlüssel ist ungültig', { type: 'err', ms: 4000 });
};
A['acc-signout'] = async () => {
  if (!(await UI.confirm('Abmelden? Deine Daten bleiben auf diesem Gerät. Zum Anmelden bekommst du wieder einen Code.', { title: 'Abmelden', ok: 'Abmelden' }))) return;
  Account.signOut();
};
A['acc-delete'] = async () => {
  if (!(await UI.confirm('Dein <b>Konto und alle Daten</b> (Klassen, Noten, Termine, Nachrichten …) werden von diesem Gerät gelöscht – auch die automatischen Sicherungen. Das lässt sich nicht rückgängig machen.', { title: 'Konto löschen', danger: true, ok: 'Weiter' }))) return;
  const txt = await UI.prompt('Zur Bestätigung „LÖSCHEN“ eintippen', { ph: 'LÖSCHEN' });
  if ((txt || '').trim().toUpperCase() !== 'LÖSCHEN') { UI.toast('Abgebrochen'); return; }
  await Account.wipe(false);
  location.reload();
};
