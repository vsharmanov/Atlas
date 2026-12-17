#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const argValue = (name, fallback = null) => {
  const index = args.indexOf(name);
  return index >= 0 && args[index + 1] ? args[index + 1] : fallback;
};
const TIMEOUT_MS = Number(argValue('--timeout', process.env.LINK_CHECK_TIMEOUT_MS || '15000')) || 15000;
const CONCURRENCY = Math.max(1, Number(argValue('--concurrency', process.env.LINK_CHECK_CONCURRENCY || '10')) || 10);
const LIMIT = Number(argValue('--limit', '0')) || 0;
const FILTER = argValue('--filter', '');
const REPORT_PATH = argValue('--report', null);
const PROGRESS = args.includes('--progress');

const BOT_PROTECTED_HOSTS = [
  'amturing.acm.org',
  'arstechnica.com',
  'atari.com',
  'demozoo.org',
  'dl.acm.org',
  'fidoalliance.org',
  'law.justia.com',
  'omdia.tech.informa.com',
  'webstore.ansi.org',
  'www.britannica.com',
  'www.gematsu.com',
  'www.idsoftware.com',
  'www.iso.org',
  'www.jedec.org',
  'www.loc.gov',
  'www.nanog.org',
  'www.w3.org',
  'zuse.zib.de'
];

const isBotProtected = (url) => {
  let host;
  try {
    host = new URL(url).hostname.toLowerCase();
  } catch {
    return false;
  }
  return BOT_PROTECTED_HOSTS.some((allowed) => host === allowed || host.endsWith(`.${allowed}`));
};

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function loadLinks() {
  const volumes = fs.readdirSync(ROOT)
    .filter((name) => /^\d{2}-/.test(name) && fs.statSync(path.join(ROOT, name)).isDirectory())
    .sort();
  const byUrl = new Map();
  let cards = 0;
  for (const volume of volumes) {
    const file = path.join(ROOT, volume, 'данные', 'карточки.json');
    if (!fs.existsSync(file)) continue;
    const data = JSON.parse(fs.readFileSync(file, 'utf8'));
    for (const card of data.cards || []) {
      if (card.status === 'stub') continue;
      cards++;
      for (const source of card.sources || []) {
        const url = typeof source.url === 'string' ? source.url.trim() : '';
        if (!url) continue;
        if (!byUrl.has(url)) byUrl.set(url, []);
        byUrl.get(url).push(`${volume}: ${card.title}`);
      }
    }
  }
  let links = [...byUrl.entries()].map(([url, usedBy]) => ({ url, usedBy }));
  if (FILTER) links = links.filter((link) => link.url.includes(FILTER));
  if (LIMIT > 0) links = links.slice(0, LIMIT);
  return { links, cards, totalUnique: byUrl.size };
}

async function checkOne(link) {
  const usedBy = link.usedBy;
  for (let attempt = 1; attempt <= 3; attempt++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
    try {
      const response = await fetch(link.url, {
        method: 'GET',
        redirect: 'follow',
        signal: controller.signal,
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36',
          Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
          'Accept-Language': 'ru-RU,ru;q=0.9,en;q=0.8'
        }
      });
      const status = response.status;
      const finalUrl = response.url || link.url;
      if (response.body) {
        void response.body.cancel().catch(() => {});
      }
      clearTimeout(timer);
      if (status >= 200 && status < 400) {
        return { url: link.url, usedBy, kind: 'ok', status, finalUrl };
      }
      if ((status === 403 || status === 405) && (isBotProtected(link.url) || isBotProtected(finalUrl))) {
        return { url: link.url, usedBy, kind: 'bot', status, finalUrl };
      }
      if (status === 429) {
        return { url: link.url, usedBy, kind: 'rate', status, finalUrl };
      }
      if (status >= 500 && attempt < 3) {
        await sleep(1000 * attempt);
        continue;
      }
      return { url: link.url, usedBy, kind: 'fail', status, finalUrl };
    } catch (error) {
      clearTimeout(timer);
      if (attempt < 3) {
        await sleep(1000 * attempt);
        continue;
      }
      const message = error && error.name === 'AbortError'
        ? `timeout ${TIMEOUT_MS} ms`
        : `${error.name}: ${error.message}`;
      return { url: link.url, usedBy, kind: 'fail', error: message, status: null, finalUrl: null };
    }
  }
  return { url: link.url, usedBy, kind: 'fail', error: 'unknown error', status: null, finalUrl: null };
}

const { links, cards, totalUnique } = loadLinks();
const results = new Array(links.length);
let cursor = 0;
let completed = 0;
if (PROGRESS) console.error(`Ссылок к проверке: ${links.length} (уникальных в каталоге: ${totalUnique})`);
await Promise.all(Array.from({ length: Math.min(CONCURRENCY, links.length) }, async () => {
  while (cursor < links.length) {
    const index = cursor++;
    results[index] = await checkOne(links[index]);
    completed++;
    if (PROGRESS && (completed % 20 === 0 || completed === links.length)) {
      console.error(`Проверено ${completed}/${links.length}`);
    }
  }
}));

const ok = results.filter((r) => r.kind === 'ok');
const bot = results.filter((r) => r.kind === 'bot');
const rate = results.filter((r) => r.kind === 'rate');
const failed = results.filter((r) => r.kind === 'fail');
const warnings = [...bot, ...rate];

const lines = [
  '# Проверка ссылок на источники',
  '',
  `Дата: ${new Date().toISOString()}`,
  `Проверено карточек: ${cards} · уникальных URL: ${totalUnique}${LIMIT > 0 ? ` · проверено из-за --limit: ${results.length}` : ''}`,
  `Итог: OK — ${ok.length}, предупреждений — ${warnings.length}, ошибок — ${failed.length}`,
  '',
  '## Ошибки',
  '',
  ...(failed.length ? failed.map((r) => {
    const status = r.status ? `HTTP ${r.status}` : r.error;
    return `- ${status} — <${r.url}>${r.finalUrl && r.finalUrl !== r.url ? ` → <${r.finalUrl}>` : ''} (${r.usedBy.join('; ')})`;
  }) : ['Ошибок нет.']),
  '',
  '## Предупреждения (бот-защита или лимит запросов)',
  '',
  ...(warnings.length ? warnings.map((r) => {
    const reason = r.kind === 'bot' ? 'бот-защита, host в разрешённом списке' : 'лимит запросов (HTTP 429)';
    return `- HTTP ${r.status} — ${reason} — <${r.url}>${r.finalUrl && r.finalUrl !== r.url ? ` → <${r.finalUrl}>` : ''} (${r.usedBy.join('; ')})`;
  }) : ['Предупреждений нет.']),
  ''
];
const report = lines.join('\n');
if (REPORT_PATH) fs.writeFileSync(path.resolve(process.cwd(), REPORT_PATH), report, 'utf8');

console.log(`Проверка ссылок: карточек ${cards}, уникальных URL ${totalUnique}; OK ${ok.length}, предупреждений ${warnings.length}, ошибок ${failed.length}.`);
for (const item of failed.slice(0, 15)) {
  console.log(`  FAIL ${item.status ? `HTTP ${item.status}` : item.error}: ${item.url}`);
}
for (const item of warnings.slice(0, 8)) {
  console.log(`  WARN HTTP ${item.status}: ${item.url}`);
}
if (REPORT_PATH) console.log(`Отчёт: ${path.resolve(process.cwd(), REPORT_PATH)}`);
process.exit(failed.length ? 1 : 0);
