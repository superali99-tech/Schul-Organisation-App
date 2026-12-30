// Schreibt die Rechtstexte aus app/src/main/assets/www/js/legal.js in die Seiten der Website (docs/*.html).
// Aufruf: node tools/build-legal.js  –  nach jeder Änderung an legal.js
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..');
const { legalDocs } = require(path.join(root, 'app/src/main/assets/www/js/legal.js'));
const docs = legalDocs('web');
const pages = { terms: 'nutzungsbedingungen.html', privacy: 'datenschutz.html', agb: 'agb.html', agbpro: 'agb-pro.html', imprint: 'impressum.html' };
for (const [k, file] of Object.entries(pages)) {
  const f = path.join(root, 'docs', file), d = docs[k];
  let h = fs.readFileSync(f, 'utf8');
  const put = (re, val) => { if (!re.test(h)) throw new Error(`${file}: Stelle nicht gefunden: ${re}`); h = h.replace(re, (_, a, b) => a + val + b); };
  put(/(<div class="page-head">[\s\S]*?<h1>)[\s\S]*?(<\/h1>)/, d.title);
  put(/(<div class="page-head">[\s\S]*?<p class="lead">)[\s\S]*?(<\/p>)/, d.lead);
  if (/<nav class="toc"/.test(h)) put(/(<nav class="toc"[^>]*><strong>Inhalt<\/strong><ol>)[\s\S]*?(<\/ol><\/nav>)/, d.sections.map(([id, t]) => `<li><a href="#${id}">${t}</a></li>`).join(''));
  put(/(<article class="prose legal">)[\s\S]*?(<\/article>)/, d.sections.map(([id, t, x]) => `<section id="${id}"><h2>${t}</h2>${x}</section>`).join(''));
  fs.writeFileSync(f, h);
  console.log(`docs/${file}: ${d.sections.length} Abschnitte`);
}
