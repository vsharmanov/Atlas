import { Show, createEffect, createSignal, onCleanup, onMount } from 'solid-js';
import volumesData from './data/volumes.json';
import metaData from './data/meta.json';
import type { ContentPack, ResolvedTheme, TextScale, ThemeMode, Volume } from './types';
import type { Lang } from './i18n';
import { t } from './i18n';
import Shelf from './components/Shelf';
import VolumeView from './components/VolumeView';
import ChapterView from './components/ChapterView';
import ArticleReader from './components/ArticleReader';
import SearchOverlay from './components/SearchOverlay';
import SettingsModal from './components/SettingsModal';
import BookmarksView from './components/BookmarksView';

const bundledVolumes = volumesData as unknown as Volume[];
const STORAGE = {
  read: 'atlas-read',
  bookmarks: 'atlas-bookmarks',
  lang: 'atlas-lang',
  reduceMotion: 'atlas-reduce-motion',
  textScale: 'atlas-text-scale',
  theme: 'atlas-theme',
  contentPack: 'atlas-content-pack'
};

function isVolumeList(value: unknown): value is Volume[] {
  return Array.isArray(value) && value.length === 11 && value.every((v) => {
    if (!v || typeof v !== 'object') return false;
    const vol = v as Partial<Volume>;
    return typeof vol.num === 'string' && typeof vol.title === 'string' && Array.isArray(vol.cards)
      && vol.cards.every((c) => c && typeof c.id === 'string' && typeof c.title === 'string' && typeof c.status === 'string');
  });
}

function isValidPack(data: unknown): data is ContentPack {
  if (!data || typeof data !== 'object') return false;
  const pack = data as Partial<ContentPack>;
  return pack.schema === 1 && typeof pack.version === 'string' && typeof pack.checksum === 'string' && isVolumeList(pack.volumes);
}

const packDigestSource = (pack: { schema: number; version: string; volumes: Volume[] }) =>
  JSON.stringify({ schema: pack.schema, version: pack.version, volumes: pack.volumes });

async function sha256Hex(text: string): Promise<string> {
  if (!globalThis.crypto?.subtle) throw new Error('SHA-256 недоступен');
  const digest = await globalThis.crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, '0')).join('');
}

const buildContentInfo = (vols: Volume[], version: string) => ({
  version,
  articleCount: vols.reduce((sum, v) => sum + v.cards.length, 0),
  filledCount: vols.reduce((sum, v) => sum + v.cards.filter((c) => c.status !== 'stub').length, 0),
  enArticleCount: vols.reduce((sum, v) => sum + v.cards.filter((c) => c.status !== 'stub' && c.en).length, 0),
  artifactCount: vols.reduce((sum, v) => sum + v.cards.filter((c) => Array.isArray(c.artifacts) && c.artifacts.length > 0).length, 0)
});

function readStoredPack(): ContentPack | null {
  try {
    const raw = localStorage.getItem(STORAGE.contentPack);
    if (!raw) return null;
    const data = JSON.parse(raw);
    return isValidPack(data) ? data : null;
  } catch {
    return null;
  }
}

const isTextScale = (value: unknown): value is TextScale => value === 100 || value === 115 || value === 130;
const isThemeMode = (value: unknown): value is ThemeMode => value === 'system' || value === 'light' || value === 'dark';

function loadTextScale(): TextScale {
  const value = Number(localStorage.getItem(STORAGE.textScale));
  return isTextScale(value) ? value : 100;
}

function loadThemeMode(): ThemeMode {
  const value = localStorage.getItem(STORAGE.theme);
  return isThemeMode(value) ? value : 'system';
}

function prefersDark(): boolean {
  return typeof window !== 'undefined' && typeof window.matchMedia === 'function'
    ? window.matchMedia('(prefers-color-scheme: dark)').matches
    : true;
}

function loadArray(key: string): string[] {
  try {
    const parsed = JSON.parse(localStorage.getItem(key) || '[]');
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

function saveSet(key: string, set: Set<string>) {
  try { localStorage.setItem(key, JSON.stringify([...set])); } catch { /* ignore storage errors */ }
}

type View =
  | { name: 'home' }
  | { name: 'bookmarks' }
  | { name: 'volume'; vol: number }
  | { name: 'chapter'; vol: number; chapter: number };

interface ReaderRef {
  vol: number;
  id: string;
}

interface NavSnapshot {
  view: View;
  reader: ReaderRef | null;
  readerHistory: ReaderRef[];
  searchOpen: boolean;
  settingsOpen: boolean;
  readerBaseDepth: number;
}

interface HistoryState {
  atlas?: boolean;
  depth?: number;
  snapshot?: NavSnapshot;
}

export default function App() {
  const [view, setView] = createSignal<View>({ name: 'home' });
  const [volumes, setVolumes] = createSignal<Volume[]>(bundledVolumes);
  const [contentInfo, setContentInfo] = createSignal({
    version: metaData.contentVersion,
    articleCount: metaData.articles,
    filledCount: metaData.filled,
    enArticleCount: metaData.enArticles,
    artifactCount: metaData.artifactCards
  });
  const [contentPackActive, setContentPackActive] = createSignal(false);
  const [contentNotice, setContentNotice] = createSignal('');
  const [reader, setReader] = createSignal<{ vol: number; id: string } | null>(null);
  const [readerHistory, setReaderHistory] = createSignal<Array<{ vol: number; id: string }>>([]);
  const [searchOpen, setSearchOpen] = createSignal(false);
  const [settingsOpen, setSettingsOpen] = createSignal(false);
  const [lang, setLang] = createSignal<Lang>(localStorage.getItem(STORAGE.lang) === 'en' ? 'en' : 'ru');
  const [reduceMotion, setReduceMotion] = createSignal(localStorage.getItem(STORAGE.reduceMotion) === '1');
  const [textScale, setTextScale] = createSignal<TextScale>(loadTextScale());
  const [themeMode, setThemeMode] = createSignal<ThemeMode>(loadThemeMode());
  const [systemDark, setSystemDark] = createSignal(prefersDark());
  const [isWide, setIsWide] = createSignal(
    typeof window !== 'undefined' && typeof window.matchMedia === 'function'
      ? window.matchMedia('(min-width: 1025px)').matches
      : false
  );
  const resolvedTheme = (): ResolvedTheme => {
    const mode = themeMode();
    return mode === 'system' ? (systemDark() ? 'dark' : 'light') : mode;
  };
  const [readIds, setReadIds] = createSignal<Set<string>>(new Set(loadArray(STORAGE.read)));
  const [bookmarkIds, setBookmarkIds] = createSignal<Set<string>>(new Set(loadArray(STORAGE.bookmarks)));
  let searchOpener: HTMLElement | null = null;
  let settingsOpener: HTMLElement | null = null;
  let readerOpener: HTMLElement | null = null;
  let searchButton: HTMLButtonElement | undefined;
  let settingsButton: HTMLButtonElement | undefined;
  let navDepth = 0;
  let readerBase = 0;

  createEffect(() => {
    document.documentElement.lang = lang();
    document.title = t(lang(), 'appTitle');
    localStorage.setItem(STORAGE.lang, lang());
  });

  createEffect(() => {
    const value = reduceMotion();
    localStorage.setItem(STORAGE.reduceMotion, value ? '1' : '0');
    document.body.classList.toggle('reduce-motion', value);
  });

  createEffect(() => {
    const value = textScale();
    localStorage.setItem(STORAGE.textScale, String(value));
    if (value === 100) delete document.documentElement.dataset.textScale;
    else document.documentElement.dataset.textScale = String(value);
  });

  createEffect(() => {
    const mode = themeMode();
    localStorage.setItem(STORAGE.theme, mode);
    const resolved = resolvedTheme();
    document.documentElement.dataset.theme = resolved;
    document.documentElement.style.colorScheme = resolved;
  });

  createEffect(() => {
    document.body.style.overflow = ((reader() && !isWide()) || searchOpen() || settingsOpen()) ? 'hidden' : '';
  });

  const persistRead = (next: Set<string>) => {
    setReadIds(new Set(next));
    saveSet(STORAGE.read, next);
  };
  const persistBookmarks = (next: Set<string>) => {
    setBookmarkIds(new Set(next));
    saveSet(STORAGE.bookmarks, next);
  };

  const markRead = (id: string) => {
    if (readIds().has(id)) return;
    const next = new Set(readIds());
    next.add(id);
    persistRead(next);
  };

  const toggleBookmark = (id: string) => {
    const next = new Set(bookmarkIds());
    if (next.has(id)) next.delete(id); else next.add(id);
    persistBookmarks(next);
  };

  const restoreFocus = (element: HTMLElement | null) => {
    if (!element) return;
    queueMicrotask(() => {
      let target: HTMLElement | null = element.isConnected ? element : null;
      if (!target) {
        const articleId = element.getAttribute('data-article-id');
        if (articleId) {
          target = document.querySelector<HTMLElement>(`main [data-article-id="${articleId.replace(/"/g, '\\"')}"]`);
        }
      }
      if (target && target.isConnected) target.focus();
    });
  };

  const sameView = (a: View, b: View) => {
    if (a.name !== b.name) return false;
    if (a.name === 'volume' && b.name === 'volume') return a.vol === b.vol;
    if (a.name === 'chapter' && b.name === 'chapter') return a.vol === b.vol && a.chapter === b.chapter;
    return true;
  };

  const sameReader = (a: ReaderRef | null, b: ReaderRef | null) =>
    a === b || (!!a && !!b && a.vol === b.vol && a.id === b.id);

  const snapshot = (): NavSnapshot => ({
    view: view(),
    reader: reader(),
    readerHistory: readerHistory(),
    searchOpen: searchOpen(),
    settingsOpen: settingsOpen(),
    readerBaseDepth: readerBase
  });

  const applySnapshot = (next: NavSnapshot, restore = true) => {
    const prev = snapshot();
    if (!sameView(next.view, prev.view)) setView(next.view);
    if (!sameReader(next.reader, prev.reader)) setReader(next.reader);
    setReaderHistory(next.readerHistory);
    setSearchOpen(next.searchOpen);
    setSettingsOpen(next.settingsOpen);
    readerBase = next.readerBaseDepth;
    if (next.view.name !== prev.view.name) window.scrollTo(0, 0);
    if (prev.settingsOpen && !next.settingsOpen) {
      const opener = settingsOpener;
      settingsOpener = null;
      if (restore) restoreFocus(opener);
    }
    if (prev.searchOpen && !next.searchOpen) {
      const opener = searchOpener;
      searchOpener = null;
      if (restore) restoreFocus(opener);
    }
    if (prev.reader && !next.reader) {
      const opener = readerOpener;
      readerOpener = null;
      if (restore) restoreFocus(opener);
    }
  };

  const writeHistory = (mode: 'push' | 'replace', depth: number) => {
    const state: HistoryState = { atlas: true, depth, snapshot: snapshot() };
    if (mode === 'push') history.pushState(state, '');
    else history.replaceState(state, '');
  };

  const pushNav = (patch: Partial<NavSnapshot>) => {
    applySnapshot({ ...snapshot(), ...patch });
    navDepth += 1;
    writeHistory('push', navDepth);
  };

  const replaceNav = (patch: Partial<NavSnapshot>, restore = false) => {
    applySnapshot({ ...snapshot(), ...patch }, restore);
    writeHistory('replace', navDepth);
  };

  const resetNav = (patch: Partial<NavSnapshot>) => {
    applySnapshot({ ...snapshot(), ...patch });
    navDepth = 0;
    readerBase = 0;
    writeHistory('replace', 0);
  };

  const navBack = () => {
    if (navDepth > 0) history.back();
  };

  const openSearch = () => {
    if (searchOpen()) return;
    const active = document.activeElement;
    searchOpener = active instanceof HTMLElement && active !== document.body ? active : searchButton || null;
    pushNav({ searchOpen: true });
  };

  const closeSearch = () => {
    if (!searchOpen()) return;
    if (navDepth > 0) { history.back(); return; }
    setSearchOpen(false);
    const opener = searchOpener;
    searchOpener = null;
    restoreFocus(opener);
    writeHistory('replace', 0);
  };

  const openSettings = () => {
    if (settingsOpen()) return;
    const active = document.activeElement;
    settingsOpener = active instanceof HTMLElement && active !== document.body ? active : settingsButton || null;
    pushNav({ settingsOpen: true });
  };

  const closeSettings = () => {
    if (!settingsOpen()) return;
    if (navDepth > 0) { history.back(); return; }
    setSettingsOpen(false);
    const opener = settingsOpener;
    settingsOpener = null;
    restoreFocus(opener);
    writeHistory('replace', 0);
  };

  const openVolume = (index: number) => {
    pushNav({ view: { name: 'volume', vol: index }, reader: null, readerHistory: [], readerBaseDepth: 0, searchOpen: false, settingsOpen: false });
  };

  const openChapter = (vol: number, chapter: number) => {
    pushNav({ view: { name: 'chapter', vol, chapter }, reader: null, readerHistory: [], readerBaseDepth: 0 });
  };

  const goHome = () => {
    const v = view();
    if (v.name === 'home' && !reader() && !searchOpen() && !settingsOpen()) return;
    pushNav({ view: { name: 'home' }, reader: null, readerHistory: [], readerBaseDepth: 0, searchOpen: false, settingsOpen: false });
  };

  const openBookmarks = () => {
    const v = view();
    if (v.name === 'bookmarks' && !reader() && !searchOpen() && !settingsOpen()) return;
    pushNav({ view: { name: 'bookmarks' }, reader: null, readerHistory: [], readerBaseDepth: 0, searchOpen: false, settingsOpen: false });
  };

  const openArticle = (volIndex: number, articleId: string, pushHistory = false) => {
    const volume = volumes()[volIndex];
    const card = volume?.cards.find((c) => c.id === articleId);
    if (!card || card.status === 'stub') return;
    const current = reader();
    if (current && current.vol === volIndex && current.id === articleId) return;
    markRead(articleId);
    if (current) {
      if (!pushHistory) {
        const active = document.activeElement;
        if (active instanceof HTMLElement && active.closest('main')) readerOpener = active;
      }
      pushNav(pushHistory
        ? { reader: { vol: volIndex, id: articleId }, readerHistory: [...readerHistory(), current] }
        : { reader: { vol: volIndex, id: articleId }, readerHistory: [] });
    } else {
      const active = document.activeElement;
      readerOpener = active instanceof HTMLElement && active !== document.body ? active : null;
      readerBase = navDepth;
      pushNav({ reader: { vol: volIndex, id: articleId }, readerHistory: [], readerBaseDepth: readerBase });
    }
  };

  const openArticleFromSearch = (volIndex: number, articleId: string) => {
    const volume = volumes()[volIndex];
    const card = volume?.cards.find((c) => c.id === articleId);
    if (!card || card.status === 'stub') return;
    markRead(articleId);
    replaceNav({ searchOpen: false, view: { name: 'volume', vol: volIndex }, reader: null, readerHistory: [], readerBaseDepth: 0 }, false);
    readerBase = navDepth;
    pushNav({ reader: { vol: volIndex, id: articleId }, readerHistory: [], readerBaseDepth: readerBase });
  };

  const backInReader = () => {
    if (!reader()) return;
    if (readerHistory().length > 0 && navDepth > readerBase) {
      const prev = readerHistory()[readerHistory().length - 1];
      const card = volumes()[prev.vol]?.cards.find((c) => c.id === prev.id);
      if (card && card.status !== 'stub') markRead(prev.id);
      history.back();
      return;
    }
    closeReader();
  };

  const closeReader = () => {
    if (!reader()) return;
    const steps = navDepth - readerBase;
    if (steps > 0) {
      history.go(-steps);
      return;
    }
    setReader(null);
    setReaderHistory([]);
    const opener = readerOpener;
    readerOpener = null;
    restoreFocus(opener);
    writeHistory('replace', 0);
  };

  const volumeCtx = () => {
    const v = view();
    if (v.name === 'home' || v.name === 'bookmarks') return null;
    return {
      volume: volumes()[v.vol],
      index: v.vol,
      chapter: v.name === 'chapter' ? v.chapter : null
    };
  };

  const readerCtx = () => {
    const r = reader();
    if (!r) return null;
    const volume = volumes()[r.vol];
    const article = volume?.cards.find((c) => c.id === r.id);
    return article ? { volume, article } : null;
  };

  const resetProgress = () => {
    persistRead(new Set());
    persistBookmarks(new Set());
  };

  const exportProgress = () => {
    const payload = {
      app: 'atlas',
      version: 1,
      exportedAt: new Date().toISOString(),
      read: [...readIds()],
      bookmarks: [...bookmarkIds()],
      settings: { lang: lang(), reduceMotion: reduceMotion(), textScale: textScale(), theme: themeMode() }
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'atlas-progress.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  const importProgress = async (file: File) => {
    try {
      const data = JSON.parse(await file.text());
      if (Array.isArray(data.read)) persistRead(new Set(data.read.filter((x: unknown): x is string => typeof x === 'string')));
      if (Array.isArray(data.bookmarks)) persistBookmarks(new Set(data.bookmarks.filter((x: unknown): x is string => typeof x === 'string')));
      if (data.settings && typeof data.settings === 'object') {
        if (data.settings.lang === 'ru' || data.settings.lang === 'en') setLang(data.settings.lang);
        if (typeof data.settings.reduceMotion === 'boolean') setReduceMotion(data.settings.reduceMotion);
        if (isTextScale(data.settings.textScale)) setTextScale(data.settings.textScale);
        if (isThemeMode(data.settings.theme)) setThemeMode(data.settings.theme);
      }
    } catch {
      /* ignore invalid file */
    }
  };

  const applyContentPack = (pack: ContentPack) => {
    setVolumes(pack.volumes);
    setContentInfo(buildContentInfo(pack.volumes, pack.version));
    setContentPackActive(true);
    resetNav({ view: { name: 'home' }, reader: null, readerHistory: [], readerBaseDepth: 0 });
  };

  const importContentPack = async (file: File) => {
    try {
      const data = JSON.parse(await file.text());
      if (!isValidPack(data)) throw new Error('invalid pack');
      const digest = await sha256Hex(packDigestSource(data));
      if (digest !== data.checksum) throw new Error('checksum');
      try { localStorage.setItem(STORAGE.contentPack, JSON.stringify(data)); } catch { /* storage quota */ }
      applyContentPack(data);
      setContentNotice(t(lang(), 'contentPackImported'));
    } catch {
      setContentNotice(t(lang(), 'contentPackInvalid'));
    }
  };

  const rollbackContentPack = () => {
    try { localStorage.removeItem(STORAGE.contentPack); } catch { /* ignore */ }
    setVolumes(bundledVolumes);
    setContentInfo({
      version: metaData.contentVersion,
      articleCount: metaData.articles,
      filledCount: metaData.filled,
      enArticleCount: metaData.enArticles,
      artifactCount: metaData.artifactCards
    });
    setContentPackActive(false);
    setContentNotice(t(lang(), 'contentPackRolledBack'));
    resetNav({ view: { name: 'home' }, reader: null, readerHistory: [], readerBaseDepth: 0 });
  };

  onMount(() => {
    writeHistory('replace', 0);
    const onPop = (event: PopStateEvent) => {
      const state = event.state as HistoryState | null;
      if (!state?.atlas || !state.snapshot) return;
      navDepth = state.depth ?? 0;
      applySnapshot(state.snapshot);
    };
    window.addEventListener('popstate', onPop);
    onCleanup(() => window.removeEventListener('popstate', onPop));
  });

  onMount(() => {
    let start: { x: number; y: number; time: number } | null = null;
    const onStart = (e: TouchEvent) => {
      if (e.touches.length !== 1) { start = null; return; }
      const touch = e.touches[0];
      start = touch.clientX <= 24 ? { x: touch.clientX, y: touch.clientY, time: Date.now() } : null;
    };
    const onEnd = (e: TouchEvent) => {
      if (!start) return;
      const touch = e.changedTouches[0];
      const dx = touch.clientX - start.x;
      const dy = Math.abs(touch.clientY - start.y);
      const dt = Date.now() - start.time;
      start = null;
      if (dx >= 64 && dy <= 80 && dt <= 1000 && (settingsOpen() || searchOpen() || reader() || view().name !== 'home')) {
        navBack();
      }
    };
    window.addEventListener('touchstart', onStart, { passive: true });
    window.addEventListener('touchend', onEnd, { passive: true });
    onCleanup(() => {
      window.removeEventListener('touchstart', onStart);
      window.removeEventListener('touchend', onEnd);
    });
  });

  onMount(() => {
    let cancelled = false;
    (async () => {
      const stored = readStoredPack();
      if (!stored) return;
      try {
        const digest = await sha256Hex(packDigestSource(stored));
        if (digest !== stored.checksum) {
          localStorage.removeItem(STORAGE.contentPack);
          return;
        }
        if (!cancelled) applyContentPack(stored);
      } catch {
        /* ignore corrupted stored pack */
      }
    })();
    onCleanup(() => { cancelled = true; });
  });

  onMount(() => {
    if (typeof window.matchMedia !== 'function') return;
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = (event: MediaQueryListEvent) => setSystemDark(event.matches);
    media.addEventListener?.('change', onChange);
    onCleanup(() => media.removeEventListener?.('change', onChange));
  });

  onMount(() => {
    if (typeof window.matchMedia !== 'function') return;
    const media = window.matchMedia('(min-width: 1025px)');
    const onChange = (event: MediaQueryListEvent) => setIsWide(event.matches);
    setIsWide(media.matches);
    media.addEventListener?.('change', onChange);
    onCleanup(() => media.removeEventListener?.('change', onChange));
  });

  onMount(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        openSearch();
        return;
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'b' && readerCtx()) {
        e.preventDefault();
        toggleBookmark(readerCtx()!.article.id);
        return;
      }
      if (e.altKey && e.key === 'ArrowLeft' && reader() && readerHistory().length > 0) {
        e.preventDefault();
        backInReader();
        return;
      }
      if (e.key === 'Escape') {
        if (settingsOpen()) closeSettings();
        else if (searchOpen()) closeSearch();
        else if (reader()) closeReader();
      }
    };
    window.addEventListener('keydown', onKey);
    onCleanup(() => window.removeEventListener('keydown', onKey));
  });

  return (
    <div class="app" classList={{ 'reader-docked': !!readerCtx() && isWide() }}>
      <a class="skip-link" href="#main">{t(lang(), 'skipToContent')}</a>
      <header class="topbar">
        <button type="button" class="brand" onClick={goHome} aria-label={t(lang(), 'homeAria')}>
          <b>{t(lang(), 'brand')}</b>
          <span class="brand-sub">· {t(lang(), 'brandSub')}</span>
        </button>
        <button ref={(el) => { searchButton = el; }} type="button" class="topsearch-trigger" onClick={openSearch} aria-label={t(lang(), 'search')}>
          <span class="search-icon" aria-hidden="true">⌕</span>
          <span>{t(lang(), 'searchPlaceholder')}</span>
          <kbd>Ctrl K</kbd>
        </button>
        <div class="top-actions">
          <button type="button" class="icon-btn" onClick={() => setLang(lang() === 'ru' ? 'en' : 'ru')} aria-label={t(lang(), 'language')}>
            {lang().toUpperCase()}
          </button>
          <button ref={(el) => { settingsButton = el; }} type="button" class="icon-btn" onClick={openSettings} aria-label={t(lang(), 'settings')}>
            ⚙
          </button>
        </div>
      </header>

      <main id="main">
        <Show
          when={volumeCtx()}
          keyed
          fallback={
            <Show
              when={view().name === 'bookmarks'}
              fallback={<Shelf volumes={volumes()} read={readIds()} lang={lang()} theme={resolvedTheme()} onOpen={openVolume} />}
            >
              <BookmarksView
                volumes={volumes()}
                bookmarks={bookmarkIds()}
                lang={lang()}
                activeArticleId={reader()?.id ?? null}
                onOpenArticle={(vi, id) => openArticle(vi, id)}
                onRemoveBookmark={(id) => toggleBookmark(id)}
              />
            </Show>
          }
        >
          {(ctx) => (
            <Show
              when={ctx.chapter !== null}
              fallback={
                <VolumeView
                  volume={ctx.volume}
                  lang={lang()}
                  read={readIds()}
                  bookmarks={bookmarkIds()}
                  activeArticleId={reader()?.id ?? null}
                  reduceMotion={reduceMotion()}
                  theme={resolvedTheme()}
                  onBack={navBack}
                  onOpenChapter={(chapterIndex) => openChapter(ctx.index, chapterIndex)}
                  onOpenArticle={(id) => openArticle(ctx.index, id)}
                />
              }
            >
              <ChapterView
                volume={ctx.volume}
                chapterIndex={ctx.chapter as number}
                lang={lang()}
                read={readIds()}
                bookmarks={bookmarkIds()}
                activeArticleId={reader()?.id ?? null}
                theme={resolvedTheme()}
                onBack={navBack}
                onOpenChapter={(chapterIndex) => openChapter(ctx.index, chapterIndex)}
                onOpenArticle={(id) => openArticle(ctx.index, id)}
              />
            </Show>
          )}
        </Show>
      </main>

      <Show when={readerCtx()} keyed>
        {(ctx) => (
          <ArticleReader
            article={ctx.article}
            volume={ctx.volume}
            lang={lang()}
            theme={resolvedTheme()}
            docked={isWide()}
            bookmarked={bookmarkIds().has(ctx.article.id)}
            canGoBack={readerHistory().length > 0}
            onBack={() => backInReader()}
            onClose={() => closeReader()}
            onToggleBookmark={() => toggleBookmark(ctx.article.id)}
            onOpenArticle={(id) => {
              const current = reader();
              if (current) openArticle(current.vol, id, true);
            }}
          />
        )}
      </Show>

      <Show when={searchOpen()}>
        <SearchOverlay
          volumes={volumes()}
          lang={lang()}
          onClose={() => closeSearch()}
          onOpenArticle={(vi, id) => openArticleFromSearch(vi, id)}
        />
      </Show>

      <Show when={settingsOpen()}>
        <SettingsModal
          lang={lang()}
          setLang={setLang}
          reduceMotion={reduceMotion()}
          setReduceMotion={setReduceMotion}
          textScale={textScale()}
          setTextScale={setTextScale}
          themeMode={themeMode()}
          setThemeMode={(value) => setThemeMode(value)}
          contentVersion={contentInfo().version}
          appVersion={metaData.appVersion}
          articleCount={contentInfo().articleCount}
          filledCount={contentInfo().filledCount}
          enArticleCount={contentInfo().enArticleCount}
          artifactCount={contentInfo().artifactCount}
          contentPackActive={contentPackActive()}
          contentNotice={contentNotice()}
          onImportContentPack={importContentPack}
          onRollbackContent={rollbackContentPack}
          readCount={readIds().size}
          bookmarkCount={bookmarkIds().size}
          onReset={resetProgress}
          onExport={exportProgress}
          onImportFile={importProgress}
          onClose={() => closeSettings()}
        />
      </Show>

      <nav class="bottom-nav" aria-label={t(lang(), 'navigation')}>
        <button
          type="button"
          classList={{ active: view().name === 'home' && !reader() && !searchOpen() && !settingsOpen() }}
          aria-current={view().name === 'home' ? 'page' : undefined}
          onClick={goHome}
        >
          <span class="bn-icon" aria-hidden="true">▤</span>
          <span>{t(lang(), 'shelfNav')}</span>
        </button>
        <button
          type="button"
          classList={{ active: searchOpen() }}
          aria-expanded={searchOpen()}
          onClick={openSearch}
        >
          <span class="bn-icon" aria-hidden="true">⌕</span>
          <span>{t(lang(), 'search')}</span>
        </button>
        <button
          type="button"
          classList={{ active: view().name === 'bookmarks' && !reader() }}
          aria-current={view().name === 'bookmarks' ? 'page' : undefined}
          onClick={openBookmarks}
        >
          <span class="bn-icon" aria-hidden="true">★</span>
          <span>{t(lang(), 'bookmarksTitle')}</span>
        </button>
        <button
          type="button"
          classList={{ active: settingsOpen() }}
          aria-expanded={settingsOpen()}
          onClick={openSettings}
        >
          <span class="bn-icon" aria-hidden="true">⚙</span>
          <span>{t(lang(), 'settings')}</span>
        </button>
      </nav>
    </div>
  );
}
