#!/usr/bin/env node
import fs from 'node:fs';
import os from 'node:os';
import net from 'node:net';
import path from 'node:path';
import { spawn, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const argValue = (name, fallback = null) => {
  const index = args.indexOf(name);
  return index >= 0 && args[index + 1] ? args[index + 1] : fallback;
};
const EXE = path.resolve(ROOT, argValue('--exe', 'app/src-tauri/target/release/atlas.exe'));
const TIMEOUT_MS = Number(argValue('--timeout', '15000')) || 15000;

if (process.platform !== 'win32') {
  console.error('Скрипт предназначен для Windows: release exe и WebView2 CDP.');
  process.exit(1);
}
if (!fs.existsSync(EXE)) {
  console.error(`Не найден release exe: ${EXE}. Сначала выполните npm run desktop:build в app/.`);
  process.exit(1);
}

const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const freePort = () => new Promise((resolve, reject) => {
  const server = net.createServer();
  server.unref();
  server.on('error', reject);
  server.listen(0, '127.0.0.1', () => {
    const { port } = server.address();
    server.close(() => resolve(port));
  });
});

const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'atlas-qa-profile-'));
let child = null;
let ws = null;
const checks = [];

function record(name, ok, detail) {
  checks.push({ name, ok, detail });
  console.log(`${ok ? 'PASS' : 'FAIL'} ${name}: ${detail}`);
}

async function waitForTarget(port) {
  const deadline = Date.now() + TIMEOUT_MS;
  while (Date.now() < deadline) {
    if (child && child.exitCode !== null) {
      throw new Error(`atlas.exe завершился до подключения (код ${child.exitCode})`);
    }
    try {
      const response = await fetch(`http://127.0.0.1:${port}/json`, { signal: AbortSignal.timeout(1000) });
      if (response.ok) {
        const targets = await response.json();
        const page = targets.find((target) => target.type === 'page' && target.webSocketDebuggerUrl);
        if (page) return page;
      }
    } catch {
    }
    await delay(200);
  }
  throw new Error(`CDP-порт ${port} не ответил за ${TIMEOUT_MS} мс`);
}

function connectCdp(url) {
  return new Promise((resolve, reject) => {
    const socket = new WebSocket(url);
    const pending = new Map();
    let seq = 0;
    const send = (method, params = {}) => new Promise((res, rej) => {
      const id = ++seq;
      pending.set(id, { resolve: res, reject: rej });
      socket.send(JSON.stringify({ id, method, params }));
    });
    socket.addEventListener('message', (event) => {
      const message = JSON.parse(event.data);
      if (!message.id || !pending.has(message.id)) return;
      const { resolve: res, reject: rej } = pending.get(message.id);
      pending.delete(message.id);
      if (message.error) rej(new Error(JSON.stringify(message.error)));
      else res(message.result);
    });
    socket.addEventListener('open', () => resolve({ socket, send }), { once: true });
    socket.addEventListener('error', reject, { once: true });
  });
}

async function run() {
  const port = await freePort();
  child = spawn(EXE, [], {
    env: {
      ...process.env,
      WEBVIEW2_ADDITIONAL_BROWSER_ARGUMENTS: `--remote-debugging-port=${port}`,
      WEBVIEW2_USER_DATA_FOLDER: profile
    },
    stdio: 'ignore',
    windowsHide: false
  });
  const page = await waitForTarget(port);
  const cdp = await connectCdp(page.webSocketDebuggerUrl);
  ws = cdp.socket;
  const { send } = cdp;
  const evalJs = async (expression) => {
    const res = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
    if (res.exceptionDetails) throw new Error(res.exceptionDetails.exception?.description || res.exceptionDetails.text || JSON.stringify(res.exceptionDetails));
    return res.result.value;
  };
  const press = async (key, code, vk, modifiers = 0, text = undefined) => {
    const base = { key, code, windowsVirtualKeyCode: vk, nativeVirtualKeyCode: vk, modifiers };
    await send('Input.dispatchKeyEvent', { type: text === undefined ? 'rawKeyDown' : 'keyDown', ...base, ...(text === undefined ? {} : { text }) });
    await send('Input.dispatchKeyEvent', { type: 'keyUp', ...base });
    await delay(160);
  };
  const enter = () => press('Enter', 'Enter', 13, 0, '\r');
  const escape = () => press('Escape', 'Escape', 27);
  const tab = (shift = false) => press('Tab', 'Tab', 9, shift ? 8 : 0);
  const ctrlK = () => press('k', 'KeyK', 75, 2);
  const active = () => evalJs(`(() => {
    const el = document.activeElement;
    if (!el) return null;
    return {
      tag: el.tagName,
      cls: typeof el.className === 'string' ? el.className.slice(0, 80) : '',
      aria: el.getAttribute('aria-label') || '',
      role: el.getAttribute('role') || '',
      text: (el.textContent || '').trim().replace(/\\s+/g, ' ').slice(0, 90),
      inModal: !!el.closest('.modal'),
      inMain: !!el.closest('#main')
    };
  })()`);
  const waitReady = async () => {
    for (let i = 0; i < 60; i++) {
      try {
        if (await evalJs('document.readyState') === 'complete') return;
      } catch {
      }
      await delay(100);
    }
    throw new Error('Документ не завершил загрузку');
  };
  const waitApp = async () => {
    for (let i = 0; i < 60; i++) {
      try {
        if (await evalJs(`document.readyState === 'complete' && !!document.querySelector('.skip-link')`)) return;
      } catch {
      }
      await delay(100);
    }
    throw new Error('Интерфейс приложения не появился после загрузки');
  };
  const reload = async () => {
    try {
      await evalJs(`history.replaceState(null, '', location.pathname)`);
    } catch {
    }
    await send('Page.reload', { ignoreCache: true });
    await delay(500);
    await waitReady();
    await waitApp();
    await evalJs('document.activeElement?.blur(); window.scrollTo(0, 0);');
    await delay(150);
  };
  const untilTab = async (predicate, max = 80) => {
    for (let i = 1; i <= max; i++) {
      await tab();
      const element = await active();
      if (predicate(element)) return { found: true, tabs: i, active: element };
    }
    return { found: false, tabs: max, active: await active() };
  };

  await send('Runtime.enable');
  await send('Page.enable');
  await send('Page.bringToFront').catch(() => {});
  await waitReady();
  await waitApp();

  await reload();
  const order = [];
  for (let i = 0; i < 5; i++) {
    await tab();
    order.push(await active());
  }
  record(
    'Tab order: skip-link -> brand -> search -> language -> settings',
    order[0]?.cls.includes('skip-link') && order[1]?.aria === 'Атлас — на главную' && order[2]?.aria === 'Поиск' && order[3]?.aria === 'Язык интерфейса' && order[4]?.aria === 'Настройки',
    JSON.stringify(order.map((element) => element.aria || element.cls || element.text))
  );
  await enter();
  await delay(350);
  const modal = await evalJs(`(() => { const m = document.querySelector('.modal'); return m ? { aria: m.getAttribute('aria-modal'), title: (m.querySelector('h2')?.textContent || '').trim() } : null; })()`);
  record('Enter opens settings dialog', !!modal, JSON.stringify(modal));
  let trapOk = true;
  let trapCount = 0;
  for (let i = 0; i < 12; i++) {
    await tab();
    const current = await active();
    if (!current || !current.inModal) {
      trapOk = false;
      break;
    }
    trapCount++;
  }
  record('Focus trap stays in settings (12 Tabs)', trapOk && trapCount === 12, `tabsInside=${trapCount}`);
  await escape();
  await delay(350);
  const afterEsc = await active();
  const modalGone = await evalJs(`!document.querySelector('.modal')`);
  record('Escape closes settings and restores focus to settings', modalGone && afterEsc && afterEsc.aria === 'Настройки', `modalGone=${modalGone} active=${JSON.stringify(afterEsc)}`);

  await reload();
  await tab();
  let current = await active();
  const skipVisible = await evalJs(`(() => { const a = document.querySelector('.skip-link'); const r = a.getBoundingClientRect(); const cs = getComputedStyle(a); return { focused: document.activeElement === a, top: cs.top, left: cs.left, w: r.width, h: r.height }; })()`);
  record('First Tab focuses visible skip-link', current?.cls.includes('skip-link') && skipVisible.focused && skipVisible.top !== '-100px' && skipVisible.w > 0, JSON.stringify(skipVisible));
  await enter();
  await delay(250);
  const hash = await evalJs('location.hash');
  await tab();
  const afterSkipTab = await active();
  record('Skip-link moves focus to main content', hash === '#main' && afterSkipTab?.inMain === true, `hash=${hash} afterTab=${JSON.stringify(afterSkipTab)}`);

  await reload();
  await ctrlK();
  await delay(350);
  const search = await evalJs(`(() => { const m = document.querySelector('.search-modal'); const i = m?.querySelector('input[type=search]'); return m ? { open: true, focused: document.activeElement === i, aria: i?.getAttribute('aria-label'), role: i?.getAttribute('role') } : { open: false }; })()`);
  record('Ctrl+K opens search input', search.open && search.focused === true, JSON.stringify(search));
  await send('Input.insertText', { text: 'Second Reality' });
  await delay(400);
  const searchResults = await evalJs(`(() => { const i = document.querySelector('.search-modal input[type=search]'); const opts = [...document.querySelectorAll('.search-modal [role="option"]')].map((el) => (el.textContent || '').trim().replace(/\\s+/g, ' ').slice(0, 100)); return { value: i?.value, expanded: i?.getAttribute('aria-expanded'), desc: i?.getAttribute('aria-activedescendant'), items: opts.slice(0, 4), count: opts.length }; })()`);
  record('Typing returns search results', searchResults.value === 'Second Reality' && searchResults.expanded === 'true' && searchResults.count > 0, JSON.stringify(searchResults));
  await enter();
  await delay(450);
  const afterSearchOpen = await evalJs(`(() => ({ dialogs: [...document.querySelectorAll('[role="dialog"]')].map((d) => ({ cls: d.className, title: (d.querySelector('h1,h2')?.textContent || '').trim().slice(0, 80) })), searchGone: !document.querySelector('.search-modal') }))()`);
  record('Enter opens article Second Reality', afterSearchOpen.searchGone && afterSearchOpen.dialogs.some((d) => d.cls.includes('reader') && d.title === 'Second Reality'), JSON.stringify(afterSearchOpen));
  await escape();
  await delay(350);
  const afterReaderEsc = await evalJs(`({ dialogs: document.querySelectorAll('[role="dialog"]').length, reader: document.querySelectorAll('.reader').length })`);
  record('Escape closes reader', afterReaderEsc.dialogs === 0 && afterReaderEsc.reader === 0, JSON.stringify(afterReaderEsc));

  const toBrand = await untilTab((element) => element && element.aria === 'Атлас — на главную', 50);
  record('Tab reaches brand/home button', toBrand.found, JSON.stringify(toBrand));
  if (toBrand.found) {
    await enter();
    await delay(450);
    const home = await evalJs(`!!document.querySelector('.shelf-grid')`);
    record('Enter on brand returns to shelf', home, `shelf=${home}`);
  }
  const toVolume = await untilTab((element) => element && element.aria.startsWith('Открыть: КОМПО'), 40);
  record('Tab reaches volume 11', toVolume.found, JSON.stringify(toVolume));
  if (toVolume.found) {
    await enter();
    await delay(450);
    const volume = await evalJs(`(() => { const text = document.body.innerText; return { title: text.includes('КОМПО'), demo: !!document.querySelector('.demo-table') }; })()`);
    record('Enter opens volume 11', volume.title && volume.demo, JSON.stringify(volume));
    const toDemo = await untilTab((element) => element && element.text === 'Запустить демо', 120);
    record('Tab reaches demo start button', toDemo.found, JSON.stringify(toDemo));
    if (toDemo.found) {
      await enter();
      await delay(1200);
      const running = await evalJs(`(() => { const rows = [...document.querySelectorAll('.demo-table tr')].map((r) => (r.textContent || '').replace(/\\s+/g, ' ').trim()); const btn = [...document.querySelectorAll('button')].find((b) => (b.textContent || '').trim() === 'Остановить'); return { rows, stopBtn: !!btn }; })()`);
      record('Enter starts demo', running.stopBtn && running.rows.some((row) => row.includes('запущено')), JSON.stringify(running));
      await enter();
      await delay(350);
      const stopped = await evalJs(`(() => { const rows = [...document.querySelectorAll('.demo-table tr')].map((r) => (r.textContent || '').replace(/\\s+/g, ' ').trim()); const btn = [...document.querySelectorAll('button')].find((b) => (b.textContent || '').trim() === 'Запустить демо'); return { rows, startBtn: !!btn }; })()`);
      record('Enter stops demo', stopped.startBtn && stopped.rows.some((row) => row.includes('пауза')), JSON.stringify(stopped));
    }
  }

  await reload();
  await evalJs(`document.querySelector('.top-actions .icon-btn')?.click(); true`);
  await delay(300);
  const enState = await evalJs(`(() => {
    const coverNum = document.querySelector('.cover .cover-num');
    const settingsBtn = document.querySelectorAll('.top-actions .icon-btn')[1];
    return {
      lang: document.documentElement.lang,
      title: document.title,
      coverNum: (coverNum?.textContent || '').trim(),
      settings: settingsBtn?.getAttribute('aria-label') || ''
    };
  })()`);
  record(
    'Language toggle switches UI to English',
    enState.lang === 'en' && enState.title === 'Atlas · interactive encyclopedias' && enState.coverNum === 'VOLUME 01' && enState.settings === 'Settings',
    JSON.stringify(enState)
  );
  await evalJs(`document.querySelector('.top-actions .icon-btn')?.click(); true`);
  await delay(300);
  const ruState = await evalJs(`(() => {
    const coverNum = document.querySelector('.cover .cover-num');
    const settingsBtn = document.querySelectorAll('.top-actions .icon-btn')[1];
    return {
      lang: document.documentElement.lang,
      title: document.title,
      coverNum: (coverNum?.textContent || '').trim(),
      settings: settingsBtn?.getAttribute('aria-label') || ''
    };
  })()`);
  record(
    'Language toggle returns UI to Russian',
    ruState.lang === 'ru' && ruState.title.startsWith('Атлас') && ruState.coverNum === 'ТОМ 01' && ruState.settings === 'Настройки',
    JSON.stringify(ruState)
  );

  await evalJs(`document.querySelector('.cover.num-11')?.click(); true`);
  await delay(500);
  const sortBefore = await evalJs(`document.querySelector('.virtual-grid .article-card h4')?.textContent.trim() || ''`);
  const sortApplied = await evalJs(`(() => {
    const select = document.querySelector('.sort-select');
    if (!select) return null;
    const options = [...select.options].map((o) => (o.textContent || '').trim());
    select.value = 'title';
    select.dispatchEvent(new Event('change', { bubbles: true }));
    return { value: select.value, options };
  })()`);
  await delay(350);
  const sortAfter = await evalJs(`(() => ({
    value: document.querySelector('.sort-select')?.value || '',
    first: document.querySelector('.virtual-grid .article-card h4')?.textContent.trim() || ''
  }))()`);
  record(
    'Catalog sort by title changes order and keeps 4 options',
    !!sortApplied && sortApplied.value === 'title' && sortApplied.options.length === 4 && sortAfter.value === 'title' && sortAfter.first !== '' && sortAfter.first !== sortBefore,
    JSON.stringify({ sortBefore, sortApplied, sortAfter })
  );
  await evalJs(`(() => {
    const select = document.querySelector('.sort-select');
    if (!select) return false;
    select.value = 'default';
    select.dispatchEvent(new Event('change', { bubbles: true }));
    return true;
  })()`);
  await delay(350);
  await evalJs(`(() => {
    const grid = document.querySelector('.virtual-grid');
    if (!grid) return false;
    grid.scrollTop = 320;
    grid.dispatchEvent(new Event('scroll', { bubbles: true }));
    return true;
  })()`);
  await delay(200);
  await evalJs(`document.querySelector('.chapter-card')?.click(); true`);
  await delay(450);
  await evalJs(`document.querySelector('.crumbs .link-btn')?.click(); true`);
  await delay(600);
  const restoredScroll = await evalJs(`document.querySelector('.virtual-grid')?.scrollTop || 0`);
  record('Catalog scroll position is restored after chapter round-trip', Math.abs(restoredScroll - 320) <= 4, `scrollTop=${restoredScroll}`);

  await reload();
  await ctrlK();
  await delay(350);
  await send('Input.insertText', { text: 'Second Reality' });
  await delay(400);
  await enter();
  await delay(450);
  const articleFirst = await evalJs(`document.querySelector('.reader h2')?.textContent.trim() || ''`);
  await evalJs(`(() => {
    const chip = [...document.querySelectorAll('.reader .chip')].find((c) => (c.textContent || '').trim() === 'Future Crew');
    chip?.click();
    return !!chip;
  })()`);
  await delay(450);
  const linkedState = await evalJs(`(() => ({
    title: document.querySelector('.reader h2')?.textContent.trim() || '',
    back: [...document.querySelectorAll('.reader-bar button')].some((b) => (b.textContent || '').includes('Предыдущая статья'))
  }))()`);
  record(
    'Related article link opens target and shows back button',
    articleFirst === 'Second Reality' && linkedState.title === 'Future Crew' && linkedState.back,
    JSON.stringify({ articleFirst, linkedState })
  );
  await press('ArrowLeft', 'ArrowLeft', 37, 1);
  await delay(450);
  const backState = await evalJs(`(() => ({
    title: document.querySelector('.reader h2')?.textContent.trim() || '',
    back: [...document.querySelectorAll('.reader-bar button')].some((b) => (b.textContent || '').includes('Предыдущая статья'))
  }))()`);
  record(
    'Alt+Left returns to previous article',
    backState.title === 'Second Reality' && !backState.back,
    JSON.stringify(backState)
  );
  await evalJs(`(() => {
    const btn = [...document.querySelectorAll('.reader button')].find((b) => (b.textContent || '').includes('Копировать цитату'));
    btn?.focus();
    return !!btn;
  })()`);
  await enter();
  await delay(450);
  const copyState = await evalJs(`({
    status: (document.querySelector('.copy-status')?.textContent || '').trim(),
    hasStatus: !!document.querySelector('.copy-status[aria-live="polite"]')
  })`);
  record(
    'Copy citation action gives aria-live feedback',
    copyState.hasStatus && copyState.status === 'Цитата скопирована',
    JSON.stringify(copyState)
  );
}

let exitCode = 1;
try {
  await run();
  const failed = checks.filter((check) => !check.ok).map((check) => check.name);
  console.log(`SUMMARY: пройдено ${checks.length - failed.length} из ${checks.length}; ошибки: ${failed.length ? failed.join('; ') : 'нет'}`);
  exitCode = failed.length === 0 ? 0 : 2;
} catch (error) {
  console.error(`ОШИБКА: ${error.message}`);
  exitCode = 1;
} finally {
  if (ws) {
    try { ws.close(); } catch {
    }
  }
  if (child && child.pid) {
    spawnSync('taskkill', ['/PID', String(child.pid), '/T', '/F'], { stdio: 'ignore' });
    await delay(400);
  }
  try {
    fs.rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
  } catch {
  }
}
process.exit(exitCode);
