#!/usr/bin/env node
/* Grund-Stylesheets für Schulplan Max aus den normalen Stylesheets ableiten.
   Max hat keine Schatten, größere Rundungen und die Schrift Figtree. Damit das auch auf Seiten gilt, die max.css nicht
   einzeln anfasst, werden css/app.css und css/studio.css hier umgerechnet und in app/src/max abgelegt.
   Aufruf: node tools/max-css.js  (läuft auch automatisch in tools/build-webapp.js --max) */
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..');
const SRC = path.join(ROOT, 'app/src/main/assets/www/css'), OUT = path.join(ROOT, 'app/src/max/assets/www/css');

// Teilen, ohne in Klammern oder Anführungszeichen zu trennen
function split(t, ch) {
  const out = []; let d = 0, q = '', s = 0;
  for (let i = 0; i < t.length; i++) {
    const c = t[i];
    if (q) { if (c === q) q = ''; continue; }
    if (c === '"' || c === "'") q = c; else if (c === '(') d++; else if (c === ')') d--; else if (c === ch && !d) { out.push(t.slice(s, i)); s = i + 1; }
  }
  out.push(t.slice(s));
  return out;
}
const radius = (v) => v.replace(/(\d*\.?\d+)px/g, (m, n) => { n = Number(n); return (n >= 900 ? n : n >= 22 ? 26 : n >= 17 ? 22 : n >= 13 ? 17 : n >= 10 ? 14 : n >= 7 ? 10 : n) + 'px'; });
const shadow = (v) => {
  const imp = /!important/.test(v) ? ' !important' : '';
  const keep = split(v.replace(/!important/, ''), ',').map((x) => x.trim()).filter((x) => /\binset\b/.test(x) ? !/inset 0 -?1px 0 var/.test(x) : /^0 0 0 /.test(x));
  return (keep.length ? keep.join(', ') : 'none') + imp;
};
function block(body) {
  const list = split(body, ';').map((x) => x.trim()).filter(Boolean);
  const acc = list.some((x) => /^background(-color)?\s*:\s*var\(--(accent|grad)\)/.test(x));
  return list.map((x) => {
    const i = x.indexOf(':'); if (i < 0) return x;
    const k = x.slice(0, i).trim(); let v = x.slice(i + 1).trim();
    if (/^border(-\w+-\w+)?-radius$/.test(k)) v = radius(v);
    else if (k === 'box-shadow') v = shadow(v);
    else if (k === '--r') v = '22px'; else if (k === '--r-sm') v = '14px';
    else if (/^--shadow/.test(k)) v = '0 0 #0000';
    else if (k === 'font-family' || k === 'font') v = v.replace(/"?Inter"?/g, 'Figtree');
    else if (k === 'color' && acc && /^#fff(fff)?\b/i.test(v)) v = v.replace(/^#fff(fff)?/i, 'var(--on-accent)');
    return `${k}: ${v}`;
  }).join('; ');
}
function convert(css) {
  css = css.replace(/\/\*[\s\S]*?\*\//g, '');
  css = css.replace(/@font-face\s*\{[^}]*\}/g, (m) => (/Inter/.test(m) ? '' : m));
  return css.replace(/([^{};]*)\{([^{}]*)\}/g, (m, sel, body) => `${sel}{ ${block(body)} }`).replace(/\n{2,}/g, '\n').trim() + '\n';
}
function run() {
  fs.mkdirSync(OUT, { recursive: true });
  for (const f of ['app.css', 'studio.css']) {
    const t = convert(fs.readFileSync(path.join(SRC, f), 'utf8'));
    fs.writeFileSync(path.join(OUT, f), `/* Automatisch erzeugt mit tools/max-css.js aus ${f} – nicht von Hand ändern */\n${t}`);
  }
}
module.exports = { run, convert };
if (require.main === module) { run(); console.log('Max-Stylesheets erzeugt'); }
