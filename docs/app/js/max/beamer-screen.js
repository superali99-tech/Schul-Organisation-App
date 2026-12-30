/* Schulplan Max – Beamer-Bild: passt die Schrift an und lässt Uhr und Timer laufen.
   Wird in der App (Vorschau, Vollbild) und im zweiten Fenster (beamer.html) benutzt. Kennt keine Schuldaten. */
'use strict';
const BmScreen = {
  now: () => new Date(),
  // Einheit --u: 1/100 der Breite, begrenzt durch die Höhe. Danach wird der große Text so groß wie möglich.
  fit(root) {
    const el = root && root.querySelector('.bm'); if (!el) return;
    const w = el.clientWidth, h = el.clientHeight; if (!w || !h) return;
    el.classList.toggle('tall', h > w * 1.05);
    el.style.setProperty('--u', (h > w * 1.05 ? Math.min(w / 56, h / 100) : Math.min(w / 100, h / 56)) + 'px');
    el.querySelectorAll('[data-fit]').forEach((t) => {
      const box = t.parentElement, u = parseFloat(el.style.getPropertyValue('--u')); const lo = 1.6, hi = Number(t.dataset.fit) || 12;
      // Nie mitten im Wort trennen: Auch einzelne Spalten dürfen nicht überlaufen
      const cols = [...t.querySelectorAll('p, li')], over = () => t.scrollHeight > box.clientHeight + 1 || t.scrollWidth > box.clientWidth + 1 || cols.some((c) => c.scrollWidth > c.clientWidth + 1);
      const best = () => { let a = lo, z = hi; for (let i = 0; i < 9; i++) { const m = (a + z) / 2; t.style.fontSize = m * u + 'px'; if (over()) z = m; else a = m; } return a; };
      // Gruppen: so viele Spalten, dass die Schrift am größten wird
      let size = 0, cn = 0; const opts = box.dataset.cols ? box.dataset.cols.split(',').map(Number) : [0];
      opts.forEach((n) => { if (n) box.style.setProperty('--g', n); const x = best(); if (x > size) { size = x; cn = n; } });
      if (cn) box.style.setProperty('--g', cn);
      t.style.fontSize = size * u + 'px';
    });
  },
  fmt(s) { const m = Math.floor(s / 60); return `${String(m).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`; },
  tick(root, tm) {
    if (!root) return;
    const d = BmScreen.now(); root.querySelectorAll('.bm-clock').forEach((c) => { const x = `${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}`; if (c.textContent !== x) c.textContent = x; });
    const b = root.querySelector('.bm-timer'); if (!b || !tm) return;
    const left = tm.r ? Math.max(0, Math.ceil((tm.e - Date.now()) / 1000)) : tm.l, t = b.querySelector('b'), x = BmScreen.fmt(left);
    if (t.textContent !== x) t.textContent = x;
    b.style.setProperty('--f', tm.t ? (left / tm.t).toFixed(4) : 0); b.classList.toggle('done', !!(tm.d || (tm.r && left <= 0))); b.classList.toggle('last', !!tm.r && left > 0 && left <= 10);
  },
};
