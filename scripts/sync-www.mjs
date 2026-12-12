import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const WWW = path.join(ROOT, 'www');

const FILES = [
  'index.html',
  'manifest.json',
  'sw.js',
  'icon.svg',
  'privacy.html'
];

fs.rmSync(WWW, { recursive: true, force: true });
fs.mkdirSync(WWW, { recursive: true });

for (const file of FILES) {
  const src = path.join(ROOT, file);
  if (fs.existsSync(src)) {
    fs.copyFileSync(src, path.join(WWW, file));
  }
}

const iconsSrc = path.join(ROOT, 'icons');
const iconsDest = path.join(WWW, 'icons');
if (fs.existsSync(iconsSrc)) {
  fs.cpSync(iconsSrc, iconsDest, { recursive: true });
}

console.log('✅ Synced web app assets into www/ for Capacitor iOS.');
