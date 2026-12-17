// Проверяет данные/карточки.json этого тома и пишет данные/отчёт.md.
// Запуск: node tools/cards-check.mjs
import fs from "node:fs";
import path from "node:path";

const GAME = { id: "pc", name: "Обратная совместимость" };
const ROOT = path.resolve(import.meta.dirname, "..");
const FILE = path.join(ROOT, "данные", "карточки.json");

const PRIORITIES = new Set(["P0", "P1", "P2"]);
const STATUSES = new Set(["stub", "verified", "estimate", "disputed"]);

const norm = (t) =>
  t.toLowerCase().replace(/ё/g, "е").replace(/[«»"'`.,:;!?()[\]{}—–-]/g, " ")
    .replace(/\s+/g, " ").trim();

const words = (t) => (t ? t.split(/\s+/).filter(Boolean).length : 0);

if (!fs.existsSync(FILE)) {
  console.error(`Нет ${FILE}. Сначала: node tools/build-cards.mjs`);
  process.exit(1);
}

const data = JSON.parse(fs.readFileSync(FILE, "utf8"));
const problems = [];
const ids = new Map();
const titles = new Map();

for (const card of data.cards) {
  if (!card.id) problems.push(`без id: ${card.title}`);
  if (ids.has(card.id)) problems.push(`дубль id: ${card.id}`);
  ids.set(card.id, card);

  const key = `${card.category}|${norm(card.title)}`;
  if (titles.has(key)) problems.push(`дубль в категории «${card.category}»: ${card.title}`);
  titles.set(key, card.title);

  if (!card.category) problems.push(`${card.id}: нет категории`);
  if (!PRIORITIES.has(card.priority)) problems.push(`${card.id}: приоритет ${card.priority}`);
  if (!STATUSES.has(card.status)) problems.push(`${card.id}: статус ${card.status}`);

  if (card.status === "stub") continue;

  for (const field of ["what", "who", "hook", "why"]) {
    if (!card[field]) problems.push(`${card.id}: пустое поле ${field}`);
  }
  if (!Array.isArray(card.sources) || card.sources.length < 2) {
    problems.push(`${card.id}: меньше двух источников`);
  } else {
    const urls = new Set();
    card.sources.forEach((source, index) => {
      const label = `${card.id}: источник ${index + 1}`;
      if (!source || typeof source.text !== "string" || !source.text.trim()) {
        problems.push(`${label}: пустое название`);
      }
      if (!source || typeof source.url !== "string" || !source.url.trim()) {
        problems.push(`${label}: нет ссылки (url)`);
      } else {
        try {
          const parsed = new URL(source.url);
          if (!/^https?:$/.test(parsed.protocol)) problems.push(`${label}: ссылка не http(s)`);
          else urls.add(parsed.href);
        } catch {
          problems.push(`${label}: некорректная ссылка (${source.url})`);
        }
      }
    });
    if (urls.size < 2) problems.push(`${card.id}: нужно минимум две разные рабочие ссылки`);
  }
  const w = words(`${card.what} ${card.who} ${card.hook} ${card.why}`);
  if (w < 30) problems.push(`${card.id}: слишком короткая (${w} слов)`);

  const blocks = Array.isArray(card.blocks) ? card.blocks : [];
  const artifacts = Array.isArray(card.artifacts) ? card.artifacts : [];
  if (!blocks.length && !artifacts.length) {
    problems.push(`${card.id}: нет профильных блоков или артефактов`);
  }
  for (const [bi, block] of blocks.entries()) {
    if (!block.title) problems.push(`${card.id}: блок ${bi + 1} без заголовка`);
    const hasContent = typeof block.content === "string" && block.content.trim().length > 0;
    const hasTable = Array.isArray(block.table) && block.table.length > 0;
    if (!hasContent && !hasTable) problems.push(`${card.id}: блок «${block.title || bi + 1}» пуст`);
    if (Array.isArray(block.table)) {
      for (const row of block.table) {
        if (!row.label || !row.value) problems.push(`${card.id}: блок «${block.title}» содержит строку без label/value`);
      }
    }
  }
  for (const [ai, artifact] of artifacts.entries()) {
    const label = `${card.id}: артефакт ${ai + 1}`;
    for (const field of ["type", "caption", "source", "author", "license"]) {
      if (!artifact[field]) problems.push(`${label} без поля ${field}`);
    }
    if (typeof artifact.allowed !== "boolean") problems.push(`${label} без флага allowed`);
    if (artifact.allowed === false) problems.push(`${label}: лицензия не подтверждена`);
    if (artifact.type === "table") {
      if (!Array.isArray(artifact.rows) || artifact.rows.length === 0) {
        problems.push(`${label}: таблица без строк`);
      } else {
        for (const row of artifact.rows) {
          if (!row.label || !row.value) problems.push(`${label}: строка таблицы без label/value`);
        }
      }
    }
    if (artifact.type === "code" && !(typeof artifact.content === "string" && artifact.content.trim())) {
      problems.push(`${label}: код без содержимого`);
    }
  }
}

const filled = data.cards.filter((c) => c.status !== "stub");
const byCategory = new Map();
const byPriority = new Map();

for (const card of data.cards) {
  byCategory.set(card.category, (byCategory.get(card.category) ?? 0) + 1);
  byPriority.set(card.priority, (byPriority.get(card.priority) ?? 0) + 1);
}

const pct = data.cards.length ? (filled.length / data.cards.length) * 100 : 0;

const lines = [
  `# Отчёт по карточкам · ${data.title}`,
  "",
  `Сгенерировано: ${new Date().toISOString().slice(0, 10)}`,
  "",
  `**Всего:** ${data.cards.length} · **Заполнено:** ${filled.length} (${pct.toFixed(1)}%) · **Проблем:** ${problems.length}`,
  "",
  "## По категориям",
  "",
  "| Категория | Всего | Заполнено |",
  "|---|---|---|",
  ...[...byCategory.entries()].map(([cat, n]) => {
    const f = data.cards.filter((c) => c.category === cat && c.status !== "stub").length;
    return `| ${cat} | ${n} | ${f} |`;
  }),
  "",
  "## По приоритетам",
  "",
  "| Приоритет | Всего | Заполнено |",
  "|---|---|---|",
  ...[...byPriority.entries()].sort().map(([p, n]) => {
    const f = data.cards.filter((c) => c.priority === p && c.status !== "stub").length;
    return `| ${p} | ${n} | ${f} |`;
  }),
  "",
  problems.length ? "## Проблемы" : "## Проблемы не найдены",
  "",
  ...problems.map((p) => `- ${p}`),
  ""
];

fs.writeFileSync(path.join(ROOT, "данные", "отчёт.md"), lines.join("\n"), "utf8");

console.log(`${data.title}: ${data.cards.length} карточек, заполнено ${filled.length} (${pct.toFixed(1)}%), проблем: ${problems.length}`);
for (const p of problems.slice(0, 10)) console.log(`  ! ${p}`);
console.log(problems.length ? "Проверка не пройдена." : "Проверка пройдена.");
process.exit(problems.length === 0 ? 0 : 1);
