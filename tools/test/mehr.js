// Weitere Prüfungen: Android-Schalter, Beamer, Dateien, Löschen, Sicherung, Offline, direkter Aufruf ohne Abo, Kids-Noten
const { serve, open, seed, ok, done, wait, shot, chromium, LIC, PC } = require('./lib');
const ABO = { maxAbo: { ok: true, master: true, at: '2026-12-30T00:00:00Z', hello: true } };
(async () => {
  const srv = await serve(), br = await chromium.launch({ args: ['--lang=de-DE'] });
  const up = (p, max) => p.waitForFunction((m) => window.SP_UP && !window.SP_GO && document.querySelector('#view').children.length && mxShell() === m, !!max, { timeout: 9000 }).then(() => true, () => false);
  const jobs = {
    async android() {
      const p = await open(br); await p.addInitScript(() => { window.Android = { setShell: (v) => localStorage.setItem('test-shell', v), appVersion: () => '5.1.0', versionCode: () => 42 }; });
      await p.goto(srv.url + '/app/'); await seed(p, LIC.full); await up(p); await p.evaluate(() => MaxAbo.startTrial());
      ok(await up(p, 1) && await p.evaluate(() => localStorage.getItem('test-shell')) === 'max', 'Android: Schalter auf Max');
      await p.evaluate(() => { UI.closeAll(); MaxAbo.view(false); }); ok(await up(p) && !(await p.evaluate(() => localStorage.getItem('test-shell'))), 'Android: Schalter wieder normal'); ok(!p.errs.length, 'Android: keine Fehler', p.errs.slice(0, 3)); await p.context().close();
    },
    async direkt() {
      const p = await open(br, srv.url + '/app/'); await seed(p, LIC.full); await up(p); await p.goto(srv.url + '/app/max.html#/mx/tafel').catch(() => {}); ok(await up(p) && !p.url().includes('max.html'), 'max.html ohne Abo führt zurück', p.url());
      ok(!p.errs.length, 'Direkt: keine Fehler', p.errs.slice(0, 3)); await p.context().close();
    },
    async funktionen() {
      const p = await open(br, srv.url + '/app/', PC); await seed(p, { ...LIC.full, ...ABO }); ok(await up(p, 1), 'PC: Max-Abo startet');
      await p.evaluate(() => { UI.closeAll(); App.navigate('/mx/beamer/' + S.classes[0].id); }); await wait(400); const [b] = await Promise.all([p.waitForEvent('popup'), p.evaluate(() => MxBeamer.second())]).catch(() => []);
      if (ok(!!b, 'Beamer-Fenster öffnet')) { await b.waitForLoadState('load'); await wait(700); ok(!/wartet auf/.test(await b.innerText('#scr')), 'Beamer zeigt etwas', (await b.innerText('#scr')).slice(0, 80)); ok(await b.evaluate(() => getComputedStyle(document.body).fontFamily.includes('Figtree')), 'Beamer: Schrift'); await shot(b, 'abo-beamer'); }
      ok(await p.evaluate(async () => { const db = await indexedDB.databases(); return db.every((d) => d.name !== 'schulplan-max'); }), 'eigener Speichername im Abo');
      // Löschen aller Daten räumt auch die Max-Daten weg
      await p.evaluate(() => { S.max = S.max || {}; S.max.probe = 1; Store.save.flush(); MaxAbo.view(false); }); await up(p); await p.evaluate(() => Account.wipe(true)); await wait(500);
      ok(await p.evaluate(() => !(S.max && S.max.probe) && S.students.length === 0 && MaxAbo.active()), 'Neu beginnen: Daten weg, Abo bleibt'); ok(!p.errs.length, 'Funktionen: keine Fehler', p.errs.slice(0, 4)); await p.context().close();
    },
    async offline() {
      const url = srv.url.replace('127.0.0.1', 'localhost'); // der Offline-Speicher läuft nur über https oder localhost
      const ctx = await br.newContext({ locale: 'de-DE', viewport: { width: 390, height: 844 } }), p = await ctx.newPage(); p.errs = []; p.on('pageerror', (e) => p.errs.push(e.message));
      await p.goto(url + '/app/'); await seed(p, { ...LIC.full, ...ABO }); await up(p, 1); await p.evaluate(() => navigator.serviceWorker.ready.then(() => 1)); await p.waitForFunction(async () => { for (const k of await caches.keys()) if (await (await caches.open(k)).match('max.html')) return true; return false; }, null, { timeout: 9000 }).catch(() => {}); await wait(800);
      await ctx.setOffline(true); await p.goto(url + '/app/').catch(() => {}); ok(await up(p, 1), 'Offline: Max startet ohne Internet', p.url()); ok(!p.errs.length, 'Offline: keine Fehler', p.errs.slice(0, 3)); await ctx.close();
    },
    async kids() {
      const p = await open(br, srv.url + '/kids/'); await wait(700);
      await p.evaluate(() => { const n = (id, s, f, d) => ({ id, s, f, l: 2, d, t: 'Test' }); S.settings.onboarded = true; S.settings.consent = { base: LEGAL_VERSION }; S.settings.account = { method: 'email', email: 'k@example.org', first: 'Mia', last: 'M', verifiedAt: '2026-01-01', signedIn: true }; Kids.st().links = [{ id: 'x', t: 'Frau Test', cn: '7a', n: 'Mia M', data: {}, me: { me: { first: 'Mia' }, g: [n('1', 'Mathe', '2', '2026-12-01'), n('2', 'Deutsch', '1', '2026-12-02'), n('3', 'Mathe', '3', '2026-12-03')] } }]; Store.save.flush(); });
      await p.reload(); await wait(800); await p.evaluate(() => App.navigate('/k/grades')); await wait(300); const t = await p.innerText('#view'); ok(/Mathe/.test(t) && /Deutsch/.test(t) && await p.locator('#view .gb').count() === 3, 'Kids: Seite Noten zeigt alle Noten', t.slice(0, 120)); await shot(p, 'kids-noten'); ok(!p.errs.length, 'Kids: keine Fehler', p.errs.slice(0, 3)); await p.context().close();
    },
  };
  await Promise.all(Object.entries(jobs).map(([k, f]) => f().catch((e) => ok(false, k + ' abgebrochen', e.message.split('\n').slice(0, 2).join(' | ')))));
  await br.close(); srv.close(); done('Weitere Prüfungen');
})();
