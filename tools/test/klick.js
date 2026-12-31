// Klick-Test: öffnet jede Seite (auch die mit Kind, Klasse, Test …), drückt jeden Knopf und bestätigt jedes Fenster einmal leer.
// Danach wird der alte Datenstand wiederhergestellt. Gemeldet wird jeder Fehler, den die Seite dabei wirft.
// Aufruf: node tools/test/klick.js [app|pro|max|abo|kids|demo] …   ·   UHR=2027-01-01T00:05 stellt die Uhr   ·   LEER=1 ohne Beispieldaten
const { serve, open, seed, ok, done, wait, chromium, LIC, PHONE, PC } = require('./lib');
const JOBS = process.argv.slice(2).length ? process.argv.slice(2) : ['app', 'pro', 'max', 'abo', 'kids', 'demo'], PARTS = Number(process.env.TEILE || 2);
const ABO = { planKey: { ok: true, at: '2026-01-01T00:00:00Z' }, maxAbo: { ok: true, master: true, at: '2026-12-30T00:00:00Z', hello: true } };
const CFG = { app: ['app', LIC.full, PHONE], pro: ['pro', LIC.pro, PHONE], max: ['max', LIC.max, PC], abo: ['app', ABO, PHONE], demo: ['demo', {}, PHONE], kids: ['kids', {}, PHONE] };
// Läuft auf der Seite
const crawl = async ([part, parts, from]) => {
  const T = (ms) => new Promise((r) => { setTimeout(r, ms); }), bad = [], seen = new Set(); let where = '', clicks = 0;
  const note = (m) => { const k = where + ' → ' + m; if (!bad.includes(k)) { bad.push(k); window._bad(k); } };
  window.addEventListener('error', (e) => note((e.message || '') + ' @' + String(e.filename || '').split('/').pop() + ':' + e.lineno));
  window.addEventListener('unhandledrejection', (e) => note('Promise: ' + (e.reason && (e.reason.stack || e.reason.message) || e.reason).toString().split('\n').slice(0, 2).join(' ')));
  const ce = console.error; console.error = (...a) => { note('console: ' + a.map((x) => (x && x.stack ? x.stack.split('\n').slice(0, 2).join(' ') : String(x))).join(' ').slice(0, 260)); ce.apply(console, a); };
  // Nichts verlässt die Seite, nichts wird geladen, geteilt oder gedruckt
  window.open = () => null; window.print = () => {}; HTMLAnchorElement.prototype.click = function () {}; HTMLInputElement.prototype.showPicker = () => {};
  const ic = HTMLInputElement.prototype.click; HTMLInputElement.prototype.click = function () { if (this.type !== 'file') ic.call(this); };
  try { Object.defineProperty(navigator, 'share', { value: () => Promise.resolve(), configurable: true }); Object.defineProperty(navigator, 'clipboard', { value: { writeText: () => Promise.resolve(), readText: () => Promise.resolve(''), write: () => Promise.resolve() }, configurable: true }); } catch (e) { /* egal */ }
  const SKIP = /^(upd-|lock-|auth|au-|logout|signout|acc-del|reset|wipe|abo-go|mxabo|ed-|appearance-reload)/, first = (l) => (l && l[0] ? l[0].id : '');
  const snap = JSON.stringify(S), P = [...new Set(App.routes.map((r) => r.pattern || r.p || r.path || '').filter((x) => typeof x === 'string' && x))];
  const val = (pat, n) => { // Platzhalter mit echten Einträgen füllen
    const c = S.classes[0], s = S.students[0], a = S.assessments[0];
    if (/date|day|tag|week/i.test(n)) return today(); if (/term|hj/i.test(n)) return '1'; if (/period|std|p$/i.test(n)) return '1';
    if (/stu|kid|kind|sid/i.test(n) || /\/(student|record|akte|kind)/i.test(pat)) return s ? s.id : 'x'; if (/subj|fach/i.test(n)) return first(S.subjects) || 'x';
    if (/assess|test/i.test(n) || /assessment|scan|korrektur/i.test(pat)) return a ? a.id : 'x'; if (/homework/.test(pat)) return first(S.homework) || 'x'; if (/unit/.test(pat)) return first(S.units) || 'x';
    if (/note/.test(pat)) return first(S.notes) || 'x'; if (/talk/.test(pat)) return first(S.talks) || 'x'; if (/lesson/.test(pat)) return today(); return c ? c.id : 'x';
  };
  const paths = P.map((p) => p.replace(/:(\w+)\??/g, (m, n) => val(p, n))).filter((p, i) => i % parts === part), go = (p) => { try { App.navigate(p, { root: true }); } catch (e) { note('Seite: ' + (e.stack || e).toString().split('\n').slice(0, 2).join(' ')); } };
  const clean = () => { try { if (typeof Studio !== 'undefined' && Studio.isOpen && Studio.isOpen()) Studio.close(); } catch (e) { /* egal */ } try { UI.closeAll(); } catch (e) { note('closeAll ' + e.message); } document.querySelectorAll('.modal-wrap, .overlay, .popover').forEach((x) => { if (x.closest('#view')) return; }); };
  const fire = (el) => { window._at(-1, where); try { el.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true })); } catch (e) { note('Klick: ' + e.message); } clicks++; };
  const key = (e) => { const d = e.dataset || {}; return [d.act || '', d.nav ? d.nav.replace(/[\w-]{12,}|\d{4}-\d\d-\d\d/g, '#') : '', d.k || d.v || d.tab || d.type || '', (d.act || d.nav) ? '' : (e.id || e.className)].join('|'); };
  const list = (root) => [...root.querySelectorAll('[data-act],[data-nav],button,select,input[type=checkbox]')].filter((e) => e.offsetParent && !e.disabled && !SKIP.test((e.dataset && e.dataset.act) || ''));
  for (let pi = from; pi < paths.length; pi++) {
    const p = paths[pi]; window._at(pi, p); where = p; go(p); await T(25); if (!document.querySelector('#view').innerHTML.trim()) note('Seite leer');
    const keys = []; list(document.querySelector('#app') || document.body).forEach((e) => { const k = key(e); if (!seen.has(p + k) && !(seen.has(k) && !e.closest('#view'))) { seen.add(p + k); seen.add(k); keys.push(k); } });
    for (const k of keys.slice(0, 60)) {
      if (App.path !== p || UI.stack.length) { clean(); go(p); await T(8); }
      const el = list(document.querySelector('#app') || document.body).find((e) => key(e) === k); if (!el) continue;
      where = `${p} [${k.replace(/\|+/g, ' ').trim()} „${(el.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 26)}“]`;
      if (el.tagName === 'SELECT') { if (el.options.length > 1) { el.selectedIndex = (el.selectedIndex + 1) % el.options.length; el.dispatchEvent(new Event('change', { bubbles: true })); } } else if (el.type === 'checkbox') { el.click(); } else fire(el);
      await T(14);
      const m = [...document.querySelectorAll('.modal')].pop();
      if (m && UI.stack.length) { // Fenster einmal so bestätigen, wie es aufgeht
        const w = where; const btns = [...m.querySelectorAll('button,[data-act],[data-i]')].filter((e) => e.offsetParent && !e.disabled && !SKIP.test((e.dataset && e.dataset.act) || '')); const main = btns.filter((b) => /primary|danger/.test(b.className)).pop();
        for (const b of [btns.find((x) => x !== main && !/close|cancel|ghost/.test(x.className)), main].filter(Boolean)) { if (!b.isConnected) continue; where = `${w} ▸ „${(b.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 24)}“`; fire(b); await T(12); }
      }
      where = `${p} (danach)`; clean();
      if (!S || !S.settings) { note('Daten weg'); break; }
    }
    clean(); try { S = JSON.parse(snap); } catch (e) { note('Rücksetzen ' + e.message); }
  }
  await T(400); return { bad, clicks, pages: paths.length };
};
(async () => {
  const srv = await serve(), br = await chromium.launch({ args: ['--lang=de-DE'] });
  const one = async (job, part) => {
    const [dir, set, o] = CFG[job], name = `${job} ${part + 1}/${PARTS}`, p = await open(br, null, o), bads = [], again = []; let pos = 0, at = '', count = 0;
    await p.exposeFunction('_bad', (k) => { if (!bads.includes(k)) bads.push(k); }); await p.exposeFunction('_at', (i, w) => { if (i >= 0) pos = i; else count++; at = w; });
    if (process.env.UHR) await p.clock.install({ time: new Date(process.env.UHR + '+01:00') });
    await p.goto(`${srv.url}/${dir}/`, { waitUntil: 'load' });
    if (job === 'kids') { await wait(500); await p.evaluate(() => { if (window.Kids && Kids.demo) Kids.demo(); }).catch(() => {}); } else {
      await seed(p, set, process.env.LEER ? "['students','classes','timetable','lessons','units','attendance','assessments','homework','tasks','events','notes','observations','talks','changes','subjects'].forEach((k)=>{S[k]=[]}); S.team=null; S.seating={};" : '');
      await p.waitForFunction((mx) => window.SP_UP && !window.SP_GO && (!mx || mxShell()) && document.querySelector('#view').children.length, job === 'abo', { timeout: 12000 }); await wait(300);
    }
    p.on('dialog', (d) => d.dismiss().catch(() => {}));
    // Lädt ein Knopf die Seite neu (z. B. Wechsel der Ansicht), geht es danach mit der nächsten Seite weiter
    let r = null, from = 0, n = 0;
    while (!r && n++ < 12) {
      r = await p.evaluate(crawl, [part, PARTS, from]).catch(() => null);
      if (!r) { again.push(at); from = pos + 1; await wait(600); if (job !== 'kids') { await p.goto(`${srv.url}/${dir}/`, { waitUntil: 'load' }); await wait(300); await seed(p, set); await wait(900); } else { await p.goto(`${srv.url}/${dir}/`); await wait(700); } }
    }
    ok(r, `${name}: durchgelaufen`, at); ok(!bads.length, `${name}: keine Fehler`, bads.length + ' Meldungen'); bads.slice(0, 40).forEach((b) => console.log('      ' + b.slice(0, 420)));
    console.log(`${name}: ${r ? r.pages : '?'} Seiten, ${count} Klicks${again.length ? ' · neu geladen durch: ' + again.join(' ; ') : ''}`);
    await p.context().close();
  };
  await Promise.all(JOBS.flatMap((j) => Array.from({ length: PARTS }, (_, i) => one(j, i).catch((e) => ok(false, `${j}: abgebrochen`, e.message.split('\n')[0])))));
  await br.close(); srv.close(); done('Klick-Test');
})();
