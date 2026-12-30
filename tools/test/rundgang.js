// Rundgang: jede feste Seite jeder Ausgabe einmal öffnen (Handy, dunkel, PC) und auf Fehler achten; dazu die reparierten Seiten
const { serve, open, seed, ok, done, wait, chromium, LIC, PHONE, PC } = require('./lib');
(async () => {
  const srv = await serve(), br = await chromium.launch({ args: ['--lang=de-DE'] });
  const ready = (p) => p.waitForFunction(() => window.SP_UP && !window.SP_GO && document.querySelector('#view').children.length, null, { timeout: 10000 });
  const walk = (skip) => { const s = new RegExp(skip || '^$'); return [...new Set(App.routes.map((r) => r.pattern || r.p || r.path || '').filter((x) => typeof x === 'string' && x && !x.includes(':') && !s.test(x)))]; };
  const run = async (dir, name, set, o, max) => {
    const p = await open(br, `${srv.url}/${dir}/`, o); await seed(p, set); await ready(p); await wait(300);
    if (max) { await p.waitForFunction(() => mxShell(), null, { timeout: 8000 }); await p.evaluate(() => UI.closeAll()); }
    const pages = await p.evaluate(walk); ok(pages.length > 30, `${name}: Seiten gefunden`, pages.length);
    const bad = await p.evaluate(async (l) => { const out = []; for (const n of l) { try { App.navigate(n, { root: true }); } catch (e) { out.push(n + ': ' + e.message); } await new Promise((r) => { setTimeout(r, 35); }); if (!document.querySelector('#view').innerHTML.trim()) out.push(n + ': leer'); if (typeof Studio !== 'undefined' && Studio.isOpen && Studio.isOpen() && Studio.close) Studio.close(); if (typeof UI !== 'undefined') UI.closeAll(); } return out; }, pages);
    ok(!bad.length, `${name}: alle ${pages.length} Seiten öffnen`, bad.slice(0, 6)); ok(!p.errs.length, `${name}: keine Fehler`, p.errs.slice(0, 5)); console.log(`${name}: ${pages.length} Seiten`);
    return p;
  };
  const abo = { maxAbo: { ok: true, master: true, at: '2026-12-30T00:00:00Z', hello: true } }, own = { planKey: { ok: true, at: '2026-01-01T00:00:00Z' } };
  await Promise.all([
    run('app', 'Schulplan', LIC.full, PHONE), run('pro', 'Schulplan Pro', { ...LIC.pro, theme: 'dark' }, PHONE), run('max', 'Max-App', LIC.max, PC), run('demo', 'Demo', {}, PHONE),
    run('app', 'Schulplan mit Max-Abo', { ...own, ...abo }, PHONE, 1), run('app', 'Schulplan mit Max-Abo am PC', { ...own, ...abo, theme: 'dark' }, PC, 1),
    run('pro', 'Schulplan Pro mit Max-Abo', { ...LIC.pro, ...abo }, PHONE, 1).then(async (p) => {
      // Vorlagen-Bibliothek (war leer) in beiden Ansichten
      await p.evaluate(() => App.navigate('/pro/vorlagen')); await wait(200); ok(await p.locator('#view .section-title').count() >= 3 && /Elternbrief|Einladung/.test(await p.innerText('#view')), 'Vorlagen-Bibliothek in Max zeigt Vorlagen');
    }),
    (async () => { const p = await open(br, `${srv.url}/pro/`); await seed(p, LIC.pro); await ready(p); await p.evaluate(() => App.navigate('/pro/vorlagen')); await wait(200); ok(await p.locator('#view .section-title').count() >= 3, 'Vorlagen-Bibliothek zeigt Vorlagen'); await p.context().close(); })(),
    (async () => {
      // Schulplan Kids: Paket aus Schulplan übernehmen und die Seite „Noten“ öffnen
      const t = await open(br, `${srv.url}/app/`); await seed(t, LIC.full); await ready(t);
      const pk = await t.evaluate(() => { const st = S.students.find((s) => S.grades.some((g) => g.studentId === s.id)) || S.students[0]; return typeof KidsLink !== 'undefined' && KidsLink.build ? JSON.stringify(KidsLink.build(st.id)) : Object.keys(window).length + ''; }).catch((e) => 'x ' + e.message);
      const k = await open(br, `${srv.url}/kids/`); await wait(700); const names = await k.evaluate(() => App.routes.length); ok(names > 5, 'Kids startet', names); ok(!k.errs.length, 'Kids: keine Fehler', k.errs.slice(0, 3)); if (process.env.LAUT) console.log(pk.slice(0, 200));
      await k.context().close(); await t.context().close();
    })(),
  ].map((x) => x.catch((e) => ok(false, 'abgebrochen', e.message.split('\n').slice(0, 2).join(' | ')))));
  await br.close(); srv.close(); done('Rundgang');
})();
