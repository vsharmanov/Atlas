// Собирает данные/карточки.json для этого тома.
// Папка самодостаточна: запускать из корня проекта.
// Запуск: node tools/build-cards.mjs
import fs from "node:fs";
import path from "node:path";

const GAME = { id: "stor", name: "Битый бит" };
const ROOT = path.resolve(import.meta.dirname, "..");

const TRANSLIT = {
  а: "a", б: "b", в: "v", г: "g", д: "d", е: "e", ё: "e", ж: "zh", з: "z", и: "i",
  й: "y", к: "k", л: "l", м: "m", н: "n", о: "o", п: "p", р: "r", с: "s", т: "t",
  у: "u", ф: "f", х: "h", ц: "c", ч: "ch", ш: "sh", щ: "sch", ъ: "", ы: "y", ь: "",
  э: "e", ю: "yu", я: "ya"
};

function slug(text, prefix) {
  const base = [...text.toLowerCase()]
    .map((ch) => TRANSLIT[ch] ?? ch)
    .join("")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);
  return `${prefix}-${base || "item"}`;
}

function norm(text) {
  return text
    .toLowerCase()
    .replace(/ё/g, "е")
    .replace(/[«»"'`.,:;!?()[\]{}—–\-/]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

const stripParens = (text) => text.replace(/\([^)]*\)/g, " ").replace(/\s+/g, " ").trim();

const splitItems = (line) =>
  line.split("·").map((s) => s.trim().replace(/[.;]+$/, "").trim())
    .filter((s) => s && s.length <= 90);

function parseRegistry(md) {
  const items = [];
  let category = null;
  let group = null;
  let priority = "P2";

  for (const raw of md.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line) continue;

    const h2 = line.match(/^##\s+(?:\d+\.\s*)?(.+)$/);
    if (h2) { category = h2[1].split("—")[0].trim(); group = null; priority = "P2"; continue; }

    const h3 = line.match(/^###\s+(.+)$/);
    if (h3) {
      const heading = h3[1].trim();
      const p = heading.match(/P\d/);
      priority = p ? p[0] : "P2";
      group = heading.replace(/\s*\([^)]*\)\s*$/, "").trim();
      continue;
    }

    let body = line;
    let localGroup = group;
    let localPriority = priority;
    const bold = line.match(/^\*\*(.+?)\*\*\s*(.*)$/);
    if (bold) {
      const label = bold[1].replace(/[:.]$/, "").trim();
      if (/^(приоритет|легенда|правил|резерв|итого|всего|примечан|статус|формат|план|названо)/i.test(label)) continue;
      const p = label.match(/P\d/);
      if (p) localPriority = p[0];
      localGroup = label.replace(/\s*\([^)]*\)\s*$/, "").trim();
      body = bold[2];
      if (!body.includes("·")) continue;
    } else if (/^[|#>`]/.test(line) || /^[-*]\s/.test(line) || /^\d+\./.test(line)) {
      continue;
    }

    if (!body.includes("·")) continue;
    for (const title of splitItems(body)) items.push({ title, category, group: localGroup, priority: localPriority });
  }
  return items;
}

function parseCards(md) {
  const chunks = md.split(/^##\s+\d+\.\s+/m).slice(1);
  const cards = [];

  for (const chunk of chunks) {
    const nl = chunk.indexOf("\n");
    if (nl < 0) continue;
    const title = chunk.slice(0, nl).trim();
    const body = chunk.slice(nl + 1);

    const field = (label) => {
      const re = new RegExp(`\\*\\*${label}\\.\\*\\*\\s*([\\s\\S]*?)(?=\\n\\s*\\n|\\n\\*\\*|$)`);
      const m = body.match(re);
      return m ? m[1].replace(/\s+/g, " ").trim() : "";
    };

    const sourcesRaw = field("Источники");
    const sources = sourcesRaw
      ? sourcesRaw.split(";").map((s) => s.trim()).filter(Boolean)
          .map((s, i) => {
            const cleaned = s.replace(/\.$/, "").trim();
            const link = cleaned.match(/^\[(.+)\]\((https?:\/\/\S+)\)$/);
            return link
              ? { text: link[1].trim(), kind: i === 0 ? "primary" : "secondary", url: link[2].trim() }
              : { text: cleaned, kind: i === 0 ? "primary" : "secondary" };
          })
      : [];

    const statusRaw = field("Статус").toLowerCase();
    let status = "verified";
    if (/оценк|estimate|~/.test(statusRaw)) status = "estimate";
    if (/спорн|disputed/.test(statusRaw)) status = "disputed";

    cards.push({
      title,
      aliases: [title, stripParens(title), ...title.split("/").map((s) => s.trim())].filter(Boolean),
      what: field("Что это"),
      who: field("Когда и кто"),
      hook: field("Интересный факт"),
      why: field("Почему это интересно"),
      links: field("Связано с") ? field("Связано с").split(/[,;]/).map((s) => s.trim()).filter(Boolean) : [],
      sources,
      status
    });
  }
  return cards;
}

function score(regTitle, aliases) {
  const r = norm(regTitle);
  const rTokens = r.split(" ").filter(Boolean);
  for (const alias of aliases) {
    const a = norm(alias);
    if (!a) continue;
    if (a === r) return 3;
    const aTokens = a.split(" ").filter(Boolean);
    // короткие алиасы («CP» из «CP/M») не участвуют в частичном совпадении
    if (a.length >= 3 && (a.startsWith(r + " ") || r.startsWith(a + " "))) return 2;
    if (a.length >= 3 && (a.endsWith(" " + r) || r.endsWith(" " + a))) return 1.5;
    if (rTokens.length >= 2 && aTokens.length >= 2 && rTokens.every((tok) => aTokens.includes(tok))) return 1;
  }
  return 0;
}

const words = (t) => (t ? t.split(/\s+/).filter(Boolean).length : 0);

const registry = parseRegistry(fs.readFileSync(path.join(ROOT, "план-карточек.md"), "utf8"));
const fullCards = parseCards(fs.readFileSync(path.join(ROOT, "карточки-образцы.md"), "utf8"));
const extrasFile = path.join(ROOT, "данные", "артефакты.json");
const extrasData = fs.existsSync(extrasFile) ? JSON.parse(fs.readFileSync(extrasFile, "utf8")) : { items: {} };
const extras = extrasData.items ?? {};

// Три прохода: сначала точные совпадения, потом частичные. Иначе короткие
// названия вроде «CP/M» перехватывают «CP-67».
const used = new Set();
const assigned = new Map();

for (const threshold of [3, 2, 1.5, 1]) {
  for (const item of registry) {
    const key = item.category + "|" + item.title;
    if (assigned.has(key)) continue;
    let best = null;
    let bestScore = 0;
    for (const card of fullCards) {
      if (used.has(card.title)) continue;
      const s = score(item.title, card.aliases);
      if (s > bestScore) { best = card; bestScore = s; }
    }
    if (best && bestScore >= threshold) {
      assigned.set(key, best);
      used.add(best.title);
    }
  }
}

const seen = new Set();
const cards = [];

for (const item of registry) {
  let id = slug(item.title, GAME.id);
  let n = 2;
  while (seen.has(id)) id = `${slug(item.title, GAME.id)}-${n++}`;
  seen.add(id);

  const best = assigned.get(item.category + "|" + item.title) ?? null;
  const entry = {
    id,
    title: item.title,
    category: item.category,
    group: item.group,
    priority: item.priority,
    status: best ? best.status : "stub"
  };

  if (best) {
    Object.assign(entry, {
      what: best.what, who: best.who, hook: best.hook, why: best.why,
      links: best.links, sources: best.sources,
      words: words(`${best.what} ${best.who} ${best.hook} ${best.why}`)
    });
    const extra = extras[id];
    if (extra) {
      if (extra.type) entry.type = extra.type;
      if (Array.isArray(extra.blocks)) entry.blocks = extra.blocks;
      if (Array.isArray(extra.artifacts)) entry.artifacts = extra.artifacts;
    }
  }
  cards.push(entry);
}

const cardIds = new Set(cards.map((c) => c.id));
const unknownExtras = Object.keys(extras).filter((id) => !cardIds.has(id));
if (unknownExtras.length) {
  console.error(`В артефакты.json есть неизвестные id: ${unknownExtras.join(", ")}`);
  process.exit(1);
}
const orphans = fullCards.filter((c) => !used.has(c.title)).map((c) => c.title);
const outDir = path.join(ROOT, "данные");
fs.mkdirSync(outDir, { recursive: true });

const overridesPath = path.join(outDir, "приоритеты.json");
if (fs.existsSync(overridesPath)) {
  const overrides = JSON.parse(fs.readFileSync(overridesPath, "utf8"));
  for (const card of cards) {
    const priority = overrides[card.id] ?? overrides[card.title];
    if (priority === "P0" || priority === "P1" || priority === "P2") card.priority = priority;
  }
}

const filled = cards.filter((c) => c.status !== "stub").length;
fs.writeFileSync(
  path.join(outDir, "карточки.json"),
  JSON.stringify({ game: GAME.id, title: GAME.name, version: 1, total: cards.length, filled, cards }, null, 2) + "\n",
  "utf8"
);

console.log(`${GAME.name}: ${cards.length} карточек, заполнено ${filled} (${((filled / cards.length) * 100).toFixed(1)}%)`);
if (orphans.length) console.log(`  вне реестра: ${orphans.join(", ")}`);



