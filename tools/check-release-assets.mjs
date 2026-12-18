#!/usr/bin/env node
const args = process.argv.slice(2);
const argValue = (name, fallback = null) => {
  const index = args.indexOf(name);
  return index >= 0 && args[index + 1] ? args[index + 1] : fallback;
};
const positional = args.find((arg) => !arg.startsWith('--'));
const tag = argValue('--tag', positional || '');
const repo = argValue('--repo', 'vsharmanov/Atlas');
const token = process.env.GITHUB_TOKEN || process.env.GH_TOKEN || '';
const allowIncomplete = args.includes('--allow-incomplete');
const optionalPlatforms = new Set(
  String(argValue('--allow-missing', '') || '')
    .split(',')
    .map((platform) => platform.trim().toLowerCase())
    .filter(Boolean)
);
const waitSeconds = Math.max(0, Number(argValue('--wait', '0')) || 0);
const intervalSeconds = Math.max(1, Number(argValue('--interval', '15')) || 15);

if (!tag) {
  console.error('Использование: node tools/check-release-assets.mjs --tag v0.1.0 [--repo owner/name] [--wait 1800] [--interval 15] [--allow-incomplete] [--allow-missing iOS]');
  process.exit(1);
}

for (const platform of optionalPlatforms) {
  if (!['windows', 'linux', 'android', 'ios'].includes(platform)) {
    console.error(`Неизвестная платформа для --allow-missing: ${platform}`);
    process.exit(1);
  }
}

const headers = {
  Accept: 'application/vnd.github+json',
  'X-GitHub-Api-Version': '2022-11-28',
  'User-Agent': 'atlas-release-check'
};
if (token) headers.Authorization = `Bearer ${token}`;

const groups = [
  {
    platform: 'Windows',
    checks: [
      { label: 'MSI', test: (name) => name.toLowerCase().endsWith('.msi') },
      { label: 'NSIS setup', test: (name) => /-setup\.exe$/i.test(name) },
      { label: 'SHA256SUMS-windows.txt', test: (name) => name === 'SHA256SUMS-windows.txt' }
    ]
  },
  {
    platform: 'Linux',
    checks: [
      { label: 'AppImage', test: (name) => name.toLowerCase().endsWith('.appimage') },
      { label: 'deb', test: (name) => name.toLowerCase().endsWith('.deb') },
      { label: 'rpm', test: (name) => name.toLowerCase().endsWith('.rpm') },
      { label: 'SHA256SUMS-linux.txt', test: (name) => name === 'SHA256SUMS-linux.txt' }
    ]
  },
  {
    platform: 'Android',
    checks: [
      { label: 'AAB', test: (name) => name.toLowerCase().endsWith('.aab') },
      { label: 'APK', test: (name) => name.toLowerCase().endsWith('.apk') },
      { label: 'SHA256SUMS-android-release.txt', test: (name) => name === 'SHA256SUMS-android-release.txt' }
    ]
  },
  {
    platform: 'iOS',
    checks: [
      { label: 'IPA', test: (name) => name.toLowerCase().endsWith('.ipa') },
      { label: 'SHA256SUMS-ios-release.txt', test: (name) => name === 'SHA256SUMS-ios-release.txt' }
    ]
  }
];

const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function buildReport(assets) {
  const report = [];
  const missing = [];
  const optionalMissing = [];
  for (const group of groups) {
    const results = group.checks.map((check) => ({
      label: check.label,
      found: assets.some((name) => check.test(name))
    }));
    const missingChecks = results.filter((result) => !result.found).map((result) => result.label);
    if (missingChecks.length === 0) {
      report.push(`PASS ${group.platform}: ${results.map((result) => result.label).join(', ')}`);
    } else {
      const present = results.filter((result) => result.found).map((result) => result.label);
      const platformOptional = optionalPlatforms.has(group.platform.toLowerCase());
      report.push(`${platformOptional ? 'OPTIONAL' : 'FAIL'} ${group.platform}: отсутствуют ${missingChecks.join(', ')}${present.length ? ` (есть: ${present.join(', ')})` : ''}`);
      const entry = `${group.platform}: ${missingChecks.join(', ')}`;
      if (platformOptional) optionalMissing.push(entry);
      else missing.push(entry);
    }
  }
  return { report, missing, optionalMissing };
}

function printRelease(release, assets, report) {
  console.log(`Релиз ${tag} (${repo}): ${release.html_url || ''}`);
  console.log(`Ассетов: ${assets.length}`);
  for (const name of assets) console.log(`  - ${name}`);
  for (const line of report) console.log(line);
}

async function main() {
  const url = `https://api.github.com/repos/${repo}/releases/tags/${encodeURIComponent(tag)}`;
  const deadline = Date.now() + waitSeconds * 1000;

  while (true) {
    const response = await fetch(url, { headers });
    if (response.status === 404) {
      if (Date.now() < deadline) {
        console.log(`Релиз ${tag} ещё не создан — ожидаю появления (~${Math.ceil((deadline - Date.now()) / 1000)} с осталось)`);
        await delay(intervalSeconds * 1000);
        continue;
      }
      console.error(`Релиз ${tag} не найден в ${repo}`);
      process.exit(1);
    }
    if (!response.ok) {
      console.error(`GitHub API ответил ${response.status} для ${url}`);
      process.exit(1);
    }

    const release = await response.json();
    const assets = Array.isArray(release.assets) ? release.assets.map((asset) => asset.name) : [];
    const { report, missing, optionalMissing } = buildReport(assets);

    if (missing.length === 0) {
      printRelease(release, assets, report);
      if (optionalMissing.length) {
        console.log(`РЕЗУЛЬТАТ: релиз ${tag} содержит все обязательные платформы; необязательные отсутствуют — ${optionalMissing.join('; ')}`);
      } else {
        console.log(`РЕЗУЛЬТАТ: релиз ${tag} содержит ассеты всех платформ (Windows, Linux, Android, iOS).`);
      }
      return;
    }

    if (allowIncomplete) {
      printRelease(release, assets, report);
      console.error(`РЕЗУЛЬТАТ: релиз ${tag} неполный — ${missing.join('; ')}`);
      console.error('ПРЕДУПРЕЖДЕНИЕ: неполный релиз допущен флагом --allow-incomplete (для старых релизов до настройки подписи Android/iOS).');
      return;
    }

    if (Date.now() < deadline) {
      console.log(`Ожидание ассетов релиза ${tag}: пока отсутствуют — ${missing.join('; ')}; осталось ~${Math.ceil((deadline - Date.now()) / 1000)} с`);
      await delay(intervalSeconds * 1000);
      continue;
    }

    printRelease(release, assets, report);
    console.error(`РЕЗУЛЬТАТ: релиз ${tag} неполный — ${missing.join('; ')}`);
    process.exit(2);
  }
}

main().catch((error) => {
  console.error(`Ошибка проверки релиза: ${error.message}`);
  process.exit(1);
});
