#!/usr/bin/env node
// Проверяет полноту EN-контента в собранных данных и формирует отчёт покрытия.
// Запуск: node tools/en-coverage.mjs (из корня репозитория).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dataPath = path.join(root, 'app', 'src', 'data', 'volumes.json');
const metaPath = path.join(root, 'app', 'src', 'data', 'meta.json');
const reportJsonPath = path.join(root, 'content', 'en-coverage.json');
const reportMdPath = path.join(root, 'content', 'EN-ПОКРЫТИЕ.md');

const volumes = JSON.parse(fs.readFileSync(dataPath, 'utf8'));
const meta = fs.existsSync(metaPath) ? JSON.parse(fs.readFileSync(metaPath, 'utf8')) : null;
const CYR = /[\u0400-\u04FF]/;
const errors = [];
const isNonEmpty = (value) => typeof value === 'string' && value.trim().length > 0;

const NUM_PATTERN = String.raw`\d+(?:[ \u00a0]\d{3})*(?:[.,]\d+)?`;
const RU_UNITS = String.raw`тыс\.?|тысяч[а-яё]*|млн\.?|миллион[а-яё]*|млрд\.?|миллиард[а-яё]*`;
const EN_UNITS = String.raw`thousand|million|billion`;
let parityErrorCount = 0;

function parseNumberText(raw) {
  const s = raw.replace(/\u00a0/g, ' ').replace(/\s+/g, '').trim();
  if (/^\d{1,3}(,\d{3})+(\.\d+)?$/.test(s)) return Number(s.replace(/,/g, ''));
  if (/^\d{1,3}(\.\d{3})+(,\d+)?$/.test(s)) return Number(s.replace(/\./g, '').replace(',', '.'));
  if (/^\d+,\d+$/.test(s)) return Number(s.replace(',', '.'));
  if (/^\d+\.\d+$/.test(s)) return Number(s);
  return Number(s.replace(/[.,]/g, ''));
}

function ruMultiplier(unit) {
  const lower = unit.toLowerCase();
  if (lower.startsWith('млрд') || lower.startsWith('миллиард')) return 1e9;
  if (lower.startsWith('млн') || lower.startsWith('миллион')) return 1e6;
  return 1e3;
}

function expandRuMagnitudes(text) {
  let out = text.replace(new RegExp(`(${NUM_PATTERN})\\s*[–—-]\\s*(${NUM_PATTERN})\\s*(${RU_UNITS})`, 'gi'), (m, a, b, unit) => {
    const mult = ruMultiplier(unit);
    return ` (${Math.round(parseNumberText(a) * mult)}) (${Math.round(parseNumberText(b) * mult)}) `;
  });
  out = out.replace(new RegExp(`(${NUM_PATTERN})\\s*(${RU_UNITS})`, 'gi'), (m, num, unit) => ` (${Math.round(parseNumberText(num) * ruMultiplier(unit))}) `);
  return out;
}

function expandEnMagnitudes(text) {
  let out = text.replace(new RegExp(`(\\d+(?:[ \\u00a0,]\\d{3})*(?:\\.\\d+)?)\\s*[–—-]\\s*(\\d+(?:[ \\u00a0,]\\d{3})*(?:\\.\\d+)?)\\s*(${EN_UNITS})`, 'gi'), (m, a, b, unit) => {
    const lower = unit.toLowerCase();
    const mult = lower === 'billion' ? 1e9 : lower === 'million' ? 1e6 : 1e3;
    return ` (${Math.round(parseNumberText(a) * mult)}) (${Math.round(parseNumberText(b) * mult)}) `;
  });
  out = out.replace(new RegExp(`(\\d+(?:[ \\u00a0,]\\d{3})*(?:\\.\\d+)?)\\s*(${EN_UNITS})\\b`, 'gi'), (m, num, unit) => {
    const lower = unit.toLowerCase();
    const mult = lower === 'billion' ? 1e9 : lower === 'million' ? 1e6 : 1e3;
    return ` (${Math.round(parseNumberText(num) * mult)}) `;
  });
  return out;
}

function preprocessRu(text) {
  let out = expandRuMagnitudes(text);
  out = out.replace(/(?<!\d)(\d{1,2})[./](\d{1,2})[./](\d{4}|\d{2})(?!\d)/g, (m, d, mo, y) => {
    const day = Number(d), month = Number(mo);
    if (day < 1 || day > 31 || month < 1 || month > 12) return m;
    return ` (${d}) (${y}) `;
  });
  return out;
}

function variantsOf(raw) {
  const token = raw.replace(/\u00a0/g, ' ').trim();
  const noSpaces = token.replace(/\s+/g, '');
  const set = new Set();
  const trimDec = (s) => (s.includes('.') ? s.replace(/0+$/, '').replace(/\.$/, '') : s);
  if (/^\d{1,3}(,\d{3})+(\.\d+)?$/.test(noSpaces)) {
    set.add(trimDec(noSpaces.replace(/,/g, '')));
    return [...set];
  }
  if (/^\d{1,3}(\.\d{3})+(,\d+)?$/.test(noSpaces)) {
    set.add(trimDec(noSpaces.replace(/\./g, '').replace(',', '.')));
    return [...set];
  }
  if (/^\d+,\d+$/.test(noSpaces)) {
    const parts = noSpaces.split(',');
    set.add(trimDec(`${parts[0]}.${parts[1]}`));
    if (parts[0].length <= 3 && parts[1].length === 3) set.add(`${parts[0]}${parts[1]}`);
    return [...set];
  }
  if (/^\d+(?:\.\d+)+$/.test(noSpaces)) {
    const parts = noSpaces.split('.');
    if (parts.length === 2 && parts[0].length <= 3 && parts[1].length === 3) {
      set.add(`${parts[0]}${parts[1]}`);
      set.add(trimDec(noSpaces));
    } else {
      set.add(trimDec(noSpaces));
    }
    return [...set];
  }
  set.add(noSpaces);
  return [...set];
}

function numberTokens(text) {
  const out = [];
  const re = /\d+(?:[ \u00a0]\d{3})*(?:[.,]\d+)*/g;
  let m;
  while ((m = re.exec(text))) out.push({ raw: m[0], variants: variantsOf(m[0]) });
  return out;
}

function yearsOf(text) {
  return [...new Set(text.match(/(?<![$\d])(19\d{2}|20\d{2})(?!\d)/g) || [])].sort();
}

function parityText(parts) {
  return parts.filter(Boolean).join(' ');
}

function ruParityText(card) {
  const parts = [card.what, card.who, card.hook, card.why];
  for (const block of card.blocks || []) parts.push(block.title, block.content || '');
  for (const artifact of card.artifacts || []) {
    parts.push(artifact.caption, artifact.author || '', artifact.license || '', artifact.content || '');
    for (const row of artifact.rows || []) parts.push(row.label, row.value);
  }
  return parityText(parts);
}

function enParityText(en) {
  const parts = [en.what, en.who, en.hook, en.why];
  for (const block of en.blocks || []) parts.push(block.title || '', block.content || '');
  for (const artifact of en.artifacts || []) {
    parts.push(artifact.caption || '', artifact.author || '', artifact.license || '', artifact.content || '');
    for (const row of artifact.rows || []) parts.push(row.label || '', row.value || '');
  }
  return parityText(parts);
}

function matchNumbers(ruTokens, enTokens) {
  const pool = enTokens.map((t) => ({ ...t, used: false }));
  const missing = [];
  for (const rt of ruTokens) {
    const hit = pool.find((et) => !et.used && et.variants.some((v) => rt.variants.includes(v)));
    if (hit) hit.used = true;
    else missing.push(rt.raw);
  }
  return missing;
}

function checkFactParity(card, where) {
  if (!card.en) return;
  const before = errors.length;
  const ru = preprocessRu(ruParityText(card));
  const en = expandEnMagnitudes(enParityText(card.en));
  const missing = matchNumbers(numberTokens(ru), numberTokens(en));
  if (missing.length) errors.push(`${where}: факт-паритет RU→EN — в EN отсутствуют числа/даты из RU: ${missing.join(', ')}`);
  const ruY = yearsOf(ru);
  const enY = yearsOf(en);
  const missY = ruY.filter((y) => !enY.includes(y));
  const extraY = enY.filter((y) => !ruY.includes(y));
  if (missY.length) errors.push(`${where}: факт-паритет RU→EN — в EN отсутствуют годы из RU: ${missY.join(', ')}`);
  if (extraY.length) errors.push(`${where}: факт-паритет RU↔EN — в EN есть годы, которых нет в RU: ${extraY.join(', ')}`);
  parityErrorCount += errors.length - before;
}

function checkText(value, where, required = true) {
  if (value === undefined || value === null) {
    if (required) errors.push(`${where}: отсутствует текст`);
    return;
  }
  if (typeof value !== 'string') {
    errors.push(`${where}: ожидается строка`);
    return;
  }
  if (required && !value.trim()) errors.push(`${where}: пустая строка`);
}

function checkStringArray(actual, expectedLength, where) {
  if (!Array.isArray(actual)) {
    errors.push(`${where}: ожидается массив`);
    return;
  }
  if (actual.length !== expectedLength) {
    errors.push(`${where}: длина ${actual.length}, ожидалось ${expectedLength}`);
  }
  actual.forEach((item, index) => checkText(item, `${where}[${index}]`));
}

function checkRows(actual, ruRows, where) {
  if (!Array.isArray(actual)) {
    errors.push(`${where}: ожидается массив строк`);
    return;
  }
  if (actual.length !== ruRows.length) {
    errors.push(`${where}: строк ${actual.length}, ожидалось ${ruRows.length}`);
  }
  actual.forEach((row, index) => {
    checkText(row?.label, `${where}[${index}].label`);
    checkText(row?.value, `${where}[${index}].value`);
  });
}

function checkArticle(card, where) {
  const en = card.en;
  if (card.status === 'stub') {
    if (en) errors.push(`${where}: заглушка не должна иметь EN-перевод`);
    return;
  }
  if (!en) {
    errors.push(`${where}: нет EN-перевода`);
    return;
  }
  checkText(en.title, `${where}.title`);
  checkText(en.what, `${where}.what`);
  checkText(en.who, `${where}.who`);
  checkText(en.hook, `${where}.hook`);
  checkText(en.why, `${where}.why`);

  checkStringArray(en.links, (card.links || []).length, `${where}.links`);
  checkStringArray(en.sources, (card.sources || []).length, `${where}.sources`);

  const ruBlocks = card.blocks || [];
  const enBlocks = en.blocks || [];
  if (ruBlocks.length && !Array.isArray(en.blocks)) {
    errors.push(`${where}.blocks: ожидается массив из ${ruBlocks.length} блоков`);
  } else if (ruBlocks.length || enBlocks.length) {
    if (enBlocks.length !== ruBlocks.length) {
      errors.push(`${where}.blocks: блоков ${enBlocks.length}, ожидалось ${ruBlocks.length}`);
    }
    ruBlocks.forEach((ruBlock, index) => {
      const block = enBlocks[index];
      const pathBlock = `${where}.blocks[${index}]`;
      if (!block) {
        errors.push(`${pathBlock}: отсутствует блок`);
        return;
      }
      checkText(block.title, `${pathBlock}.title`);
      if (ruBlock.content) checkText(block.content, `${pathBlock}.content`);
      if (ruBlock.table) checkRows(block.table, ruBlock.table, `${pathBlock}.table`);
    });
  }

  const ruArtifacts = card.artifacts || [];
  const enArtifacts = en.artifacts || [];
  if (ruArtifacts.length && !Array.isArray(en.artifacts)) {
    errors.push(`${where}.artifacts: ожидается массив из ${ruArtifacts.length} артефактов`);
  } else if (ruArtifacts.length || enArtifacts.length) {
    if (enArtifacts.length !== ruArtifacts.length) {
      errors.push(`${where}.artifacts: артефактов ${enArtifacts.length}, ожидалось ${ruArtifacts.length}`);
    }
    ruArtifacts.forEach((ruArtifact, index) => {
      const artifact = enArtifacts[index];
      const pathArtifact = `${where}.artifacts[${index}]`;
      if (!artifact) {
        errors.push(`${pathArtifact}: отсутствует артефакт`);
        return;
      }
      checkText(artifact.caption, `${pathArtifact}.caption`);
      if (ruArtifact.rows) checkRows(artifact.rows, ruArtifact.rows, `${pathArtifact}.rows`);
      if (ruArtifact.content) checkText(artifact.content, `${pathArtifact}.content`);
      if (ruArtifact.source) checkText(artifact.source, `${pathArtifact}.source`);
      if (ruArtifact.author) checkText(artifact.author, `${pathArtifact}.author`);
      if (ruArtifact.license) checkText(artifact.license, `${pathArtifact}.license`);
    });
  }
}

function checkVolumeMeta(volume, where) {
  const en = volume.en;
  if (!en) {
    errors.push(`${where}: нет EN-метаданных тома`);
    return false;
  }
  checkText(en.title, `${where}.title`);
  checkText(en.subtitle, `${where}.subtitle`);
  checkText(en.one, `${where}.one`);
  checkText(en.metaphor, `${where}.metaphor`);
  checkText(en.stand, `${where}.stand`);
  checkText(en.artifactHint, `${where}.artifactHint`);

  const categories = [...new Set(volume.cards.map((card) => card.category))];
  if (!en.categories || typeof en.categories !== 'object') {
    errors.push(`${where}.categories: отсутствует словарь категорий`);
  } else {
    for (const category of categories) checkText(en.categories[category], `${where}.categories["${category}"]`);
    for (const key of Object.keys(en.categories)) {
      if (!categories.includes(key)) errors.push(`${where}.categories: лишняя категория "${key}"`);
    }
  }

  if (!en.chapters || typeof en.chapters !== 'object') {
    errors.push(`${where}.chapters: отсутствует словарь глав`);
  } else {
    for (const chapter of volume.chapters || []) {
      const translated = en.chapters[chapter.id];
      if (!translated) {
        errors.push(`${where}.chapters["${chapter.id}"]: нет перевода главы`);
        continue;
      }
      checkText(translated.title, `${where}.chapters["${chapter.id}"].title`);
      checkText(translated.summary, `${where}.chapters["${chapter.id}"].summary`, Boolean((chapter.summary || '').trim()));
    }
    for (const key of Object.keys(en.chapters)) {
      if (!(volume.chapters || []).some((chapter) => chapter.id === key)) errors.push(`${where}.chapters: лишняя глава "${key}"`);
    }
  }

  if (!en.routes || typeof en.routes !== 'object') {
    errors.push(`${where}.routes: отсутствует словарь маршрутов`);
  } else {
    for (const route of volume.routes || []) {
      const translated = en.routes[route.id];
      if (!translated) {
        errors.push(`${where}.routes["${route.id}"]: нет перевода маршрута`);
        continue;
      }
      checkText(translated.title, `${where}.routes["${route.id}"].title`);
      checkText(translated.summary, `${where}.routes["${route.id}"].summary`, Boolean((route.summary || '').trim()));
    }
    for (const key of Object.keys(en.routes)) {
      if (!(volume.routes || []).some((route) => route.id === key)) errors.push(`${where}.routes: лишний маршрут "${key}"`);
    }
  }

  if (volume.standMeta) {
    if (!en.standMeta || typeof en.standMeta !== 'object') {
      errors.push(`${where}.standMeta: нет перевода стенда`);
    } else {
      checkText(en.standMeta.title, `${where}.standMeta.title`);
      checkText(en.standMeta.summary, `${where}.standMeta.summary`, Boolean((volume.standMeta.summary || '').trim()));
      const effects = volume.standMeta.effects || [];
      const enEffects = en.standMeta.effects || {};
      for (const effect of effects) {
        const translated = enEffects[effect.id];
        if (!translated) {
          errors.push(`${where}.standMeta.effects["${effect.id}"]: нет перевода эффекта`);
          continue;
        }
        checkText(translated.title, `${where}.standMeta.effects["${effect.id}"].title`);
        checkText(translated.description, `${where}.standMeta.effects["${effect.id}"].description`, Boolean((effect.description || '').trim()));
      }
      for (const key of Object.keys(enEffects)) {
        if (!effects.some((effect) => effect.id === key)) errors.push(`${where}.standMeta.effects: лишний эффект "${key}"`);
      }
    }
  }
  return true;
}

function scanCyrillic(value, where) {
  if (typeof value === 'string') {
    if (CYR.test(value)) errors.push(`${where}: содержит кириллицу («${value.slice(0, 48)}…»)`);
    return;
  }
  if (Array.isArray(value)) {
    value.forEach((item, index) => scanCyrillic(item, `${where}[${index}]`));
    return;
  }
  if (value && typeof value === 'object') {
    for (const [key, item] of Object.entries(value)) scanCyrillic(item, `${where}.${key}`);
  }
}

const volumeReports = [];
let translatedTotal = 0;
let filledTotal = 0;
let stubTotal = 0;

for (const volume of volumes) {
  const where = `том ${volume.num} (${volume.dir})`;
  const filledCards = volume.cards.filter((card) => card.status !== 'stub');
  const stubCards = volume.cards.filter((card) => card.status === 'stub');
  const translated = filledCards.filter((card) => card.en).length;
  const metaOk = checkVolumeMeta(volume, `${where}.en`);
  for (const card of filledCards) {
    checkArticle(card, `${where}.card[${card.id}]`);
    checkFactParity(card, `${where}.card[${card.id}]`);
  }
  if (volume.en) scanCyrillic(volume.en, `${where}.en`);
  for (const card of filledCards) {
    if (card.en) scanCyrillic(card.en, `${where}.card[${card.id}].en`);
  }
  translatedTotal += translated;
  filledTotal += filledCards.length;
  stubTotal += stubCards.length;
  volumeReports.push({
    num: volume.num,
    dir: volume.dir,
    articles: volume.cards.length,
    filled: filledCards.length,
    translated,
    partial: filledCards.length - translated,
    fallbackStubs: stubCards.length,
    chapters: (volume.chapters || []).length,
    routes: (volume.routes || []).length,
    categories: [...new Set(volume.cards.map((card) => card.category))].length,
    standEffects: volume.standMeta?.effects?.length || 0,
    metaOk
  });
}

if (meta && typeof meta.enArticles === 'number' && meta.enArticles !== translatedTotal) {
  errors.push(`meta.json: enArticles=${meta.enArticles}, фактически переведено ${translatedTotal}`);
}

const ok = errors.length === 0;
const report = {
  schema: 1,
  source: 'app/src/data/volumes.json',
  rule: 'Каждая заполненная статья либо переведена целиком (title, what, who, hook, why, links, sources, blocks, artifacts), либо не имеет EN (fallback RU с пометкой); частичный перевод недопустим. Заглушки EN не имеют. Факт-паритет: все числа, даты и годы из RU-текста (поля, блоки, артефакты) присутствуют в EN-переводе; новых годов в EN быть не должно.',
  totals: {
    volumes: volumes.length,
    articles: volumeReports.reduce((sum, item) => sum + item.articles, 0),
    filled: filledTotal,
    translated: translatedTotal,
    partial: filledTotal - translatedTotal,
    fallbackStubs: stubTotal,
    volumeMetaOk: volumeReports.filter((item) => item.metaOk).length,
    factParityErrors: parityErrorCount
  },
  ok,
  errors,
  volumes: volumeReports
};
fs.mkdirSync(path.dirname(reportJsonPath), { recursive: true });
fs.writeFileSync(reportJsonPath, JSON.stringify(report, null, 2) + '\n', 'utf8');

const mdLines = [
  '# EN-покрытие · «Атлас»',
  '',
  'Отчёт формируется скриптом `tools/en-coverage.mjs` из `app/src/data/volumes.json`; запускается в `npm run check` (`npm run en`).',
  '',
  'Правило: каждая заполненная статья переведена целиком (`title`, `what`, `who`, `hook`, `why`, `links`, `sources`, `blocks`, `artifacts`), либо показывается русский оригинал с пометкой RU (fallback); частичный перевод запрещён. Заглушки на английский не переводятся и показываются на русском с пометкой RU. Факт-паритет: все числа, даты и годы из RU-текста присутствуют в EN-переводе; новых годов в EN нет (числа-слова вроде «2D/3D» и «20th» в RU-тексте словами допустимы только как перевод RU-слов).',
  '',
  `**Итог:** переведено ${translatedTotal} из ${filledTotal} заполненных статей; частичных переводов — ${filledTotal - translatedTotal}; заглушек с fallback RU — ${stubTotal}; метаданные томов — ${volumeReports.filter((item) => item.metaOk).length} из ${volumes.length}; ошибок факт-паритета чисел/дат RU↔EN — ${parityErrorCount}; проверка — ${ok ? 'OK' : 'ОШИБКИ'}.`,
  '',
  '| Том | Заполнено | Переведено | Частично | Заглушки (RU-fallback) | Главы | Маршруты | Категории | Эффекты стенда | Метаданные |',
  '|---|---:|---:|---:|---:|---:|---:|---:|---:|---|',
  ...volumeReports.map((item) => `| ${item.num} ${item.dir} | ${item.filled} | ${item.translated} | ${item.partial} | ${item.fallbackStubs} | ${item.chapters} | ${item.routes} | ${item.categories} | ${item.standEffects} | ${item.metaOk ? 'OK' : 'нет'} |`),
  ''
];
if (!ok) {
  mdLines.push(`## Ошибки проверки (${errors.length})`, '', ...errors.slice(0, 80).map((message) => `- ${message}`), '');
}
fs.writeFileSync(reportMdPath, mdLines.join('\n'), 'utf8');

for (const item of volumeReports) {
  console.log(`том ${item.num}: статьи ${item.translated}/${item.filled}, главы ${item.chapters}, маршруты ${item.routes}, категории ${item.categories}, эффекты стенда ${item.standEffects}, метаданные ${item.metaOk ? 'OK' : 'НЕТ'}`);
}
console.log(`EN-покрытие: ${translatedTotal}/${filledTotal} заполненных статей, частичных ${filledTotal - translatedTotal}, заглушек RU-fallback ${stubTotal}, ошибок факт-паритета ${parityErrorCount}, всего ошибок ${errors.length}`);
if (!ok) {
  for (const message of errors.slice(0, 40)) console.error(`ERROR ${message}`);
  if (errors.length > 40) console.error(`… ещё ${errors.length - 40} ошибок`);
  process.exit(1);
}
