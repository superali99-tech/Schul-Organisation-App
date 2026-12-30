// Website: Links, Breite, Formulare zum Kündigen und Widerrufen
const { serve, open, ok, done, wait, shot, overflow, chromium, PC, DOCS } = require('./lib');
const fs = require('fs'), path = require('path');
(async () => {
  const srv = await serve(), br = await chromium.launch({ args: ['--lang=de-DE'] });
  const pages = fs.readdirSync(DOCS).filter((f) => f.endsWith('.html')), ids = {};
  pages.forEach((f) => { const t = fs.readFileSync(path.join(DOCS, f), 'utf8'); ids[f] = new Set([...t.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1])); });
  for (const f of pages) for (const m of fs.readFileSync(path.join(DOCS, f), 'utf8').matchAll(/(?:href|src)="([^"]+)"/g)) {
    const u = m[1]; if (/^(https?:|mailto:|tel:|data:)/.test(u) || u.includes("'")) continue;
    const [p0, h] = u.split('#'), p = p0.split('?')[0] || f, full = path.join(DOCS, p.endsWith('/') ? p + 'index.html' : p);
    if (!fs.existsSync(full)) ok(false, `${f}: Link führt ins Leere`, u); else if (h && ids[p] && !ids[p].has(h)) ok(false, `${f}: Sprungziel fehlt`, u);
  }
  const wide = () => document.documentElement.scrollWidth - document.documentElement.clientWidth;
  await Promise.all([340, 768, 1366].flatMap((w) => ['', 'dark'].map(async (scheme) => {
    const p = await open(br, null, { viewport: { width: w, height: 860 }, isMobile: w < 700, hasTouch: w < 700, colorScheme: scheme || 'light' });
    for (const f of pages) { await p.goto(`${srv.url}/${f}`, { waitUntil: 'domcontentloaded' }); const n = await p.evaluate(wide); ok(n <= 0, `${f} ${w}px: ragt heraus`, n); }
    await p.goto(srv.url + '/schulplan-max.html#preise'); await p.waitForLoadState('load'); await wait(400);
    ok(await p.locator('.price .eur').first().isVisible() && !(await p.evaluate(() => [...document.querySelectorAll('.price *')].some((e) => e.scrollWidth > e.clientWidth + 2 && getComputedStyle(e).display !== 'inline'))), `Preise passen ${w}px`);
    await shot(p, `web-preise-${w}${scheme}`); ok(!p.errs.length, `Website ${w}: keine Fehler`, p.errs.slice(0, 3)); await p.context().close();
  })));
  const p = await open(br, srv.url + '/kuendigen.html');
  await p.fill('#kd [name="name"]', 'Erika Muster'); await p.fill('#kd [name="email"]', 'erika@example.org');
  ok(await p.locator('#kd-year').isHidden() && await p.locator('#kd .ct-x').isHidden(), 'Kündigen: Pro vorgewählt');
  await p.selectOption('#kd [name="ct"]', { index: 2 }); ok(await p.locator('#kd-year').isVisible(), 'Kündigen: Hinweis zum Jahr'); await shot(p, 'web-kuendigen');
  await p.selectOption('#kd [name="ct"]', { index: 1 }); ok(await p.locator('#kd-year').isHidden(), 'Kündigen: Monat ohne Hinweis'); await p.click('#kd-go'); ok(/Schulplan Max \(Abo, 69,99 € pro Monat\)/.test(await p.innerText('#kd-out')) && /subject=K%C3%BCndigung%20Schulplan%20Max/.test(await p.innerHTML('#kd-out')), 'Kündigen: Text');
  await p.selectOption('#kd [name="ct"]', { index: 3 }); ok(await p.locator('#kd .ct-x').isVisible(), 'Kündigen: anderer Vertrag'); await p.click('#kd-go'); ok(await p.locator('#kd-err').isVisible(), 'Kündigen: Vertrag fehlt');
  await p.fill('#wd [name="name"]', 'Erika Muster'); await p.fill('#wd [name="email"]', 'erika@example.org'); await p.selectOption('#wd [name="ct"]', { index: 2 }); await p.click('#wd-go'); ok(/Widerruf Schulplan Max \(12 Monate, 699,99 €\)/.test(await p.innerText('#wd-out')), 'Widerrufen: Text');
  ok(!p.errs.length, 'Kündigen: keine Fehler', p.errs); await br.close(); srv.close(); done('Website');
})();
