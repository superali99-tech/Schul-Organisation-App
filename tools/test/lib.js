// Hilfen für die Browser-Tests (Playwright). Die Web-Apps müssen vorher gebaut sein (tools/build-webapp.js).
// Aufruf: node tools/test/abo.js   ·   Bilder landen im Ordner aus der Umgebungsvariablen SHOTS (sonst keine)
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const DOCS = path.join(__dirname, '..', '..', 'docs');
const TYPE = { html: 'text/html; charset=utf-8', js: 'text/javascript; charset=utf-8', css: 'text/css; charset=utf-8', json: 'application/json', webmanifest: 'application/manifest+json', svg: 'image/svg+xml', png: 'image/png', webp: 'image/webp', jpg: 'image/jpeg', woff2: 'font/woff2', mp4: 'video/mp4', webm: 'video/webm', txt: 'text/plain' };
// patch: { '/app/max.html': (text) => text } – einzelne Dateien für einen Test verändern
function serve(patch = {}) {
  const s = http.createServer((q, r) => {
    let p = decodeURIComponent(new URL(q.url, 'http://x').pathname); if (p.endsWith('/')) p += 'index.html';
    const f = path.normalize(path.join(DOCS, p));
    if (!f.startsWith(DOCS) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); r.end(); return; }
    r.writeHead(200, { 'Content-Type': TYPE[path.extname(f).slice(1)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
    r.end(patch[p] ? patch[p](fs.readFileSync(f, 'utf8')) : fs.readFileSync(f));
  });
  return new Promise((ok) => { s.listen(0, '127.0.0.1', () => ok({ url: `http://127.0.0.1:${s.address().port}`, close: () => s.close(), patch })); });
}
const PHONE = { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true };
const SMALL = { viewport: { width: 340, height: 700 }, hasTouch: true, isMobile: true };
const PC = { viewport: { width: 1366, height: 860 } };
let bad = 0, good = 0;
function ok(v, t, x) { if (v) { good++; if (process.env.LAUT) console.log('  ✓ ' + t); } else { bad++; console.log('  ✗ ' + t + (x !== undefined ? '  → ' + (typeof x === 'string' ? x : JSON.stringify(x)) : '')); } return !!v; }
function done(name) { console.log(`${name}: ${good} ok, ${bad} Fehler`); process.exitCode = bad ? 1 : 0; }
// Neues Fenster mit eigenem Speicher. Fehler der Seite werden gesammelt (page.errs)
async function open(browser, url, o = {}) {
  const ctx = await browser.newContext({ locale: 'de-DE', timezoneId: 'Europe/Berlin', serviceWorkers: 'block', ...PHONE, ...o });
  // Kein Test spricht mit dem Internet
  await ctx.route((u) => !/^(127\.0\.0\.1|localhost)$/.test(u.hostname) && /^https?:$/.test(u.protocol), (r) => r.abort());
  const page = await ctx.newPage(); page.errs = [];
  page.on('pageerror', (e) => page.errs.push(e.message + ' ' + String(e.stack || '').split('\n')[1]));
  page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource|ERR_FAILED/.test(m.text())) page.errs.push('console: ' + m.text()); });
  if (url) await page.goto(url, { waitUntil: 'load' });
  return page;
}
// Beispieldaten, angemeldetes Konto, Lizenz und Zustimmung eintragen und neu laden. set: weitere Einstellungen
async function seed(page, set = {}, extra) {
  await page.evaluate(([st, ex]) => {
    clearTimeout(0);
    Store.replace(buildDemoData(), { fresh: true });
    const at = new Date().toISOString();
    Object.assign(S.settings, { onboarded: true, notifAsked: true, updNews: false, account: { method: 'email', email: 'test@example.org', first: 'Test', last: 'Lehrkraft', verifiedAt: at, signedIn: true }, consent: { base: LEGAL_VERSION, baseAt: at } }, st);
    if (ex) (0, eval)(ex);
    Store.save.flush();
  }, [set, extra || '']);
  await page.reload({ waitUntil: 'load' });
}
const LIC = { full: { planKey: { ok: true, at: '2026-01-01T00:00:00Z' } }, pro: { proApp: { ok: true, master: true, at: '2026-01-01T00:00:00Z' } }, max: { maxApp: { ok: true, master: true, at: '2026-01-01T00:00:00Z' } }, demo: {} };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
async function shot(page, name, o = {}) { if (process.env.SHOTS) { fs.mkdirSync(process.env.SHOTS, { recursive: true }); await page.screenshot({ path: path.join(process.env.SHOTS, name + '.png'), ...o }); } }
// Läuft auf der Seite: Elemente, deren Text nicht in den Kasten passt oder die seitlich herausragen
const overflow = () => {
  const w = document.documentElement.clientWidth, out = [];
  document.querySelectorAll('#view *, .modal *, #auth *').forEach((e) => {
    if (!e.offsetParent || e.closest('svg,canvas,.mxa-gal,.chips:not(.chips-wrap),[hidden]')) return;
    const r = e.getBoundingClientRect(), cs = getComputedStyle(e);
    if (!r.width || !r.height) return;
    if (r.right > w + 1.5 || r.left < -1.5) { if (!e.closest('[style*="overflow"]') && ![...function* (n) { while ((n = n.parentElement)) yield n; }(e)].some((p) => /auto|scroll|hidden/.test(getComputedStyle(p).overflowX) && p.id !== 'view')) out.push('ragt heraus: ' + e.tagName + '.' + e.className + ' ' + e.textContent.trim().slice(0, 40)); }
    if (e.children.length === 0 && e.textContent.trim() && e.scrollWidth > e.clientWidth + 2 && e.clientWidth && cs.display !== 'inline' && !/auto|scroll/.test(cs.overflowX) && cs.textOverflow !== 'ellipsis') out.push('Text zu breit: ' + e.tagName + '.' + e.className + ' ' + e.textContent.trim().slice(0, 40));
  });
  return [...new Set(out)].slice(0, 12);
};
module.exports = { serve, open, seed, ok, done, wait, shot, overflow, chromium, LIC, PHONE, SMALL, PC, DOCS };
