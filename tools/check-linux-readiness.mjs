#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "..");
const problems = [];
const checks = [];

const mustExist = (rel, label) => {
  const full = path.join(root, rel);
  if (!fs.existsSync(full)) problems.push(`${label}: не найден ${rel}`);
  else checks.push(`${label}: ${rel}`);
  return full;
};

const configPath = mustExist("app/src-tauri/tauri.conf.json", "Конфигурация Tauri");
if (fs.existsSync(configPath)) {
  const conf = JSON.parse(fs.readFileSync(configPath, "utf8"));
  if (!conf.productName) problems.push("tauri.conf.json: пустой productName");
  if (!conf.identifier) problems.push("tauri.conf.json: пустой identifier");
  const frontend = conf.build?.frontendDist;
  if (!frontend) problems.push("tauri.conf.json: не задан build.frontendDist");
  if (!conf.app?.windows?.length) problems.push("tauri.conf.json: не задано окно приложения");
  const bundle = conf.bundle || {};
  if (bundle.active !== true) problems.push("tauri.conf.json: bundle.active должен быть true");
  const icons = Array.isArray(bundle.icon) ? bundle.icon : [];
  if (!icons.some((i) => i.endsWith(".png"))) problems.push("tauri.conf.json: в bundle.icon нет PNG для Linux");
  for (const icon of icons) {
    if (icon.endsWith(".ico") || icon.endsWith(".icns")) continue;
    const full = path.join(root, "app", "src-tauri", icon);
    if (!fs.existsSync(full)) problems.push(`tauri.conf.json: не найден icon ${icon}`);
  }
  checks.push(`Tauri: ${conf.productName} ${conf.version}, ${conf.identifier}, icons ${icons.length}`);
}

mustExist("app/src-tauri/Cargo.toml", "Rust-пакет");
mustExist("app/src-tauri/Cargo.lock", "Cargo.lock");
mustExist("app/src-tauri/src/main.rs", "Rust main");
mustExist("app/src-tauri/build.rs", "Rust build.rs");
mustExist("app/package-lock.json", "npm lockfile");
mustExist("app/src/data/volumes.json", "Данные приложения");
mustExist("content/atlas-content-2026-12-17.json", "Контент-пакет");

const windowsPathRe = /(?:^|[\s"'`])(?:[A-Za-z]:[\\/]|\\{2,}[A-Za-z0-9._-]+\\+)/;
const runtimeDirs = ["app/src", "app/scripts", "app/src-tauri/src"];
const runtimeFiles = [];
for (const dir of runtimeDirs) {
  const fullDir = path.join(root, dir);
  if (!fs.existsSync(fullDir)) continue;
  const walk = (d) => {
    for (const entry of fs.readdirSync(d, { withFileTypes: true })) {
      const p = path.join(d, entry.name);
      if (entry.isDirectory()) walk(p);
      else runtimeFiles.push(p);
    }
  };
  walk(fullDir);
}
let scanned = 0;
for (const file of runtimeFiles) {
  if (!/\.(tsx?|jsx?|mjs|cjs|rs|json)$/.test(file)) continue;
  scanned++;
  const text = fs.readFileSync(file, "utf8");
  const lines = text.split(/\r?\n/);
  for (let i = 0; i < lines.length; i++) {
    if (windowsPathRe.test(lines[i])) {
      problems.push(`Windows-путь в ${path.relative(root, file)}:${i + 1}: ${lines[i].trim().slice(0, 120)}`);
    }
  }
}
checks.push(`Статический скан исходников на Windows-пути: файлов ${scanned}`);

const workflowPath = path.join(root, ".github", "workflows", "linux-release.yml");
if (!fs.existsSync(workflowPath)) {
  problems.push("Нет .github/workflows/linux-release.yml");
} else {
  const yml = fs.readFileSync(workflowPath, "utf8");
  for (const token of ["ubuntu-latest", "libwebkit2gtk-4.1-dev", "--ci --bundles appimage deb rpm", "qa-linux-smoke.sh", "sha256sum", "upload-artifact"]) {
    if (!yml.includes(token)) problems.push(`linux-release.yml: отсутствует шаг/токен «${token}»`);
  }
  checks.push("Linux release workflow: проверены ubuntu-latest, WebKitGTK, bundle-сборка, smoke-тест, SHA-256 и artifacts");
}

const smokePath = path.join(root, "tools", "qa-linux-smoke.sh");
if (!fs.existsSync(smokePath)) problems.push("Нет tools/qa-linux-smoke.sh");
else {
  const smoke = fs.readFileSync(smokePath, "utf8");
  for (const token of ["xvfb-run", "xdotool", "xwininfo", "Атлас"]) {
    if (!smoke.includes(token)) problems.push(`qa-linux-smoke.sh: отсутствует «${token}»`);
  }
  checks.push("Smoke-скрипт: Xvfb + ожидание окна приложения + закрытие");
}

if (problems.length) {
  console.error("Проверка готовности Linux не пройдена:");
  for (const p of problems) console.error("  ! " + p);
  process.exit(1);
}
console.log("Статическая проверка готовности Linux пройдена:");
for (const c of checks) console.log("  OK " + c);
console.log("Важно: это статическая проверка репозитория; Linux-бинарник и пакеты не собраны и не запускались.");
