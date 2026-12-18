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

if (!tag) {
  console.error('Использование: node tools/check-release-assets.mjs --tag v0.1.0 [--repo owner/name]');
  process.exit(1);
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

async function main() {
  const url = `https://api.github.com/repos/${repo}/releases/tags/${encodeURIComponent(tag)}`;
  const response = await fetch(url, { headers });
  if (response.status === 404) {
    console.error(`Релиз ${tag} не найден в ${repo}`);
    process.exit(1);
  }
  if (!response.ok) {
    console.error(`GitHub API ответил ${response.status} для ${url}`);
    process.exit(1);
  }
  const release = await response.json();
  const assets = Array.isArray(release.assets) ? release.assets.map((asset) => asset.name) : [];
  console.log(`Релиз ${tag} (${repo}): ${release.html_url || url}`);
  console.log(`Ассетов: ${assets.length}`);
  for (const name of assets) console.log(`  - ${name}`);

  const missing = [];
  for (const group of groups) {
    const results = group.checks.map((check) => ({
      label: check.label,
      found: assets.some((name) => check.test(name))
    }));
    const missingChecks = results.filter((result) => !result.found).map((result) => result.label);
    if (missingChecks.length === 0) {
      console.log(`PASS ${group.platform}: ${results.map((result) => result.label).join(', ')}`);
    } else {
      const present = results.filter((result) => result.found).map((result) => result.label);
      console.log(`FAIL ${group.platform}: отсутствуют ${missingChecks.join(', ')}${present.length ? ` (есть: ${present.join(', ')})` : ''}`);
      missing.push(`${group.platform}: ${missingChecks.join(', ')}`);
    }
  }

  if (missing.length > 0) {
    console.error(`РЕЗУЛЬТАТ: релиз ${tag} неполный — ${missing.join('; ')}`);
    if (allowIncomplete) {
      console.error('ПРЕДУПРЕЖДЕНИЕ: неполный релиз допущен флагом --allow-incomplete (для старых релизов до настройки подписи Android/iOS).');
      process.exit(0);
    }
    process.exit(2);
  }
  console.log(`РЕЗУЛЬТАТ: релиз ${tag} содержит ассеты всех платформ (Windows, Linux, Android, iOS).`);
}

main().catch((error) => {
  console.error(`Ошибка проверки релиза: ${error.message}`);
  process.exit(1);
});
