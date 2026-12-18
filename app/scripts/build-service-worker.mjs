import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const dist = path.join(root, 'dist');
const swPath = path.join(dist, 'sw.js');

if (!fs.existsSync(swPath)) {
  console.error(`Нет ${swPath}. Сначала выполните vite build.`);
  process.exit(1);
}

const files = [];
const walk = (dir) => {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full);
    else files.push(path.relative(dist, full).split(path.sep).join('/'));
  }
};
walk(dist);

const precache = files
  .filter((file) => file !== 'sw.js' && !file.endsWith('.map'))
  .sort();

const hash = crypto.createHash('sha256');
for (const file of precache) {
  hash.update(file);
  hash.update(fs.readFileSync(path.join(dist, file)));
}
const version = hash.digest('hex').slice(0, 12);

let sw = fs.readFileSync(swPath, 'utf8');
sw = sw.replaceAll('__CACHE_VERSION__', version);
sw = sw.replace('__PRECACHE_ASSETS__', JSON.stringify(precache));

if (sw.includes('__CACHE_VERSION__') || sw.includes('__PRECACHE_ASSETS__')) {
  console.error('Не удалось подставить precache в dist/sw.js');
  process.exit(1);
}

fs.writeFileSync(swPath, sw, 'utf8');
console.log(`Service worker: cache ${version}, precache ${precache.length} файлов`);
