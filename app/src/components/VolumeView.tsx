import { For, Show, createMemo, createSignal } from 'solid-js';
import type { Article, ResolvedTheme, Route, Volume } from '../types';
import type { Lang } from '../i18n';
import { t } from '../i18n';
import {
  articleSearchText,
  articleTitle,
  localizedCategory,
  localizedChapter,
  localizedRoute,
  localizedStandMeta,
  volumeMetaphor,
  volumeOne,
  volumeStandLabel,
  volumeSubtitle,
  volumeTitle
} from '../content';
import { themeStyle } from '../lib';
import ArticleCard from './ArticleCard';
import DemoStand from './DemoStand';
import SignatureStand from './SignatureStand';
import VirtualGrid from './VirtualGrid';

export default function VolumeView(props: {
  volume: Volume;
  lang: Lang;
  read: Set<string>;
  bookmarks: Set<string>;
  activeArticleId?: string | null;
  reduceMotion: boolean;
  theme: ResolvedTheme;
  onBack: () => void;
  onOpenChapter: (chapterIndex: number) => void;
  onOpenArticle: (articleId: string) => void;
}) {
  const [category, setCategory] = createSignal('');
  const [query, setQuery] = createSignal('');
  const [onlyReady, setOnlyReady] = createSignal(false);
  const [sortBy, setSortBy] = createSignal<'default' | 'title' | 'category' | 'ready'>('default');

  const categories = createMemo(() => {
    const seen = new Set<string>();
    const out: string[] = [];
    for (const card of props.volume.cards) {
      if (!seen.has(card.category)) { seen.add(card.category); out.push(card.category); }
    }
    return out;
  });

  const filtered = createMemo(() => {
    const q = query().trim().toLowerCase();
    const list = props.volume.cards.filter((card) => {
      if (category() && card.category !== category()) return false;
      if (onlyReady() && card.status === 'stub') return false;
      if (q && !articleSearchText(card).toLowerCase().includes(q)) return false;
      return true;
    });
    const sort = sortBy();
    if (sort === 'default') return list;
    const byTitle = (a: Article, b: Article) => articleTitle(a, props.lang).localeCompare(articleTitle(b, props.lang), props.lang);
    if (sort === 'title') return [...list].sort(byTitle);
    if (sort === 'category') {
      return [...list].sort((a, b) => localizedCategory(props.volume, a.category, props.lang).localeCompare(localizedCategory(props.volume, b.category, props.lang), props.lang) || byTitle(a, b));
    }
    return [...list].sort((a, b) => Number(a.status === 'stub') - Number(b.status === 'stub') || byTitle(a, b));
  });
  const standMeta = () => localizedStandMeta(props.volume, props.lang);
  const findCard = (id: string): Article | undefined => props.volume.cards.find((c) => c.id === id);

  const routeCards = (route: Route) =>
    route.steps.map(findCard).filter((c): c is Article => Boolean(c));
  const routeReady = (route: Route) => routeCards(route).filter((c) => c.status !== 'stub');
  const routeRead = (route: Route) => routeReady(route).filter((c) => props.read.has(c.id)).length;
  const routeIsDone = (route: Route) => {
    const ready = routeReady(route);
    return ready.length > 0 && ready.every((c) => props.read.has(c.id));
  };

  const startRoute = (route: Route) => {
    const ready = routeReady(route);
    const next = ready.find((card) => !props.read.has(card.id)) || ready[0];
    if (next) props.onOpenArticle(next.id);
  };

  return (
    <div class="volume-shell" style={themeStyle(props.volume, props.theme)}>
      <div class="wrap volume-wrap">
        <nav class="crumbs" aria-label={t(props.lang, 'navigation')}>
          <button type="button" class="link-btn" onClick={() => props.onBack()}>← {t(props.lang, 'backToShelf')}</button>
        </nav>

        <header class="vol-hero">
          <div class="vol-hero-meta">
            <span class="mono">{t(props.lang, 'volumeUpper')} {props.volume.num}</span>
            <span class="dot">·</span>
            <span>{volumeSubtitle(props.volume, props.lang)}</span>
          </div>
          <h1>{volumeTitle(props.volume, props.lang)}</h1>
          <p class="vol-one">{volumeOne(props.volume, props.lang)}</p>
          <div class="vol-tags">
            <span class="tag">{props.volume.total} {t(props.lang, 'articlesLabel')}</span>
            <span class="tag">{props.volume.filled} {t(props.lang, 'readyCount')}</span>
            <span class="tag">{t(props.lang, 'theme')}: {volumeMetaphor(props.volume, props.lang)}</span>
            <span class="tag">{t(props.lang, 'standSignature')}: {volumeStandLabel(props.volume, props.lang)}</span>
          </div>
        </header>

        <section class="section" aria-labelledby="stand-heading">
          <h2 id="stand-heading" class="section-title">{t(props.lang, 'standSignature')}</h2>
          <Show
            when={standMeta()}
            fallback={
              <div class="stand-card stand-placeholder">
                <h3>{volumeStandLabel(props.volume, props.lang)}</h3>
                <p><b>{t(props.lang, 'metaphorLabel')}</b> {volumeMetaphor(props.volume, props.lang).toLowerCase()}.</p>
                <p>{t(props.lang, 'standNote')}</p>
              </div>
            }
          >
            {(meta) => (meta().kind === 'demo'
              ? <DemoStand lang={props.lang} reduceMotion={props.reduceMotion} meta={meta()} />
              : <SignatureStand lang={props.lang} meta={meta()} />)}
          </Show>
        </section>

        <section class="section" aria-labelledby="map-heading">
          <h2 id="map-heading" class="section-title">{t(props.lang, 'volumeMap')}</h2>
          <div class="chapter-grid">
            <For each={props.volume.chapters}>
              {(chapter, i) => {
                const info = () => localizedChapter(props.volume, chapter, props.lang);
                return (
                  <button
                    type="button"
                    class="chapter-card"
                    onClick={() => props.onOpenChapter(i())}
                    title={info().summary || undefined}
                  >
                    <span class="chapter-num">{String(i() + 1).padStart(2, '0')}</span>
                    <span class="chapter-body">
                      <span class="chapter-name">{info().title}</span>
                      <span class="chapter-meta">{chapter.articleIds.length} {t(props.lang, 'articlesLabel')}</span>
                    </span>
                    <span class="chapter-arrow" aria-hidden="true">→</span>
                  </button>
                );
              }}
            </For>
          </div>
        </section>

        <section class="section" aria-labelledby="routes-heading">
          <h2 id="routes-heading" class="section-title">{t(props.lang, 'routes')}</h2>
          <div class="routes-grid">
            <For each={props.volume.routes}>
              {(route) => {
                const ready = () => routeReady(route);
                const read = () => routeRead(route);
                const done = () => routeIsDone(route);
                const info = () => localizedRoute(props.volume, route, props.lang);
                return (
                  <article class="route-card" classList={{ done: done() }}>
                    <h3>{info().title}</h3>
                    <Show when={info().summary}>
                      <p class="route-summary">{info().summary}</p>
                    </Show>
                    <p class="route-meta">
                      {read()} / {ready().length} {t(props.lang, 'routeProgress')} · {route.steps.length} {t(props.lang, 'routeSteps').toLowerCase()}
                    </p>
                    <div class="route-steps">
                      <For each={route.steps}>
                        {(stepId, i) => {
                          const card = findCard(stepId);
                          return (
                            <Show when={card}>
                              {(c) => {
                                const isRead = () => props.read.has(c().id) && c().status !== 'stub';
                                return (
                                  <button
                                    type="button"
                                    class="route-step"
                                    classList={{ read: isRead(), stub: c().status === 'stub' }}
                                    disabled={c().status === 'stub'}
                                    onClick={() => props.onOpenArticle(c().id)}
                                  >
                                    <span class="route-step-num">{isRead() ? '✓' : i() + 1}</span>
                                    <span class="route-step-title">{articleTitle(c(), props.lang)}</span>
                                  </button>
                                );
                              }}
                            </Show>
                          );
                        }}
                      </For>
                    </div>
                    <button
                      type="button"
                      class="btn primary"
                      onClick={() => startRoute(route)}
                      disabled={ready().length === 0}
                    >
                      {done() ? t(props.lang, 'routeDone') : read() > 0 ? t(props.lang, 'continueRoute') : t(props.lang, 'startRoute')}
                      {!done() ? ' →' : ''}
                    </button>
                  </article>
                );
              }}
            </For>
          </div>
        </section>

        <section class="section" aria-labelledby="catalog-heading">
          <h2 id="catalog-heading" class="section-title">{t(props.lang, 'catalog')}</h2>
          <div class="toolbar">
            <input
              type="search"
              class="filter-input"
              value={query()}
              onInput={(e) => setQuery(e.currentTarget.value)}
              placeholder={t(props.lang, 'filterPlaceholder')}
              aria-label={t(props.lang, 'filterPlaceholder')}
            />
            <label class="checkbox-label">
              <input type="checkbox" checked={onlyReady()} onChange={(e) => setOnlyReady(e.currentTarget.checked)} />
              <span>{t(props.lang, 'onlyReady')}</span>
            </label>
            <select
              class="filter-input sort-select"
              aria-label={t(props.lang, 'sortLabel')}
              value={sortBy()}
              onChange={(e) => setSortBy(e.currentTarget.value as 'default' | 'title' | 'category' | 'ready')}
            >
              <option value="default">{t(props.lang, 'sortDefault')}</option>
              <option value="title">{t(props.lang, 'sortTitle')}</option>
              <option value="category">{t(props.lang, 'sortCategory')}</option>
              <option value="ready">{t(props.lang, 'sortReadyFirst')}</option>
            </select>
            <span class="count">{t(props.lang, 'found')}: {filtered().length} · {t(props.lang, 'ofTotal')}: {props.volume.cards.length}</span>
          </div>
          <div class="cats" role="group" aria-label={t(props.lang, 'categories')}>
            <button type="button" class="cat" classList={{ on: category() === '' }} aria-pressed={category() === ''} onClick={() => setCategory('')}>{t(props.lang, 'all')}</button>
            <For each={categories()}>
              {(cat) => (
                <button type="button" class="cat" classList={{ on: category() === cat }} aria-pressed={category() === cat} onClick={() => setCategory(cat)}>{localizedCategory(props.volume, cat, props.lang)}</button>
              )}
            </For>
          </div>
          <Show
            when={filtered().length > 0}
            fallback={<p class="empty">{t(props.lang, 'noResultsInVolume')}</p>}
          >
            <VirtualGrid
              items={filtered()}
              resetKey={`volume:${props.volume.num}|${category()}|${query().trim().toLowerCase()}|${onlyReady() ? '1' : '0'}|${sortBy()}`}
              ariaLabel={t(props.lang, 'catalog')}
              renderItem={(card) => (
                <ArticleCard
                  article={card}
                  lang={props.lang}
                  categoryLabel={localizedCategory(props.volume, card.category, props.lang)}
                  read={props.read.has(card.id)}
                  bookmarked={props.bookmarks.has(card.id)}
                  active={props.activeArticleId === card.id}
                  onOpen={() => props.onOpenArticle(card.id)}
                />
              )}
            />
          </Show>
        </section>
      </div>
    </div>
  );
}
