// Update-Balken: läuft weich und lückenlos von 0 auf 100 %, in allen Apps, und die Web-App lädt eine neue Version wirklich
const { serve, open, seed, ok, done, wait, shot, overflow, chromium, LIC, PHONE, SMALL, PC, DOCS } = require('./lib');
const INFO = { versionCode: 99, versionName: '9.9.9', date: '2027-01-15', apk: 'https://example.org/x.apk', notes: ['Das ist neu', 'Und das auch'] };
const pct = () => { const t = document.querySelector('.ub-n'); return t ? parseInt(t.textContent, 10) : null; };
(async () => {
  const srv = await serve(), br = await chromium.launch({ args: ['--lang=de-DE'] });
  const up = (p) => p.waitForFunction(() => window.App && App.path && document.querySelector('#view').children.length && !window.SP_GO, null, { timeout: 9000 });
  // Android/PC nachstellen: meldet den Stand wie das echte Programm
  const start = async (dir, ed, o, desktop, set = {}) => {
    const p = await open(br, null, o);
    await p.addInitScript((d) => { if (d) window.SCHULPLAN_DESKTOP = true; window.Android = { appVersion: () => '5.1.0', versionCode: () => 42, startUpdate: () => {}, installDownloaded: () => true }; }, desktop);
    await p.goto(srv.url + dir); await wait(300);
    if (ed === 'kids') await p.evaluate(() => { S.settings.onboarded = true; S.settings.consent = { base: LEGAL_VERSION }; S.settings.account = { method: 'email', email: 'k@example.org', first: 'Mia', last: 'M', verifiedAt: '2026-01-01', signedIn: true }; Store.save.flush(); });
    if (ed === 'kids') await p.reload(); else await seed(p, { ...LIC[ed], ...set });
    await up(p); await wait(200);
    await p.evaluate((i) => { UI.closeAll(); Update.lastCheck = Date.now(); Update.info = i; App.navigate('/update'); }, INFO); await wait(250);
    return p;
  };
  // Download von total Bytes in ms Millisekunden, in ungleichmäßigen Stücken. Zeichnet jedes Bild auf
  const load = (p, total, ms, stopAt = 1) => p.evaluate(([tot, dur, stop]) => new Promise((res) => {
    const seen = []; let last = performance.now(); const gaps = []; let run = true;
    const frame = (t) => { gaps.push(t - last); last = t; seen.push(UpdBar.val); if (run) requestAnimationFrame(frame); }; requestAnimationFrame(frame);
    let off = 0; window.paar = () => off; const paar = () => { const m = /^([\d,]+) von ([\d,]+)/.exec((document.querySelector('.ub-l') || {}).textContent || ''); if (m) off = Math.max(off, Math.abs(parseFloat(m[1].replace(',', '.')) * 100 / parseFloat(m[2].replace(',', '.')) - parseInt(document.querySelector('.ub-n').textContent, 10))); if (run) requestAnimationFrame(paar); }; requestAnimationFrame(paar);
    Update.start(); const t0 = performance.now(); let d = 0;
    const step = () => { const f = Math.min(stop, (performance.now() - t0) / dur); d = Math.max(d, Math.floor(tot * f * (f >= stop ? 1 : .85 + Math.random() * .15))); App.onUpdateProgress((d * 100) / tot, d, tot); if (f < stop) setTimeout(step, 60 + Math.random() * 160); else setTimeout(() => { run = false; res({ seen, gaps: gaps.slice(2) }); }, stop < 1 ? 700 : 0); };
    step();
  }), [total, ms, stopAt]);
  const jobs = {
    async android() {
      const p = await start('/app/', 'full', PHONE); await shot(p, 'balken-vorher');
      const r = await load(p, 3356526, 2600);
      ok(r.seen.every((v, i) => !i || v >= r.seen[i - 1]), 'Balken läuft nie zurück'); ok(Math.max(...r.seen.map((v, i) => i ? v - r.seen[i - 1] : 0)) < 6, 'Balken springt nicht', Math.max(...r.seen.map((v, i) => i ? v - r.seen[i - 1] : 0)));
      ok(await p.evaluate(() => window.paar()) < 3.5, 'MB und Prozent passen immer zusammen', await p.evaluate(() => window.paar()));
      r.gaps.sort((a, b) => a - b); console.log(`    Bildabstand: Mitte ${r.gaps[r.gaps.length >> 1].toFixed(1)} ms, 95 % unter ${r.gaps[Math.floor(r.gaps.length * .95)].toFixed(1)} ms`);
      await p.evaluate(() => App.onUpdateState('installing', '')); await wait(1700);
      ok(await p.locator('.ub.done .ub-ok').count() === 1 && await p.evaluate(() => UpdBar.val) === 100, 'Android: 100 % und Haken'); ok(await p.getByText('Installation erneut öffnen').count() === 1, 'Android: Knopf zum Installieren'); await shot(p, 'balken-android-fertig');
      ok(await p.evaluate(() => UpdBar.raf === 0), 'Fertig: Animation ruht');
      await p.evaluate(() => App.onUpdateState('permission', '')); await wait(200); ok(await p.getByText('Einmalig erlauben').count() === 1, 'Android: Erlaubnis'); await shot(p, 'balken-android-erlaubnis');
      await p.evaluate(() => App.onUpdateState('error', 'Server antwortet mit 500')); await wait(150); ok(await p.getByText('Erneut versuchen').count() === 1 && !(await p.locator('.ub').count()), 'Fehler zeigt „Erneut versuchen“');
      await p.evaluate(() => Update.start()); await wait(200); ok(await p.evaluate(pct) === 0, 'Neuer Versuch beginnt bei 0'); ok(!p.errs.length, 'Android: keine Fehler', p.errs.slice(0, 3)); await p.context().close();
    },
    async fenster() { // Hinweis auf der Startseite → Fenster mit Balken; Seite wechseln und zurück
      const p = await start('/app/', 'full', PHONE); await p.evaluate(() => { App.navigate('/today'); }); await wait(300); await p.evaluate(() => Update.sheet()); await wait(350);
      await load(p, 5e6, 1200, .4); ok(await p.locator('.modal .ub').count() === 1 && await p.evaluate(pct) >= 38, 'Balken im Fenster', await p.evaluate(pct)); await shot(p, 'balken-fenster');
      await p.evaluate(() => { UI.closeAll(); App.navigate('/tasks'); }); await wait(400); await p.evaluate(() => App.onUpdateProgress(70, 35e5, 5e6)); await wait(900); await p.evaluate(() => App.navigate('/update')); await wait(500);
      ok(await p.evaluate(pct) >= 68, 'Nach Seitenwechsel richtiger Stand', await p.evaluate(pct)); ok(!p.errs.length, 'Fenster: keine Fehler', p.errs.slice(0, 3)); await p.context().close();
    },
    async bilder() {
      for (const [n, dir, ed, o, desk, set] of [['app', '/app/', 'full', PHONE], ['app-dunkel', '/app/', 'full', PHONE, 0, { theme: 'dark' }], ['schmal', '/app/', 'full', SMALL], ['pc', '/app/', 'full', PC, 1]]) await bild(n, dir, ed, o, desk, set);
    },
    async bilder2() {
      for (const [n, dir, ed, o, desk, set] of [['pro', '/pro/', 'pro', PHONE], ['max', '/max/', 'max', PHONE], ['max-dunkel', '/max/', 'max', PHONE, 0, { theme: 'dark' }], ['max-pc', '/max/', 'max', PC, 1], ['kids', '/kids/', 'kids', PHONE], ['demo', '/demo/', 'demo', PHONE]]) await bild(n, dir, ed, o, desk, set);
    },
    async groesse() { // Größe unbekannt
      const p = await start('/app/', 'full', PHONE); await p.evaluate(() => { Update.start(); App.onUpdateProgress(0, 24e5, 0); }); await wait(700); ok(/2,4 MB geladen/.test(await p.innerText('.upd-run')), 'Ohne Größe: zeigt die Menge', await p.innerText('.upd-run')); await p.context().close();
    },
    async web() { // echte neue Version der Web-App: Offline-Speicher lädt neu, Balken zeigt den Stand, danach startet die App neu
      const url = srv.url.replace('127.0.0.1', 'localhost'), ctx = await br.newContext({ locale: 'de-DE', ...PHONE }), p = await ctx.newPage(); p.errs = []; p.on('pageerror', (e) => p.errs.push(e.message));
      await p.goto(url + '/app/'); await seed(p, LIC.full); await up(p); await p.evaluate(() => navigator.serviceWorker.ready.then(() => 1)); await wait(1200);
      srv.patch['/app/sw.js'] = (t) => t.replace(/const CACHE = '[^']+'/, "const CACHE = 'schulplan-9.9.9'").replace('return fetch(req).then((r)', 'return new Promise((k) => setTimeout(k, 15 * i)).then(() => fetch(req)).then((r)');
      await p.evaluate((i) => { UI.closeAll(); Update.lastCheck = Date.now(); Update.info = i; App.navigate('/update'); window.alt = 1; }, INFO); await wait(200);
      await p.evaluate(() => { const l = []; window.lauf = l; const f = () => { l.push(UpdBar.val); sessionStorage.setItem('lauf', JSON.stringify(l.filter((v, i) => i % 6 === 0).map(Math.round))); requestAnimationFrame(f); }; f(); Update.start(); });
      await wait(900); await shot(p, 'balken-web'); const mid = await p.evaluate(pct).catch(() => null);
      await p.waitForFunction(() => !window.alt && window.App && App.path, null, { timeout: 15000 }).catch(() => {});
      const lauf = JSON.parse(await p.evaluate(() => sessionStorage.getItem('lauf')) || '[]'); ok(mid > 5 && mid < 100, 'Web: zeigt Zwischenstände', { mid, lauf: lauf.slice(0, 40) });
      ok(lauf[lauf.length - 1] >= 97, 'Web: kommt bei 100 an', lauf.slice(-5)); ok(!(await p.evaluate(() => window.alt)) && (await p.evaluate(() => caches.keys())).join() === 'schulplan-9.9.9', 'Web: neue Version geladen und neu gestartet', await p.evaluate(() => caches.keys()));
      // Ohne Internet: ebenfalls ein Fehler, keine falschen 100 %
      await up(p); await wait(1700); await ctx.setOffline(true); await p.evaluate((i) => { UI.closeAll(); Update.lastCheck = Date.now(); Update.info = i; App.navigate('/update'); Update.start(); }, INFO); await wait(1200); ok(await p.evaluate(() => Update.state) === 'error', 'Web: ohne Internet meldet einen Fehler', await p.evaluate(() => Update.state)); await ctx.setOffline(false);
      // Eine Datei fehlt: Fehler statt falscher 100 %
      srv.patch['/app/sw.js'] = (t) => t.replace(/const CACHE = '[^']+'/, "const CACHE = 'schulplan-9.9.10'").replace('"js/app.js"', '"js/fehlt.js"');
      await p.evaluate(() => Update.start()); await wait(2500); await shot(p, 'balken-web-fehler');
      ok(await p.evaluate(() => Update.state) === 'error' && await p.getByText('nicht vollständig geladen').count() === 1, 'Web: fehlende Datei meldet einen Fehler', await p.innerText('#upd-top')); ok(!p.errs.length, 'Web: keine Fehler', p.errs.slice(0, 3)); await ctx.close();
    },
  };
  async function bild(n, dir, ed, o, desk, set) {
    const p = await start(dir, ed, o, desk, set); await load(p, desk ? 77390744 : 3356526, 2600, .52); const v = await p.evaluate(pct); ok(v >= 50 && v <= 52, n + ': Stand stimmt', v);
    const f = await p.evaluate(overflow); ok(!f.length, n + ': Text passt', f); await shot(p, 'balken-' + n);
    if (desk) { await p.evaluate(() => { App.onUpdateProgress(100, 77390744, 77390744); App.onUpdateState('installing', ''); }); await wait(1800); ok(await p.getByText('Wird installiert').count() === 1, n + ': Wird installiert'); await shot(p, 'balken-' + n + '-fertig'); }
    ok(!p.errs.length, n + ': keine Fehler', p.errs.slice(0, 3)); await p.context().close();
  }
  const only = process.argv.slice(2);
  await Promise.all(Object.entries(jobs).filter(([k]) => !only.length || only.includes(k)).map(([k, f]) => f().catch((e) => ok(false, k + ' abgebrochen', e.message.split('\n').slice(0, 2).join(' | ')))));
  await br.close(); srv.close(); done('Update-Balken');
})();
