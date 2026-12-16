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

const accentOverrides = {
  '01': '#15703F',
  '03': '#557D0B',
  '05': '#C62D3A'
};

const volumes = rawVolumes.map((v) => {
  const [bg, surface, ink, rawAccent, accent2, display] = v.theme;
  const accent = accentOverrides[v.num] || rawAccent;
  const cards = v.cards.map((c) => ({
    id: c.i,
    title: c.t,
    category: c.cat,
    status: c.st,
    what: c.what || '',
    who: c.who || '',
    hook: c.hook || '',
    why: c.why || '',
    links: c.links || [],
    sources: c.sources || [],
    words: c.words || 0
  }));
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
    filled: v.filled,
    chapters: v.chapters,
    routes: parseRoutes(v.dir, cards),
    artifactHint: artifactHints[v.num] || '',
    theme: { bg, surface, ink, accent, accent2, display },
    cards
  };
});

const total = volumes.reduce((sum, v) => sum + v.cards.length, 0);
const filled = volumes.reduce((sum, v) => sum + v.cards.filter((c) => c.status !== 'stub').length, 0);
if (volumes.length !== 11) throw new Error(`Ожидалось 11 томов, получено ${volumes.length}`);
if (total !== 5032) throw new Error(`Ожидалось 5032 статьи, получено ${total}`);
if (filled !== 110) throw new Error(`Ожидалось 110 заполненных статей, получено ${filled}`);

const outDir = path.join(appRoot, 'src', 'data');
fs.mkdirSync(outDir, { recursive: true });
fs.writeFileSync(path.join(outDir, 'volumes.json'), JSON.stringify(volumes), 'utf8');

// DTCG-подобные токены 11 томов
const tokens = {
  $description: 'Дизайн-токены томов «Атлас» (сгенерировано из энциклопедии-прототип.html)',
  volume: {}
};
for (const v of volumes) {
  tokens.volume[v.num] = {
    title: v.title,
    color: {
      bg: { $type: 'color', $value: v.theme.bg },
      surface: { $type: 'color', $value: v.theme.surface },
      ink: { $type: 'color', $value: v.theme.ink },
      accent: { $type: 'color', $value: v.theme.accent },
      accent2: { $type: 'color', $value: v.theme.accent2 }
    },
    typography: {
      display: { $type: 'fontFamily', $value: v.theme.display }
    }
  };
}
const tokensDir = path.join(projectRoot, 'design', 'tokens');
fs.mkdirSync(tokensDir, { recursive: true });
fs.writeFileSync(path.join(tokensDir, 'volumes.json'), JSON.stringify(tokens, null, 2) + '\n', 'utf8');

console.log(`volumes.json: ${volumes.length} томов, ${total} статей, ${filled} заполнено`);
console.log(`tokens: design/tokens/volumes.json (${volumes.length} томов)`);
