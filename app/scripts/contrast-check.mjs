// Проверка контраста токенов 11 томов по WCAG 2.2 AA.
// Запуск: node scripts/contrast-check.mjs
import fs from 'node:fs';
import path from 'node:path';

const projectRoot = path.resolve(import.meta.dirname, '..', '..');
const tokensPath = path.join(projectRoot, 'design', 'tokens', 'volumes.json');
const tokens = JSON.parse(fs.readFileSync(tokensPath, 'utf8'));

function hexToRgb(hex) {
  const h = hex.replace('#', '');
  const n = h.length === 3 ? h.split('').map((x) => x + x).join('') : h;
  return [0, 2, 4].map((i) => parseInt(n.slice(i, i + 2), 16));
}
function lum(hex) {
  const [r, g, b] = hexToRgb(hex).map((v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
function ratio(a, b) {
  const l1 = lum(a), l2 = lum(b);
  const hi = Math.max(l1, l2), lo = Math.min(l1, l2);
  return (hi + 0.05) / (lo + 0.05);
}
const val = (token) => token.$value;

let failed = 0;
console.log('Том/тема | ink/bg | ink/surface | accent/bg | accent/surface');
for (const [num, v] of Object.entries(tokens.volume)) {
  const variants = [
    ['base', v.color],
    ['light', v.themes?.light],
    ['dark', v.themes?.dark]
  ];
  for (const [mode, c] of variants) {
    if (!c) {
      failed++;
      console.log(`${num} ${mode} | MISSING`);
      continue;
    }
    const inkBg = ratio(val(c.ink), val(c.bg));
    const inkSurf = ratio(val(c.ink), val(c.surface));
    const accentBg = ratio(val(c.accent), val(c.bg));
    const accentSurf = ratio(val(c.accent), val(c.surface));
    const ok = inkBg >= 4.5 && inkSurf >= 4.5 && accentBg >= 3 && accentSurf >= 3;
    if (!ok) failed++;
    console.log(`${num} ${mode} | ${inkBg.toFixed(2)} | ${inkSurf.toFixed(2)} | ${accentBg.toFixed(2)} | ${accentSurf.toFixed(2)} ${ok ? 'OK' : 'FAIL'}`);
  }
}
if (failed) {
  console.error(`Провалено вариантов тем: ${failed}. Нужны пары ink/bg и ink/surface ≥ 4.5, accent/bg и accent/surface ≥ 3 (крупный текст/акценты).`);
  process.exit(1);
}
console.log(`Контраст токенов: все 11 томов (базовая, светлая и тёмная вариации) прошли проверку.`);
