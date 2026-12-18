#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const args = process.argv.slice(2);
const scenario = args.find((a) => !a.startsWith('--')) || 'compact';
const argValue = (name, fallback = null) => {
  const index = args.indexOf(name);
  return index >= 0 && args[index + 1] ? args[index + 1] : fallback;
};
const PORT = Number(argValue('--port', '9222')) || 9222;
const OUT = path.resolve(argValue('--out', `dist/android-emulator/qa-android-${scenario}.json`));
const TIMEOUT_MS = Number(argValue('--timeout', '45000')) || 45000;

const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const checks = [];

function record(name, ok, detail) {
  const entry = { name, ok: !!ok, detail };
  checks.push(entry);
  console.log(`${entry.ok ? 'PASS' : 'FAIL'} ${name}: ${typeof detail === 'string' ? detail : JSON.stringify(detail)}`);
}

function adb(cmdArgs) {
  return execFileSync('adb', cmdArgs, { encoding: 'utf8', timeout: 20000 }).trim();
}

function pressBack() {
  adb(['shell', 'input', 'keyevent', '4']);
}

async function androidBack(evaluate, expression, okFn) {
  let value = null;
  for (let attempt = 0; attempt < 2; attempt++) {
    pressBack();
    await delay(800);
    value = parseJson(await evaluate(expression));
    if (okFn(value)) return value;
  }
  return value;
}

function connectWs(wsUrl) {
  return new Promise((resolve, reject) => {
    const socket = new WebSocket(wsUrl);
    const pending = new Map();
    let seq = 0;
    const send = (method, params = {}) => new Promise((res, rej) => {
      const id = ++seq;
      const timer = setTimeout(() => {
        pending.delete(id);
        rej(new Error(`CDP timeout: ${method}`));
      }, 20000);
      pending.set(id, {
        resolve: (value) => { clearTimeout(timer); res(value); },
        reject: (err) => { clearTimeout(timer); rej(err); }
      });
      socket.send(JSON.stringify({ id, method, params }));
    });
    socket.addEventListener('message', (event) => {
      let message;
      try {
        message = JSON.parse(typeof event.data === 'string' ? event.data : Buffer.from(event.data).toString('utf8'));
      } catch {
        return;
      }
      if (!message.id || !pending.has(message.id)) return;
      const waiter = pending.get(message.id);
      pending.delete(message.id);
      if (message.error) waiter.reject(new Error(JSON.stringify(message.error)));
      else waiter.resolve(message.result);
    });
    socket.addEventListener('open', () => resolve({ socket, send }), { once: true });
    socket.addEventListener('error', () => reject(new Error('CDP websocket error')));
    socket.addEventListener('close', () => {
      for (const waiter of pending.values()) waiter.reject(new Error('CDP websocket closed'));
      pending.clear();
    });
  });
}

function liveWebViewSockets() {
  try {
    const unix = adb(['shell', 'cat', '/proc/net/unix']);
    return [...new Set(unix.match(/webview_devtools_remote_\d+/g) || [])];
  } catch {
    return [];
  }
}

function refreshAdbForward() {
  for (const socket of liveWebViewSockets()) {
    try { adb(['forward', '--remove', `tcp:${PORT}`]); } catch { /* ignore */ }
    try {
      adb(['forward', `tcp:${PORT}`, `localabstract:${socket}`]);
      return socket;
    } catch {
      /* ignore */
    }
  }
  return null;
}

async function connectCdp({ reconnect = false } = {}) {
  const timeoutMs = reconnect ? 12000 : TIMEOUT_MS;
  const deadline = Date.now() + timeoutMs;
  let lastError = '';
  let lastRefresh = 0;
  let missingSocket = 0;
  while (Date.now() < deadline) {
    try {
      const response = await fetch(`http://127.0.0.1:${PORT}/json`, { signal: AbortSignal.timeout(2000) });
      if (response.ok) {
        const targets = await response.json();
        const page = targets.find((target) => target.webSocketDebuggerUrl);
        if (page) {
          const wsUrl = page.webSocketDebuggerUrl.replace(/^ws:\/\/[^/]+/, `ws://127.0.0.1:${PORT}`);
          return await connectWs(wsUrl);
        }
      }
    } catch (error) {
      lastError = String(error);
      if (reconnect && Date.now() - lastRefresh >= 1000) {
        lastRefresh = Date.now();
        if (!refreshAdbForward()) {
          missingSocket++;
          if (missingSocket >= 2) throw new Error(`WebView CDP socket not found: ${lastError}`);
        } else {
          missingSocket = 0;
        }
      }
    }
    await delay(500);
  }
  throw new Error(`CDP port ${PORT} not reachable: ${lastError}`);
}

function makeEvaluate(send) {
  return async (expression) => {
    let result;
    try {
      result = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true, userGesture: true });
    } catch (error) {
      const snippet = expression.replace(/\s+/g, ' ').slice(0, 90);
      throw new Error(`${error.message} [${snippet}]`);
    }
    if (result.exceptionDetails) {
      throw new Error(result.exceptionDetails.exception?.description || result.exceptionDetails.text || JSON.stringify(result.exceptionDetails));
    }
    return result.result?.value;
  };
}

const session = { socket: null, send: null, evaluate: null };

async function openSession(options = {}) {
  if (session.socket) {
    try { session.socket.close(); } catch { /* ignore */ }
  }
  const { socket, send } = await connectCdp(options);
  session.socket = socket;
  session.send = send;
  session.evaluate = makeEvaluate(send);
}

async function evaluateWithReconnect(expression) {
  try {
    return await session.evaluate(expression);
  } catch (error) {
    const message = String((error && error.message) || error);
    if (!/CDP timeout|CDP websocket/.test(message)) throw error;
    console.log(`CDP reconnect after: ${message}`);
    await delay(1000);
    await openSession({ reconnect: true });
    await waitApp(session.evaluate);
    return await session.evaluate(expression);
  }
}

async function waitApp(evaluate) {
  for (let i = 0; i < 80; i++) {
    try {
      if (await evaluate(`document.readyState === 'complete' && !!document.querySelector('.skip-link') && !!document.querySelector('.bottom-nav')`)) {
        return;
      }
    } catch {
      /* context reloading */
    }
    await delay(500);
  }
  throw new Error('App UI not found via CDP');
}

function parseJson(value) {
  return JSON.parse(value);
}

async function scenarioCompact(evaluate) {
  await evaluate(`(() => { try { localStorage.removeItem('atlas-bookmarks'); localStorage.removeItem('atlas-read'); } catch (e) {} return true; })()`);
  try {
    await evaluate('location.reload(); true');
  } catch {
    /* navigation may destroy the execution context */
  }
  await delay(1200);
  await waitApp(evaluate);

  const layout = parseJson(await evaluate(`(() => {
    const nav = document.querySelector('.bottom-nav');
    const cs = getComputedStyle(nav);
    const app = getComputedStyle(document.querySelector('.app'));
    const rect = nav.getBoundingClientRect();
    const buttons = [...nav.querySelectorAll('button')].map((b) => ({ label: (b.textContent || '').trim(), h: Math.round(b.getBoundingClientRect().height) }));
    return JSON.stringify({ w: innerWidth, h: innerHeight, display: cs.display, position: cs.position, dir: cs.flexDirection, bottom: Math.round(rect.bottom), navH: Math.round(rect.height), padLeft: app.paddingLeft, padBottom: app.paddingBottom, buttons });
  })()`));
  record('Compact: bottom navigation bar visible', layout.display === 'flex' && layout.position === 'fixed' && layout.dir === 'row' && Math.abs(layout.bottom - layout.h) <= 2, layout);
  record('Compact: 4 nav buttons >= 44px', layout.buttons.length === 4 && layout.buttons.every((b) => b.h >= 44), layout.buttons);
  record('Compact: app offset for bottom bar', layout.padLeft === '0px' && parseFloat(layout.padBottom) >= 60, { padLeft: layout.padLeft, padBottom: layout.padBottom });

  await evaluate(`(() => { const b = [...document.querySelectorAll('.bottom-nav button')].find((x) => (x.textContent || '').includes('Закладки')); b && b.click(); return !!b; })()`);
  await delay(450);
  const empty = parseJson(await evaluate(`JSON.stringify({ title: document.querySelector('.bookmarks-hero h1')?.textContent?.trim() || '', empty: !!document.querySelector('.bookmarks-empty'), depth: history.state?.depth, active: [...document.querySelectorAll('.bottom-nav button')].find((x) => (x.textContent || '').includes('Закладки'))?.classList.contains('active') })`));
  record('Compact: Bookmarks screen opens from bottom nav', empty.title === 'Закладки' && empty.active === true && empty.depth === 1, empty);
  record('Compact: Bookmarks empty state', empty.empty === true, empty);

  await evaluate(`(() => { const b = [...document.querySelectorAll('.bottom-nav button')].find((x) => (x.textContent || '').includes('Полка')); b && b.click(); return !!b; })()`);
  await delay(400);
  const homeOk = await evaluate(`!!document.querySelector('.shelf-grid')`);
  record('Compact: Shelf opens from bottom nav', homeOk === true, { homeOk });

  await evaluate(`document.querySelector('.cover.num-11')?.click(); true`);
  await delay(450);
  await evaluate(`document.querySelector('.article-card:not(.stub)')?.click(); true`);
  await delay(550);
  const reader = parseJson(await evaluate(`(() => { const h2 = document.querySelector('.reader h2'); const bm = [...document.querySelectorAll('.reader-bar button')].find((b) => (b.textContent || '').includes('закладк')); return JSON.stringify({ open: !!document.querySelector('.reader'), title: h2?.textContent?.trim() || '', bmText: bm?.textContent?.trim() || '', docked: document.querySelector('.reader-backdrop')?.classList.contains('docked') || false }); })()`));
  record('Compact: article opens as full-screen reader', reader.open && reader.title.length > 0 && !reader.docked, reader);

  await evaluate(`(() => { const bm = [...document.querySelectorAll('.reader-bar button')].find((b) => (b.textContent || '').includes('закладк')); bm && bm.click(); return !!bm; })()`);
  await delay(300);
  const marked = parseJson(await evaluate(`JSON.stringify({ stored: JSON.parse(localStorage.getItem('atlas-bookmarks') || '[]'), pressed: [...document.querySelectorAll('.reader-bar button')].find((b) => (b.textContent || '').includes('закладк'))?.getAttribute('aria-pressed') })`));
  record('Compact: bookmark toggles and persists', marked.pressed === 'true' && Array.isArray(marked.stored) && marked.stored.length >= 1, marked);

  const share = parseJson(await evaluate(`JSON.stringify({ bridge: typeof window.AtlasNative?.share === 'function', hasShareBtn: [...document.querySelectorAll('.reader-share-actions button')].some((b) => (b.textContent || '').trim() === 'Поделиться') })`));
  record('Compact: Android share bridge and Share button available', share.bridge === true && share.hasShareBtn === true, share);

  const afterBack1 = await androidBack(
    evaluate,
    `JSON.stringify({ reader: !!document.querySelector('.reader'), volHero: !!document.querySelector('.vol-hero'), depth: history.state?.depth })`,
    (v) => !v.reader && v.volHero
  );
  record('Compact: Android Back closes article via WebView history', afterBack1.reader === false && afterBack1.volHero === true, afterBack1);

  await evaluate(`(() => { const b = [...document.querySelectorAll('.bottom-nav button')].find((x) => (x.textContent || '').includes('Поиск')); b && b.click(); return !!b; })()`);
  await delay(450);
  const searchOpen = await evaluate(`!!document.querySelector('.search-modal')`);
  record('Compact: Search opens from bottom nav', searchOpen === true, { searchOpen });
  await evaluate(`(() => { if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); return true; })()`);
  const afterBack2 = await androidBack(
    evaluate,
    `JSON.stringify({ search: !!document.querySelector('.search-modal'), volHero: !!document.querySelector('.vol-hero') })`,
    (v) => !v.search && v.volHero
  );
  record('Compact: Android Back closes search', afterBack2.search === false && afterBack2.volHero === true, afterBack2);

  await evaluate(`(() => { const b = [...document.querySelectorAll('.bottom-nav button')].find((x) => (x.textContent || '').includes('Закладки')); b && b.click(); return !!b; })()`);
  await delay(450);
  const list = parseJson(await evaluate(`JSON.stringify({ rows: document.querySelectorAll('.bookmark-row').length, title: document.querySelector('.bookmark-title')?.textContent?.trim() || '', removeLabel: document.querySelector('.bookmark-remove')?.getAttribute('aria-label') || '' })`));
  record('Compact: Bookmarks list shows saved article', list.rows === 1 && list.title.length > 0 && list.removeLabel === 'Убрать из закладок', list);
  await evaluate(`document.querySelector('.bookmark-remove')?.click(); true`);
  await delay(400);
  const removed = parseJson(await evaluate(`JSON.stringify({ rows: document.querySelectorAll('.bookmark-row').length, empty: !!document.querySelector('.bookmarks-empty'), stored: JSON.parse(localStorage.getItem('atlas-bookmarks') || '[]') })`));
  record('Compact: Bookmark removes from list', removed.rows === 0 && removed.empty === true && removed.stored.length === 0, removed);

  const afterBack3 = await androidBack(
    evaluate,
    `JSON.stringify({ volHero: !!document.querySelector('.vol-hero'), bookmarks: !!document.querySelector('.bookmarks-hero') })`,
    (v) => v.volHero && !v.bookmarks
  );
  record('Compact: Android Back returns from bookmarks to volume', afterBack3.volHero === true && afterBack3.bookmarks === false, afterBack3);
}

async function scenarioMedium(evaluate) {
  const layout = parseJson(await evaluate(`(() => {
    const nav = document.querySelector('.bottom-nav');
    const cs = getComputedStyle(nav);
    const app = getComputedStyle(document.querySelector('.app'));
    const rect = nav.getBoundingClientRect();
    const buttons = [...nav.querySelectorAll('button')].map((b) => ({ label: (b.textContent || '').trim(), dir: getComputedStyle(b).flexDirection, h: Math.round(b.getBoundingClientRect().height) }));
    return JSON.stringify({ w: innerWidth, h: innerHeight, display: cs.display, position: cs.position, dir: cs.flexDirection, navW: Math.round(rect.width), left: Math.round(rect.left), padLeft: app.paddingLeft, buttons });
  })()`));
  record('Medium: navigation rail on the left (72px)', layout.display === 'flex' && layout.position === 'fixed' && layout.dir === 'column' && layout.navW === 72 && layout.left === 0, layout);
  record('Medium: app offset for rail', layout.padLeft === '72px', { padLeft: layout.padLeft });
  record('Medium: 4 rail buttons >= 44px', layout.buttons.length === 4 && layout.buttons.every((b) => b.h >= 44), layout.buttons);

  const shelfCols = Number(await evaluate(`getComputedStyle(document.querySelector('.shelf-grid')).gridTemplateColumns.split(' ').length`));
  record('Medium: shelf grid two columns', shelfCols === 2, { shelfCols });

  await evaluate(`document.querySelector('.cover.num-11')?.click(); true`);
  await delay(550);
  const catalog = parseJson(await evaluate(`JSON.stringify({ style: document.querySelector('.virtual-row-grid')?.style.gridTemplateColumns || '', chapterCols: (getComputedStyle(document.querySelector('.chapter-grid')).gridTemplateColumns.split(' ') || []).length, cards: document.querySelectorAll('.virtual-grid .article-card').length })`));
  record('Medium: catalog two columns', catalog.style.startsWith('repeat(2,') && catalog.cards > 0, catalog);
  record('Medium: chapter map two columns', Number(catalog.chapterCols) === 2, { chapterCols: catalog.chapterCols });

  await evaluate(`(() => { const b = [...document.querySelectorAll('.bottom-nav button')].find((x) => (x.textContent || '').includes('Закладки')); b && b.click(); return !!b; })()`);
  await delay(500);
  const bookmarks = parseJson(await evaluate(`JSON.stringify({ title: document.querySelector('.bookmarks-hero h1')?.textContent?.trim() || '', railW: Math.round(document.querySelector('.bottom-nav').getBoundingClientRect().width) })`));
  record('Medium: Bookmarks opens from rail', bookmarks.title === 'Закладки' && bookmarks.railW === 72, bookmarks);
  const afterBack = await androidBack(
    evaluate,
    `JSON.stringify({ volHero: !!document.querySelector('.vol-hero'), bookmarks: !!document.querySelector('.bookmarks-hero') })`,
    (v) => v.volHero && !v.bookmarks
  );
  const afterBackOk = afterBack.volHero === true && afterBack.bookmarks === false;
  record('Medium: Android Back returns to volume', afterBackOk === true, afterBack);
}

async function scenarioExpanded(evaluate) {
  const layout = parseJson(await evaluate(`(() => {
    const nav = document.querySelector('.bottom-nav');
    const cs = getComputedStyle(nav);
    const app = getComputedStyle(document.querySelector('.app'));
    const rect = nav.getBoundingClientRect();
    const buttons = [...nav.querySelectorAll('button')].map((b) => ({ label: (b.textContent || '').trim(), dir: getComputedStyle(b).flexDirection, h: Math.round(b.getBoundingClientRect().height) }));
    return JSON.stringify({ w: innerWidth, h: innerHeight, display: cs.display, position: cs.position, navW: Math.round(rect.width), padLeft: app.paddingLeft, buttons });
  })()`));
  record('Expanded: sidebar navigation (200px)', layout.display === 'flex' && layout.position === 'fixed' && layout.navW === 200, layout);
  record('Expanded: app offset for sidebar', layout.padLeft === '200px', { padLeft: layout.padLeft });
  record('Expanded: 4 sidebar buttons with row layout', layout.buttons.length === 4 && layout.buttons.every((b) => b.dir === 'row' && b.h >= 44), layout.buttons);

  await evaluate(`document.querySelector('.cover.num-11')?.click(); true`);
  await delay(550);
  await evaluate(`document.querySelector('.article-card:not(.stub)')?.click(); true`);
  await delay(650);
  const docked = parseJson(await evaluate(`(() => {
    const rb = document.querySelector('.reader-backdrop');
    const main = document.querySelector('main');
    return JSON.stringify({
      open: !!document.querySelector('.reader'),
      docked: rb?.classList.contains('docked') || false,
      title: document.querySelector('.reader h2')?.textContent?.trim() || '',
      mainMarginRight: parseFloat(getComputedStyle(main).marginRight) || 0,
      bodyOverflow: getComputedStyle(document.body).overflow,
      ariaModal: document.querySelector('.reader')?.getAttribute('aria-modal'),
      readerWidth: Math.round(rb?.getBoundingClientRect().width || 0),
      innerWidth
    });
  })()`));
  record('Expanded: reader opens as docked master-detail panel', docked.open && docked.docked && docked.mainMarginRight > 100 && docked.bodyOverflow !== 'hidden' && docked.ariaModal === null, docked);

  await evaluate(`(() => {
    const input = document.querySelector('.filter-input');
    if (!input) return false;
    input.value = 'Second Reality';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    return true;
  })()`);
  await delay(600);
  const switchTitle = parseJson(await evaluate(`(() => {
    const before = document.querySelector('.reader h2')?.textContent?.trim() || '';
    const cards = [...document.querySelectorAll('main .article-card:not(.stub)')];
    const target = cards.find((c) => (c.querySelector('h4')?.textContent?.trim() || '') === 'Second Reality');
    target?.click();
    return JSON.stringify({ hasTarget: !!target, before, targetTitle: target?.querySelector('h4')?.textContent?.trim() || '', visible: cards.map((c) => (c.querySelector('h4')?.textContent?.trim() || '')).slice(0, 5) });
  })()`));
  await delay(600);
  const afterSwitch = parseJson(await evaluate(`JSON.stringify({ title: document.querySelector('.reader h2')?.textContent?.trim() || '', docked: document.querySelector('.reader-backdrop')?.classList.contains('docked') || false })`));
  record('Expanded: clicking list article switches reader pane', switchTitle.hasTarget && afterSwitch.docked && afterSwitch.title === 'Second Reality' && afterSwitch.title !== switchTitle.before, { switchTitle, afterSwitch });

  const closed = await androidBack(
    evaluate,
    `JSON.stringify({ reader: !!document.querySelector('.reader'), volHero: !!document.querySelector('.vol-hero'), margin: parseFloat(getComputedStyle(document.querySelector('main')).marginRight) || 0 })`,
    (v) => !v.reader && v.volHero && v.margin === 0
  );
  record('Expanded: Android Back closes docked reader', closed.reader === false && closed.volHero === true && closed.margin === 0, closed);
}

async function run() {
  if (!['compact', 'medium', 'expanded'].includes(scenario)) {
    throw new Error(`Unknown scenario: ${scenario}`);
  }
  await openSession();
  await waitApp(session.evaluate);
  const evaluate = evaluateWithReconnect;
  if (scenario === 'compact') await scenarioCompact(evaluate);
  else if (scenario === 'medium') await scenarioMedium(evaluate);
  else await scenarioExpanded(evaluate);
  try { session.socket?.close(); } catch { /* ignore */ }
}

let exitCode = 1;
try {
  await run();
  const failed = checks.filter((check) => !check.ok).map((check) => check.name);
  console.log(`SUMMARY ${scenario}: пройдено ${checks.length - failed.length} из ${checks.length}; ошибки: ${failed.length ? failed.join('; ') : 'нет'}`);
  exitCode = failed.length === 0 ? 0 : 2;
} catch (error) {
  console.error(`ОШИБКА ${scenario}: ${error.message}`);
  exitCode = 1;
} finally {
  try {
    fs.mkdirSync(path.dirname(OUT), { recursive: true });
    fs.writeFileSync(OUT, JSON.stringify({ scenario, checks }, null, 2));
    console.log(`Report: ${OUT}`);
  } catch (error) {
    console.error(`Не удалось записать отчёт: ${error.message}`);
  }
}
process.exit(exitCode);
