// Собирает данные для приложения «Атлас» из существующего прототипа и томов.
// Запуск: node scripts/build-data.mjs (из папки app/)
import fs from 'node:fs';
import path from 'node:path';

const appRoot = path.resolve(import.meta.dirname, '..');
const projectRoot = path.resolve(appRoot, '..');
const prototypePath = path.join(projectRoot, 'энциклопедии-прототип.html');
const prototype = fs.readFileSync(prototypePath, 'utf8');
const match = prototype.match(/const VOLS = (\[[\s\S]*?\]);\s*const app/);
if (!match) throw new Error('Не найдено const VOLS в энциклопедии-прототип.html');
const rawVolumes = JSON.parse(match[1]);

const artifactHints = {
  '01': 'Фото/рендер машины, экран BIOS/POST, таблица характеристик и блок «Что умел»; для компонентов — фото/схема и параметры; для программ и языков — скриншот или пример кода.',
  '02': 'Скриншот загрузки/рабочего стола/установщика или реконструкция, окно «О программе», таблица версии/ядра/требований/лицензии, блок возможностей, ключевые команды/API.',
  '03': 'Пример кода (каноническая программа и характерная идиома), парадигма и типизация, модель памяти/компиляции, таблица версий и реализаций, блок особенностей и возможностей.',
  '04': 'Лицензированный ключевой визуал или собственная съёмка/кадр, таблица (жанр, платформы, разработчик, издатель, год, версии), блок «Обещание против факта», управление и особенности.',
  '05': 'Фото/схема консоли, экран меню/BIOS или рендер, таблица характеристик (CPU/GPU, ОЗУ, носитель, разрешение, звук, порты, цена, продажи), ревизии и периферия.',
  '06': 'Собственная схема маршрута/инкапсуляции/топологии, структура заголовка или пакета, порт/уровень/стандарт, таблица параметров, пример конфигурации/команды/обмена.',
  '07': 'Схема/ER-диаграмма или модель данных, пример SQL/запроса/консоли, таблица гарантий (ACID/изоляция/репликация/масштабирование), версия и лицензия.',
  '08': 'Схема архитектуры/обучения или график, формула/псевдокод, пример входа-выхода, датасет/бенчмарк с датой и метрикой, таблица параметров и ограничения.',
  '09': 'Собственная схема поверхности атаки/инцидента/защиты, класс уязвимости (CWE), CVE/год/затронутые версии, хронология, последствия и контрмеры; без инструкций атаки.',
  '10': 'Фото/схема носителя или устройства, таблица (ёмкость, скорость, интерфейс, форм-фактор, ресурс/срок жизни, год, цена), стандарт/формат, пример утилиты или график деградации.',
  '11': 'Собственный кадр/рендер или разрешённая съёмка с подписью (группа, платформа, год), таблица (платформа, лимит размера, группа, год, компо/место), технический разбор эффекта.'
};

function parseRoutes(volumeDir, cards) {
  let md = '';
  try {
    md = fs.readFileSync(path.join(projectRoot, volumeDir, 'концепция.md'), 'utf8');
  } catch {
    md = '';
  }
  const section = md.match(/## 6\. Маршруты изучения\s*\n([\s\S]*?)(?=\n## |$)/);
  let titles = [];
  if (section) {
    titles = section[1]
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter((line) => line.startsWith('- '))
      .map((line) => {
        const raw = line.slice(2).trim();
        const quoted = raw.match(/^[«"](.+?)[»"]\s*$/);
        return (quoted ? quoted[1] : raw).replace(/[.;]$/, '').trim();
      })
      .filter(Boolean);
  }
  if (!titles.length) titles = ['С чего начать', 'Ключевые экспонаты', 'Наследие'];
  const ready = cards.filter((c) => c.st !== 'stub');
  const pool = ready.length >= 3 ? ready : cards;
  return titles.slice(0, 5).map((title, routeIndex) => {
    const count = Math.min(5, pool.length);
    const steps = [];
    for (let k = 0; k < count; k++) {
      const card = pool[(routeIndex * 3 + k) % pool.length];
      if (card && !steps.includes(card.i)) steps.push(card.i);
    }
    return { id: `route-${routeIndex + 1}`, title, steps };
  });
}

function loadCatalog(volumeDir) {
  try {
    const data = JSON.parse(fs.readFileSync(path.join(projectRoot, volumeDir, 'данные', 'карточки.json'), 'utf8'));
    const list = Array.isArray(data) ? data : data.cards || [];
    return new Map(list.map((c) => [c.id, c]));
  } catch {
    return new Map();
  }
}

function fallbackChapters(titles, cards) {
  const list = Array.isArray(titles) && titles.length ? titles : ['Глава 1'];
  return list.map((rawTitle, index) => {
    const start = Math.floor((index * cards.length) / list.length);
    const end = Math.floor(((index + 1) * cards.length) / list.length);
    return {
      id: `chapter-${index + 1}`,
      title: String(rawTitle),
      summary: '',
      keyArticles: [],
      articleIds: cards.slice(start, end).map((c) => c.id)
    };
  });
}

function loadPilotMeta(volumeDir, cards) {
  const metaPath = path.join(projectRoot, volumeDir, 'данные', 'пилот.json');
  if (!fs.existsSync(metaPath)) return null;
  const pilot = JSON.parse(fs.readFileSync(metaPath, 'utf8'));
  const byId = new Map(cards.map((c) => [c.id, c]));
  const checkIdList = (ids, context) => {
    const seen = new Set();
    return (ids || []).filter((id) => {
      if (!byId.has(id)) throw new Error(`${volumeDir}: ${context} — статья «${id}» не найдена в каталоге`);
      if (seen.has(id)) return false;
      seen.add(id);
      return true;
    });
  };

  const assigned = new Map();
  const chapters = (pilot.chapters || []).map((ch, index) => {
    const articleIds = [];
    const explicitIds = Array.isArray(ch.articleIds) && ch.articleIds.length
      ? checkIdList(ch.articleIds, `Глава «${ch.title}»`)
      : null;
    if (explicitIds) {
      for (const id of explicitIds) {
        if (assigned.has(id)) {
          const owner = assigned.get(id);
          throw new Error(`${volumeDir}: статья «${id}» попала в две главы (${owner} и ${ch.title})`);
        }
        assigned.set(id, ch.title);
        articleIds.push(id);
      }
    } else {
      const filters = ch.filters || [];
      for (const card of cards) {
        const matches = filters.some((f) => f.category === card.category && (!f.groups || f.groups.includes(card.group)));
        if (!matches) continue;
        if (assigned.has(card.id)) {
          const owner = assigned.get(card.id);
          throw new Error(`${volumeDir}: статья «${card.id}» попала в две главы (${owner} и ${ch.title})`);
        }
        assigned.set(card.id, ch.title);
        articleIds.push(card.id);
      }
    }
    return {
      id: ch.id || `chapter-${index + 1}`,
      title: ch.title,
      summary: ch.summary || '',
      keyArticles: checkIdList(ch.keyArticles, `Глава «${ch.title}»`),
      articleIds
    };
  });
  if (!chapters.length) throw new Error(`${volumeDir}: в пилот.json нет глав`);
  const unassigned = cards.filter((c) => !assigned.has(c.id));
  if (unassigned.length) {
    const sample = [...new Set(unassigned.map((c) => `${c.category}/${c.group || 'без группы'}`))].slice(0, 8).join(', ');
    throw new Error(`${volumeDir}: не распределены по главам ${unassigned.length} статей (${sample})`);
  }

  const routes = (pilot.routes || []).map((route, index) => ({
    id: route.id || `route-${index + 1}`,
    title: route.title,
    summary: route.summary || '',
    steps: checkIdList(route.steps, `Маршрут «${route.title}»`)
  }));
  let standMeta = null;
  if (pilot.stand) {
    const effects = pilot.stand.effects || [];
    if (!effects.length) throw new Error(`${volumeDir}: в пилот.json у стенда нет эффектов`);
    if (!effects.some((e) => e.id === pilot.stand.defaultEffect)) {
      throw new Error(`${volumeDir}: defaultEffect «${pilot.stand.defaultEffect}» отсутствует в списке эффектов`);
    }
    standMeta = {
      id: pilot.stand.id || 'stand',
      kind: pilot.stand.kind || 'demo',
      title: pilot.stand.title,
      summary: pilot.stand.summary || '',
      defaultEffect: pilot.stand.defaultEffect,
      defaultSpeed: pilot.stand.defaultSpeed ?? 1,
      effects: effects.map((e) => ({ id: e.id, title: e.title, description: e.description || '' })),
      conceptEffects: pilot.stand.conceptEffects || []
    };
  }
  return { chapters, routes, standMeta, version: pilot.version || 1, updated: pilot.updated || '' };
}

function loadEn(volumeDir) {
  const enPath = path.join(projectRoot, volumeDir, 'данные', 'en.json');
  if (!fs.existsSync(enPath)) return null;
  try {
    const data = JSON.parse(fs.readFileSync(enPath, 'utf8'));
    if (!data || data.schema !== 1) throw new Error('ожидается schema: 1');
    return data;
  } catch (err) {
    throw new Error(`${volumeDir}: ошибка чтения данные/en.json — ${err.message}`);
  }
}

function loadStandMeta(volumeDir) {
  const standPath = path.join(projectRoot, volumeDir, 'данные', 'стенд.json');
  if (!fs.existsSync(standPath)) return null;
  const stand = JSON.parse(fs.readFileSync(standPath, 'utf8'));
  const effects = stand.effects || [];
  if (stand.defaultEffect && !effects.some((e) => e.id === stand.defaultEffect)) {
    throw new Error(`${volumeDir}: defaultEffect «${stand.defaultEffect}» отсутствует в стенд.json`);
  }
  return {
    id: stand.id || 'stand',
    kind: stand.kind || 'generic',
    title: stand.title || '',
    summary: stand.summary || '',
    defaultEffect: stand.defaultEffect || '',
    defaultSpeed: stand.defaultSpeed ?? 1,
    effects: effects.map((e) => ({ id: e.id, title: e.title, description: e.description || '' })),
    conceptEffects: stand.conceptEffects || []
  };
}

const hexToRgb = (hex) => {
  const raw = hex.replace('#', '');
  const normalized = raw.length === 3 ? raw.split('').map((x) => x + x).join('') : raw;
  return [0, 2, 4].map((i) => parseInt(normalized.slice(i, i + 2), 16));
};
const rgbToHex = (rgb) => '#' + rgb.map((v) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('').toUpperCase();
const mixHex = (a, b, t) => {
  const A = hexToRgb(a);
  const B = hexToRgb(b);
  return rgbToHex(A.map((v, i) => v * (1 - t) + B[i] * t));
};
const luminance = (hex) => {
  const [r, g, b] = hexToRgb(hex).map((v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrastRatio = (a, b) => {
  const l1 = luminance(a);
  const l2 = luminance(b);
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
};
const adjustContrast = (color, backgrounds, minRatio, direction) => {
  const target = direction === 'dark' ? '#000000' : '#ffffff';
  for (let t = 0; t <= 1.0001; t += 0.02) {
    const candidate = mixHex(color, target, t);
    if (backgrounds.every((bg) => contrastRatio(candidate, bg) >= minRatio)) return candidate;
  }
  return target;
};
const deriveThemes = (theme) => {
  const baseIsLight = luminance(theme.bg) > 0.4;
  const makeVariant = (target) => {
    if ((target === 'light') === baseIsLight) return { ...theme };
    let bg;
    let surface;
    let ink;
    if (target === 'light') {
      bg = mixHex(theme.bg, '#ffffff', 0.93);
      surface = mixHex(theme.surface, '#ffffff', 0.86);
      ink = mixHex(theme.bg, '#000000', 0.25);
    } else {
      bg = mixHex(theme.bg, '#0a0d12', 0.88);
      surface = mixHex(theme.surface, '#121821', 0.82);
      ink = mixHex(theme.bg, '#ffffff', 0.90);
    }
    const accent = adjustContrast(theme.accent, [bg, surface], 4.5, target === 'light' ? 'dark' : 'light');
    const accent2 = adjustContrast(theme.accent2, [bg, surface], 4.5, target === 'light' ? 'dark' : 'light');
    return { ...theme, bg, surface, ink, accent, accent2 };
  };
  return { light: makeVariant('light'), dark: makeVariant('dark') };
};

const accentOverrides = {
  '01': '#15703F',
  '03': '#557D0B',
  '05': '#C62D3A'
};

const defaultDisplayFont = "'Inter Variable', 'Inter', 'Segoe UI', Arial, sans-serif";
const displayFontStacks = {
  "'Courier New',monospace": "'JetBrains Mono Variable', 'JetBrains Mono', Consolas, 'Courier New', monospace",
  'Consolas,monospace': "'JetBrains Mono Variable', 'JetBrains Mono', Consolas, 'Courier New', monospace",
  'Georgia,serif': "'PT Serif', Georgia, 'Times New Roman', serif",
  "'Arial Narrow',Arial,sans-serif": defaultDisplayFont,
  "'Arial Black',Impact,sans-serif": defaultDisplayFont,
  'Verdana,sans-serif': defaultDisplayFont,
  "'Segoe UI',Arial,sans-serif": defaultDisplayFont
};

const volumes = rawVolumes.map((v) => {
  const [bg, surface, ink, rawAccent, accent2, rawDisplay] = v.theme;
  const accent = accentOverrides[v.num] || rawAccent;
  const display = displayFontStacks[rawDisplay] || defaultDisplayFont;
  const baseTheme = { bg, surface, ink, accent, accent2, display };
  const themes = deriveThemes(baseTheme);
  const catalog = loadCatalog(v.dir);
  const cards = v.cards.map((c) => {
    const extra = catalog.get(c.i) || {};
    const catalogReady = typeof extra.status === 'string' && extra.status !== 'stub';
    const status = catalogReady ? extra.status : c.st;
    const what = (catalogReady && extra.what) || c.what || '';
    const who = (catalogReady && extra.who) || c.who || '';
    const links = catalogReady && Array.isArray(extra.links) ? extra.links : c.links || [];
    const sources = Array.isArray(extra.sources) && extra.sources.length ? extra.sources : c.sources || [];
    const existingArtifacts = Array.isArray(extra.artifacts) ? extra.artifacts : [];
    const artifactList = existingArtifacts.length ? existingArtifacts : (catalogReady ? [{
      type: 'table',
      caption: `Паспорт объекта: ${c.t}`,
      rows: [
        { label: 'Категория', value: `${c.cat}${extra.group ? ' · ' + extra.group : ''}` },
        { label: 'Что это', value: what },
        { label: 'Когда и кто', value: who },
        { label: 'Связи', value: links.length ? links.join(', ') : '—' }
      ],
      source: sources.map((s) => s.text).filter(Boolean).join('; ') || 'источники карточки',
      author: 'команда «Атлас»',
      license: 'собственная работа «Атлас»',
      obtained: '2026-12-17',
      allowed: true
    }] : []);
    return {
      id: c.i,
      title: c.t,
      category: c.cat,
      group: extra.group || '',
      priority: extra.priority || '',
      status,
      what,
      who,
      hook: (catalogReady && extra.hook) || c.hook || '',
      why: (catalogReady && extra.why) || c.why || '',
      links,
      sources,
      words: (catalogReady && extra.words) || c.words || 0,
      ...(extra.type ? { type: extra.type } : {}),
      ...(Array.isArray(extra.blocks) && extra.blocks.length ? { blocks: extra.blocks } : {}),
      ...(artifactList.length ? { artifacts: artifactList } : {})
    };
  });
  const en = loadEn(v.dir);
  if (en) {
    if (!en.articles || typeof en.articles !== 'object') throw new Error(`${v.dir}: en.json без раздела articles`);
    for (const id of Object.keys(en.articles)) {
      const card = cards.find((c) => c.id === id);
      if (!card) throw new Error(`${v.dir}: en.json содержит неизвестную статью «${id}»`);
      if (card.status === 'stub') throw new Error(`${v.dir}: en.json содержит заглушку «${id}»`);
      card.en = en.articles[id];
    }
  }
  const pilot = loadPilotMeta(v.dir, cards);
  const standMeta = pilot?.standMeta || loadStandMeta(v.dir);
  const chapters = pilot ? pilot.chapters : fallbackChapters(v.chapters, cards);
  const routes = pilot ? pilot.routes : parseRoutes(v.dir, cards).map((r) => ({ ...r, summary: '' }));
  return {
    slug: v.slug,
    num: v.num,
    dir: v.dir,
    title: v.title,
    subtitle: v.subtitle,
    one: v.one,
    metaphor: v.metaphor,
    stand: v.stand,
    total: v.total,
    filled: cards.filter((c) => c.status !== 'stub').length,
    chapters,
    routes,
    ...(standMeta ? { standMeta } : {}),
    ...(pilot ? { pilotMetaVersion: pilot.version, pilotMetaUpdated: pilot.updated } : {}),
    artifactHint: artifactHints[v.num] || '',
    theme: baseTheme,
    themes,
    cards,
    ...(en?.volume ? { en: en.volume } : {})
  };
});

const total = volumes.reduce((sum, v) => sum + v.cards.length, 0);
const filled = volumes.reduce((sum, v) => sum + v.cards.filter((c) => c.status !== 'stub').length, 0);
if (volumes.length !== 11) throw new Error(`Ожидалось 11 томов, получено ${volumes.length}`);
if (total !== 5032) throw new Error(`Ожидалось 5032 статьи, получено ${total}`);
if (filled !== 269) throw new Error(`Ожидалось 269 заполненных статей (110 образцов + 50 + 109 статей P0-траншей тома 11), получено ${filled}`);

const outDir = path.join(appRoot, 'src', 'data');
fs.mkdirSync(outDir, { recursive: true });
fs.writeFileSync(path.join(outDir, 'volumes.json'), JSON.stringify(volumes), 'utf8');

const appPkg = JSON.parse(fs.readFileSync(path.join(appRoot, 'package.json'), 'utf8'));
const artifactCards = volumes.reduce((sum, v) => sum + v.cards.filter((c) => Array.isArray(c.artifacts) && c.artifacts.length > 0).length, 0);
const enArticles = volumes.reduce((sum, v) => sum + v.cards.filter((c) => c.status !== 'stub' && c.en).length, 0);
const meta = {
  appVersion: appPkg.version || '0.1.1',
  contentVersion: '2026-12-18',
  volumes: volumes.length,
  articles: total,
  filled,
  artifactCards,
  enArticles
};
fs.writeFileSync(path.join(outDir, 'meta.json'), JSON.stringify(meta, null, 2) + '\n', 'utf8');

// DTCG-подобные токены 11 томов
const colorTokens = (palette) => ({
  bg: { $type: 'color', $value: palette.bg },
  surface: { $type: 'color', $value: palette.surface },
  ink: { $type: 'color', $value: palette.ink },
  accent: { $type: 'color', $value: palette.accent },
  accent2: { $type: 'color', $value: palette.accent2 }
});
const tokens = {
  $description: 'Дизайн-токены томов «Атлас» (сгенерировано из энциклопедии-прототип.html)',
  volume: {}
};
for (const v of volumes) {
  tokens.volume[v.num] = {
    title: v.title,
    color: colorTokens(v.theme),
    themes: {
      light: colorTokens(v.themes.light),
      dark: colorTokens(v.themes.dark)
    },
    typography: {
      display: { $type: 'fontFamily', $value: v.theme.display }
    }
  };
}
const tokensDir = path.join(projectRoot, 'design', 'tokens');
fs.mkdirSync(tokensDir, { recursive: true });
fs.writeFileSync(path.join(tokensDir, 'volumes.json'), JSON.stringify(tokens, null, 2) + '\n', 'utf8');

console.log(`volumes.json: ${volumes.length} томов, ${total} статей, ${filled} заполнено, ${enArticles} переведено на EN`);
console.log(`tokens: design/tokens/volumes.json (${volumes.length} томов)`);
