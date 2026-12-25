/* Schulplan Max – Gerüst: Seitenleiste am PC, untere Leiste am Handy, Liste und Details nebeneinander */
'use strict';

// Seiten, die am PC rechts neben ihrer Liste aufgehen
const MX_DETAIL = [
  /^\/(student|assessment|lesson|attendance|room)\/./, /^\/(mail|chat|settings|kids)\/./,
  /^\/pro\/(ruecklauf|foerder|raster|aufgaben|entwurf)\/./, /^\/mx\/(akte|was|ausflug|umfrage|monat|deck|ablage|test|plan)\/./,
];
// Seiten, die immer die ganze Breite brauchen (neben ihnen geht nichts auf)
const MX_SOLO = [/^\/(studio|update|upgrade|legal|about)(\/|$)/, /^\/mx\/(cockpit|tafel|zeugnis|sitz|quiz)(\/|$)/, /^\/tool\//];

// Zeichen der App: M mit farbiger Spitze
const mxLogo = (bg = 'var(--nav)', a = '#fff', v = 'var(--hi)') => `<svg class="mx-logo" viewBox="0 0 40 40" aria-hidden="true"><rect width="40" height="40" rx="12" fill="${bg}"/><path d="M11.4 12.2 20 22.5 28.6 12.2" fill="none" stroke="${v}" stroke-width="6.2" stroke-linecap="round" stroke-linejoin="round"/><rect x="8.2" y="9" width="6.4" height="22" rx="3.2" fill="${a}"/><rect x="25.4" y="9" width="6.4" height="22" rx="3.2" fill="${a}"/></svg>`;
// Dasselbe Zeichen als Symbol, z. B. auf der Anmeldeseite
ICONS['max-logo'] = '<g stroke="none"><path d="M3.9 4.9 12 14.5l8.1-9.6" fill="none" stroke="var(--hi)" stroke-width="5.7"/><rect x="1" y="2" width="5.8" height="20" rx="2.9" fill="#fff"/><rect x="17.2" y="2" width="5.8" height="20" rx="2.9" fill="#fff"/></g>';
if (Max.on()) window.authAppIcon = () => 'max-logo';

const MxShell = {
  src: 'main', // wo zuletzt geklickt wurde: Hauptbereich oder Detailbereich
  split() { return window.innerWidth >= 1180; },
  isDetail(p) { return MX_DETAIL.some((r) => r.test(p)); },
  isSolo(p) { return MX_SOLO.some((r) => r.test(p)); },
  // Aktueller Aufbau: { main, detail, i } – detail nur bei geteilter Ansicht, i = Stelle der Liste im Verlauf
  layout() {
    const st = App.stack, top = App.path;
    if (!MxShell.split() || !MxShell.isDetail(top)) return { main: top, detail: '', i: st.length - 1 };
    for (let i = st.length - 2; i >= 0; i--) {
      if (!MxShell.isDetail(st[i])) return MxShell.isSolo(st[i]) ? { main: top, detail: '', i: st.length - 1 } : { main: st[i], detail: top, i };
    }
    return { main: top, detail: '', i: st.length - 1 };
  },
  nav: [
    { tab: 'today', nav: '/today', i: 'house', l: 'Start' },
    { tab: 'timetable', nav: '/timetable', i: 'calendar-days', l: 'Stundenplan' },
    { tab: 'calendar', nav: '/calendar', i: 'calendar', l: 'Kalender' },
    { tab: 'tasks', nav: '/tasks', i: 'list-todo', l: 'Aufgaben', n: () => S.tasks.filter((t) => !t.done && t.due && t.due <= today()).length },
    { tab: 'mail', nav: '/mail', i: 'mail', l: 'Post', n: () => (typeof Mail !== 'undefined' ? Mail.unread() : 0) },
    { tab: 'team', nav: '/team', i: 'users-round', l: 'Kollegium', n: () => MxShell.teamNews() },
    { tab: 'more', nav: '/more', i: 'layout-grid', l: 'Alle Funktionen' },
  ],
  teamNews() {
    if (typeof Team === 'undefined' || !Team.on()) return 0;
    const t = S.team;
    let n = t.posts.filter((x) => x.by !== t.me && (x.updatedAt || 0) > (t.seenPosts || 0)).length;
    if (typeof SubNotice !== 'undefined') n += SubNotice.pending().length;
    if (typeof openPollsForMe === 'function') n += openPollsForMe().length;
    if (typeof openJobsForMe === 'function') n += openJobsForMe().length;
    if (typeof chatUnreadTotal === 'function') n += chatUnreadTotal();
    return n;
  },
  // Welcher Punkt der Seitenleiste gehört zu dieser Seite?
  tabOf(path, v) {
    const a = path.split('/')[1] || 'today';
    if (['tasks', 'mail', 'team', 'calendar', 'timetable', 'classes', 'today'].includes(a)) return a;
    if (a === 'chat' || a === 'room') return 'team';
    if (a === 'class' || a === 'student' || a === 'assessment' || a === 'attendance') return 'classes';
    if (a === 'lesson') return 'timetable';
    if (a === 'assistant') return 'more';
    return (v && v.tab) || 'more';
  },
  logo() { return mxLogo(); },
  drawSide(path, v) {
    const el = $('#side');
    if (!el || window.innerWidth < 900) return;
    const tab = MxShell.tabOf(path, v);
    const cid = tab === 'classes' ? MxShell.classOf(path) : '';
    const item = (n) => {
      const c = n.n ? n.n() : 0;
      return `<button class="sd-i ${n.tab === tab ? 'on' : ''}" data-nav="${n.nav}" data-root>${icon(n.i)}<span>${n.l}</span>${c ? `<em>${c > 99 ? '99+' : c}</em>` : ''}</button>`;
    };
    const cl = activeClasses();
    const html = `
      <button class="sd-brand" data-nav="/today" data-root aria-label="Schulplan Max, Startseite">${MxShell.logo()}<span>Schulplan <b>Max</b></span></button>
      <button class="sd-cmd" data-act="mx-cmd">${icon('search')}<span>Suchen oder Befehl</span><kbd>${/Mac/.test(navigator.platform || '') ? '⌘' : 'Strg'} K</kbd></button>
      <nav class="sd-nav">${MxShell.nav.map(item).join('')}</nav>
      <div class="sd-h"><button data-nav="/classes" data-root class="${tab === 'classes' && !cid ? 'on' : ''}">Klassen</button><button data-act="class-add" aria-label="Klasse anlegen">${icon('plus')}</button></div>
      <div class="sd-cls">${cl.map((c) => `<button class="sd-c ${c.id === cid ? 'on' : ''}" data-nav="/class/${c.id}" data-root><i style="background:${classColor(c)}"></i><b>${esc(c.name)}</b><span>${esc(subjectsOf(c.id).map((s) => s.name).join(', '))}</span></button>`).join('') || '<p>Noch keine Klasse</p>'}</div>
      <div class="sd-foot">${MxShell.syncItem()}<button class="sd-i ${tab === 'settings' || path.startsWith('/settings') ? 'on' : ''}" data-nav="/settings" data-root>${icon('settings')}<span>Einstellungen</span></button></div>`;
    if (el._h === html) return;
    const old = el.querySelector('.sd-cls'), sc = old ? old.scrollTop : 0;
    el._h = html; el.innerHTML = html;
    const now_ = el.querySelector('.sd-cls'); if (now_) now_.scrollTop = sc;
  },
  classOf(path) {
    const p = path.split('/');
    if (p[1] === 'class' || p[1] === 'attendance') return p[2] || '';
    if (p[1] === 'student') { const s = stu(p[2]); return s ? s.classId : ''; }
    if (p[1] === 'assessment') { const a = byId('assessments', p[2]); return a ? a.classId : ''; }
    if (p[1] === 'lesson') { const l = lessonAt(p[2], Number(p[3])); return (l && l.classId) || ''; }
    return '';
  },
  // Farbe der Seite: Klassenseiten bekommen die Farbe ihrer Klasse
  hue(path, v) { if (v.hue) return v.hue; const c = cls(MxShell.classOf(path)); return c ? classColor(c) : ''; },
  syncItem() { return typeof MxSync !== 'undefined' ? MxSync.sideItem() : ''; },
  // Symbole der unteren Leiste (der Start der App setzt sonst die normalen)
  icons() {
    const map = { 'nav-today': 'house', 'nav-tt': 'calendar-days', 'nav-cal': 'search', 'nav-cl': 'users', 'nav-more': 'layout-grid' };
    Object.keys(map).forEach((id) => { const el = document.getElementById(id); if (el && el.dataset.i !== map[id]) { el.innerHTML = icon(map[id]); el.dataset.i = map[id]; } });
  },
  // Kopf und Inhalt einer Fläche zeichnen
  actions(v, path) {
    return (v.actions || []).map((a) => `<button class="tb-btn" ${a.nav ? `data-nav="${a.nav}"` : `data-act="${a.act}"`} ${a.id != null ? `data-id="${esc(a.id)}"` : ''} aria-label="${esc(a.label || '')}" title="${esc(a.label || '')}">${icon(a.icon)}${a.badge ? `<span class="tb-badge">${a.badge}</span>` : ''}</button>`).join('');
  },
  load(path) {
    const m = App.match(path);
    try {
      return m ? m.r.fn(m.p) : { title: 'Nicht gefunden', html: UI.empty('circle-help', 'Diese Seite gibt es nicht.') };
    } catch (e) {
      console.error(e);
      return { title: 'Fehler', html: `<div class="banner warn">${icon('triangle-alert')}<div>Beim Anzeigen ist ein Fehler aufgetreten.<br><small>${esc(e.message)}</small></div></div>` };
    }
  },
  // Platz für Hinweise: über dem runden Knopf, über der Leiste von Tafel und Cockpit oder oben, wenn ein Fenster offen ist
  toasts() {
    const b = $('#toasts'), f = $('#fab'), up = UI.stack.length, bar = !up && $('#app').classList.contains('stage') && $('#view').querySelector('#wb-bar, .ck-foot'), y = bar ? bar.getBoundingClientRect().top : 0;
    b.className = up ? 'up' : f && !f.hidden && f.offsetWidth ? 'fb' : '';
    b.style.bottom = y > window.innerHeight / 2 ? `${Math.round(window.innerHeight - y + 12)}px` : '';
  },
  leave(v) { if (v && v.unmount) { try { v.unmount(); } catch (e) { console.error(e); } } },
  fill(el, v, path, { top, restore }) {
    const prev = el.scrollTop;
    el.className = 'view ' + (v.cls || '');
    el.innerHTML = v.html || '';
    hyphenate(el);
    // Lesbare Schrift auf Klassenfarben (Stundenplan)
    el.querySelectorAll('[style*="--cc:"]').forEach((x) => { const c = mxCover(x.style.getPropertyValue('--cc').trim()); x.style.setProperty('--cc', c); x.style.setProperty('--ci', mxInk(c)); });
    if (top) el.classList.add('enter'); // die Teile sind neu, die Bewegung startet also von selbst
    const y = top && !restore ? 0 : restore && App._scroll[path] != null ? App._scroll[path] : prev;
    el.scrollTop = y;
    const cut = el.scrollTop;
    if (v.mount) { try { v.mount(el); } catch (e) { console.error(e); } }
    // Kacheln und Listen bekommen ihre Höhe erst beim Aufbauen: danach an die alte Stelle zurück
    if (y > cut + 1 && el.scrollTop === cut) el.scrollTop = y;
    Max.onDraw.forEach((f) => f(el));
  },
};

if (Max.on()) {
  // ---------------------------------------------------------------- Zeichnen: Hauptbereich und Detailbereich
  App.views = { main: null, pane: null };
  App.render = function (scrollTop = true, restore = false) {
    if (!Max.booted) { Max.booted = true; Max.onBoot.forEach((f) => setTimeout(() => { try { f(); } catch (e) { console.error(e); } }, 0)); }
    const path = this.path;
    try { history.replaceState(null, '', '#' + path); } catch (e) { /* egal */ }
    const lay = MxShell.layout();
    const v = MxShell.load(lay.main);
    if (!v) return;
    const d = lay.detail ? MxShell.load(lay.detail) : null;
    if (lay.detail && !d) return;
    MxShell.leave(App.views.main); MxShell.leave(App.views.pane);
    App.views = { main: v, pane: d };
    App.view = d || v;
    const same = App._main === lay.main, sameD = App._pane === lay.detail;
    App._main = lay.main; App._pane = lay.detail;
    const app = $('#app');
    app.classList.toggle('split', !!d);
    app.classList.toggle('solo', MxShell.isSolo(lay.main));
    // Kopfzeile
    const back = (this.stack.length > 1 && !d && !(Max.wide() && this.stack.length === 1)) || (v.back && !d);
    const lead = typeof Leader !== 'undefined' && Leader.active() && !lay.main.startsWith('/leader') ? `<button class="tb-btn tb-lead" data-nav="/leader" aria-label="Schulleitungs-Cockpit" title="Schulleitungs-Cockpit">${icon('crown')}</button>` : '';
    const tb = $('#topbar');
    tb.innerHTML = `${back ? `<button class="tb-btn tb-back" data-act="app-back" aria-label="Zurück">${icon('arrow-left')}</button>` : ''}
      <div class="tb-title"><h1${(v.title || '').length > 20 ? ' class="long"' : ''}>${esc(v.title || '')}</h1>${v.sub ? `<div class="tb-sub">${esc(v.sub)}</div>` : ''}</div>
      <div class="tb-actions">${lead}${MxShell.actions(v, lay.main)}${v.fab && Max.wide() ? `<button class="btn btn-primary" data-act="${v.fab.act}" data-id="${v.fab.id || ''}" title="${esc(v.fab.label || 'Neu')}" aria-label="${esc(v.fab.label || 'Neu')}">${icon(v.fab.icon || 'plus')}<span>${esc(v.fab.label || 'Neu')}</span></button>` : ''}</div>`;
    const hue = MxShell.hue(lay.main, v);
    tb.className = (back ? '' : 'root') + (v.home ? ' home' : '') + (hue ? ' flood' : '') + (v.hero ? ' has-hero' : '');
    tb.style.cssText = hue ? Max.floodCss(hue) : '';
    app.classList.toggle('at-home', !!v.home); app.classList.toggle('stage', !!v.stage);
    if (!Max.wide()) { const bg = getComputedStyle(document.documentElement).getPropertyValue('--bg').trim(); Max.bars(hue ? Max.flood(hue).c : bg, bg); }
    const main = $('#view');
    MxShell.fill(main, v, lay.main, { top: scrollTop && !same, restore: restore && !same });
    if (scrollTop && same && !restore && !d) main.scrollTop = 0;
    tb.classList.toggle('scrolled', main.scrollTop > 4);
    // Runder Knopf
    const fab = $('#fab');
    if (v.fab) {
      fab.innerHTML = icon(v.fab.icon || 'plus') + `<span>${esc(v.fab.label || 'Neu')}</span>`;
      fab.className = 'fab' + (v.fab.label ? ' fab-ext' : '');
      fab.dataset.act = v.fab.act || ''; fab.dataset.id = v.fab.id || '';
      fab.setAttribute('aria-label', v.fab.label || 'Neu');
      fab.hidden = false;
    } else fab.hidden = true;
    if ($('#toasts').childElementCount && !UI.stack.length) MxShell.toasts();
    // Detailbereich
    const pane = $('#pane');
    pane.hidden = !d;
    if (d) {
      const deep = this.stack.length - 1 - lay.i > 1;
      $('#pane-h').innerHTML = `${deep ? `<button class="tb-btn" data-act="app-back" aria-label="Zurück">${icon('arrow-left')}</button>` : ''}
        <div class="tb-title"><h2>${esc(d.title || '')}</h2>${d.sub ? `<div class="tb-sub">${esc(d.sub)}</div>` : ''}</div>
        <div class="tb-actions">${d.fab ? `<button class="btn btn-sm btn-primary pane-fab" data-act="${d.fab.act}" data-id="${d.fab.id || ''}">${icon(d.fab.icon || 'plus')}<span>${esc(d.fab.label || 'Neu')}</span></button>` : ''}${MxShell.actions(d, lay.detail)}<button class="tb-btn" data-act="mx-pane-close" aria-label="Details schließen" title="Schließen">${icon('x')}</button></div>`;
      MxShell.fill($('#pane-v'), d, lay.detail, { top: scrollTop && !sameD, restore: restore && !sameD });
    } else if ($('#pane-v').innerHTML) { $('#pane-v').innerHTML = ''; }
    // Leisten
    MxShell.icons();
    const tab = MxShell.tabOf(lay.main, v);
    const bt = tab === 'calendar' ? 'timetable' : ['today', 'timetable', 'classes'].includes(tab) ? tab : 'more';
    $$('#bottomnav [data-tab]').forEach((b) => b.classList.toggle('on', b.dataset.tab === bt));
    if (typeof navBadges === 'function') { try { MxShell.badges(); } catch (e) { /* egal */ } }
    MxShell.drawSide(lay.main, v);
    MxShell.mark(main, lay.detail);
    this._dir = '';
  };
  // In der Liste zeigen, was rechts offen ist
  MxShell.mark = (main, detail) => {
    main.querySelectorAll('.is-open').forEach((x) => x.classList.remove('is-open'));
    if (!detail) return;
    main.querySelectorAll('[data-nav]').forEach((x) => { if (detail === x.dataset.nav) (x.closest('.li') || x).classList.add('is-open'); });
  };
  App.rememberScroll = function () {
    this._scroll[App._main || this.path] = $('#view').scrollTop;
    if (App._pane) this._scroll[App._pane] = $('#pane-v').scrollTop;
  };
  const baseNavigate = App.navigate;
  App.navigate = function (path, opts = {}) {
    // Klick in der Liste, während rechts Details offen sind: Details ersetzen statt stapeln
    if (path && !opts.root && App._pane && MxShell.src === 'main') { const lay = MxShell.layout(); if (lay.detail) this.stack.length = lay.i + 1; }
    baseNavigate.call(this, path, opts);
    MxShell.src = 'main';
  };
  document.addEventListener('click', (e) => { MxShell.src = e.target.closest && e.target.closest('#pane, #modals, #mx-layer') ? 'pane' : 'main'; }, true);
  A['mx-pane-close'] = () => { const lay = MxShell.layout(); if (!lay.detail) return; App.rememberScroll(); App.stack.length = lay.i + 1; App.render(true, true); };
  // Fenstergröße geändert: zwischen einer und zwei Flächen wechseln
  let lastMode = '';
  const mode = () => (window.innerWidth >= 1180 ? 'split' : window.innerWidth >= 900 ? 'wide' : 'phone');
  window.addEventListener('resize', debounce(() => { const m = mode(); if (m === lastMode) return; lastMode = m; if (App.stack.length && !(typeof Auth !== 'undefined' && Auth.active)) App.refresh(); }, 120));
  setTimeout(() => { lastMode = mode(); }, 0);
  // navBadges kommt aus js/app.js (wird später geladen) und setzt den Punkt am Reiter „Inhalt“; hier kommt die Automatik dazu
  MxShell.badges = () => {
    navBadges();
    const b = document.querySelector('#bottomnav [data-tab="more"]');
    if (b && typeof MxAuto !== 'undefined' && MxAuto.count()) b.classList.add('has-dot');
  };
  // Farbige Schrift überall gut lesbar halten, auch in Fenstern
  Max.onDraw.push((el) => Max.toneAll(el));
  const baseOpen = UI.open; UI.open = function (o) { const m = baseOpen.call(this, o); Max.toneAll(m.el); if ($('#toasts').childElementCount) MxShell.toasts(); m.el.addEventListener('click', (e) => { if (e.target.closest('[data-close]')) m.close(); }); const shut = m.close; m.close = (v) => { shut(v); if ($('#toasts').childElementCount) MxShell.toasts(); }; return m; };
  // Immer nur ein Hinweis. Ist ein Fenster offen, steht er oben, damit er keine Knöpfe verdeckt.
  const baseToast = UI.toast; UI.toast = function (...a) { $('#toasts').replaceChildren(); MxShell.toasts(); baseToast.apply(this, a); };
  // Nach jedem Speichern: Zähler in der Seitenleiste nachziehen
  Store.onSave(debounce(() => { if (App.views && App.views.main) MxShell.drawSide(App._main || App.path, App.views.main); }, 300));
}
