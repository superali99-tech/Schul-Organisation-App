// Baut den Windows-Installer von Schulplan Max. Gleiche Hülle wie Schulplan, aber eigenes Programm:
// eigener Name, eigenes Symbol, eigene Daten und eigene Updates (release/version-max.json).
// Aufruf: npm run dist-max   (nur entpackt, zum Ausprobieren: node scripts/build-max.js --dir)
const { execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..');
const run = (cmd, args) => execFileSync(cmd, args, { cwd: root, stdio: 'inherit' });

run('node', ['scripts/copy-www.js', '--max']);
const b = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8')).build;
Object.assign(b, {
  appId: 'app.schulorga.lehrer.max.desktop',
  productName: 'Schulplan Max',
  directories: { output: 'dist-max', buildResources: 'build' },
  files: ['main.js', 'preload.js', 'package.json', { from: 'build/max', to: 'build', filter: ['icon.png'] }],
  extraResources: [{ from: 'www-max', to: 'www' }],
  extraMetadata: { name: 'schulplan-max', productName: 'Schulplan Max', description: 'Schulplan Max – die Oberklasse von Schulplan für Lehrkräfte' },
});
Object.assign(b.win, { icon: 'build/max/icon.ico' });
Object.assign(b.nsis, { shortcutName: 'Schulplan Max', uninstallDisplayName: 'Schulplan Max', installerIcon: 'build/max/icon.ico', uninstallerIcon: 'build/max/icon.ico', artifactName: 'Schulplan-Max-Setup.${ext}' });
delete b.mac; delete b.linux; delete b.deb; delete b.appImage;
const conf = path.join(root, 'www-max', '..', 'builder-max.json');
fs.writeFileSync(conf, JSON.stringify(b, null, 2));
try { run(path.join(root, 'node_modules', '.bin', 'electron-builder'), ['--config', 'builder-max.json', ...(process.argv.includes('--dir') ? ['--dir', '--linux'] : ['--win', 'nsis']), '--x64']); } finally { fs.rmSync(conf, { force: true }); }
