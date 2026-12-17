#!/usr/bin/env node
// Собирает версионированный контент-пакет для приложения из app/src/data/volumes.json.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const volumes = JSON.parse(fs.readFileSync(path.join(root, 'app', 'src', 'data', 'volumes.json'), 'utf8'));
const meta = JSON.parse(fs.readFileSync(path.join(root, 'app', 'src', 'data', 'meta.json'), 'utf8'));
if (volumes.length !== 11) throw new Error(`Ожидалось 11 томов, получено ${volumes.length}`);
const version = meta.contentVersion || '2026-12-17';
const schema = 1;
const checksum = crypto
  .createHash('sha256')
  .update(JSON.stringify({ schema, version, volumes }))
  .digest('hex');
const pack = {
  schema,
  version,
  createdAt: new Date().toISOString(),
  checksum,
  volumes
};
const outDir = path.join(root, 'content');
fs.mkdirSync(outDir, { recursive: true });
const fileName = `atlas-content-${version}.json`;
const filePath = path.join(outDir, fileName);
fs.writeFileSync(filePath, JSON.stringify(pack), 'utf8');
const manifest = {
  schema,
  version,
  checksum,
  file: fileName,
  createdAt: pack.createdAt,
  volumes: volumes.length,
  articles: volumes.reduce((sum, v) => sum + v.cards.length, 0),
  filled: volumes.reduce((sum, v) => sum + v.cards.filter((c) => c.status !== 'stub').length, 0)
};
fs.writeFileSync(path.join(outDir, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n', 'utf8');
console.log(`content pack: content/${fileName} (${volumes.length} томов, ${manifest.articles} статей, ${manifest.filled} заполнено, sha256 ${checksum.slice(0, 12)}…)`);
