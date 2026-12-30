// Max-Abo in Schulplan und Schulplan Pro: Test, Wechsel der Ansicht, Ablauf, Schlüssel, Bestellung, Kündigung
const { serve, open, seed, ok, done, wait, shot, overflow, chromium, LIC, SMALL, PC } = require('./lib');
const { webcrypto } = require('crypto');
const b64u = (b) => Buffer.from(b).toString('base64url');
const inMax = (p) => p.waitForFunction(() => location.pathname.endsWith('max.html') && window.SP_UP && document.querySelector('#view').children.length, null, { timeout: 8000 }).then(() => true, () => false);
const inNormal = (p) => p.waitForFunction(() => !location.pathname.endsWith('max.html') && window.SP_UP && !window.SP_GO && document.querySelector('#view').children.length, null, { timeout: 8000 }).then(() => true, () => false);
// Prüfschlüssel nur für diesen Test: eigenes Schlüsselpaar, das die Testseite statt des echten Prüfschlüssels bekommt
async function testKeys() {
  const kp = await webcrypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']), pub = await webcrypto.subtle.exportKey('jwk', kp.publicKey);
  const salt = webcrypto.getRandomValues(new Uint8Array(16));
  const hash = async (t) => b64u(await webcrypto.subtle.deriveBits({ name: 'PBKDF2', salt, iterations: 210000, hash: 'SHA-256' }, await webcrypto.subtle.importKey('raw', Buffer.from(t), 'PBKDF2', false, ['deriveBits']), 256));
  const make = async (o, pass) => { const pl = { v: 1, t: 'pro', n: 'Test Lehrkraft', no: 'T-1', d: '2026-01-01', ...o }; if (pass) pl.z = { s: b64u(salt), h: await hash(pass) }; const d = b64u(JSON.stringify(pl)); return `SPP1-${d}.${b64u(await webcrypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, kp.privateKey, Buffer.from(d)))}`; };
  const master = 'TEST-AAAA-BBBB-CCCC', mp = 'geheim-test';
  const js = (t) => t.replace(/const LICENSE_PUB = \{[^}]+\};/, `const LICENSE_PUB = ${JSON.stringify({ kty: 'EC', crv: 'P-256', x: pub.x, y: pub.y })};`)
    .replace(/MASTER_KEYS\.max = \{[^}]+\};/, `MASTER_KEYS.max = { s: '${b64u(salt)}', h: '__M' };`).replace(/const MAX_PASS = \{[^}]+\};/, `const MAX_PASS = { s: '${b64u(salt)}', h: '__P' };`);
  const hm = await hash(master.replace(/-/g, '')), hp = await hash(`${mp}|${master.replace(/-/g, '')}`);
  return { make, master, mp, patch: (t) => js(t).replace('__M', hm).replace('__P', hp) };
}
// Die Startseite leitet sofort weiter, das bricht den ersten Aufruf ab – kein Fehler
const go = (p, u) => p.goto(u).catch((e) => { if (!/ERR_ABORTED|interrupted/.test(e.message)) throw e; });
const plus = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };

(async () => {
  const K = await testKeys(), patch = {};
  ['app', 'pro'].forEach((e) => { patch[`/${e}/js/edition.js`] = K.patch; patch[`/${e}/js/max-all.js`] = K.patch; });
  const srv = await serve(patch), br = await chromium.launch({ args: ['--lang=de-DE'] });
  const nav = (p, r) => p.evaluate((x) => App.navigate(x), r);
  const jobs = {
    // ------------------------------------------------ Test starten, wechseln, ablaufen
    ...Object.fromEntries(['full', 'pro'].map((ed) => ['test-' + ed, async () => {
      const dir = ed === 'full' ? 'app' : ed, u = `${srv.url}/${dir}/`, p = await open(br, u);
      await seed(p, { ...LIC[ed], themeColor: 'smaragd', proInit: true }); await inNormal(p);
      ok(await p.evaluate(() => !!window.MAX_READY && !mxShell()), ed + ': normale Ansicht, Max liegt bereit');
      const n0 = await p.evaluate(() => S.students.length);
      await nav(p, '/settings'); ok(await p.locator('#view [data-nav="/max"]').count() === 1, ed + ': Eintrag in den Einstellungen'); await shot(p, `${ed}-einstellungen`);
      await nav(p, '/more'); ok(await p.locator('#view .mxa-tile').count() === 1, ed + ': Kachel unter Mehr'); await shot(p, `${ed}-mehr`);
      await nav(p, '/max'); await wait(500);
      ok(/69,99/.test(await p.innerText('.mxa-plans')) && /699,99/.test(await p.innerText('.mxa-plans')) && /139,89/.test(await p.innerText('.mxa-plans')), ed + ': Preise');
      ok(await p.locator('.mxa-r').count() === 24, ed + ': 24 Funktionen'); ok(await p.locator('.mxa-gal img').count() === 6, ed + ': Bilder');
      ok(!(await p.evaluate(overflow)).length, ed + ': Seite Max passt', await p.evaluate(overflow));
      await shot(p, `${ed}-max-seite`); await p.locator('.mxa-gal').evaluate((e) => e.scrollIntoView({ block: 'start' })); await wait(300); await shot(p, `${ed}-max-seite2`); await p.locator('.cmp').evaluate((e) => e.scrollIntoView({ block: 'start' })); await wait(200); await shot(p, `${ed}-vergleich`);
      await p.locator('[data-act="max-trial"]').click();
      ok(await inMax(p), ed + ': Test starten öffnet die Max-Ansicht', p.url());
      ok(await p.evaluate(() => document.body.classList.contains('edition-max') && document.documentElement.classList.contains('mx') && document.title === 'Schulplan Max'), ed + ': Max-Aussehen');
      ok(await p.evaluate(() => S.students.length) === n0, ed + ': dieselben Daten');
      ok(await p.evaluate(() => S.settings.themeColor === 'gelb' && S.settings.baseColor === 'smaragd'), ed + ': eigene Farbe gemerkt');
      await p.waitForSelector('.modal', { timeout: 6000 }).catch(() => {}); await wait(400);
      ok(/Willkommen bei Schulplan Max/.test(await p.locator('.modal').first().innerText().catch(() => '')), ed + ': Willkommen'); await shot(p, `${ed}-max-willkommen`);
      await p.locator('.modal [data-x="ok"]').click(); await wait(500); await shot(p, `${ed}-max-start`);
      await wait(900); ok(await p.evaluate(() => MaxAbo.tries()) === 0, ed + ': Zähler nach gutem Start zurückgesetzt');
      for (const r of ['/pro', '/max']) { await nav(p, r); await wait(200); ok(/Test: noch 7 Tage/.test(await p.innerText('#view')) && await p.locator('#view [data-act="max-normal"]').count() === 1, `${ed}: Seite ${r} in Max`); }
      await p.locator('#view [data-act="max-normal"]').evaluate((e) => e.scrollIntoView({ block: 'center' })); await wait(200); await shot(p, `${ed}-max-abo`);
      // Alle Max-Seiten und die normalen Seiten einmal öffnen
      const miss = await p.evaluate(async () => { const out = []; const l = [...MAX_FEATURES.flatMap((g) => g.l.map((f) => f.nav).filter(Boolean)), '/classes', '/timetable', '/calendar', '/tasks', '/settings', '/more', '/kids', '/mail', '/studio', '/pro/werkzeuge', '/pro/vorlagen', '/pro/zeit', '/pro/kuendigen', '/pro/widerrufen', '/update', '/about', '/legal', '/assistant']; for (const n of l) { App.navigate(n); await new Promise((r) => { setTimeout(r, 60); }); if (!document.querySelector('#view').textContent.trim() || /nicht gefunden/i.test(document.querySelector('#view').textContent.slice(0, 200)) || App.path.split('?')[0] !== n.split('?')[0]) out.push(n + ' → ' + App.path); if (typeof Studio !== 'undefined' && Studio.isOpen()) Studio.close && Studio.close(); } UI.closeAll(); return out; });
      ok(!miss.length, ed + ': alle Max-Seiten öffnen', miss);
      // zurück zur normalen Ansicht und wieder hin
      await p.evaluate(() => { S.max = S.max || {}; S.max.probe = { x: 1 }; save(); });
      await nav(p, '/max'); await p.locator('#view [data-act="max-normal"]').click();
      ok(await inNormal(p), ed + ': zurück zur normalen Ansicht'); await wait(300);
      ok(await p.evaluate(() => S.settings.themeColor === 'smaragd' && S.settings.maxColor === 'gelb' && !document.body.classList.contains('edition-max') && S.max.probe.x === 1), ed + ': eigene Farbe wieder da, Max-Daten bleiben');
      await p.reload(); await inNormal(p); ok(!p.url().includes('max.html'), ed + ': bleibt nach Neustart normal');
      ok(await p.evaluate(() => Pro.active()), ed + ': Pro ist in Max enthalten');
      await nav(p, '/max'); await wait(300); await shot(p, `${ed}-max-seite-aktiv`); await p.locator('[data-act="max-open"]').click(); ok(await inMax(p), ed + ': wieder in Max');
      // Neustart über die normale Adresse führt direkt nach Max
      await go(p, u); ok(await inMax(p), ed + ': Start geht direkt nach Max');
      // Ablauf der Testphase
      await p.evaluate(() => { S.settings.maxAbo.trialEnd = today(); save.flush ? save.flush() : Store.save.flush(); }); await go(p, u);
      ok(await inNormal(p), ed + ': nach dem Test wieder normal'); await p.waitForSelector('.modal', { timeout: 6000 }).catch(() => {}); await wait(300);
      ok(/Test ist vorbei/.test(await p.locator('.modal').first().innerText().catch(() => '')), ed + ': freundlicher Hinweis'); await shot(p, `${ed}-test-vorbei`);
      await p.locator('.modal [data-x="go"]').click(); await wait(400); ok(/Testphase ist vorbei/.test(await p.innerText('#view')), ed + ': Seite Max nach dem Test'); await shot(p, `${ed}-max-nach-test`);
      ok(await p.locator('[data-act="max-trial"]').count() === 0, ed + ': kein zweiter Test'); ok(!(await p.evaluate(() => !!S.settings.maxAbo.was)), ed + ': Hinweis nur einmal');
      ok(!p.errs.length, ed + ': keine Fehler', p.errs.slice(0, 5)); await p.context().close();
    }])),
    // ------------------------------------------------ Schlüssel mit Passwort
    ...Object.fromEntries(['full', 'pro'].map((ed) => ['schluessel-' + ed, async () => {
      const dir = ed === 'full' ? 'app' : ed, u = `${srv.url}/${dir}/`, p = await open(br, u);
      await seed(p, LIC[ed]); await inNormal(p); await nav(p, '/max');
      const good = await K.make({ p: 'max', u: plus(30) }, 'pass-wort-1'), old = await K.make({ p: 'max', u: plus(-2) }, 'x'), pro = await K.make({ u: plus(30) });
      const tryKey = (k, w) => p.evaluate(([a, b]) => MaxAbo.activate(a, b), [k, w]);
      ok(await tryKey('MAX-FALSCH-AAAA-BBBB', 'x') === 'invalid', ed + ': falscher Schlüssel'); ok(await tryKey(old, 'x') === 'expired', ed + ': abgelaufen'); ok(await tryKey(pro, 'x') === 'pro', ed + ': Pro-Schlüssel');
      ok(await tryKey(good, '') === 'needpass', ed + ': Passwort fehlt'); ok(await tryKey(good, 'falsch') === 'pass', ed + ': falsches Passwort'); ok(!(await p.evaluate(() => MaxAbo.active())), ed + ': noch nicht aktiv');
      await p.locator('[data-act="max-key"]').first().click(); await p.waitForSelector('.modal [name="key"]'); await shot(p, `${ed}-schluessel-form`);
      await p.fill('.modal [name="key"]', good); await p.fill('.modal [name="pass"]', 'pass-wort-1'); await p.locator('.modal [data-f="save"]').click();
      ok(await inMax(p), ed + ': richtiger Schlüssel öffnet Max'); ok(await p.evaluate(() => MaxAbo.status() === 'on' && AppLicense.ok()), ed + ': Lizenz gilt');
      ok(await p.evaluate(() => /Bezahlt bis/.test(MaxAbo.label())), ed + ': Beschriftung');
      const next = await K.make({ p: 'max', u: plus(60), no: 'T-2' }, 'anderes');
      ok(await tryKey(next, '') === 'ok' && await p.evaluate((d) => S.settings.maxAbo.until === d, plus(60)), ed + ': Verlängerung ohne Passwort');
      // manipuliertes Datum fällt beim Start auf
      await p.evaluate(() => { S.settings.maxAbo.until = '2099-01-01'; Store.save.flush(); }); await go(p, u); ok(await inNormal(p), ed + ': verändertes Datum wird abgelehnt', p.url());
      // Hausschlüssel mit Passwort
      ok(await tryKey(K.master, '') === 'needpass' && await tryKey(K.master, 'nein') === 'pass' && await tryKey(K.master.toLowerCase(), K.mp) === 'ok', ed + ': Hausschlüssel');
      await p.evaluate(() => MaxAbo.started()); ok(await inMax(p), ed + ': Hausschlüssel öffnet Max'); ok(await p.evaluate(() => MaxAbo.label()) === 'Dauerhaft aktiv', ed + ': dauerhaft');
      // Sicherung aus einem anderen Gerät schaltet nichts frei und nichts ab
      await p.evaluate(() => { const d = buildDemoData(); d.settings.maxAbo = { ok: true, master: true, name: 'fremd' }; Store.replace(d); }); ok(await p.evaluate(() => S.settings.maxAbo.name === ''), ed + ': Sicherung ändert das Abo nicht');
      await p.evaluate(() => { MaxTry.set(null); }); for (let i = 0; i < 5; i++) await tryKey(K.master, 'falsch' + i); ok(await tryKey(K.master, K.mp) === 'wait', ed + ': Wartezeit nach 5 Fehlversuchen');
      ok(!p.errs.length, ed + ': keine Fehler', p.errs.slice(0, 5)); await p.context().close();
    }])),
    // ------------------------------------------------ Anmeldeseite: Max-Schlüssel statt Schulplan-Schlüssel
    ...Object.fromEntries(['full', 'pro'].map((ed) => ['anmeldung-' + ed, async () => {
      const u = `${srv.url}/${ed === 'full' ? 'app' : ed}/`, p = await open(br, u); await p.waitForSelector('#au-key');
      ok(await p.locator('#au-pass-f').isHidden(), ed + ': Passwortfeld zuerst versteckt'); await shot(p, `${ed}-lizenzseite`);
      await p.fill('#au-key', 'IRGEND-WAS-FALSCH-1234'); await p.locator('#auth button[type=submit]').click(); await p.waitForSelector('#au-err:not([hidden])'); ok(/ungültig/.test(await p.innerText('#au-err')), ed + ': falscher Schlüssel');
      await p.fill('#au-key', K.master); await p.locator('#auth button[type=submit]').click(); await p.waitForSelector('#au-pass', { state: 'visible', timeout: 5000 }).catch(() => {}); ok(await p.locator('#au-pass').isVisible(), ed + ': Passwortfeld erscheint'); await wait(300); await shot(p, `${ed}-lizenzseite-passwort`);
      await p.fill('#au-pass', 'falsch'); await p.locator('#auth button[type=submit]').click(); await p.waitForFunction(() => /stimmt nicht/.test((document.querySelector('#au-err') || {}).textContent || ''), null, { timeout: 9000 }).catch(() => {}); ok(/Zugangspasswort stimmt nicht/.test(await p.innerText('#au-err')), ed + ': falsches Passwort');
      await p.fill('#au-pass', K.mp); await p.locator('#auth button[type=submit]').click(); await p.waitForSelector('#au-id', { timeout: 5000 }).catch(() => {}); ok(await p.locator('#au-id').isVisible(), ed + ': weiter zur Anmeldung');
      await p.evaluate(() => { Object.assign(S.settings, { onboarded: true, account: { method: 'email', email: 'a@example.org', first: 'A', last: 'B', verifiedAt: new Date().toISOString(), signedIn: true }, consent: { base: LEGAL_VERSION } }); Auth.finish ? Auth.finish() : 0; });
      ok(await inMax(p), ed + ': nach der Anmeldung in Max'); ok(!p.errs.length, ed + ': keine Fehler', p.errs.slice(0, 5));
      // Abmelden in Max: Anmeldeseite in der Max-Ansicht
      await wait(300); await p.evaluate(() => Account.signOut()); await wait(800); ok(await p.locator('#auth').isVisible() && p.url().includes('max.html'), ed + ': Abmelden bleibt in Max'); await shot(p, `${ed}-max-abgemeldet`); await p.context().close();
    }])),
    // ------------------------------------------------ Max-Ansicht startet nicht: Rückfall
    rueckfall: async () => {
      const srv2 = await serve({ ...patch, '/app/js/max-all.js': () => 'throw new Error("kaputt")' }), u = srv2.url + '/app/', p = await open(br, u);
      await seed(p, { ...LIC.full, maxAbo: { ok: true, master: true } }); ok(await inNormal(p), 'Rückfall: normale Ansicht', p.url()); await wait(1800);
      ok(!/max=aus/.test(p.url()) && await p.evaluate(() => MaxAbo.failed), 'Rückfall: gemerkt'); ok(/konnte nicht starten/.test(await p.innerText('#toasts')), 'Rückfall: Hinweis');
      await go(p, u); await inNormal(p); await go(p, u); ok(await inNormal(p), 'Rückfall: auch später'); let hops = 0; p.on('request', (r) => { if (r.isNavigationRequest()) hops++; }); await go(p, u); await inNormal(p); await wait(500); ok(hops === 1, 'Rückfall: nach drei Versuchen kein Umweg mehr', hops);
      await nav(p, '/max'); ok(/nicht gestartet/.test(await p.innerText('#view')), 'Rückfall: Hinweis auf der Seite'); await p.context().close(); srv2.close();
    },
    // ------------------------------------------------ Bestellen, kündigen, widerrufen
    bestellen: async () => {
      const u = srv.url + '/app/', pro = await K.make({ u: plus(20) }), p = await open(br, u, SMALL);
      await seed(p, LIC.full); await inNormal(p); await p.evaluate((k) => Pro.activate(k), pro); await nav(p, '/max'); await wait(300);
      ok(!(await p.evaluate(overflow)).length, 'kleines Handy: Seite passt', await p.evaluate(overflow)); await p.locator('.cmp').evaluate((e) => e.scrollIntoView({ block: 'start' })); await wait(200); await shot(p, 'klein-vergleich'); await p.locator('.mxa-plans').evaluate((e) => e.scrollIntoView({ block: 'center' })); await wait(200); await shot(p, 'klein-preise');
      await p.locator('[data-plan="jahr"]').click(); await p.waitForSelector('.modal [name="address"]'); await wait(300);
      const vis = (t) => p.locator('.modal .pro-sum', { hasText: t }).isVisible();
      ok(await vis('699,99 € für 12 Monate') && !(await vis('69,99 € pro Monat')), 'Bestellung: Jahr vorgewählt'); ok(await p.locator('.modal [name="proEnd"]').isChecked(), 'Bestellung: Pro-Abo beenden'); ok(!(await p.evaluate(overflow)).length, 'Bestellung passt', await p.evaluate(overflow)); await shot(p, 'klein-bestellung');
      await p.fill('.modal [name="name"]', 'Erika Muster'); await p.fill('.modal [name="email"]', 'erika@example.org'); await p.fill('.modal [name="address"]', 'Weg 1\n12345 Ort');
      await p.locator('.modal [data-f="save"]').click(); await wait(300); ok(/AGB/.test(await p.innerText('#toasts')), 'Bestellung: AGB nötig');
      await p.evaluate(() => { document.querySelector('.modal [name="agb"]').checked = true; }); await p.locator('.modal [data-f="save"]').click(); await p.waitForSelector('.up-mail'); const t = await p.innerText('.up-mail');
      ok(/699,99 € für 12 Monate/.test(t) && /endet von selbst/.test(t) && /Abo Schulplan Pro soll enden/.test(t) && /Ablauf der 14-tägigen Widerrufsfrist/.test(t) && /Weg 1, 12345 Ort/.test(t), 'Bestellung: E-Mail-Text', t); await wait(300); await shot(p, 'klein-bestellung-mail'); await p.evaluate(() => UI.closeAll()); await wait(400);
      await p.locator('[data-to="/pro/kuendigen"]').click(); await wait(300); ok(await p.inputValue('[name="ct"]') === 'jahr' && await p.inputValue('[name="name"]') === 'Erika Muster' && await p.locator('#kd-year').isVisible(), 'Kündigen: Jahresvertrag erkannt'); await shot(p, 'klein-kuendigen');
      await p.selectOption('[name="ct"]', 'monat'); ok(await p.locator('#kd-year').isHidden(), 'Kündigen: Monat'); await p.locator('#kd-go').click(); await p.waitForSelector('.up-mail'); ok(/Schulplan Max \(Abo, 69,99 € pro Monat\)/.test(await p.innerText('.up-mail')), 'Kündigen: Text');
      ok(await p.evaluate(() => !!S.settings.maxAbo.cancel && !Pro.st().cancel), 'Kündigen: beim richtigen Vertrag gemerkt'); await p.evaluate(() => UI.closeAll()); await wait(300);
      await p.selectOption('[name="ct"]', 'x'); ok(await p.locator('[name="contract"]').isVisible(), 'Kündigen: anderer Vertrag');
      await nav(p, '/pro/widerrufen'); await wait(200); await p.selectOption('[name="ct"]', 'pro'); await p.fill('[name="name"]', 'Erika Muster'); await p.fill('[name="email"]', 'erika@example.org'); await p.locator('#wd-go').click(); await p.waitForSelector('.up-mail'); ok(/Widerruf Schulplan Pro \(Abo, 19,99/.test(await p.innerText('.up-mail')), 'Widerruf: Pro'); ok(await p.evaluate(() => !!Pro.st().withdraw && !S.settings.maxAbo.withdraw), 'Widerruf: gemerkt'); await p.evaluate(() => UI.closeAll());
      // Pro-Schlüsselfeld nimmt auch einen Max-Schlüssel und fragt nach dem Passwort
      await p.evaluate((k) => { UI.prompt = async () => k; A['pro-key'](); }, K.master); await p.waitForSelector('.modal [name="pass"]', { timeout: 5000 }).catch(() => {}); ok(await p.locator('.modal [name="pass"]').count() === 1, 'Pro-Feld leitet Max-Schlüssel weiter');
      ok(!p.errs.length, 'Bestellen: keine Fehler', p.errs.slice(0, 5)); await p.context().close();
    },
    // ------------------------------------------------ PC und dunkel; andere Ausgaben bleiben unberührt
    rest: async () => {
      const p = await open(br, srv.url + '/app/', PC); await seed(p, { ...LIC.full, theme: 'dark' }); await inNormal(p); await nav(p, '/max'); await wait(500); ok(!(await p.evaluate(overflow)).length, 'PC: Seite passt', await p.evaluate(overflow)); await shot(p, 'pc-max-dunkel'); await p.locator('.mxa-f').evaluate((e) => e.scrollIntoView({ block: 'start' })); await wait(300); await shot(p, 'pc-funktionen-dunkel');
      await p.evaluate(() => MaxAbo.startTrial()); ok(await inMax(p), 'PC: Max-Ansicht'); await p.waitForSelector('.modal').catch(() => {}); await p.evaluate(() => UI.closeAll()); await wait(600); await shot(p, 'pc-max-start'); ok(!p.errs.length, 'PC: keine Fehler', p.errs.slice(0, 5)); await p.context().close();
      for (const d of ['demo', 'max', 'kids']) { const q = await open(br, `${srv.url}/${d}/`); await wait(700); if (d !== 'kids') { await seed(q, LIC[d]); await wait(900); ok(await q.evaluate(() => !MaxAbo.avail() && !MaxAbo.active() && document.querySelector('#view').children.length > 0), d + ': kein Max-Abo, App läuft'); await nav(q, '/settings'); ok(await q.locator('#view [data-nav="/max"]').count() === 0, d + ': kein Eintrag'); } ok(!q.errs.length, d + ': keine Fehler', q.errs.slice(0, 4)); await q.context().close(); }
    },
  };
  const only = process.argv.slice(2);
  await Promise.all(Object.entries(jobs).filter(([k]) => !only.length || only.some((o) => k.includes(o))).map(([k, f]) => f().catch((e) => ok(false, k + ' abgebrochen', e.message.split('\n').slice(0, 3).join(' | ')))));
  await br.close(); srv.close(); done('Max-Abo');
})();
